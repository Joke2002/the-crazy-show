import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { io, type Socket } from "socket.io-client";
import { DEFAULT_SETTINGS } from "../../shared/games.ts";
import { startApp } from "../../server/app.ts";
/* eslint-disable @typescript-eslint/no-explicit-any */
const url = "http://127.0.0.1:4666"; let app: Awaited<ReturnType<typeof startApp>>; const socks: Socket[] = [];
before(async () => { app = await startApp({ root: process.cwd(), port: 4666, dataDir: null }); });
after(async () => { socks.forEach((s) => s.disconnect()); await app.close(); });
const conn = () => new Promise<Socket>((ok) => { const s = io(url, { transports: ["websocket"], forceNew: true }); socks.push(s); s.on("lat", (a: () => void) => a()); s.on("connect", () => ok(s)); });
const ask = (s: Socket, ev: string, d: object = {}) => new Promise<any>((ok) => s.emit(ev, d, ok));
const token = async () => (await (await fetch(`${url}/api/host`, { method: "POST" })).json()).token as string;
const req = (p: string, t: string | null, method = "GET", body?: object) => fetch(`${url}/api${p}`, { method, headers: { ...(t ? { authorization: `Bearer ${t}` } : {}), "content-type": "application/json" }, body: body && JSON.stringify(body) });
const until = async (f: () => boolean, ms = 6000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error("timed out"); await new Promise((r) => setTimeout(r, 20)); } };
const open = async (settings: object = {}) => { const t = await token(), h = await conn(); let st: any; h.on("state", (s) => (st = s)); const r = await ask(h, "host:create", { token: t, settings: { ...DEFAULT_SETTINGS, rounds: 1, order: "manual", games: ["quiz"], ...settings } }); st = r.data.state; return { t, h, code: st.code as string, st: () => st }; };

test("join, duplicate names, bad names, lock, kick, resume", async () => {
  const r = await open({ maxPlayers: 3 }); const a = await conn(), b = await conn(), c = await conn(), d = await conn();
  assert.equal((await ask(a, "player:join", { code: "XXXXXX", nick: "A" })).error, "noRoom"); assert.equal((await ask(a, "player:join", { code: r.code, nick: "  " })).error, "nick");
  const ja = await ask(a, "player:join", { code: r.code.toLowerCase(), nick: "Айбек", avatar: 2 }), jb = await ask(b, "player:join", { code: r.code, nick: "Айбек" });
  assert.equal(ja.data.me.nick, "Айбек"); assert.equal(jb.data.me.nick, "Айбек 2"); assert.equal((await ask(a, "player:join", { code: r.code, nick: "Again" })).error, "already");
  await ask(r.h, "host:cmd", { c: "lock", on: true }); assert.equal((await ask(c, "player:join", { code: r.code, nick: "C" })).error, "locked"); await ask(r.h, "host:cmd", { c: "lock", on: false });
  assert.ok((await ask(c, "player:join", { code: r.code, nick: "C" })).ok); assert.equal((await ask(d, "player:join", { code: r.code, nick: "D" })).error, "full");
  a.disconnect(); const a2 = await conn(); const back = await ask(a2, "player:resume", { code: r.code, token: ja.data.token }); assert.equal(back.data.me.id, ja.data.id); assert.equal((await ask(d, "player:resume", { code: r.code, token: "guess" })).error, "gone");
  let kicked = false; b.on("kicked", () => (kicked = true)); await ask(r.h, "host:cmd", { c: "kick", id: jb.data.id }); await until(() => kicked);
});
test("players cannot control the room, strangers cannot take it over", async () => {
  const r = await open(), p = await conn(); await ask(p, "player:join", { code: r.code, nick: "P" });
  for (const c of ["start", "next", "kick", "close"]) assert.equal((await ask(p, "host:cmd", { c })).error, "auth");
  assert.equal((await ask(await conn(), "host:resume", { token: await token(), code: r.code })).error, "noRoom");
});
test("pause freezes the round, replayed actions and forged scores are ignored, the show is saved once", async () => {
  const r = await open(), p = await conn(), q = await conn(); let v: any = null, me: any; p.on("gp", (x) => (v = x)); p.on("me", (x) => (me = x));
  await ask(p, "player:join", { code: r.code, nick: "=HACK()" }); await ask(q, "player:join", { code: r.code, nick: "Q" });
  await ask(r.h, "host:cmd", { c: "start" }); for (const ph of ["opening", "select", "rules"]) { await until(() => r.st().phase === ph); await ask(r.h, "host:cmd", { c: "next", phase: ph }); }
  await until(() => r.st().phase === "playing" && !!v); await ask(r.h, "host:cmd", { c: "pause" }); const u0 = v.until, i0 = v.i;
  p.emit("a", 1, { v: 0 }); await new Promise((x) => setTimeout(x, 900)); assert.equal(v.my, null, "no input while paused"); assert.equal(v.i, i0); await ask(r.h, "host:cmd", { c: "resume" }); assert.equal(v.until, u0); assert.ok(r.st().clock.pausedTotal >= 850);
  p.emit("a", 2, { v: v.min ?? 1, score: 99999, perf: 1 }); await until(() => v.my !== null); const my = v.my; p.emit("a", 2, { v: 2 }); p.emit("a", 3, { v: 2 }); await new Promise((x) => setTimeout(x, 200)); assert.equal(v.my, my, "first answer stands");
  await ask(r.h, "host:cmd", { c: "next", phase: "playing" }); await ask(r.h, "host:cmd", { c: "next", phase: "playing" }); await until(() => r.st().phase === "results"); assert.ok(me.score <= 1200);
  await ask(r.h, "host:cmd", { c: "next", phase: "results" }); await until(() => r.st().phase === "finale"); await app.store.idle();
  const list = (await (await req("/sessions", r.t)).json()).sessions; assert.equal(list.length, 1); assert.equal(list[0].status, "finished"); assert.equal((await fetch(`${url}/api/results/${list[0].showId}`)).status, 200);
  const csv = await (await req(`/sessions/${list[0].id}/csv`, r.t)).text(); assert.ok(csv.includes("'=HACK()"), "spreadsheet formulas are neutralised");
  const det = await (await req(`/sessions/${list[0].id}`, r.t)).json(); assert.equal(det.rounds.length, 1); assert.equal(det.players.find((x: any) => x.nick === "Q").played, 0, "idle phone is not counted as taking part");
  assert.equal((await req(`/sessions/${list[0].id}`, await token())).status, 404); assert.equal((await req("/sessions", null)).status, 401);
  await ask(r.h, "host:cmd", { c: "again" }); await until(() => r.st().phase === "lobby"); assert.equal(r.st().count, 2);
});
test("question packs: validation, ownership, login", async () => {
  const t = await token(), good = { title: "Python", subject: "", questions: [{ kind: "choice", text: "2+2?", options: ["4", "5"], answer: 0 }, { kind: "truefalse", text: "1=1", answer: 1 }, { kind: "word", text: "цикл" }] };
  const id = (await (await req("/packs", t, "POST", good)).json()).id; assert.ok(id); assert.equal((await (await req(`/packs/${id}`, t)).json()).questions.length, 3);
  for (const q of [{ kind: "choice", text: "x", options: ["a"], answer: 0 }, { kind: "choice", text: "x", options: ["a", "b"], answer: 3 }, { kind: "choice", text: "x", options: ["a", "A"], answer: 0 }, { kind: "evil", text: "x" }]) assert.equal((await req("/packs", t, "POST", { title: "x", questions: [q] })).status, 400);
  const o = await token(); assert.equal((await req(`/packs/${id}`, o)).status, 404); assert.equal((await req(`/packs/${id}`, o, "PUT", good)).status, 404); assert.equal((await (await req(`/packs/${id}`, o, "DELETE")).json()).ok, false);
  assert.equal((await req("/host/register", t, "POST", { login: "Мугалим1", password: "sekret-123" })).status, 200); assert.equal((await req("/host/login", null, "POST", { login: "мугалим1", password: "wrong-pass" })).status, 401);
  const n = (await (await req("/host/login", null, "POST", { login: "мугалим1", password: "sekret-123" })).json()).token; assert.equal((await (await req("/packs", n)).json()).length, 1);
});
