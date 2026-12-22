import { networkInterfaces } from "node:os";
import express, { Router, type NextFunction, type Request, type Response } from "express";
import { GAMES } from "../../shared/games.ts";
import type { GameId } from "../../shared/types.ts";
import { checkPassword, hashPassword, KeyedLimiter, newToken } from "../lib.ts";
import type { Store } from "../store.ts";
import { loginSchema, packSchema } from "../validate.ts";
import type { Realtime } from "../realtime/sockets.ts";

const UUID = /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
export function lanAddresses(): string[] {
  const all = Object.entries(networkInterfaces()).flatMap(([n, xs]) => (xs ?? []).filter((x) => x.family === "IPv4" && !x.internal).map((x) => ({ n, a: x.address })));
  const score = (x: { n: string; a: string }) => (/virtual|vethernet|vmware|docker|wsl|vbox|br-|tun|tap/i.test(x.n) ? 10 : 0) + (x.a.startsWith("192.168.") ? 0 : x.a.startsWith("10.") ? 1 : 2) + (x.a.startsWith("169.254.") ? 20 : 0);
  return all.sort((a, b) => score(a) - score(b)).map((x) => x.a);
}
/** Spreadsheet programs run cells that start with = + - @, and nicknames are user input. */
const csv = (v: unknown) => { let s = v === null || v === undefined ? "" : String(v); if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`; return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

export function api(store: Store, rt: Realtime, port: number): Router {
  const r = Router(); r.use(express.json({ limit: "300kb" }));
  const logins = new KeyedLimiter(0.1, 10), users = new KeyedLimiter(0.2, 40);
  type Req = Request & { userId?: string };
  const auth = async (req: Req, res: Response, next: NextFunction) => {
    const u = await store.userByToken(req.header("authorization")?.replace(/^Bearer /, ""));
    if (!u) { res.status(401).json({ error: "auth" }); return; }
    req.userId = u.id; next();
  };
  r.get("/health", (_q, res) => { res.json({ ok: true, ...rt.metrics(), uptime: Math.round(process.uptime()), mb: Math.round(process.memoryUsage().rss / 1e6) }); });
  r.get("/net", (_q, res) => { res.json({ publicUrl: process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || null, lan: lanAddresses().map((a) => `http://${a}:${port}`) }); });

  // host identity
  r.post("/host", async (req, res) => { if (!users.take(req.ip ?? "")) { res.status(429).json({ error: "rate" }); return; } const token = newToken(); await store.createUser(token); res.json({ token, login: null }); });
  r.get("/host", auth, async (req: Req, res) => { const u = await store.userByToken(req.header("authorization")!.replace(/^Bearer /, "")); res.json({ login: u!.login }); });
  r.post("/host/login", async (req, res) => {
    if (!logins.take(req.ip ?? "")) { res.status(429).json({ error: "rate" }); return; }
    const d = loginSchema.safeParse(req.body); const u = d.success ? await store.userByLogin(d.data.login) : null;
    if (!d.success || !u?.passwordHash || !(await checkPassword(d.data.password, u.passwordHash))) { res.status(401).json({ error: "badLogin" }); return; }
    const token = newToken(); await store.setToken(u.id, token); res.json({ token, login: u.login });
  });
  r.post("/host/register", auth, async (req: Req, res) => {
    const d = loginSchema.safeParse(req.body); if (!d.success) { res.status(400).json({ error: "badForm" }); return; }
    const other = await store.userByLogin(d.data.login); if (other && other.id !== req.userId) { res.status(409).json({ error: "taken" }); return; }
    await store.setLogin(req.userId!, d.data.login, await hashPassword(d.data.password)); res.json({ login: d.data.login });
  });

  // history and analytics
  r.get("/sessions", auth, async (req: Req, res) => { res.json({ sessions: await store.sessions(req.userId!), stats: await store.stats(req.userId!) }); });
  r.param("id", (_q, res, next, id: string) => { if (UUID.test(id)) next(); else res.status(404).json({ error: "notFound" }); });
  r.get("/sessions/:id", auth, async (req: Req, res) => { const d = await store.sessionDetail(req.userId!, String(req.params.id)); if (d) res.json(d); else res.status(404).json({ error: "notFound" }); });
  r.delete("/sessions/:id", auth, async (req: Req, res) => { res.json({ ok: await store.deleteSession(req.userId!, String(req.params.id)) }); });
  r.get("/sessions/:id/csv", auth, async (req: Req, res) => {
    const d = await store.sessionDetail(req.userId!, String(req.params.id)); if (!d) { res.status(404).json({ error: "notFound" }); return; }
    const lang = req.query.lang === "en" ? "en" : "ky";
    const head = [lang === "ky" ? "Орун" : "Place", lang === "ky" ? "Оюнчу" : "Player", ...d.rounds.map((x) => `${x.number}. ${GAMES[x.game as GameId]?.name[lang] ?? x.game}`), lang === "ky" ? "Жалпы" : "Total", lang === "ky" ? "Катышкан раунд" : "Rounds played", lang === "ky" ? "Катышуу %" : "Participation %"];
    const rows = d.players.map((p, i) => [i + 1, p.nick, ...p.per, p.total, p.played, d.rounds.length ? Math.round((p.played / d.rounds.length) * 100) : 0]);
    res.type("text/csv; charset=utf-8").attachment("crazy-show-results.csv").send("\uFEFF" + [head, ...rows].map((x) => x.map(csv).join(",")).join("\r\n"));
  });

  // question packs
  r.get("/packs", auth, async (req: Req, res) => { res.json(await store.packs(req.userId!)); });
  r.get("/packs/:id", auth, async (req: Req, res) => { const p = await store.pack(req.userId!, String(req.params.id)); if (p) res.json(p); else res.status(404).json({ error: "notFound" }); });
  const save = async (req: Req, res: Response) => {
    const d = packSchema.safeParse(req.body); if (!d.success) { res.status(400).json({ error: "badForm", where: d.error.issues[0]?.path, why: d.error.issues[0]?.message }); return; }
    const id = await store.savePack(req.userId!, req.params.id ? String(req.params.id) : null, d.data); if (id) res.json({ id }); else res.status(404).json({ error: "notFound" });
  };
  r.post("/packs", auth, save); r.put("/packs/:id", auth, save);
  r.delete("/packs/:id", auth, async (req: Req, res) => { res.json({ ok: await store.deletePack(req.userId!, String(req.params.id)) }); });

  // public
  r.get("/results/:showId", async (req, res) => { const x = /^[0-9A-F]{10}$/i.test(req.params.showId) ? await store.result(req.params.showId) : null; if (x) res.json({ result: x.payload, settings: x.settings }); else res.status(404).json({ error: "notFound" }); });
  r.get("/profile", async (req, res) => { const p = await store.profile(req.header("x-guest")); if (p) res.json(p); else res.status(404).json({ error: "notFound" }); });
  r.use((_q, res) => { res.status(404).json({ error: "notFound" }); });
  r.use((e: Error & { status?: number }, _q: Request, res: Response, _n: NextFunction) => { if (!e.status) console.error("[api]", e); res.status(e.status ?? 500).json({ error: "server" }); });
  return r;
}
