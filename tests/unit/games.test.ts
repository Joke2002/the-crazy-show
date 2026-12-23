import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_SETTINGS, GAMES, GAME_IDS } from "../../shared/games.ts";
import type { EventId, GameId, Settings } from "../../shared/types.ts";
import { EDU } from "../../server/content/edu.ts";
import { IDENTITIES } from "../../server/content/identities.ts";
import { modifiersFor, planGames, drawEvent } from "../../server/engine/events.ts";
import { scoreRound } from "../../server/engine/scoring.ts";
import { judgeGuess, isRude } from "../../server/engine/textmatch.ts";
import type { GameContext, GameResult } from "../../server/engine/types.ts";
import { REGISTRY } from "../../server/games/registry.ts";
import { think, type BotMem } from "../bots.ts";

/** Plays one full round on a virtual clock. */
function run(id: GameId, o: { players: number; settings?: Partial<Settings>; event?: EventId; edu?: boolean; silent?: boolean }) {
  const settings = { ...DEFAULT_SETTINGS, ...o.settings } as Settings;
  let frame: { p: number[]; t: number[] } | null = null; let now = 1_000_000, done = false, frames = 0; const buzz = new Map<string, number>();
  const hostDirty = { v: false }, dirty = new Set<string>(); const views = new Map<string, unknown>(), tells = new Map<string, unknown>(), mem = new Map<string, BotMem>();
  const parts = Array.from({ length: o.players }, (_, i) => ({ id: `p${i}`, nick: `Бот${i}`, avatar: i % 16, color: i % 12, team: i % 2, online: true }));
  const mod = REGISTRY[id].create();
  const pushP = (pid: string) => { const v = mod.playerView(pid); JSON.stringify(v); views.set(pid, v); };
  const ctx: GameContext = {
    settings, difficulty: settings.difficulty, mods: modifiersFor(settings, o.event ?? null), participants: parts, edu: o.edu ? Object.values(EDU).flat() : [],
    now: () => now, t: (x) => x[settings.lang], pushHost: () => { hostDirty.v = true; }, pushPlayer: (p) => dirty.add(p), pushAll: () => { hostDirty.v = true; parts.forEach((p) => dirty.add(p.id)); },
    frame: (f) => { frames++; frame = f as typeof frame; }, tell: (p, d) => tells.set(p, d), stream: () => {}, cue: () => {}, buzz: (p) => buzz.set(p, 1), stat: (_p, _k, by = 1) => assert.ok(Number.isFinite(by)), highlight: (_t, ids) => ids.forEach((x) => assert.ok(x)), finish: () => { done = true; },
  };
  mod.initialize(ctx); mod.start(); let hostBytes = 0, t = 0;
  const cap = GAMES[id].seconds * 3 * 1000;
  while (!done && t < cap) {
    now += 50; t += 50; mod.update(0.05);
    if (hostDirty.v) { hostDirty.v = false; hostBytes = Math.max(hostBytes, JSON.stringify(mod.hostView()).length); }
    for (const p of dirty) pushP(p); dirty.clear();
    if (id === "draw") { const w = parts.map((p) => (views.get(p.id) as { role?: string; word?: string } | undefined)).find((v) => v?.role === "draw")?.word; for (const m of mem.values()) m.cheat = w; }
    if (!o.silent && t % 200 === 0) parts.forEach((p, i) => { let m = mem.get(p.id); if (!m) mem.set(p.id, (m = {})); if (id === "lava" && frame) { m.me = [frame.p[i * 4], frame.p[i * 4 + 1]]; m.tiles = Array.from({ length: frame.t.length / 4 }, (_, k) => frame!.t.slice(k * 4, k * 4 + 3)); } const a = think(id, views.get(p.id), tells.get(p.id), m, now, i / parts.length); if (a) mod.handlePlayerAction(p.id, a, { at: now, rtt: 40 }); });
  }
  mod.end(); const res = mod.calculateResults(); mod.cleanup();
  return { res, seconds: t / 1000, done, frames, hostBytes };
}

for (const id of GAME_IDS) {
  test(`${id}: 50 bots finish a round with valid results`, () => {
    const r = run(id, { players: 50, edu: true });
    assert.ok(r.done, "must end by itself"); assert.equal(r.res.length, 50); assert.ok(r.seconds < 135, `took ${r.seconds}s`);
    for (const x of r.res) { assert.ok(x.perf >= 0 && x.perf <= 1, `perf ${x.perf}`); assert.ok(x.label.ky && x.label.en); }
    assert.ok(new Set(r.res.map((x) => x.perf.toFixed(4))).size > 3, "results must separate players");
    console.log(`   ${id}: ${r.seconds.toFixed(0)}s, avg perf ${(r.res.reduce((s, x) => s + x.perf, 0) / 50).toFixed(2)}, host view ≤ ${(r.hostBytes / 1024).toFixed(1)} KB`);
  });
  test(`${id}: smallest room, every event, both languages`, () => {
    for (const event of [undefined, ...GAMES[id].events]) for (const lang of ["ky", "en"] as const) assert.ok(run(id, { players: REGISTRY[id].minPlayers, event, settings: { lang, difficulty: 3, pace: "fast" } }).done);
  });
  test(`${id}: garbage input is ignored`, () => {
    const mod = REGISTRY[id].create(); const parts = [0, 1, 2].map((i) => ({ id: `p${i}`, nick: "x", avatar: 0, color: 0, team: 0, online: true }));
    const noop = () => {}; mod.initialize({ settings: DEFAULT_SETTINGS, difficulty: 2, mods: modifiersFor(DEFAULT_SETTINGS, null), participants: parts, edu: [], now: () => 5000, t: (x) => x.ky, pushHost: noop, pushPlayer: noop, pushAll: noop, frame: noop, tell: noop, stream: noop, cue: noop, buzz: noop, stat: noop, highlight: noop, finish: noop });
    mod.start();
    for (const a of [null, 1, "x", [], {}, { m: ["a", 1] }, { m: [1e9, NaN] }, { v: 1e9 }, { o: -1 }, { i: 2.5 }, { q: "__proto__" }, { g: 99 }, { g: {} }, { pick: 7 }, { o: "s", p: [1, "2"] }, { v: 0.5, k: "laugh" }, { h: 5 }, { d: Infinity }, { t: 1 }, { o: 1, b: 9 }, { o: 0.5, b: 1 }]) for (const p of ["p0", "p1", "ghost"]) mod.handlePlayerAction(p, a, { at: 5000, rtt: 0 });
    for (let i = 0; i < 20; i++) mod.update(0.05);
    for (const x of mod.calculateResults()) assert.ok(Number.isFinite(x.perf));
  });
}
test("a phone that does nothing earns little", () => {
  for (const id of ["reflex", "memory", "sound", "quiz", "draw", "whoami", "race", "freeze", "tug", "tower", "bluff", "herd"] as GameId[]) { const r = run(id, { players: 5, silent: true }); assert.ok(Math.max(...r.res.map((x) => (x.played ? x.perf : 0))) <= 0.61, `${id} ${Math.max(...r.res.map((x) => x.perf))}`); }
});
test("phones never receive the answer early", () => {
  const settings = DEFAULT_SETTINGS; const parts = [0, 1].map((i) => ({ id: `p${i}`, nick: "x", avatar: 0, color: 0, team: 0, online: true })); const noop = () => {};
  const mk = (id: GameId) => { const m = REGISTRY[id].create(); m.initialize({ settings, difficulty: 2, mods: modifiersFor(settings, null), participants: parts, edu: [], now: () => 5000, t: (x) => x.ky, pushHost: noop, pushPlayer: noop, pushAll: noop, frame: noop, tell: noop, stream: noop, cue: noop, buzz: noop, stat: noop, highlight: noop, finish: noop }); m.start(); return m.playerView("p0") as Record<string, unknown>; };
  assert.equal(mk("quiz").ans, null); assert.equal(mk("sound").ans, null); assert.equal("play" in mk("sound"), false); assert.equal("icon" in mk("quiz"), false); assert.equal(mk("whoami").me, null); assert.equal(mk("bluff").ans, null); assert.equal(mk("bluff").why, null);
});

const res = (perf: number, i: number, extra: Partial<GameResult> = {}): GameResult => ({ id: `p${i}`, perf, played: true, label: { ky: "", en: "" }, ...extra });
const base = { event: null, luckyId: null, rule: "classic", round: 2, rounds: 8, bottomHalf: new Set<string>() } as const;
test("scoring: ordering, zero, doubles, caps", () => {
  const s = scoreRound([res(1, 0), res(0.5, 1), res(0, 2), res(NaN, 3), res(5, 4)], base);
  const p = Object.fromEntries(s.map((x) => [x.id, x.points + x.bonus]));
  assert.equal(p.p0, 1100); assert.equal(p.p4, 1100); assert.equal(p.p2, 0); assert.equal(p.p3, 0); assert.ok(p.p1 > 300 && p.p1 < 600);
  const d = scoreRound([res(1, 0), res(0.5, 1)], { ...base, event: "double" }); assert.equal(d[0].points, 2000);
  const l = scoreRound([res(1, 0), res(0.5, 1)], { ...base, event: "lucky", luckyId: "p1" }); assert.ok(l[1].luck > 0 && l[1].luck < 200);
  const c = scoreRound([res(1, 0), res(0.9, 1), res(0.2, 2)], { ...base, event: "comeback", bottomHalf: new Set(["p1"]) }); assert.equal(c[1].bonus, 200);
  assert.equal(scoreRound([res(1, 0, { bonus: 99999 }), res(0.1, 1)], base)[0].bonus, 300);
});
test("planner visits different games and respects manual order", () => {
  const p = planGames({ ...DEFAULT_SETTINGS, rounds: 10 }, GAME_IDS); assert.equal(new Set(p).size, 10);
  assert.deepEqual(planGames({ ...DEFAULT_SETTINGS, order: "manual", games: ["quiz", "lava"], rounds: 3 }, GAME_IDS), ["quiz", "lava", "quiz"]);
  for (let i = 0; i < 200; i++) { const e = drawEvent(DEFAULT_SETTINGS, "quiz", 1 + (i % 8), null); assert.ok(!e || GAMES.quiz.events.includes(e)); if (i % 8 === 0) assert.equal(e, null); }
});
test("guess matching tolerates typos and Kyrgyz letters", () => {
  assert.equal(judgeGuess("Уй ", ["үй", "house"]), "ok"); assert.equal(judgeGuess("комyз", ["комуз"]), "ok"); assert.equal(judgeGuess("велосипет", ["велосипед"]), "ok"); assert.equal(judgeGuess("робо", ["робот"]), "ok"); assert.equal(judgeGuess("ит", ["мышык"]), "no"); assert.equal(judgeGuess("", ["x"]), "no");
  assert.equal(isRude("Сука"), true); assert.equal(isRude("Айсулуу"), false);
});
test("identities are distinguishable by questions", () => { const k = IDENTITIES.map((x) => [...x.yes].sort().join()); const dup = k.filter((x, i) => k.indexOf(x) !== i); assert.deepEqual(dup, []); assert.ok(IDENTITIES.length >= 18); });
