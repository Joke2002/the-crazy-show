import type { ActionMeta, GameResult } from "../engine/types.ts";
import { swingX } from "../../shared/tower.ts";
import { BaseGame, clamp, isObj, rnd } from "../engine/base.ts";
interface P { id: string; blocks: { x: number; w: number }[]; w: number; t0: number; om: number; ph: number; h: number; best: number; lock: number; perfect: number; miss: number; used: boolean }

/** GAME 14. Everybody stacks a private tower; the big screen shows the skyline. Block positions are a function of time, so the server can verify each drop. */
export class TowerGame extends BaseGame {
  private ps: P[] = []; private idx = new Map<string, P>(); private until = 0; private lead = ""; private tick = 0;
  protected setup() { this.ps = this.players.map((p) => ({ id: p.id, blocks: [{ x: 0, w: 100 }], w: 100, t0: 0, om: 1, ph: 0, h: 0, best: 0, lock: 0, perfect: 0, miss: 0, used: false })); this.idx = new Map(this.ps.map((p) => [p.id, p])); }
  start() { const now = this.ctx.now(); this.until = now + this.ms(48); for (const p of this.ps) this.hang(p, now); this.ctx.pushAll(); }
  private hang(p: P, at: number) { p.t0 = at; p.om = (1.7 + Math.min(2.6, p.h * 0.1) + this.ctx.difficulty * 0.15) * this.ctx.mods.speed; p.ph = Math.random() < 0.5 ? rnd(1.1, 1.6) : rnd(-1.6, -1.1); }
  handlePlayerAction(id: string, a: unknown, meta: ActionMeta) {
    const p = this.idx.get(id); if (!p || !isObj(a) || a.t !== 1) return;
    const at = meta.at - meta.rtt / 2; if (at < p.lock || at - p.t0 < 160 || this.ctx.now() > this.until) return;
    p.used = true; const top = p.blocks[p.blocks.length - 1], x = top.x + swingX(p, at), off = x - top.x, over = p.w - Math.abs(off);
    if (over <= 4) {
      const lost = Math.min(p.h, this.ctx.mods.sudden ? 99 : 3); p.h -= lost; p.blocks.splice(Math.max(1, p.blocks.length - lost)); p.w = Math.max(55, p.blocks[p.blocks.length - 1].w); p.miss++; p.lock = this.ctx.now() + 1100; this.hang(p, p.lock);
      this.ctx.stat(id, "falls"); this.ctx.buzz(id, "bad"); this.ctx.cue("topple", { id });
    } else {
      const perfect = Math.abs(off) < 6; if (perfect) { p.perfect++; p.w = Math.min(100, p.w + 7); p.blocks.push({ x: top.x, w: p.w }); } else { p.w = over; p.blocks.push({ x: top.x + off / 2, w: over }); }
      p.h++; p.best = Math.max(p.best, p.h); this.ctx.buzz(id, perfect ? "good" : "go"); this.ctx.cue(perfect ? "perfect" : "thud", { id }); this.hang(p, this.ctx.now());
      if (p.perfect === 6) this.ctx.highlight("perfect", [id], 2);
    }
    if (p.blocks.length > 40) p.blocks.splice(1, 1);
    this.ctx.pushPlayer(id);
  }
  update() {
    if (this.tick++ % 3 === 0) this.ctx.frame({ p: this.ps.flatMap((p) => [p.h, Math.round(p.w)]) });
    if (this.ctx.now() >= this.until) this.ctx.finish();
  }
  calculateResults(): GameResult[] {
    const max = Math.max(4, ...this.ps.map((p) => p.h));
    return this.ps.map((p) => ({ id: p.id, played: p.used, perf: clamp(p.h / max, 0, 1), bonus: Math.min(100, p.perfect * 10), label: { ky: `Мунараң ${p.h} кабат, ${p.perfect} так коюу`, en: `${p.h} floors, ${p.perfect} perfect drops` } }));
  }
  hostView() { return { until: this.until, order: this.players.map((p) => ({ id: p.id, nick: p.nick, avatar: p.avatar, color: p.color })) }; }
  playerView(id: string) { const p = this.idx.get(id); return p && { until: this.until, h: p.h, w: p.w, t0: p.t0, om: p.om, ph: p.ph, lock: p.lock, blocks: p.blocks.slice(-9), base: p.blocks.length <= 9 }; }
}
