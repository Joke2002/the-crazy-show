import { ICON_IDS, iconName } from "../../shared/icons.ts";
import type { LText } from "../../shared/types.ts";
import { TRICKS } from "../content/tricks.ts";
import { CHOICE, NUMBERS, ODD, SEQ } from "../content/quiz.ts";
import type { GameResult } from "../engine/types.ts";
import { BaseGame, clamp, irnd, isNum, isObj, pick, shuffle } from "../engine/base.ts";

type Kind = "speed" | "wrong" | "number" | "odd" | "picture" | "seq" | "hidden" | "trick" | "flee";
interface Q { kind: Kind; q: string; code?: string; opts?: string[]; ans: number; sec: number; min?: number; max?: number; unit?: string; why?: string; icon?: string; grid?: string[] }
const TWIST: Record<Kind, LText> = {
  speed: { ky: "Тез жооп бер!", en: "Be quick!" },
  wrong: { ky: "КАТА жоопту танда! Туурасын бассаң — утулдуң", en: "Pick a WRONG answer! The right one loses" },
  number: { ky: "Эң жакын санды тап", en: "Get as close as you can" },
  odd: { ky: "Ашыкчасын тап", en: "Find the odd one out" },
  picture: { ky: "Чоң экранда эмне жашырылган?", en: "What is hidden on the big screen?" },
  seq: { ky: "Катарды улант", en: "Continue the pattern" },
  trick: { ky: "Тузак суроо! Эки жолу ойлон", en: "It's a trap! Think twice" },
  flee: { ky: "Жооптор качып жүрөт. Кармап бас!", en: "The answers are running away. Catch one!" },
  hidden: { ky: "Башкача белгини таап бас!", en: "Find the different icon and tap it!" },
};

/** GAME 10. Seven question mechanics. Educational packs are mixed in, never more than half of the round. */
export class QuizGame extends BaseGame {
  private qs: Q[] = []; private i = 0; private stage: "ask" | "reveal" = "ask"; private from = 0; private until = 0;
  private ans = new Map<string, { v: number; at: number }>(); private sum = new Map<string, number>(); private ok = new Map<string, number>(); private best: string[] = [];

  protected setup() {
    const t = this.ctx.t;
    const mk = (kind: Kind, q: string, o: string[], extra: Partial<Q> = {}): Q => { const opts = shuffle(o); return { kind, q, opts, ans: opts.indexOf(o[0]), sec: 10, ...extra }; };
    const choice = shuffle(CHOICE), nums = shuffle(NUMBERS), odds = shuffle(ODD), seqs = shuffle(SEQ), tricks = shuffle(TRICKS);
    const make: Record<Kind, () => Q> = {
      speed: () => { const c = choice.pop()!; return mk("speed", t(c.q), c.o.map(t)); },
      wrong: () => { const c = choice.pop()!; return mk("wrong", t(c.q), c.o.map(t), { sec: 9 }); },
      number: () => { const n = nums.pop()!; return { kind: "number", q: t(n.q), ans: n.a, min: n.min, max: n.max, unit: t(n.unit), sec: 15 }; },
      odd: () => { const o = odds.pop()!; return mk("odd", t({ ky: "Кайсынысы ашыкча?", en: "Which one does not belong?" }), o.o.map(t), { why: t(o.why) }); },
      picture: () => { const ic = shuffle(ICON_IDS).slice(0, 4); return mk("picture", t({ ky: "Бул эмне?", en: "What is this?" }), ic.map((x) => t(iconName(x))), { icon: ic[0], sec: 11 }); },
      seq: () => { const s = seqs.pop()!; return mk("seq", s.s, s.o, { sec: 14 }); },
      trick: () => { const c = tricks.pop()!; return mk("trick", t(c.q), c.o.map(t), { sec: 15, why: t(c.why) }); },
      flee: () => { const c = choice.pop()!; return mk("flee", t(c.q), c.o.map(t), { sec: 11 }); },
      hidden: () => { const [a, b] = shuffle(ICON_IDS), ans = irnd(0, 34); return { kind: "hidden", q: "", ans, grid: Array.from({ length: 35 }, (_, k) => (k === ans ? b : a)), sec: 9 }; },
    };
    const n = this.ctx.settings.pace === "fast" ? 5 : this.ctx.settings.pace === "long" ? 9 : 7;
    // two traps in every quiz, the rest is a shuffled mix
    const kinds = shuffle<Kind>(["trick", "trick", ...shuffle<Kind>(["flee", "wrong", "number", "odd", "picture", "seq", "hidden", "speed", "trick"]).slice(0, n - 2)]);
    this.qs = kinds.map((k) => make[k]());
    const edu = shuffle(this.ctx.edu.filter((q) => q.k === "choice")).slice(0, Math.floor(n / 2));
    edu.forEach((e, k) => { if (e.k === "choice") this.qs[k * 2] = mk(pick(["speed", "speed", "wrong"] as Kind[]), t(e.q), e.o.map(t), { code: e.code, sec: e.code ? 18 : 13 }); });
    for (const p of this.players) { this.sum.set(p.id, 0); this.ok.set(p.id, 0); }
  }
  start() { this.begin(); }
  private begin() { this.stage = "ask"; this.ans.clear(); this.best = []; this.from = this.ctx.now(); this.until = this.from + 900 + this.ms(this.qs[this.i].sec); this.ctx.cue("level", { n: this.i + 1 }); this.ctx.pushAll(); }
  handlePlayerAction(id: string, a: unknown) {
    const q = this.qs[this.i];
    if (this.stage !== "ask" || !isObj(a) || !isNum(a.v) || !Number.isInteger(a.v) || !this.byId.has(id) || this.ans.has(id)) return;
    const [lo, hi] = q.kind === "number" ? [q.min!, q.max!] : q.kind === "hidden" ? [0, 34] : [0, q.opts!.length - 1];
    if (a.v < lo || a.v > hi) return;
    this.ans.set(id, { v: a.v, at: this.ctx.now() }); this.ctx.pushPlayer(id); this.ctx.pushHost();
  }
  private grade(q: Q, v: number, at: number): number {
    const speed = clamp(1 - (at - this.from) / (this.until - this.from), 0, 1);
    if (q.kind === "number") return clamp(1 - Math.abs(v - q.ans) / ((q.max! - q.min!) * 0.33), 0, 0.92);
    const right = q.kind === "wrong" ? v !== q.ans : v === q.ans;
    return right ? 0.5 + 0.5 * speed : 0;
  }
  update() {
    const now = this.ctx.now(), on = this.online();
    if (now < this.until && !(this.stage === "ask" && on.length && on.every((p) => this.ans.has(p.id)))) return;
    if (this.stage === "ask") {
      const q = this.qs[this.i];
      if (q.kind === "number") {
        const d = [...this.ans].map(([id, x]) => [id, Math.abs(x.v - q.ans)] as const).sort((a, b) => a[1] - b[1]);
        this.best = d.filter((x) => x[1] === d[0]?.[1]).map((x) => x[0]);
      }
      const right: string[] = [];
      for (const p of this.players) {
        const m = this.ans.get(p.id), g = m ? (this.best.includes(p.id) ? 1 : this.grade(q, m.v, m.at)) : 0;
        if (g >= 0.5) { right.push(p.id); this.ok.set(p.id, this.ok.get(p.id)! + 1); }
        this.sum.set(p.id, this.sum.get(p.id)! + g); this.ctx.stat(p.id, g >= 0.5 ? "correct" : "wrong"); if (p.online) this.ctx.buzz(p.id, g >= 0.5 ? "good" : "bad");
      }
      if (this.players.length > 4) { if (!right.length) this.ctx.highlight("nobody", [], 4); if (right.length === 1) this.ctx.highlight("soloWin", right, 5); }
      this.stage = "reveal"; this.until = now + (q.why ? 4300 : 3500); this.ctx.cue(right.length ? "good" : "bad"); this.ctx.pushAll();
    } else if (++this.i >= this.qs.length) { this.i = this.qs.length - 1; this.ctx.finish(); }
    else this.begin();
  }
  calculateResults(): GameResult[] {
    return this.players.map((p) => {
      const k = this.ok.get(p.id)!;
      if (k === this.qs.length) this.ctx.highlight("perfect", [p.id], 5);
      return { id: p.id, played: true, perf: this.sum.get(p.id)! / this.qs.length, label: { ky: `Ийгилик: ${k}/${this.qs.length}`, en: `Nailed: ${k}/${this.qs.length}` } };
    });
  }
  private common() {
    const q = this.qs[this.i], rev = this.stage === "reveal";
    return { i: this.i + 1, n: this.qs.length, stage: this.stage, kind: q.kind, twist: this.ctx.t(TWIST[q.kind]), q: q.q, code: q.code, opts: q.opts, min: q.min, max: q.max, unit: q.unit, grid: q.grid, from: this.from, until: this.until, ans: rev ? q.ans : null, why: rev ? q.why : undefined };
  }
  hostView() {
    const q = this.qs[this.i], rev = this.stage === "reveal";
    const counts = rev && q.opts ? q.opts.map((_, k) => [...this.ans.values()].filter((a) => a.v === k).length) : null;
    return { ...this.common(), icon: q.icon, done: this.ans.size, total: this.players.length, counts, best: this.best.slice(0, 3).map((id) => ({ nick: this.byId.get(id)!.nick, v: this.ans.get(id)!.v })) };
  }
  playerView(id: string) {
    if (!this.byId.has(id)) return null;
    const m = this.ans.get(id), q = this.qs[this.i];
    return { ...this.common(), my: m?.v ?? null, good: this.stage === "reveal" ? !!m && (this.best.includes(id) || this.grade(q, m.v, m.at) >= 0.5) : null };
  }
}
