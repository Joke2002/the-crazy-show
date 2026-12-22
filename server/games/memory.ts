import { ICON_IDS } from "../../shared/icons.ts";
import type { GameResult } from "../engine/types.ts";
import { BaseGame, clamp, isNum, isObj, shuffle } from "../engine/base.ts";

type Mode = "row" | "fakes" | "flash" | "wheel" | "reverse";
const MODES: Mode[] = ["row", "fakes", "flash", "wheel", "reverse"];

/** GAME 4. Five levels, each with its own distraction. Everyone plays every level. */
export class MemoryGame extends BaseGame {
  private level = 0; private stage: "show" | "input" | "reveal" = "show"; private until = 0; private from = 0;
  private items: { i: string; f: boolean }[] = []; private seq: string[] = []; private palette: string[] = [];
  private ans = new Map<string, string[]>(); private doneAt = new Map<string, number>(); private score = new Map<string, number>(); private clean = new Map<string, number>();

  protected setup() { for (const p of this.players) { this.score.set(p.id, 0); this.clean.set(p.id, 0); } }
  start() { this.begin(); }
  private begin() {
    const mode = MODES[this.level], len = clamp(2 + this.level + this.ctx.difficulty - (mode === "reverse" ? 1 : 0), 3, 7);
    this.palette = shuffle(ICON_IDS).slice(0, 8);
    this.seq = Array.from({ length: len }, () => this.palette[Math.floor(Math.random() * 8)]);
    this.items = this.seq.map((i) => ({ i, f: false }));
    if (mode === "fakes") for (let k = 0; k < 2; k++) this.items.splice(Math.floor(Math.random() * (this.items.length + 1)), 0, { i: this.palette[Math.floor(Math.random() * 8)], f: true });
    if (mode === "reverse") this.seq = [...this.seq].reverse();
    this.ans = new Map(this.players.map((p) => [p.id, []])); this.doneAt.clear();
    this.stage = "show"; this.from = this.ctx.now();
    this.until = this.from + 1400 + this.ms(mode === "flash" ? len * 0.95 : 1.4 + len * 0.62);
    this.ctx.cue("level", { n: this.level + 1 }); this.ctx.pushAll();
  }
  handlePlayerAction(id: string, a: unknown) {
    if (this.stage !== "input" || !isObj(a) || this.doneAt.has(id)) return;
    const mine = this.ans.get(id); if (!mine) return;
    if (a.b === 1) mine.pop();
    else if (isNum(a.i) && Number.isInteger(a.i) && a.i >= 0 && a.i < 8) {
      mine.push(this.palette[a.i]);
      if (mine.length >= this.seq.length) { this.doneAt.set(id, this.ctx.now()); this.ctx.pushHost(); }
    } else return;
    this.ctx.pushPlayer(id);
  }
  update() {
    const now = this.ctx.now();
    const all = this.stage === "input" && this.online().length > 0 && this.online().every((p) => this.doneAt.has(p.id));
    if (now < this.until && !all) return;
    if (this.stage === "show") { this.stage = "input"; this.from = now; this.until = now + this.ms(5 + this.seq.length * 1.5); this.ctx.cue("go"); this.ctx.pushAll(); }
    else if (this.stage === "input") {
      let right = 0; const total = this.until - this.from; const solo: string[] = [];
      for (const p of this.players) {
        const mine = this.ans.get(p.id)!; let k = 0;
        while (k < this.seq.length && mine[k] === this.seq[k]) k++;
        const full = k === this.seq.length;
        if (full) { right++; solo.push(p.id); this.clean.set(p.id, this.clean.get(p.id)! + 1); }
        this.ctx.stat(p.id, full ? "correct" : "wrong");
        const speed = full ? clamp(1 - (this.doneAt.get(p.id)! - this.from) / total, 0, 1) : 0;
        this.score.set(p.id, this.score.get(p.id)! + (k / this.seq.length) * 0.75 + 0.25 * speed);
        if (mine.length) this.ctx.buzz(p.id, full ? "good" : "bad");
      }
      if (right === 1 && this.players.length > 4) this.ctx.highlight("soloWin", solo, 5);
      if (right === 0 && this.players.length > 4) this.ctx.highlight("nobody", [], 3);
      this.stage = "reveal"; this.until = now + 2900; this.ctx.cue(right ? "good" : "bad"); this.ctx.pushAll();
    } else if (++this.level >= MODES.length) { this.level = MODES.length - 1; this.ctx.finish(); }
    else this.begin();
  }
  calculateResults(): GameResult[] {
    return this.players.map((p) => {
      const c = this.clean.get(p.id)!;
      if (c === MODES.length) { this.ctx.stat(p.id, "best"); this.ctx.highlight("perfect", [p.id], 5); }
      return { id: p.id, played: true, perf: this.score.get(p.id)! / MODES.length, label: { ky: `Толук эстегениң: ${c}/${MODES.length}`, en: `Perfect rows: ${c}/${MODES.length}` } };
    });
  }
  private common() {
    return { level: this.level + 1, levels: MODES.length, mode: MODES[this.level], stage: this.stage, from: this.from, until: this.until, len: this.seq.length,
      items: this.stage === "show" ? this.items : null, seq: this.stage === "reveal" ? this.seq : null };
  }
  hostView() { return { ...this.common(), done: this.doneAt.size, n: this.players.length }; }
  playerView(id: string) {
    if (!this.byId.has(id)) return null;
    return { ...this.common(), palette: this.stage === "input" ? this.palette : null, mine: this.ans.get(id) ?? [], done: this.doneAt.has(id) };
  }
}
