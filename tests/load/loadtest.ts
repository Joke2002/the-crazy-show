/**
 * Plays whole shows with simulated phones over real sockets.
 *   npm run loadtest                         one room, 50 phones, all games, private server
 *   npm run loadtest -- --rooms 3            three rooms at once
 *   npm run loadtest -- --url https://...    against a deployed server
 */
import { parseArgs } from "node:util";
import { io, type Socket } from "socket.io-client";
import { DEFAULT_SETTINGS, GAME_IDS } from "../../shared/games.ts";
import type { BoardRow, GameId, RoomState, ShowResult } from "../../shared/types.ts";
import { think, type BotMem } from "../bots.ts";
/* eslint-disable @typescript-eslint/no-explicit-any */
const { values: o } = parseArgs({ options: { players: { type: "string", default: "50" }, rooms: { type: "string", default: "1" }, games: { type: "string", default: GAME_IDS.join(",") }, url: { type: "string" }, drop: { type: "string", default: "5" } } });
const P = +o.players!, R = +o.rooms!, games = o.games!.split(",") as GameId[], DROP = +o.drop!;
let url = o.url ?? "", stop = async () => {};
if (!url) { const { startApp } = await import("../../server/app.ts"); const a = await startApp({ root: process.cwd(), port: 4555, dataDir: null }); url = "http://127.0.0.1:4555"; stop = a.close; }
const ask = <T>(s: Socket, ev: string, d: object = {}) => new Promise<T>((ok, bad) => s.timeout(15000).emit(ev, d, (e: unknown, r: any) => (e ? bad(new Error(`${ev}: timeout`)) : r.ok ? ok(r.data) : bad(new Error(`${ev}: ${r.error}`)))));
const connect = () => new Promise<Socket>((ok, bad) => { const s = io(url, { transports: ["websocket"], forceNew: true }); s.once("connect", () => ok(s)); s.once("connect_error", bad); s.on("lat", (a: () => void) => a()); });
const pct = (xs: number[], q: number) => { const a = [...xs].sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, Math.floor(a.length * q))] : 0; };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const gaps: number[] = [], rtts: number[] = [], joins: number[] = []; let hostBytes = 0, phoneBytes = 0, sent = 0, problems: string[] = [];
const count = (s: Socket, f: (n: number) => void) => s.io.on("packet" as never, ((p: any) => { if (p.data) f(JSON.stringify(p.data).length); }) as never);

async function room(n: number) {
  const token = (await (await fetch(`${url}/api/host`, { method: "POST" })).json()).token as string;
  const host = await connect(); count(host, (b) => (hostBytes += b));
  let st!: RoomState, board: BoardRow[] = [], result: ShowResult | null = null, lastF = 0, frame: any = null, hv: any = null;
  const totals = new Map<string, number>(); let rounds = 0;
  host.on("state", (s: RoomState) => { if (st && s.phase !== st.phase && s.phase === "playing") console.log(`  room ${n}: round ${s.round} ${s.game}${s.event ? ` + ${s.event}` : ""}`); st = s; if (s.phase !== "playing") { lastF = 0; frame = null; } if (["opening", "select", "rules", "results", "leaderboard", "transition"].includes(s.phase)) setTimeout(() => host.emit("host:cmd", { c: "next", phase: s.phase }), 350); });
  host.on("f", (f: any) => { frame = f; const t = performance.now(); if (lastF) gaps.push(t - lastF); lastF = t; }); host.on("gh", (v: any) => (hv = v));
  host.on("board", (b: BoardRow[]) => { board = b; rounds++; for (const r of b) { totals.set(r.id, (totals.get(r.id) ?? 0) + r.round + r.bonus); if (totals.get(r.id) !== r.score) problems.push(`score drift for ${r.nick}`); } }); host.on("result", (r: ShowResult) => (result = r));
  const snap = await ask<{ state: RoomState }>(host, "host:create", { token, settings: { ...DEFAULT_SETTINGS, showName: `Load ${n}`, games, order: "manual", rounds: games.length, pace: "fast", maxPlayers: 60 } }); st = snap.state;
  const bots = await Promise.all(Array.from({ length: P }, async (_, i) => {
    await wait(i * 25); const t0 = performance.now(); let s = await connect(); const b = { s, seq: 0, view: null as any, f: null as any, mem: {} as BotMem, id: "", tok: "", score: 0, cheat: "" };
    const wire = (x: Socket) => { count(x, (k) => (phoneBytes += k)); x.on("gp", (v: any) => (b.view = v)); x.on("f", (v: any) => (b.f = v)); x.on("state", (q: RoomState) => { if (q.phase !== "playing") { b.view = null; b.f = null; } }); x.on("me", (m: any) => (b.score = m.score)); };
    wire(s); const j = await ask<any>(s, "player:join", { code: st.code, nick: `Бот ${i + 1}`, avatar: i % 16 }); b.id = j.id; b.tok = j.token; joins.push(performance.now() - t0);
    return Object.assign(b, { wire });
  }));
  await wait(600); await ask(host, "host:cmd", { c: "start" });
  let tick = 0; const loop = setInterval(() => {
    tick++; if (st.phase !== "playing" || !st.game) return; const drawer = bots.find((b) => b.view?.role === "draw")?.view?.word;
    bots.forEach((b, i) => { if (!b.s.connected) return; b.mem.cheat = drawer; if (st.game === "lava" && frame && hv?.order) { const k = hv.order.findIndex((x: any) => x.id === b.id); b.mem.me = [frame.p[k * 4], frame.p[k * 4 + 1]]; b.mem.tiles = Array.from({ length: frame.t.length / 4 }, (_, q) => frame.t.slice(q * 4, q * 4 + 3)); } const a = think(st.game!, b.view, b.f, b.mem, Date.now(), i / P); if (a) { sent++; b.s.emit("a", ++b.seq, a); if (tick % 40 === 0) b.s.emit("a", b.seq, a); /* duplicate on purpose */ } });
  }, 180);
  const pinger = setInterval(() => { const b = bots[Math.floor(Math.random() * P)], t = performance.now(); if (b.s.connected) b.s.timeout(5000).emit("time", (e: unknown) => rtts.push(e ? 5000 : performance.now() - t)); }, 60);
  // flaky Wi-Fi: phones vanish mid-show and come back with their token
  const flaky = setInterval(async () => { const b = bots[Math.floor(Math.random() * P)]; if (!b.s.connected || Math.random() * 100 > DROP * 4) return; b.s.disconnect(); await wait(500 + Math.random() * 1500); try { const s = await connect(); b.wire(s); const r = await ask<any>(s, "player:resume", { code: st.code, token: b.tok }); if (r.me.id !== b.id) problems.push("resumed as somebody else"); b.s = s; b.seq = 0; b.view = r.view; b.score = r.me.score; } catch (e) { problems.push(`resume failed: ${(e as Error).message}`); } }, 1500);
  while (!result) await wait(200);
  clearInterval(loop); clearInterval(pinger); clearInterval(flaky); await wait(2600);
  if (rounds !== games.length) problems.push(`room ${n}: ${rounds} rounds scored instead of ${games.length}`);
  if (result && (result as ShowResult).board.length !== P) problems.push("board size"); for (const b of bots) { const row = board.find((x) => x.id === b.id); if (row && b.s.connected && row.score !== b.score) problems.push(`phone and board disagree for ${row.nick}`); }
  const pub = await fetch(`${url}/api/results/${(result as unknown as ShowResult).showId}`); if (!pub.ok) problems.push("result page missing");
  const sess = (await (await fetch(`${url}/api/sessions`, { headers: { authorization: `Bearer ${token}` } })).json()).sessions[0], det = await (await fetch(`${url}/api/sessions/${sess.id}`, { headers: { authorization: `Bearer ${token}` } })).json();
  for (const p of det.players) { const row = board.find((x) => x.nick === p.nick); if (row && row.score !== p.total) problems.push(`database total differs for ${p.nick}: ${p.total} vs ${row.score}`); }
  const res = result as unknown as ShowResult; console.log(`  room ${n}: winner ${res.top[0].nick} ${res.top[0].score}, awards ${res.awards.map((a) => a.id).join(", ")}; moments ${res.highlights.map((h) => h.type).join(", ")}`);
  await ask(host, "host:cmd", { c: "close" }); host.disconnect(); bots.forEach((b) => b.s.disconnect());
}
console.log(`${R} room(s) x ${P} phones, ${games.length} games → ${url}`); const c0 = process.cpuUsage(), t0 = performance.now(); let mem = 0; const mm = setInterval(() => (mem = Math.max(mem, process.memoryUsage().rss)), 500);
await Promise.all(Array.from({ length: R }, (_, i) => room(i + 1))); clearInterval(mm);
const sec = (performance.now() - t0) / 1000, cpu = process.cpuUsage(c0);
console.log(`\nduration        ${sec.toFixed(0)}s\njoin            p50 ${pct(joins, 0.5).toFixed(0)} ms, p99 ${pct(joins, 0.99).toFixed(0)} ms\nround trip      p50 ${pct(rtts, 0.5).toFixed(1)} ms, p95 ${pct(rtts, 0.95).toFixed(1)} ms, p99 ${pct(rtts, 0.99).toFixed(1)} ms\narena frames    p50 ${pct(gaps, 0.5).toFixed(0)} ms, p99 ${pct(gaps, 0.99).toFixed(0)} ms apart (target 50)\nactions sent    ${sent}\nhost traffic    ${(hostBytes / sec / 1024 / R).toFixed(1)} KB/s per room\nphone traffic   ${(phoneBytes / sec / 1024 / R / P).toFixed(2)} KB/s per phone\nCPU             ${(((cpu.user + cpu.system) / 1e6 / sec) * 100).toFixed(0)}% of one core (server + bots in one process)\nmemory          ${(mem / 1e6).toFixed(0)} MB (server + bots)\nproblems        ${problems.length ? [...new Set(problems)].slice(0, 12).join("\n                ") : "none"}`);
await stop(); process.exit(problems.length ? 1 : 0);
