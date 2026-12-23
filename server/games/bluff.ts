import { BLUFFS } from "../content/bluffs.ts";
import type { GameResult } from "../engine/types.ts";
import { BaseGame, clamp, isNum, isObj, shuffle } from "../engine/base.ts";
interface R { s: string[]; ans: number; why: string; lie: boolean }

/** GAME 15. Three statements, one odd one out, and you decide how much you dare to stake. */
export class BluffGame extends BaseGame {
  private rs: R[] = []; private i = 0; private stage: "ask" | "reveal" = "ask"; private from = 0; private until = 0; private ans = new Map<string, { o: number; b: number }>(); private sum = new Map<string, number>(); private ok = new Map<string, number>();
  protected setup() {
    const t = this.ctx.t, n = this.ctx.settings.pace === "fast" ? 4 : this.ctx.settings.pace === "long" ? 7 : 5;
    this.rs = shuffle(BLUFFS).slice(0, n).map((b) => { const o = shuffle([0, 1, 2]), s = [b.odd, ...b.two].map(t); return { s: o.map((k) => s[k]), ans: o.indexOf(0), why: t(b.why), lie: b.lie }; });
    for (const p of this.players) { this.sum.set(p.id, 0); this.ok.set(p.id, 0); }
  }
  start() { this.begin(); }
  private begin() { this.stage = "ask"; this.ans.clear(); this.from = this.ctx.now(); this.until = this.from + 1500 + this.ms(15); this.ctx.cue("level"); this.ctx.pushAll(); }
  handlePlayerAction(id: string, a: unknown) {
    if (this.stage !== "ask" || !this.byId.has(id) || this.ans.has(id) || !isObj(a) || !isNum(a.o) || !isNum(a.b) || ![0, 1, 2].includes(a.o) || ![1, 2, 3].includes(a.b)) return;
    this.ans.set(id, { o: a.o, b: a.b }); this.ctx.pushPlayer(id); this.ctx.pushHost();
  }
  update() {
    const now = this.ctx.now(), on = this.online();
    if (now < this.until && !(this.stage === "ask" && on.length && on.every((p) => this.ans.has(p.id)))) return;
    if (this.stage === "ask") {
      const r = this.rs[this.i]; let n = 0; const right: string[] = [];
      for (const p of this.players) { const a = this.ans.get(p.id), good = a?.o === r.ans; if (a) this.sum.set(p.id, this.sum.get(p.id)! + (good ? a.b : this.ctx.mods.sudden ? -a.b : -a.b * 0.5)); if (good) { n++; right.push(p.id); this.ok.set(p.id, this.ok.get(p.id)! + 1); } this.ctx.stat(p.id, good ? "correct" : "wrong"); if (a) this.ctx.buzz(p.id, good ? "good" : "bad"); }
      if (this.players.length > 4) { if (!n) this.ctx.highlight("nobody", [], 4); if (n === 1) this.ctx.highlight("soloWin", right, 5); }
      this.stage = "reveal"; this.until = now + 5200; this.ctx.cue(n ? "good" : "bad"); this.ctx.pushAll();
    } else if (++this.i >= this.rs.length) { this.i = this.rs.length - 1; this.ctx.finish(); } else this.begin();
  }
  calculateResults(): GameResult[] { return this.players.map((p) => ({ id: p.id, played: true, perf: clamp(this.sum.get(p.id)! / (this.rs.length * 3), 0, 1), label: { ky: `Кармаган калпың: ${this.ok.get(p.id)}/${this.rs.length}`, en: `Bluffs caught: ${this.ok.get(p.id)}/${this.rs.length}` } })); }
  private common() { const r = this.rs[this.i], rev = this.stage === "reveal"; return { i: this.i + 1, n: this.rs.length, stage: this.stage, s: r.s, lie: r.lie, from: this.from, until: this.until, ans: rev ? r.ans : null, why: rev ? r.why : null }; }
  hostView() { const c = [0, 0, 0], b = [0, 0, 0]; for (const a of this.ans.values()) { c[a.o]++; b[a.o] += a.b; } return { ...this.common(), done: this.ans.size, total: this.players.length, counts: this.stage === "reveal" ? c : null, bets: this.stage === "reveal" ? b : null }; }
  playerView(id: string) { return this.byId.has(id) ? { ...this.common(), my: this.ans.get(id) ?? null } : null; }
}
