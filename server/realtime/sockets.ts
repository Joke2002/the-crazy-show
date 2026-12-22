import type { Server as HttpServer } from "node:http";
import { Server, type Socket } from "socket.io";
import { AVATAR_COUNT, DEFAULT_SETTINGS } from "../../shared/games.ts";
import type { Ack } from "../../shared/types.ts";
import { cleanName, isRude } from "../engine/textmatch.ts";
import { RoomManager } from "../engine/manager.ts";
import type { Player } from "../engine/player.ts";
import type { Room, RoomPort } from "../engine/room.ts";
import { Bucket, KeyedLimiter, newToken } from "../lib.ts";
import { settingsSchema } from "../validate.ts";
import type { Store } from "../store.ts";

type AnyAck = Ack<unknown>;
interface Seat { room: Room; player?: Player }
export interface Realtime { io: Server; rooms: RoomManager; metrics(): { rooms: number; sockets: number; players: number } }

export function attachRealtime(http: HttpServer, store: Store): Realtime {
  const origins = process.env.CORS_ORIGIN?.split(",").map((x) => x.trim()).filter(Boolean);
  const io = new Server(http, {
    cors: origins?.length ? { origin: origins } : undefined, maxHttpBufferSize: 40_000, pingInterval: 10_000, pingTimeout: 12_000,
    destroyUpgrade: false, perMessageDeflate: false, serveClient: false,
  });
  const port = (code: string): RoomPort => {
    const H = `${code}:h`, P = `${code}:p`;
    return {
      toHost: (e, d, drop) => { (drop ? io.volatile : io).to(H).emit(e, d); },
      toPlayers: (e, d) => { io.to(P).emit(e, d); },
      toPlayer: (p, e, d, drop) => { const s = p.socketId && io.sockets.sockets.get(p.socketId); if (s) (drop ? s.volatile : s).emit(e, d); },
      persist: { showStarted: (r) => store.showStarted(r), roundEnded: (r, x) => store.roundEnded(r, x), showEnded: (r, x, a) => store.showEnded(r, x, a) },
      loadEdu: async (st) => { const r = rooms.get(code); return r ? store.loadEdu(r.hostId, st) : []; },
    };
  };
  const rooms = new RoomManager(port);
  // A whole class shares one public IP, so only *wrong* codes and room creation are limited per IP.
  const badCodes = new KeyedLimiter(0.5, 60), creations = new KeyedLimiter(0.1, 12);
  const ipOf = (s: Socket) => (process.env.TRUST_PROXY === "1" ? String(s.handshake.headers["x-forwarded-for"] ?? "").split(",")[0].trim() : "") || s.handshake.address;

  io.on("connection", (socket) => {
    const seat: { v: Seat | null } = { v: null };
    const calls = new Bucket(4, 20), acts = new Bucket(40, 80);
    let last = 0, reacts = 0;
    const on = (ev: string, fn: (d: Record<string, unknown>, ack: AnyAck) => Promise<void> | void) => {
      socket.on(ev, async (d: unknown, ack: unknown) => {
        const reply: AnyAck = typeof ack === "function" ? (ack as AnyAck) : () => {};
        if (!calls.take()) return reply({ ok: false, error: "rate" });
        try { await fn(typeof d === "object" && d ? (d as Record<string, unknown>) : {}, reply); }
        catch (e) { console.error(`[socket] ${ev}:`, e); reply({ ok: false, error: "server" }); }
      });
    };
    const leave = () => {
      const s = seat.v; if (!s) return; seat.v = null;
      if (s.player) { s.room.detach(s.player, socket.id); socket.leave(`${s.room.code}:p`); }
      else { s.room.hostSockets.delete(socket.id); socket.leave(`${s.room.code}:h`); if (!s.room.hostSockets.size) { s.room.hostOffAt = Date.now(); s.room.port.toPlayers("host", false); } }
    };
    const sitHost = (room: Room) => {
      leave(); seat.v = { room }; socket.join(`${room.code}:h`); room.hostSockets.add(socket.id); room.hostOffAt = 0; room.touched = Date.now();
      room.port.toPlayers("host", true); if (room.autoPaused) room.resume();
    };
    const sitPlayer = (room: Room, p: Player) => {
      leave();
      if (p.socketId && p.socketId !== socket.id) { const old = io.sockets.sockets.get(p.socketId); old?.emit("replaced"); old?.disconnect(true); }
      seat.v = { room, player: p }; socket.join(`${room.code}:p`); room.attach(p, socket.id);
    };

    // The server measures latency itself; clients cannot claim to be slow.
    const probe = () => { const t = Date.now(); socket.timeout(3000).emit("lat", (err: unknown) => { const p = seat.v?.player; if (!err && p) { const r = Date.now() - t; p.rtt = r < p.rtt ? r : p.rtt * 0.8 + r * 0.2; } }); };
    const probing = setInterval(probe, 5000); setTimeout(probe, 300);
    socket.on("time", (ack: unknown) => { if (typeof ack === "function") ack(Date.now()); });

    // ---- host
    on("host:create", async (d, ack) => {
      const user = await store.userByToken(d.token); if (!user) return ack({ ok: false, error: "auth" });
      if (!creations.take(ipOf(socket))) return ack({ ok: false, error: "rate" });
      const st = settingsSchema.safeParse({ ...DEFAULT_SETTINGS, ...(d.settings as object) }); if (!st.success) return ack({ ok: false, error: "settings" });
      const room = rooms.create(user.id, st.data); if (!room) return ack({ ok: false, error: "busy" });
      room.dbId = await store.createRoom(room.code, user.id, st.data).catch((e) => { console.error("[db] room not saved:", e.message); return null; });
      sitHost(room); ack({ ok: true, data: room.hostSnapshot() });
    });
    on("host:resume", async (d, ack) => {
      const user = await store.userByToken(d.token), room = rooms.get(d.code);
      if (!user || !room || room.hostId !== user.id) return ack({ ok: false, error: "noRoom" });
      sitHost(room); ack({ ok: true, data: room.hostSnapshot() });
    });
    on("host:rooms", async (d, ack) => {
      const user = await store.userByToken(d.token); if (!user) return ack({ ok: false, error: "auth" });
      ack({ ok: true, data: [...rooms.rooms.values()].filter((r) => r.hostId === user.id).map((r) => ({ code: r.code, name: r.settings.showName, players: r.players.size, phase: r.phase })) });
    });
    on("host:cmd", async (d, ack) => {
      const s = seat.v; if (!s || s.player) return ack({ ok: false, error: "auth" });
      const r = s.room; r.touched = Date.now();
      switch (d.c) {
        case "start": { const e = await r.startShow(); return ack(e ? { ok: false, error: e } : { ok: true, data: null }); }
        case "pause": r.pause(); break;
        case "resume": r.resume(); break;
        case "next": if (typeof d.phase === "string" && d.phase !== r.phase) return ack({ ok: true, data: null }); r.skip(); break; // stale double clicks are ignored
        case "end": r.endShow(); break;
        case "again": if (r.phase === "ended" || r.phase === "finale") r.toLobby(); break;
        case "lock": r.locked = d.on === true; r.sendState(); break;
        case "shuffle": if (!r.live) r.shuffleTeams(); break;
        case "kick": { const p = r.kick(String(d.id)); if (p?.socketId) { const x = io.sockets.sockets.get(p.socketId); x?.emit("kicked"); x?.disconnect(true); } break; }
        case "settings": {
          if (r.live) return ack({ ok: false, error: "busy" });
          const st = settingsSchema.safeParse(d.settings); if (!st.success) return ack({ ok: false, error: "settings" });
          const regroup = st.data.teamCount !== r.settings.teamCount || st.data.mode !== r.settings.mode; r.settings = st.data; if (regroup) r.shuffleTeams(); r.sendState(); break;
        }
        case "close": r.port.toPlayers("closed", null); rooms.remove(r); seat.v = null; break;
        default: return ack({ ok: false, error: "unknown" });
      }
      ack({ ok: true, data: null });
    });

    // ---- player
    on("player:peek", (d, ack) => {
      const room = rooms.get(d.code);
      if (!room) { if (!badCodes.take(ipOf(socket))) return ack({ ok: false, error: "rate" }); return ack({ ok: false, error: "noRoom" }); }
      ack({ ok: true, data: { name: room.settings.showName, lang: room.settings.lang, locked: room.locked, full: room.players.size >= room.settings.maxPlayers } });
    });
    on("player:join", async (d, ack) => {
      const room = rooms.get(d.code);
      if (!room) { badCodes.take(ipOf(socket)); return ack({ ok: false, error: "noRoom" }); }
      if (seat.v?.player) return ack({ ok: false, error: "already" });
      const nick = cleanName(String(d.nick ?? "")); if (!nick) return ack({ ok: false, error: "nick" });
      if (isRude(nick)) return ack({ ok: false, error: "rude" });
      const avatar = Number.isInteger(d.avatar) ? Math.abs(d.avatar as number) % AVATAR_COUNT : 0;
      let guestToken: string | null = null, guest = await store.guestByToken(d.guest).catch(() => null);
      if (!guest) { guestToken = newToken(); guest = await store.createGuest(guestToken, nick, avatar).catch(() => null); }
      if (room.destroyed || !socket.connected) return ack({ ok: false, error: "noRoom" });
      const p = room.join(nick, avatar, guest?.id ?? null);
      if (p === "full" || p === "locked") return ack({ ok: false, error: p });
      sitPlayer(room, p);
      if (guest && room.dbId) store.joined(room.dbId, guest.id, p.nick, avatar);
      ack({ ok: true, data: { token: p.token, id: p.id, guest: guest && guestToken ? guestToken : null, ...room.playerSnapshot(p) } });
    });
    on("player:resume", (d, ack) => {
      const room = rooms.get(d.code), p = room && [...room.players.values()].find((x) => x.token === d.token);
      if (!room || !p) return ack({ ok: false, error: room ? "gone" : "noRoom" });
      sitPlayer(room, p); ack({ ok: true, data: { token: p.token, id: p.id, guest: null, ...room.playerSnapshot(p) } });
    });
    on("player:leave", (_d, ack) => { const s = seat.v; if (s?.player) { s.room.kick(s.player.id); leave(); } ack({ ok: true, data: null }); });
    socket.on("a", (n: unknown, a: unknown) => {
      const s = seat.v; if (!s?.player || !acts.take()) return;
      if (typeof n !== "number" || n <= last) return; // duplicates and replays
      last = n; s.room.action(s.player, a);
    });
    socket.on("react", (k: unknown) => {
      const s = seat.v, now = Date.now(); if (!s?.player || now - reacts < 700 || typeof k !== "number" || !Number.isInteger(k) || k < 0 || k > 4) return;
      reacts = now; s.room.port.toHost("react", { k, nick: s.player.nick }, true);
    });
    socket.on("disconnect", () => { clearInterval(probing); leave(); });
  });
  return { io, rooms, metrics: () => ({ rooms: rooms.rooms.size, sockets: io.engine.clientsCount, players: [...rooms.rooms.values()].reduce((s, r) => s + r.players.size, 0) }) };
}
