"use client";
import { io, type Socket } from "socket.io-client";
import type { RoomClock } from "@/shared/types";

/** Empty = same origin. Set NEXT_PUBLIC_SERVER_URL when the UI is hosted elsewhere (e.g. Vercel). */
export const SERVER = (process.env.NEXT_PUBLIC_SERVER_URL ?? "").replace(/\/$/, "");
let sock: Socket | null = null;
let offset = 0, best = 1e9;
export function socket(): Socket {
  if (!sock) {
    // Start with plain HTTP and upgrade to WebSocket when the network lets it through: some school networks block WebSocket.
    const opts = { transports: ["polling", "websocket"] };
    sock = SERVER ? io(SERVER, opts) : io(opts);
    sock.on("lat", (ack: () => void) => ack());
    const sync = () => { const t = Date.now(); sock!.timeout(3000).emit("time", (e: unknown, s: number) => { if (e) return; const rtt = Date.now() - t; if (rtt < best + 30) { best = Math.min(best, rtt); offset = s + rtt / 2 - Date.now(); } }); };
    sock.on("connect", () => { best = 1e9; sync(); setTimeout(sync, 400); setTimeout(sync, 1200); });
    setInterval(() => { if (sock!.connected && !document.hidden) { best += 15; sync(); } }, 15000);
  }
  return sock;
}
export const serverNow = () => Date.now() + offset;
export const clockRef: { c: RoomClock } = { c: { paused: false, pausedAt: 0, pausedTotal: 0 } };
/** The same pausable time the server uses for every timestamp. */
export const roomNow = () => (clockRef.c.paused ? clockRef.c.pausedAt : serverNow()) - clockRef.c.pausedTotal;

export function call<T>(ev: string, data: object = {}): Promise<T> {
  return new Promise((ok, bad) => {
    socket().timeout(8000).emit(ev, data, (err: unknown, r: { ok: true; data: T } | { ok: false; error: string }) => {
      if (err) bad(new Error("timeout")); else if (r.ok) ok(r.data); else bad(new Error(r.error));
    });
  });
}
let seq = 0;
/** Fire-and-forget game action. Dropped while offline: an old joystick position must not be replayed later. */
export function act(a: unknown): void { const s = socket(); if (s.connected) s.emit("a", ++seq, a); }
sessionReset();
function sessionReset() { if (typeof window !== "undefined") seq = 0; }

export const ls = {
  get(k: string): string | null { try { return localStorage.getItem(`crazy.${k}`); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(`crazy.${k}`, v); } catch { /* private mode */ } },
  del(k: string) { try { localStorage.removeItem(`crazy.${k}`); } catch { /* private mode */ } },
};
export async function api<T>(path: string, o: { method?: string; body?: unknown; token?: string | null; guest?: string | null } = {}): Promise<T> {
  const h: Record<string, string> = {};
  if (o.body !== undefined) h["content-type"] = "application/json";
  if (o.token) h.authorization = `Bearer ${o.token}`;
  if (o.guest) h["x-guest"] = o.guest;
  const r = await fetch(`${SERVER}/api${path}`, { method: o.method ?? "GET", headers: h, body: o.body === undefined ? undefined : JSON.stringify(o.body) });
  const j = await r.json().catch(() => ({ error: "server" }));
  if (!r.ok) throw new Error((j as { error?: string }).error ?? "server");
  return j as T;
}
export async function hostToken(): Promise<string> {
  const t = ls.get("host");
  if (t) { try { await api("/host", { token: t }); return t; } catch (e) { if ((e as Error).message !== "auth") throw e; } }
  const n = await api<{ token: string }>("/host", { method: "POST" }); ls.set("host", n.token); return n.token;
}
