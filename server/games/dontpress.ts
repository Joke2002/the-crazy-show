import type { LText } from "../../shared/types.ts";
import type { ActionMeta, GameResult } from "../engine/types.ts";
import { BaseGame, clamp, irnd, isObj, pick, rnd, shuffle } from "../engine/base.ts";

type Kind = "never" | "at" | "blue" | "minority" | "after" | "count" | "balloon" | "last" | "truth";
interface Ch { kind: Kind; text: LText; sec: number; weight: number; x: number; q?: string; code?: string; truth?: boolean }
const TAUNTS: LText[] = [
  { ky: "Бир эле жолу басып көрчү…", en: "Go on, just once…" }, { ky: "Баары басып жатат!", en: "Everyone is pressing!" },
  { ky: "Баскыч сени сүйөт.", en: "The button loves you." }, { ky: "Бассаң балмуздак берем.", en: "Press it, get ice cream." }, { ky: "Дос, досторуң басты. Сенчи?", en: "Your friends pressed it. And you?" }, { ky: "Бул баскыч иштебейт. Текшерип көр.", en: "It doesn't work. Go on, check." }, { ky: "Манжаң өзү барып жатат…", en: "Your finger is moving by itself…" }, { ky: "Баспасаң зачет жок! (Калп)", en: "No press, no credit! (Lie)" }, { ky: "Апаң уруксат берди.", en: "Your mum said it's fine." }, { ky: "Анда мен өзүм басам!", en: "Fine, I'll press it myself!" }, { ky: "Туура, баспа… Же басасыңбы?", en: "Right, don't… or do?" }, { ky: "Эмне, коркуп жатасыңбы?", en: "Are you scared?" },
];

/** GAME 6. The same big button, a different trap each time. */
export class DontPressGame extends BaseGame {
  private list: Ch[] = []; private i = 0; private stage: "rule" | "live" | "reveal" = "rule"; private from = 0; private until = 0;
  private press = new Map<string, number[]>(); private rel = new Map<string, number>(); private order: string[] = [];
  private col = "red"; private colAt = 0; private colNext = 0; private blueAt = 0; private pop = 0; private taunt: LText | null = null; private tauntAt = 0;
  private sum = new Map<string, number>(); private wsum = 0; private res = new Map<string, number>(); private okN = 0; private oks = new Map<string, number>();

  protected setup() {
    for (const p of this.players) { this.sum.set(p.id, 0); this.oks.set(p.id, 0); }
    const target = irnd(4, 7), n = irnd(5, 11);
    const all: Ch[] = [
      { kind: "never", sec: 7, weight: 0.5, x: 0, text: { ky: "Баскычты БАСПА. Такыр.", en: "Do NOT press the button. At all." } },
      { kind: "at", sec: target + 3, weight: 1, x: target, text: { ky: `Так ${target}-секундада бас. Саат жок болуп кетет!`, en: `Press at exactly ${target} seconds. The clock will vanish!` } },
      { kind: "blue", sec: 9, weight: 1, x: 0, text: { ky: "Экран КӨК болгондо гана бас", en: "Press only when the screen is BLUE" } },
      { kind: "minority", sec: 7, weight: 0.8, x: 0, text: { ky: "Көпчүлүктү ээрчибе: басасыңбы же жокпу? Аз тарап жеңет", en: "Don't follow the crowd: press or not? The smaller side wins" } },
      { kind: "after", sec: 9, weight: 1, x: 0, text: { ky: "Башка бирөө баскандан КИЙИН гана бас. Биринчи баскан утулат", en: "Press only AFTER somebody else. The first one loses" } },
      { kind: "count", sec: 6, weight: 0.9, x: n, text: { ky: `Так ${n} жолу бас. Ашык да, кем да эмес`, en: `Press exactly ${n} times. No more, no less` } },
      { kind: "balloon", sec: 13, weight: 1, x: 0, text: { ky: "Баскычты КАРМАП тур. Шар жарылганча коё бер!", en: "HOLD the button. Let go before the balloon pops!" } },
      { kind: "last", sec: 8, weight: 1, x: 0, text: { ky: "Убакыт бүткүчө эң АКЫРКЫ болуп бас", en: "Be the LAST to press before time runs out" } },
    ];
    const statements = shuffle(this.ctx.edu.filter((q) => q.k === "tf")).slice(0, 2).map((q): Ch => ({ kind: "truth", sec: 8, weight: 1, x: 0, truth: q.k === "tf" && q.a, q: this.ctx.t(q.k === "tf" ? q.q : { ky: "", en: "" }), code: q.k === "tf" ? q.code : undefined, text: { ky: "ЧЫНДЫК болсо гана бас", en: "Press only if it is TRUE" } }));
    const count = this.ctx.settings.pace === "fast" ? 5 : this.ctx.settings.pace === "long" ? 8 : 6;
    this.list = shuffle([...shuffle(all).slice(0, count - statements.length), ...statements]);
  }
  start() { this.begin(); }
  private get ch() { return this.list[this.i]; }
  private begin() {
    this.stage = "rule"; this.press = new Map(this.players.map((p) => [p.id, []])); this.rel.clear(); this.order = []; this.res.clear(); this.taunt = null;
    this.until = this.ctx.now() + (this.ch.q ? 2400 : 3600); this.ctx.pushAll();
  }
  private live() {
    const now = this.ctx.now();
    this.stage = "live"; this.from = now; this.until = now + this.ch.sec * 1000; this.col = "red"; this.colNext = now + rnd(700, 1400); this.blueAt = 0; this.tauntAt = now + 1200;
    this.pop = now + rnd(4000, 11500);
    this.ctx.cue("go"); this.ctx.pushAll();
  }
  handlePlayerAction(id: string, a: unknown, meta: ActionMeta) {
    if (this.stage !== "live" || !isObj(a)) return;
    const mine = this.press.get(id); if (!mine) return;
    const at = Math.max(this.from, meta.at - meta.rtt / 2);
    if (a.h === 1) {
      const multi = this.ch.kind === "count";
      if ((!multi && mine.length) || mine.length > 40) return;
      mine.push(at);
      if (mine.length === 1) this.order.push(id);
      // colour changes reach the phone late, so compensate the full round trip
      if (this.ch.kind === "blue") this.res.set(id, this.blueAt && meta.at - meta.rtt >= this.blueAt + 80 ? clamp(1 - (meta.at - meta.rtt - this.blueAt - 200) / 2600, 0.3, 1) : 0);
      this.ctx.pushPlayer(id); this.ctx.pushHost();
      if (this.ch.kind === "never") { this.ctx.stat(id, "funny"); this.ctx.buzz(id, "bad"); this.ctx.cue("oops", { id }); }
    } else if (a.h === 0 && this.ch.kind === "balloon" && mine.length && !this.rel.has(id)) { this.rel.set(id, at); this.ctx.pushPlayer(id); this.ctx.pushHost(); }
  }
  update() {
    const now = this.ctx.now();
    if (this.stage === "live") {
      if (this.ch.kind === "blue" && now > this.colNext && !this.blueAt) {
        const canBlue = now - this.from > 2200;
        this.col = canBlue && (Math.random() < 0.4 || now - this.from > 5500) ? "blue" : pick(["red", "yellow", "green", "pink", "violet"].filter((c) => c !== this.col));
        if (this.col === "blue") { this.blueAt = now; this.until = now + 2300; }
        this.colAt = now; this.colNext = now + rnd(450, 1000) / this.ctx.mods.speed; this.ctx.cue("signal"); this.ctx.pushAll();
      }
      if (this.ch.kind === "never" && now > this.tauntAt) { this.taunt = pick(TAUNTS); this.tauntAt = now + 1700; this.ctx.cue("taunt"); this.ctx.pushAll(); }
      if (this.ch.kind === "balloon" && (now >= this.pop || (now - this.from > 2500 && this.rel.size >= this.order.length))) return this.reveal();
    }
    if (now < this.until) return;
    if (this.stage === "rule") this.live();
    else if (this.stage === "live") this.reveal();
    else if (++this.i >= this.list.length) { this.i = this.list.length - 1; this.ctx.finish(); }
    else this.begin();
  }
  private judge(id: string, active: number): number {
    const p = this.press.get(id)!, c = this.ch;
    const pressed = p.length > 0;
    switch (c.kind) {
      case "never": return pressed ? 0 : 1;
      case "at": return pressed ? clamp(1 - Math.abs(p[0] - this.from - c.x * 1000) / 1600, 0, 1) : 0;
      case "blue": return this.res.get(id) ?? 0;
      case "minority": { const yes = this.order.length, no = active - yes; return yes === no ? 0.5 : (pressed ? yes < no : no < yes) ? 1 : 0; }
      case "after": { if (!pressed || this.order[0] === id) return 0; return clamp(1 - (p[0] - this.press.get(this.order[0])![0]) / 4000, 0.35, 1); }
      case "count": return pressed ? clamp(1 - Math.abs(p.length - c.x) * 0.34, 0, 1) : 0;
      case "balloon": { if (!pressed) return 0; const r = this.rel.get(id); if (r === undefined || r > this.pop) return 0; return clamp((r - p[0]) / (this.pop - this.from - 300), 0, 1); }
      case "last": { if (!pressed) return 0; const k = this.order.indexOf(id); return this.order.length === 1 ? 1 : k / (this.order.length - 1); }
      case "truth": return pressed === c.truth ? 1 : 0;
    }
  }
  private reveal() {
    const active = this.online().length, w = this.ch.weight; this.wsum += w; this.okN = 0;
    if (this.ch.kind === "balloon") this.ctx.cue("pop");
    // absent phones do not collect points for "not pressing"
    for (const p of this.players) {
      const r = p.online ? this.judge(p.id, active) : 0;
      this.res.set(p.id, r);
      const ok = r >= 0.5; if (ok) { this.okN++; this.oks.set(p.id, this.oks.get(p.id)! + 1); }
      this.ctx.stat(p.id, ok ? "correct" : "wrong"); if (this.ch.kind === "minority" && ok) this.ctx.stat(p.id, "luck", 60);
      this.sum.set(p.id, this.sum.get(p.id)! + (r > 0 ? r : this.ctx.mods.sudden ? -0.5 : 0) * w);
      if (p.online) this.ctx.buzz(p.id, ok ? "good" : "bad");
    }
    if (this.okN === 0 && active > 4) this.ctx.highlight("nobody", [], 4);
    if (this.okN === 1 && active > 4) { const s = this.players.find((p) => (this.res.get(p.id) ?? 0) >= 0.5); if (s) this.ctx.highlight("soloWin", [s.id], 5); }
    this.stage = "reveal"; this.until = this.ctx.now() + 2800; this.ctx.cue(this.okN > active / 2 ? "good" : "bad"); this.ctx.pushAll();
  }
  calculateResults(): GameResult[] {
    const n = this.list.length;
    return this.players.map((p) => ({ id: p.id, played: this.wsum > 0, perf: clamp(this.sum.get(p.id)! / (this.wsum || 1), 0, 1), label: { ky: `Тузактан кутулганың: ${this.oks.get(p.id)}/${n}`, en: `Traps dodged: ${this.oks.get(p.id)}/${n}` } }));
  }
  private common() {
    const c = this.ch;
    return { i: this.i + 1, n: this.list.length, stage: this.stage, kind: c.kind, text: this.ctx.t(c.text), q: c.q, code: c.code, x: c.x, from: this.from, until: c.kind === "blue" || c.kind === "balloon" ? 0 : this.until, col: this.col, taunt: this.taunt && this.ctx.t(this.taunt), truth: this.stage === "reveal" ? c.truth : undefined };
  }
  hostView() {
    const c = this.common();
    const hush = this.stage === "live" && (c.kind === "minority" || c.kind === "truth" || c.kind === "never");
    return { ...c, pressed: hush && c.kind !== "never" ? null : this.order.length, holding: this.order.length - this.rel.size, total: this.players.length, ok: this.stage === "reveal" ? this.okN : null, first: c.kind === "after" && this.order[0] ? this.byId.get(this.order[0])?.nick : null, pop: this.stage === "reveal" ? Math.round(this.pop - this.from) : 0 };
  }
  playerView(id: string) {
    const p = this.press.get(id); if (!p) return null;
    return { ...this.common(), my: p.length, off: this.rel.has(id), someone: this.ch.kind === "after" && this.order.length > 0, res: this.stage === "reveal" ? this.res.get(id) ?? 0 : null };
  }
}
