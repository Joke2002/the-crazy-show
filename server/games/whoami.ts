import { IDENTITIES, QUESTIONS, Q_KEYS, type Identity, type QKey } from "../content/identities.ts";
import type { GameResult } from "../engine/types.ts";
import { BaseGame, clamp, isNum, isObj, pick, shuffle } from "../engine/base.ts";

interface S { id: Identity; asked: { k: QKey; yes: boolean }[]; wrong: number; lock: number; at: number }
type Stage = "solo" | "seat" | "ask" | "vote" | "answer" | "end";

/** GAME 9. First everybody hunts for their own identity, then one player takes the hot seat and the room answers. */
export class WhoAmIGame extends BaseGame {
  private stage: Stage = "solo"; private from = 0; private until = 0; private cands: Identity[] = []; private s = new Map<string, S>(); private feed: { n: string; q: string; yes: boolean }[] = []; private solved = 0; private clueOn = false;
  private seat = ""; private hot!: Identity; private hotCands: Identity[] = []; private hotEnd = 0; private log: { q: string; yes: number; no: number; truth: boolean }[] = []; private q: QKey | null = null; private votes = new Map<string, boolean>(); private good = new Map<string, number>(); private asked = 0; private hotWin: boolean | null = null; private hotWrong = 0;

  protected setup() {
    this.cands = shuffle(IDENTITIES).slice(0, 12);
    const order = shuffle(this.players);
    order.forEach((p, i) => this.s.set(p.id, { id: this.cands[i % this.cands.length], asked: [], wrong: 0, lock: 0, at: 0 }));
  }
  start() { this.from = this.ctx.now(); this.until = this.from + this.ms(45); this.ctx.pushAll(); }

  handlePlayerAction(id: string, a: unknown) {
    if (!isObj(a)) return;
    const now = this.ctx.now(), me = this.s.get(id); if (!me) return;
    if (this.stage === "solo") {
      if (me.at || now < me.lock) return;
      if (isNum(a.q) && Q_KEYS[a.q] && !me.asked.some((x) => x.k === Q_KEYS[a.q as number]) && me.asked.length < 9) {
        const k = Q_KEYS[a.q], yes = me.id.yes.includes(k); me.asked.push({ k, yes });
        const line = { n: this.byId.get(id)!.nick, q: this.ctx.t(QUESTIONS[k]), yes };
        this.feed.push(line); if (this.feed.length > 14) this.feed.shift(); this.ctx.stream({ feed: line });
      } else if (isNum(a.g) && this.cands[a.g]) {
        if (this.cands[a.g] === me.id) { me.at = now; this.solved++; this.ctx.buzz(id, "good"); this.ctx.cue("solved", { id }); this.ctx.pushHost(); if (this.until - now < 3000) this.ctx.highlight("closeCall", [id], 4, { s: Math.max(1, Math.ceil((this.until - now) / 1000)) }); }
        else { me.wrong++; me.lock = now + 4000; this.ctx.buzz(id, "bad"); this.ctx.stat(id, "funny"); }
      } else return;
      return this.ctx.pushPlayer(id);
    }
    if (this.stage === "ask" && id === this.seat) {
      if (isNum(a.q) && Q_KEYS[a.q] && !this.log.some((l) => l.q === this.ctx.t(QUESTIONS[Q_KEYS[a.q as number]]))) {
        this.q = Q_KEYS[a.q]; this.votes.clear(); this.stage = "vote"; this.until = Math.min(this.hotEnd, now + 4500); this.ctx.cue("go"); return this.ctx.pushAll();
      }
      if (isNum(a.g) && this.hotCands[a.g]) {
        if (this.hotCands[a.g] === this.hot) { this.hotWin = true; this.finishHot(); }
        else { this.hotWrong++; this.hotCands = this.hotCands.filter((_, i) => i !== a.g); this.ctx.cue("bad"); this.ctx.buzz(id, "bad"); if (this.hotWrong >= 2) { this.hotWin = false; this.finishHot(); } else this.ctx.pushAll(); }
      }
      return;
    }
    if (this.stage === "vote" && id !== this.seat && typeof a.y === "boolean" && !this.votes.has(id)) { this.votes.set(id, a.y); this.ctx.pushPlayer(id); this.ctx.pushHost(); }
  }
  update() {
    const now = this.ctx.now();
    if (this.stage === "solo") {
      if (!this.clueOn && now - this.from > (this.until - this.from) * 0.4) { this.clueOn = true; this.ctx.cue("item"); this.ctx.pushAll(); }
      const on = this.online();
      if (now < this.until && !(on.length && on.every((p) => this.s.get(p.id)!.at))) return;
      const on2 = on.length ? on : this.players;
      this.seat = pick(on2).id;
      const spare = IDENTITIES.filter((x) => !this.cands.includes(x));
      this.hot = pick(spare); this.hotCands = shuffle([this.hot, ...shuffle(IDENTITIES.filter((x) => x !== this.hot)).slice(0, 7)]);
      this.stage = "seat"; this.until = now + 4500; this.ctx.cue("spot", { id: this.seat }); this.ctx.pushAll();
      return;
    }
    if (this.stage === "vote") {
      const voters = this.online().filter((p) => p.id !== this.seat);
      if (now >= this.until || (voters.length && voters.every((p) => this.votes.has(p.id)))) {
        const truth = this.hot.yes.includes(this.q!); let y = 0; this.asked++;
        for (const [id, v] of this.votes) { if (v) y++; if (v === truth) this.good.set(id, (this.good.get(id) ?? 0) + 1); }
        this.log.push({ q: this.ctx.t(QUESTIONS[this.q!]), yes: y, no: this.votes.size - y, truth });
        this.stage = "answer"; this.until = now + 1800; this.ctx.cue("signal"); this.ctx.pushAll();
      }
      return;
    }
    if (now < this.until) return;
    if (this.stage === "seat") { this.hotEnd = now + this.ms(36); this.stage = "ask"; this.until = this.hotEnd; this.ctx.pushAll(); }
    else if (this.stage === "answer") { if (now >= this.hotEnd) { this.hotWin = false; this.finishHot(); } else { this.stage = "ask"; this.until = this.hotEnd; this.ctx.pushAll(); } }
    else if (this.stage === "ask") { this.hotWin = false; this.finishHot(); }
    else this.ctx.finish();
  }
  private finishHot() { this.stage = "end"; this.until = this.ctx.now() + 3800; this.ctx.cue(this.hotWin ? "good" : "bad"); this.ctx.pushAll(); }

  calculateResults(): GameResult[] {
    const span = this.ms(45);
    return this.players.map((p) => {
      const m = this.s.get(p.id)!;
      const solo = m.at ? clamp(1 - m.asked.length * 0.06 - m.wrong * 0.15 - 0.3 * ((m.at - this.from) / span), 0.2, 1) : 0;
      const hot = !this.seat ? 0 : p.id === this.seat ? (this.hotWin ? clamp(1 - this.asked * 0.07, 0.4, 1) : 0) : this.asked ? (this.good.get(p.id) ?? 0) / this.asked : 0;
      this.ctx.stat(p.id, m.at ? "correct" : "wrong");
      return { id: p.id, played: true, perf: this.seat ? solo * 0.7 + hot * 0.3 : solo, label: m.at ? { ky: `Сен «${m.id.n.ky}» элең. ${m.asked.length} суроо жетти`, en: `You were “${m.id.n.en}”. ${m.asked.length} questions` } : { ky: `Сен «${m.id.n.ky}» болчусуң!`, en: `You were “${m.id.n.en}”!` } };
    });
  }
  private hotBase() {
    const p = this.byId.get(this.seat)!;
    return { seat: { id: p.id, nick: p.nick, avatar: p.avatar, color: p.color }, log: this.log, q: this.q && (this.stage === "vote" || this.stage === "answer") ? this.ctx.t(QUESTIONS[this.q]) : null, win: this.hotWin, reveal: this.stage === "end" ? this.ctx.t(this.hot.n) : null };
  }
  hostView() {
    const b = { stage: this.stage, from: this.from, until: this.until };
    if (this.stage === "solo") return { ...b, cands: this.cands.map((c) => this.ctx.t(c.n)), feed: this.feed, solved: this.solved, total: this.players.length };
    return { ...b, ...this.hotBase(), cands: this.hotCands.map((c) => this.ctx.t(c.n)), votes: this.votes.size };
  }
  playerView(id: string) {
    const m = this.s.get(id); if (!m) return null;
    const t = this.ctx.t, b = { stage: this.stage, from: this.from, until: this.until };
    const qs = Q_KEYS.map((k) => t(QUESTIONS[k]));
    if (this.stage === "solo") return { ...b, cands: this.cands.map((c) => t(c.n)), qs, asked: m.asked.map((x) => ({ i: Q_KEYS.indexOf(x.k), yes: x.yes })), clue: this.clueOn ? t(m.id.clue) : null, lock: m.lock, me: m.at ? t(m.id.n) : null };
    if (id === this.seat) return { ...b, ...this.hotBase(), role: "seat", cands: this.hotCands.map((c) => t(c.n)), qs };
    return { ...b, ...this.hotBase(), role: "crowd", secret: t(this.hot.n), my: this.votes.get(id) ?? null };
  }
}
