import type { GameResult } from "../engine/types.ts";
import { BaseGame, clamp, rnd, shuffle } from "../engine/base.ts";
import { Inputs, reversedNow } from "./inputs.ts";

export const PC = 32, PR = 17, CELL = 50, PH = PR * CELL, PW = PC * CELL;
interface P { id: string; sq: number; x: number; y: number; cd: number; own: number; slow: number }

/** GAME 12. Run to paint. Four squads fight for the floor; every tile you paint counts for you and for the squad. */
export class PaintGame extends BaseGame {
  private T = 0; private total = 50; private until = 0; private grid = new Int8Array(PC * PR).fill(-1); private ps: P[] = []; private idx = new Map<string, P>(); private inputs = new Inputs(); private squads = 4; private delta: number[] = []; private drops: { x: number; y: number; id: number }[] = []; private nextDrop = 5; private n = 1; private tick = 0;
  protected setup() {
    this.total = 50 * this.ctx.mods.time;
    const teams = this.ctx.settings.mode === "teams";
    this.squads = teams ? this.ctx.settings.teamCount : clamp(this.players.length, 2, 4);
    const mix = shuffle(this.players);
    this.ps = mix.map((p, i) => {
      const sq = teams ? p.team % this.squads : i % this.squads, cx = sq % 2 ? 0.8 : 0.2, cy = sq < 2 ? 0.25 : 0.75;
      return { id: p.id, sq, x: PW * cx + rnd(-110, 110), y: PH * cy + rnd(-90, 90), cd: 0, own: 0, slow: 0 };
    });
    this.idx = new Map(this.ps.map((p) => [p.id, p]));
  }
  start() { this.until = this.ctx.now() + this.total * 1000; this.ctx.pushAll(); }
  handlePlayerAction(id: string, a: unknown) { if (this.inputs.apply(id, a, this.ctx.now()) === "ping") this.ctx.cue("ping", { id }); }
  private put(c: number, r: number, p: P) {
    if (c < 0 || r < 0 || c >= PC || r >= PR) return; const i = r * PC + c, old = this.grid[i]; if (old === p.sq) return;
    this.grid[i] = p.sq; p.own++; this.delta.push(i, p.sq); if (old >= 0) this.ctx.stat(p.id, "chaos", 0.02);
  }
  private splash(x: number, y: number, rad: number, p: P) { const c = Math.floor(x / CELL), r = Math.floor(y / CELL), k = Math.ceil(rad); for (let a = -k; a <= k; a++) for (let b = -k; b <= k; b++) if (a * a + b * b <= rad * rad + 0.3) this.put(c + a, r + b, p); }
  update(dtRaw: number) {
    const dt = Math.min(dtRaw, 0.1), sp = this.ctx.mods.speed; this.T += dt; this.tick++; const rev = reversedNow(this.ctx.mods.reverse, this.T, this.total);
    this.nextDrop -= dt; if (this.nextDrop <= 0 && this.drops.length < 4) { this.nextDrop = 5; this.drops.push({ x: rnd(120, PW - 120), y: rnd(100, PH - 100), id: this.n++ }); this.ctx.cue("item"); }
    for (const p of this.ps) {
      const m = this.inputs.move(p.id, rev), cell = this.grid[clamp(Math.floor(p.y / CELL), 0, PR - 1) * PC + clamp(Math.floor(p.x / CELL), 0, PC - 1)];
      const v = 270 * sp * (cell >= 0 && cell !== p.sq ? 0.72 : 1); // rival paint is sticky
      p.x = clamp(p.x + m.x * v * dt, 14, PW - 14); p.y = clamp(p.y + m.y * v * dt, 14, PH - 14); if (p.cd > 0) p.cd -= dt;
      if (m.x || m.y) this.splash(p.x, p.y, 0, p);
      if (this.inputs.take(p.id) && p.cd <= 0) { p.cd = 4; this.splash(p.x, p.y, 1.5, p); this.ctx.cue("splat", { x: Math.round(p.x), y: Math.round(p.y), k: String(p.sq) }); this.ctx.pushPlayer(p.id); }
      const d = this.drops.findIndex((q) => Math.hypot(q.x - p.x, q.y - p.y) < 46);
      if (d >= 0) { const q = this.drops.splice(d, 1)[0]; this.splash(q.x, q.y, 3.1, p); this.ctx.buzz(p.id, "good"); this.ctx.cue("splat", { x: q.x, y: q.y, k: String(p.sq), big: 1 }); }
    }
    if (this.delta.length) { this.ctx.stream({ d: this.delta }); this.delta = []; }
    this.ctx.frame({ p: this.ps.flatMap((p) => [Math.round(p.x), Math.round(p.y)]), i: this.drops.flatMap((q) => [Math.round(q.x), Math.round(q.y)]) });
    if (this.T >= this.total) this.ctx.finish();
  }
  private shares() { const c = Array(this.squads).fill(0) as number[]; for (const g of this.grid) if (g >= 0) c[g]++; return c; }
  calculateResults(): GameResult[] {
    const c = this.shares(), top = Math.max(1, ...c), own = Math.max(1, ...this.ps.map((p) => p.own));
    return this.ps.map((p) => ({ id: p.id, played: this.inputs.used.has(p.id), survived: c[p.sq] === top, perf: 0.5 * (c[p.sq] / top) ** 1.5 + 0.5 * (p.own / own), bonus: c[p.sq] === top ? 80 : 0, label: { ky: `Сен ${p.own} чарчы боёдуң, тобуң ${Math.round((c[p.sq] / this.grid.length) * 100)}% алды`, en: `You painted ${p.own} tiles, your squad holds ${Math.round((c[p.sq] / this.grid.length) * 100)}%` } }));
  }
  hostView() { return { until: this.until, squads: this.squads, grid: [...this.grid], order: this.ps.map((q) => { const p = this.byId.get(q.id)!; return { id: p.id, nick: p.nick, avatar: p.avatar, color: p.color, sq: q.sq }; }) }; }
  playerView(id: string) { const p = this.idx.get(id); return p && { until: this.until, st: 0, sq: p.sq, button: "splash", cd: p.cd > 0 ? Math.round(this.ctx.now() + p.cd * 1000) : 0 }; }
}
