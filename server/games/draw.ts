import type { LText } from "../../shared/types.ts";
import { DRAW_WORDS } from "../content/words.ts";
import type { GameResult } from "../engine/types.ts";
import { BaseGame, clamp, isNum, isObj, shuffle } from "../engine/base.ts";
import { isRude, judgeGuess } from "../engine/textmatch.ts";

export interface Stroke { c: number; w: number; p: number[] }
interface Turn { drawer: string; words: LText[]; word: LText | null; strokes: Stroke[]; solved: Map<string, number>; pts: number }
type Stage = "pick" | "draw" | "reveal" | "vote";
const MAX_POINTS = 6000;

/** GAME 3. Drawer's phone → big screen; everyone else types guesses. Ends with a vote on the gallery. */
export class DrawGame extends BaseGame {
  private turns: Turn[] = []; private i = 0; private stage: Stage = "pick"; private from = 0; private until = 0;
  private feed: { n: string | null; t: string; k: "ok" | "close" | "no" }[] = []; private lastGuess = new Map<string, number>(); private near = new Set<string>();
  private votes = { laugh: new Map<string, number>(), art: new Map<string, number>() }; private off = 0; private bonus = new Map<string, number>(); private hinted = false;

  protected setup() {
    const n = Math.min(this.players.length - 1 || 1, this.ctx.settings.pace === "long" ? 3 : 2);
    const drawers = shuffle(this.online().length >= n ? this.online() : this.players).slice(0, n);
    const lvl = this.ctx.difficulty;
    const bag = shuffle(DRAW_WORDS.filter((w) => (lvl === 1 ? w.level === 1 : lvl === 2 ? w.level <= 2 : w.level >= 2)).map((w) => w.w));
    const edu = shuffle(this.ctx.edu.flatMap((q) => (q.k === "word" ? [q.w] : [])));
    this.turns = drawers.map((d) => {
      const words = [bag.pop()!, bag.pop()!, bag.pop()!];
      const e = edu.pop(); if (e) words[2] = e;
      return { drawer: d.id, words, word: null, strokes: [], solved: new Map(), pts: 0 };
    });
  }
  private get turn() { return this.turns[this.i]; }
  start() { this.begin(); }
  private begin() {
    this.stage = "pick"; this.feed = []; this.near.clear(); this.hinted = false; this.off = 0;
    this.from = this.ctx.now(); this.until = this.from + 7000; this.ctx.buzz(this.turn.drawer, "go"); this.ctx.pushAll();
  }
  private choose(k: number) {
    this.turn.word = this.turn.words[k]; this.stage = "draw"; this.from = this.ctx.now(); this.until = this.from + this.ms(36);
    this.ctx.cue("go"); this.ctx.pushAll();
  }
  handlePlayerAction(id: string, a: unknown) {
    if (!isObj(a) || !this.byId.has(id)) return;
    const t = this.turn;
    if (this.stage === "pick" && id === t.drawer && (a.pick === 0 || a.pick === 1 || a.pick === 2)) return this.choose(a.pick);
    if (this.stage === "draw" && id === t.drawer && typeof a.o === "string") return this.stroke(a);
    if (this.stage === "draw" && id !== t.drawer && typeof a.g === "string") return this.guess(id, a.g);
    if (this.stage === "vote" && isNum(a.v) && this.turns[a.v]?.word && (a.k === "laugh" || a.k === "art") && this.turns[a.v].drawer !== id) {
      this.votes[a.k].set(id, a.v); this.ctx.pushPlayer(id); this.ctx.pushHost();
    }
  }
  private stroke(a: Record<string, unknown>) {
    const t = this.turn;
    const pts = Array.isArray(a.p) && a.p.length <= 120 && a.p.length % 2 === 0 && a.p.every(isNum) ? a.p.map((v) => clamp(Math.round(v as number), 0, 1000)) : null;
    if (a.o === "s" && pts && t.pts < MAX_POINTS && t.strokes.length < 400) {
      const s: Stroke = { c: isNum(a.c) ? clamp(Math.round(a.c), 0, 9) : 0, w: isNum(a.w) ? clamp(Math.round(a.w), 2, 60) : 8, p: pts };
      t.strokes.push(s); t.pts += pts.length / 2; this.ctx.stream({ o: "s", ...s });
    } else if (a.o === "p" && pts && t.strokes.length && t.pts < MAX_POINTS) {
      t.strokes[t.strokes.length - 1].p.push(...pts); t.pts += pts.length / 2; this.ctx.stream({ o: "p", p: pts });
    } else if (a.o === "u") { t.strokes.pop(); this.ctx.stream({ o: "u" }); }
    else if (a.o === "c") { t.strokes = []; this.ctx.stream({ o: "c" }); }
  }
  private guess(id: string, raw: string) {
    const t = this.turn, now = this.ctx.now(), text = raw.trim().slice(0, 32);
    if (!text || t.solved.has(id) || now - (this.lastGuess.get(id) ?? -1e9) < 600) return;
    this.lastGuess.set(id, now);
    const w = t.word!, k = judgeGuess(text, [w.ky, w.en]);
    const nick = this.ctx.settings.anonGuess ? null : this.byId.get(id)!.nick;
    if (k === "ok") {
      t.solved.set(id, now - this.from); this.ctx.buzz(id, "good"); this.ctx.buzz(t.drawer, "good"); this.ctx.cue("solved", { id }); this.ctx.stat(id, "correct");
      if (this.until - now < 3000) this.ctx.highlight("closeCall", [id], 4, { s: Math.max(1, Math.ceil((this.until - now) / 1000)) });
    } else {
      if (k === "close") { this.near.add(id); this.ctx.buzz(id, "go"); }
      if (!isRude(text) && k === "no" && text.length > 3 && Math.random() < 0.25) this.ctx.highlight("funnyGuess", [id], 1.5 + Math.random(), { text, word: this.ctx.t(w) });
    }
    const line = { n: nick, t: k === "ok" ? "" : isRude(text) ? "***" : text, k };
    this.feed.push(line); if (this.feed.length > 40) this.feed.shift();
    this.ctx.stream({ feed: line, solved: t.solved.size }); this.ctx.pushPlayer(id);
  }
  update(dt: number) {
    const now = this.ctx.now(), t = this.turn;
    if (this.stage === "draw") {
      this.off = this.byId.get(t.drawer)?.online ? 0 : this.off + dt;
      if (!this.hinted && now - this.from > (this.until - this.from) * 0.5) { this.hinted = true; this.ctx.pushAll(); }
      const others = this.online().filter((p) => p.id !== t.drawer);
      if (now >= this.until || this.off > 6 || (others.length > 0 && others.every((p) => t.solved.has(p.id)))) return this.reveal();
    }
    if (now < this.until) return;
    if (this.stage === "pick") this.choose(0);
    else if (this.stage === "reveal") {
      if (++this.i < this.turns.length) this.begin();
      else {
        this.i = this.turns.length - 1;
        if (this.turns.filter((x) => x.strokes.length).length >= 2 && this.players.length > 2) { this.stage = "vote"; this.from = now; this.until = now + this.ms(11); this.ctx.pushAll(); }
        else this.ctx.finish();
      }
    } else if (this.stage === "vote") this.ctx.finish();
  }
  private reveal() {
    this.stage = "reveal"; this.until = this.ctx.now() + 6500; this.ctx.cue(this.turn.solved.size ? "good" : "bad");
    if (!this.turn.solved.size && this.players.length > 4) this.ctx.highlight("nobody", [], 4);
    this.ctx.pushAll();
  }
  end() {
    const win = (m: Map<string, number>) => { const c = this.turns.map(() => 0); for (const v of m.values()) c[v]++; const best = Math.max(...c); return best > 0 ? { i: c.indexOf(best), c } : null; };
    const l = win(this.votes.laugh), a = win(this.votes.art);
    if (l) { const d = this.turns[l.i].drawer; this.bonus.set(d, (this.bonus.get(d) ?? 0) + 100); l.c.forEach((n, i) => n && this.ctx.stat(this.turns[i].drawer, "laughs", n)); }
    if (a) { const d = this.turns[a.i].drawer; this.bonus.set(d, (this.bonus.get(d) ?? 0) + 100); this.ctx.stat(d, "creative"); }
  }
  calculateResults(): GameResult[] {
    return this.players.map((p) => {
      let sum = 0, n = 0, drew = false, solved = 0;
      for (const t of this.turns) {
        if (!t.word) continue;
        n++;
        if (t.drawer === p.id) { drew = true; const f = t.solved.size / Math.max(1, this.players.length - 1); sum += t.strokes.length && f > 0 ? clamp(0.4 + f * 0.6, 0, 1) : 0; }
        else { const at = t.solved.get(p.id); if (at !== undefined) { solved++; sum += 0.45 + 0.55 * clamp(1 - at / this.ms(36), 0, 1); } }
      }
      return { id: p.id, played: true, perf: n ? sum / n : 0, bonus: this.bonus.get(p.id) ?? 0, label: drew ? { ky: "Сүрөтчү болдуң", en: "You were the artist" } : { ky: `Тапкан сүрөтүң: ${solved}/${n}`, en: `Drawings guessed: ${solved}/${n}` } };
    });
  }
  private mask() {
    const w = this.turn.word ? this.ctx.t(this.turn.word) : "";
    return [...w].map((c, i) => (c === " " ? " " : this.hinted && i === 0 ? c : "_")).join("");
  }
  private common() {
    const t = this.turn, d = this.byId.get(t.drawer)!;
    return { stage: this.stage, i: this.i + 1, n: this.turns.length, from: this.from, until: this.until, drawer: { id: d.id, nick: d.nick, avatar: d.avatar, color: d.color }, mask: this.stage === "draw" ? this.mask() : "", word: this.stage === "reveal" && t.word ? this.ctx.t(t.word) : null, solved: t.solved.size };
  }
  private gallery() { return this.turns.map((t) => ({ w: t.word && this.ctx.t(t.word), nick: this.byId.get(t.drawer)!.nick, id: t.drawer, s: t.strokes })); }
  hostView() {
    return { ...this.common(), strokes: this.turn.strokes, feed: this.feed, total: this.players.length, gallery: this.stage === "vote" ? this.gallery() : null, voted: Math.max(this.votes.laugh.size, this.votes.art.size) };
  }
  playerView(id: string) {
    const t = this.turn, c = this.common();
    if (!this.byId.has(id)) return null;
    if (this.stage === "vote") return { ...c, role: "vote", gallery: this.gallery().map((g) => ({ ...g, s: slim(g.s) })), laugh: this.votes.laugh.get(id) ?? null, art: this.votes.art.get(id) ?? null };
    if (id === t.drawer) return { ...c, role: "draw", words: this.stage === "pick" ? t.words.map((w) => this.ctx.t(w)) : null, word: t.word && this.ctx.t(t.word), strokes: this.stage === "draw" ? t.strokes : null };
    return { ...c, role: "guess", ok: t.solved.has(id), near: this.near.has(id), tries: this.feed.length };
  }
}
/** Thumbnails for phones: every third point is plenty. */
function slim(s: Stroke[]): Stroke[] {
  return s.map((k) => ({ ...k, p: k.p.length < 24 ? k.p : k.p.filter((_, i) => Math.floor(i / 2) % 3 === 0 || i >= k.p.length - 2) }));
}
