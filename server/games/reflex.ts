import type { LText } from "../../shared/types.ts";
import { ICON_IDS } from "../../shared/icons.ts";
import type { ActionMeta, GameResult } from "../engine/types.ts";
import { BaseGame, clamp, irnd, pick, rnd, shuffle } from "../engine/base.ts";

type Col = "green" | "red" | "blue" | "yellow" | "pink";
const COLS: Col[] = ["green", "red", "blue", "yellow", "pink"];
const CNAME: Record<Col, LText> = { green: { ky: "жашыл", en: "green" }, red: { ky: "кызыл", en: "red" }, blue: { ky: "көк", en: "blue" }, yellow: { ky: "сары", en: "yellow" }, pink: { ky: "кызгылт", en: "pink" } };
interface Signal { c: Col; i?: string; i2?: string; w?: LText; n?: number }
interface Rule { kind: string; text: LText; c?: Col; i?: string; fake(): Signal; target(): Signal }

function makeRule(kind: string): Rule {
  if (kind === "color") {
    const c = pick(COLS);
    return { kind, c, text: { ky: `Экран ${CNAME[c].ky} болгондо бас`, en: `Tap when the screen turns ${CNAME[c].en}` }, fake: () => ({ c: pick(COLS.filter((x) => x !== c)) }), target: () => ({ c }) };
  }
  if (kind === "symbol") {
    const [i, ...rest] = shuffle(ICON_IDS);
    return { kind, i, text: { ky: "Ушул белги чыкканда бас", en: "Tap when you see this icon" }, fake: () => ({ c: pick(COLS), i: pick(rest) }), target: () => ({ c: pick(COLS), i }) };
  }
  if (kind === "not") {
    const c = pick(COLS);
    return { kind, c, text: { ky: `${CNAME[c].ky.toUpperCase()} болсо БАСПА. Башка түс чыкса — бас!`, en: `NOT on ${CNAME[c].en.toUpperCase()}. Any other colour: tap!` }, fake: () => ({ c, i: pick(ICON_IDS) }), target: () => ({ c: pick(COLS.filter((x) => x !== c)), i: pick(ICON_IDS) }) };
  }
  if (kind === "word") {
    const c = pick(COLS);
    return { kind, text: { ky: `«${CNAME[c].ky.toUpperCase()}» деген СӨЗ чыкса бас. Түскө караба!`, en: `Tap when the WORD says “${CNAME[c].en.toUpperCase()}”. Ignore the colour!` }, fake: () => ({ c: Math.random() < 0.6 ? c : pick(COLS), w: CNAME[pick(COLS.filter((x) => x !== c))] }), target: () => ({ c: pick(COLS.filter((x) => x !== c)), w: CNAME[c] }) };
  }
  if (kind === "pair") {
    return { kind, text: { ky: "Эки белги БИРДЕЙ болгондо бас", en: "Tap when both icons MATCH" }, fake: () => { const [i, i2] = shuffle(ICON_IDS); return { c: pick(COLS), i, i2 }; }, target: () => { const i = pick(ICON_IDS); return { c: pick(COLS), i, i2: i }; } };
  }
  const n = irnd(4, 7) * 10;
  return { kind: "number", text: { ky: `Сан ${n}дон ЧОҢ болгондо бас`, en: `Tap when the number is BIGGER than ${n}` }, fake: () => ({ c: pick(COLS), n: irnd(3, n) }), target: () => ({ c: pick(COLS), n: irnd(n + 1, 99) }) };
}

type Stage = "rule" | "wait" | "signal" | "reveal";

/** GAME 2. One right signal per wave, hidden among fakes. Reaction time is compensated for measured latency. */
export class ReflexGame extends BaseGame {
  private waves = 7; private wave = 0; private stage: Stage = "rule"; private next = 0; private rule!: Rule;
  private queue: { s: Signal; hit: boolean; ms: number }[] = []; private cur: { s: Signal; hit: boolean; ms: number } | null = null;
  private at = 0; private sig = 0; private tapped = new Map<string, number>(); // ms, or -1 for a false start
  private raw = new Map<string, number[]>(); private times = new Map<string, number[]>(); private best: { nick: string; ms: number } | null = null; private kinds: string[] = [];

  protected setup() {
    this.waves = this.ctx.settings.pace === "fast" ? 5 : this.ctx.settings.pace === "long" ? 9 : 7;
    const hard = shuffle(["not", "word", "pair", "number", "symbol"]);
    this.kinds = ["color", "symbol", ...Array.from({ length: this.waves }, (_, i) => hard[i % hard.length])].slice(0, this.waves);
    for (const p of this.players) { this.raw.set(p.id, []); this.times.set(p.id, []); }
  }
  start() { this.begin(); }
  private begin() {
    this.rule = makeRule(this.kinds[this.wave]);
    this.stage = "rule"; this.tapped.clear(); this.cur = null; this.best = null;
    this.next = this.ctx.now() + (this.wave ? 2600 : 3200);
    this.ctx.pushAll();
  }
  private build() {
    const d = this.ctx.difficulty, sp = this.ctx.mods.speed;
    const fakes = irnd(this.wave === 0 ? 0 : 1, Math.min(5, 1 + this.wave * 0.5 + d));
    this.queue = Array.from({ length: fakes }, () => ({ s: this.rule.fake(), hit: false, ms: rnd(520, 1050) / sp }));
    this.queue.push({ s: this.rule.target(), hit: true, ms: 1500 / sp });
  }
  handlePlayerAction(id: string, _a: unknown, meta: ActionMeta) {
    if ((this.stage !== "signal" && this.stage !== "wait") || this.tapped.has(id)) return;
    const rt = this.cur?.hit ? meta.at - this.at - meta.rtt : -1;
    if (rt < 90) {
      this.tapped.set(id, -1); this.ctx.stat(id, "falseStart"); this.ctx.buzz(id, "bad");
    } else {
      const ms = Math.round(rt);
      this.tapped.set(id, ms); this.times.get(id)?.push(ms);
      this.ctx.stat(id, "reactN"); this.ctx.stat(id, "reactSum", ms); this.ctx.buzz(id, "good");
      if (!this.best || ms < this.best.ms) this.best = { nick: this.byId.get(id)!.nick, ms };
      if (ms < 230) this.ctx.highlight("lightning", [id], 6 - ms / 100, { ms });
    }
    this.ctx.pushPlayer(id); this.ctx.pushHost();
  }
  update() {
    const now = this.ctx.now();
    const all = this.stage === "signal" && this.cur?.hit && this.online().every((p) => this.tapped.has(p.id)) && now - this.at > 500;
    if (now < this.next && !all) return;
    if (this.stage === "rule") {
      this.build(); this.stage = "wait"; this.next = now + rnd(500, 2100);
      if (Math.random() < 0.35) this.ctx.cue("fakeDing");
      this.ctx.pushAll();
    } else if (this.stage === "wait" || (this.stage === "signal" && this.queue.length)) {
      this.cur = this.queue.shift()!; this.stage = "signal"; this.at = this.ctx.now(); this.sig++; this.next = this.at + this.cur.ms;
      this.ctx.cue("signal"); this.ctx.pushAll();
    } else if (this.stage === "signal") this.reveal();
    else if (++this.wave >= this.waves) { this.wave = this.waves - 1; this.ctx.finish(); }
    else this.begin();
  }
  private reveal() {
    this.stage = "reveal"; this.next = this.ctx.now() + 2000;
    const hits = [...this.tapped.values()].filter((v) => v > 0).length;
    for (const p of this.players) {
      const v = this.tapped.get(p.id);
      this.raw.get(p.id)!.push(v === undefined ? 0 : v < 0 ? (this.ctx.mods.sudden ? -0.8 : -0.25) : clamp(1 - (v - 200) / 1300, 0.15, 1));
      if (v === undefined && p.online && hits / this.players.length > 0.8 && this.players.length > 4) this.ctx.highlight("missedObvious", [p.id], 2);
    }
    if (hits === 0) this.ctx.highlight("nobody", [], 3);
    this.ctx.cue(hits ? "good" : "bad"); this.ctx.pushAll();
  }
  calculateResults(): GameResult[] {
    return this.players.map((p) => {
      const r = this.raw.get(p.id)!, t = this.times.get(p.id)!;
      const avg = r.reduce((a, b) => a + b, 0) / this.waves;
      const m = t.reduce((a, b) => a + b, 0) / (t.length || 1);
      const steady = t.length >= this.waves - 1 && Math.sqrt(t.reduce((s, x) => s + (x - m) ** 2, 0) / t.length) < 90;
      if (t.length === this.waves) { this.ctx.stat(p.id, "best"); this.ctx.highlight("perfect", [p.id], 3); }
      return {
        id: p.id, played: r.length > 0 && (t.length > 0 || r.some((x) => x < 0)), perf: clamp(avg, 0, 1), bonus: steady ? 60 : 0,
        label: t.length ? { ky: `Орточо ${Math.round(m)} мс, туура: ${t.length}/${this.waves}`, en: `Average ${Math.round(m)} ms, hits: ${t.length}/${this.waves}` } : { ky: "Бир да туура басуу жок", en: "No clean hits" },
      };
    });
  }
  private common() {
    return { wave: this.wave + 1, waves: this.waves, stage: this.stage, rule: { kind: this.rule.kind, text: this.ctx.t(this.rule.text), c: this.rule.c, i: this.rule.i }, sig: this.sig, s: this.stage === "signal" && this.cur ? { ...this.cur.s, w: this.cur.s.w && this.ctx.t(this.cur.s.w) } : null };
  }
  hostView() {
    const v = [...this.tapped.values()];
    return { ...this.common(), n: this.players.length, hits: v.filter((x) => x > 0).length, fails: v.filter((x) => x < 0).length, best: this.stage === "reveal" ? this.best : null };
  }
  playerView(id: string) { return this.byId.has(id) ? { ...this.common(), my: this.tapped.get(id) ?? 0 } : null; }
}
