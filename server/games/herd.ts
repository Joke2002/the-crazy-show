import { HERD } from "../content/herd.ts";
import type { GameResult } from "../engine/types.ts";
import { BaseGame, clamp, isNum, isObj, shuffle } from "../engine/base.ts";

/** GAME 16. No right answers: guess what most of the room will choose. */
export class HerdGame extends BaseGame {
  private qs: { q: string; o: string[] }[] = []; private i = 0; private stage: "ask" | "reveal" = "ask"; private from = 0; private until = 0; private ans = new Map<string, number>(); private sum = new Map<string, number>(); private hit = new Map<string, number>(); private counts = [0, 0, 0, 0]; private lonely: string | null = null;
  protected setup() { const t = this.ctx.t, n = this.ctx.settings.pace === "fast" ? 5 : this.ctx.settings.pace === "long" ? 8 : 6; this.qs = shuffle(HERD).slice(0, n).map((h) => ({ q: t(h.q), o: shuffle(h.o).map(t) })); for (const p of this.players) { this.sum.set(p.id, 0); this.hit.set(p.id, 0); } }
  start() { this.begin(); }
  private begin() { this.stage = "ask"; this.ans.clear(); this.from = this.ctx.now(); this.until = this.from + 900 + this.ms(9); this.ctx.cue("level"); this.ctx.pushAll(); }
  handlePlayerAction(id: string, a: unknown) { if (this.stage !== "ask" || !this.byId.has(id) || this.ans.has(id) || !isObj(a) || !isNum(a.o) || ![0, 1, 2, 3].includes(a.o)) return; this.ans.set(id, a.o); this.ctx.pushPlayer(id); this.ctx.pushHost(); }
  update() {
    const now = this.ctx.now(), on = this.online();
    if (now < this.until && !(this.stage === "ask" && on.length && on.every((p) => this.ans.has(p.id)))) return;
    if (this.stage === "ask") {
      this.counts = [0, 0, 0, 0]; for (const a of this.ans.values()) this.counts[a]++; const top = Math.max(1, ...this.counts); this.lonely = null;
      for (const p of this.players) {
        const a = this.ans.get(p.id); if (a === undefined) continue; const share = this.counts[a] / top, best = this.counts[a] === top;
        this.sum.set(p.id, this.sum.get(p.id)! + (best ? 1 : share * 0.6)); if (best) this.hit.set(p.id, this.hit.get(p.id)! + 1); else if (this.counts[a] === 1 && this.players.length > 4) { this.lonely = this.byId.get(p.id)!.nick; this.ctx.stat(p.id, "funny"); }
        this.ctx.buzz(p.id, best ? "good" : "bad");
      }
      this.stage = "reveal"; this.until = now + 4200; this.ctx.cue("good"); this.ctx.pushAll();
    } else if (++this.i >= this.qs.length) { this.i = this.qs.length - 1; this.ctx.finish(); } else this.begin();
  }
  calculateResults(): GameResult[] { return this.players.map((p) => ({ id: p.id, played: true, perf: clamp(this.sum.get(p.id)! / this.qs.length, 0, 1), label: { ky: `Топ менен ${this.hit.get(p.id)}/${this.qs.length} жолу бир ойдо болдуң`, en: `In tune with the room ${this.hit.get(p.id)}/${this.qs.length} times` } })); }
  private common() { const q = this.qs[this.i]; return { i: this.i + 1, n: this.qs.length, stage: this.stage, q: q.q, opts: q.o, from: this.from, until: this.until }; }
  hostView() { return { ...this.common(), done: this.ans.size, total: this.players.length, counts: this.stage === "reveal" ? this.counts : null, lonely: this.stage === "reveal" ? this.lonely : null }; }
  playerView(id: string) { if (!this.byId.has(id)) return null; const my = this.ans.get(id) ?? null; return { ...this.common(), my, share: this.stage === "reveal" && my !== null ? Math.round((this.counts[my] / Math.max(1, this.ans.size)) * 100) : null, best: this.stage === "reveal" && my !== null && this.counts[my] === Math.max(...this.counts) }; }
}
