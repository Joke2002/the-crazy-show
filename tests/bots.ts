/** Simulated phones. They only see what a real phone receives, so they also prove the views are sufficient to play. */
import type { GameId } from "../shared/types.ts";
import { swingX } from "../shared/tower.ts";
import { LAP, obLat } from "../shared/race.ts";
const R = Math.random, ri = (n: number) => Math.floor(R() * n);
/* eslint-disable @typescript-eslint/no-explicit-any */
export interface BotMem { [k: string]: any }
/** Called ~5x per second. `skill` 0..1. */
export function think(game: GameId, v: any, f: any, m: BotMem, now: number, skill: number): any {
  if (!v) return null;
  switch (game) {
    case "lava": {
      // m.tiles / m.me are filled by the test harness from the big-screen frame: a player looks at the screen too
      if (m.tiles && m.me) {
        const [x, y] = m.me; let best: number[] | null = null, bd = 1e9;
        for (const t of m.tiles) { const d = Math.hypot(t[0] - x, t[1] - y); if (t[2] === 0 && d < bd) { bd = d; best = t; } }
        const on = m.tiles.find((t: number[]) => t[2] !== 2 && Math.abs(t[0] - x) < 85 && Math.abs(t[1] - y) < 72);
        if (best && (!on || on[2] === 1) && R() < 0.35 + skill * 0.6) { const dx = best[0] - x, dy = best[1] - y; return { m: [Math.round((dx / (bd || 1)) * 100), Math.round((dy / (bd || 1)) * 100)], j: bd > 60 ? 1 : undefined }; }
        return { m: [0, 0] };
      }
    }
    // falls through to random flailing
    case "wobble": case "paint": {
      const a = R() * 6.28; if (R() < 0.45) return { m: [Math.round(Math.cos(a) * 100), Math.round(Math.sin(a) * 100)] };
      return R() < 0.3 ? { j: 1 } : null;
    }
    case "race": {
      if (!f || v.done) return null;
      const t = (now - v.t0) / 1000, seg = f[0] % LAP;
      const o = v.obs.find((x: any) => x.s > seg - 5 && x.s - seg < 90);
      if (o && R() < 0.4 + skill * 0.6) {
        if ((o.k === "hurdle" || o.k === "gap") && o.s - seg < 60) return { j: 1 };
        if (o.k === "rock" || o.k === "hammer") { const l = obLat(o, t + 0.3); return o.s - seg < 50 && Math.abs(l - f[1]) < 70 ? { j: 1 } : { d: l > f[1] ? -1 : 1 }; }
      }
      return R() < 0.1 ? { b: 1 } : { d: f[1] > 60 ? -1 : f[1] < -60 ? 1 : 0 };
    }
    case "reflex": {
      if (v.stage !== "signal" || v.my) return null;
      const s = v.s, r = v.rule;
      const hit = r.kind === "color" ? s.c === r.c : r.kind === "symbol" ? s.i === r.i : r.kind === "not" ? s.c !== r.c : r.kind === "pair" ? s.i === s.i2 : r.kind === "number" ? s.n > +(/\d+/.exec(r.text)![0]) : new RegExp(`«?“?${s.w}`, "i").test(r.text);
      return hit ? (R() < 0.3 + skill * 0.6 ? { t: 1 } : null) : R() < 0.03 ? { t: 1 } : null;
    }
    case "memory": {
      if (v.stage === "show") { const real = v.items.filter((x: any) => !x.f).map((x: any) => x.i); m.seq = v.mode === "reverse" ? real.reverse() : real; return null; }
      if (v.stage !== "input" || v.done || !m.seq) return null;
      const want = m.seq[v.mine.length], i = R() < 0.6 + skill * 0.4 ? v.palette.indexOf(want) : ri(8);
      return { i };
    }
    case "dontpress": {
      if (v.stage !== "live") { m.held = 0; return null; }
      const t = (now - v.from) / 1000;
      switch (v.kind) {
        case "never": return R() < 0.01 ? { h: 1 } : null;
        case "at": return !v.my && t > v.x - 0.2 + R() ? { h: 1 } : null;
        case "blue": return !v.my && v.col === "blue" ? { h: 1 } : null;
        case "minority": case "truth": if (m.dec !== v.i) { m.dec = v.i; m.go = R() < 0.4; } return m.go && !v.my ? { h: 1 } : null;
        case "after": return !v.my && (v.someone || R() < 0.004) ? { h: 1 } : null;
        case "count": return v.my < v.x ? { h: 1 } : null;
        case "balloon": if (!v.my) return { h: 1 }; m.rel ??= 0; if (m.bi !== v.i) { m.bi = v.i; m.rel = 2 + R() * 7; } return !v.off && t > m.rel ? { h: 0 } : null;
        case "last": return !v.my && t > 5 + R() * 3 ? { h: 1 } : null;
      }
      return null;
    }
    case "freeze": { if (v.done) return null; const run = v.st === "go"; if (run !== !!m.h && R() < 0.35 + skill * 0.6) { m.h = run; return { h: run ? 1 : 0 }; } return null; }
    case "tug": return v.st === "pull" ? (R() < 0.4 + skill * 0.6 ? { t: 1 } : null) : v.st === "hold" && R() < 0.06 * (1 - skill) ? { t: 1 } : null;
    case "tower": { if (now < v.lock || now - v.t0 < 250) return null; const x = Math.abs(swingX(v, now)); return x < 12 + (1 - skill) * 40 || R() < 0.01 ? { t: 1 } : null; }
    case "bluff": return v.stage === "ask" && !v.my && R() < 0.08 ? { o: ri(3), b: 1 + ri(3) } : null;
    case "herd": return v.stage === "ask" && v.my === null && R() < 0.12 ? { o: R() < skill ? 0 : ri(4) } : null;
    case "sound": return v.stage === "play" && v.my === null && R() < 0.12 ? { o: ri(4) } : R() < 0.002 ? { c: 1 } : null;
    case "quiz": {
      if (v.stage !== "ask" || v.my !== null || R() > 0.12) return null;
      if (v.kind === "number") return { v: v.min + ri(v.max - v.min + 1) };
      if (v.kind === "hidden") { const g: string[] = v.grid; const i = g.findIndex((x) => g.filter((y) => y === x).length === 1); return { v: i }; }
      return { v: ri(v.opts.length) };
    }
    case "draw": {
      if (v.role === "draw") {
        if (v.stage === "pick") return R() < 0.2 ? { pick: ri(3) } : null;
        if (v.stage !== "draw") return null;
        const p = Array.from({ length: 24 }, () => ri(1001));
        return m.pen !== v.i || R() < 0.1 ? ((m.pen = v.i), { o: "s", c: ri(8), w: 8, p }) : { o: "p", p };
      }
      if (v.role === "vote") return v.laugh === null ? { v: ri(v.gallery.length), k: "laugh" } : v.art === null ? { v: ri(v.gallery.length), k: "art" } : null;
      return v.stage === "draw" && !v.ok && R() < 0.04 ? { g: R() < 0.4 && m.cheat ? m.cheat : ["мышык", "үй", "кактус", "ит", "ракета", "пицца"][ri(6)] } : null;
    }
    case "whoami": {
      if (v.stage === "solo") return v.me || R() > 0.15 ? null : v.asked.length < 4 ? { q: ri(12) } : { g: ri(12) };
      if (v.role === "seat" && v.stage === "ask") return R() < 0.2 ? (v.log.length < 4 ? { q: ri(12) } : { g: ri(v.cands.length) }) : null;
      return v.role === "crowd" && v.stage === "vote" && v.my === null && R() < 0.4 ? { y: R() < 0.5 } : null;
    }
  }
}
