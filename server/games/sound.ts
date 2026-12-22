import type { LText } from "../../shared/types.ts";
import { SOUNDS, SOUND_IDS } from "../../shared/sounds.ts";
import type { GameResult } from "../engine/types.ts";
import { BaseGame, clamp, isNum, isObj, pick, shuffle } from "../engine/base.ts";

type Mode = "plain" | "warp" | "mix" | "second";
interface Q { mode: Mode; play: string[]; rate: number; opts: string[]; ans: number }
const TWIST: Record<Mode, LText> = {
  plain: { ky: "Бул эмненин үнү?", en: "What is this sound?" },
  warp: { ky: "Үн бузулган! Эмне эле?", en: "The sound is warped! What was it?" },
  mix: { ky: "Эки үн аралашты. Кайсынысы бар?", en: "Two sounds mixed. Which one is in there?" },
  second: { ky: "ЭКИНЧИ үн кайсы?", en: "Which sound came SECOND?" },
};

/** GAME 7. The big screen plays, phones answer. Phones only receive option names. */
export class SoundGame extends BaseGame {
  private qs: Q[] = []; private i = 0; private stage: "play" | "reveal" = "play"; private from = 0; private until = 0; private replay = 0;
  private ans = new Map<string, { o: number; at: number }>(); private sum = new Map<string, number>(); private ok = new Map<string, number>(); private clue = new Set<string>();

  protected setup() {
    const modes: Mode[] = ["plain", "plain", "warp", "plain", "mix", "second", "mix", "second"];
    const n = this.ctx.settings.pace === "fast" ? 5 : this.ctx.settings.pace === "long" ? 8 : 7;
    const bag = shuffle(SOUND_IDS);
    this.qs = modes.slice(0, n).map((mode) => {
      const a = bag.shift()!, b = bag.shift()!;
      const near = SOUND_IDS.filter((s) => SOUNDS[s].g === SOUNDS[a].g && s !== a && s !== b);
      const rest = shuffle(SOUND_IDS.filter((s) => s !== a && s !== b && !near.includes(s)));
      const wrong = [...shuffle(near).slice(0, this.ctx.difficulty), ...rest];
      const opts = shuffle(mode === "second" ? [a, b, ...wrong.slice(0, 2)] : [a, ...wrong.slice(0, 3)]);
      return { mode, play: mode === "plain" || mode === "warp" ? [a] : mode === "mix" ? [a, b] : [b, a], rate: mode === "warp" ? pick([0.6, 1.7]) : 1, opts, ans: opts.indexOf(a) };
    });
    for (const p of this.players) { this.sum.set(p.id, 0); this.ok.set(p.id, 0); }
  }
  start() { this.begin(); }
  private begin() { this.stage = "play"; this.ans.clear(); this.from = this.ctx.now(); this.until = this.from + this.ms(this.qs[this.i].play.length > 1 ? 10 : 8.5); this.replay++; this.ctx.pushAll(); }
  handlePlayerAction(id: string, a: unknown) {
    if (!isObj(a) || !this.byId.has(id)) return;
    if (a.c === 1) { this.clue.add(id); this.ctx.pushPlayer(id); return; }
    if (this.stage !== "play" || this.ans.has(id) || !isNum(a.o) || !Number.isInteger(a.o) || a.o < 0 || a.o > 3) return;
    this.ans.set(id, { o: a.o, at: this.ctx.now() }); this.ctx.pushPlayer(id); this.ctx.pushHost();
  }
  update() {
    const now = this.ctx.now(), on = this.online();
    if (now < this.until && !(this.stage === "play" && on.length && now - this.from > 2500 && on.every((p) => this.ans.has(p.id)))) return;
    if (this.stage === "play") {
      const q = this.qs[this.i], span = this.until - this.from, right: string[] = [];
      for (const p of this.players) {
        const m = this.ans.get(p.id), good = m?.o === q.ans;
        if (good) { right.push(p.id); this.ok.set(p.id, this.ok.get(p.id)! + 1); this.sum.set(p.id, this.sum.get(p.id)! + 0.55 + 0.45 * clamp(1 - (m!.at - this.from) / span, 0, 1)); }
        this.ctx.stat(p.id, good ? "correct" : "wrong"); if (p.online) this.ctx.buzz(p.id, good ? "good" : "bad");
      }
      if (this.players.length > 4) { if (!right.length) this.ctx.highlight("nobody", [], 3); if (right.length === 1) this.ctx.highlight("soloWin", right, 5); }
      this.stage = "reveal"; this.until = now + 3000; this.ctx.cue(right.length ? "good" : "bad"); this.ctx.pushAll();
    } else if (++this.i >= this.qs.length) { this.i = this.qs.length - 1; this.ctx.finish(); }
    else this.begin();
  }
  calculateResults(): GameResult[] {
    return this.players.map((p) => {
      const k = this.ok.get(p.id)!;
      if (k === this.qs.length) { this.ctx.stat(p.id, "best"); this.ctx.highlight("perfect", [p.id], 5); }
      return { id: p.id, played: true, perf: this.sum.get(p.id)! / this.qs.length, label: { ky: `Тапкан үнүң: ${k}/${this.qs.length}`, en: `Sounds found: ${k}/${this.qs.length}` } };
    });
  }
  private common() {
    const q = this.qs[this.i], t = this.ctx.t;
    return { i: this.i + 1, n: this.qs.length, stage: this.stage, mode: q.mode, twist: t(TWIST[q.mode]), from: this.from, until: this.until, opts: q.opts.map((o) => t(SOUNDS[o].n)), ans: this.stage === "reveal" ? q.ans : null };
  }
  hostView() {
    const q = this.qs[this.i], c = [0, 0, 0, 0]; for (const a of this.ans.values()) c[a.o]++;
    return { ...this.common(), play: q.play, rate: q.rate, key: this.replay, done: this.ans.size, total: this.players.length, counts: this.stage === "reveal" ? c : null };
  }
  playerView(id: string) {
    if (!this.byId.has(id)) return null;
    const q = this.qs[this.i];
    return { ...this.common(), my: this.ans.get(id)?.o ?? null, clue: this.clue.has(id) ? (q.mode === "second" ? q.play : [q.opts[q.ans]]).map((s, k) => `${q.mode === "second" ? `${k + 1}. ` : ""}${this.ctx.t(SOUNDS[s].clue)}`) : null };
  }
}
