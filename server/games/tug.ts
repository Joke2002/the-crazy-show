import type { GameResult } from "../engine/types.ts";
import { BaseGame, clamp, isObj, rnd, shuffle } from "../engine/base.ts";
interface P { id: string; side: 0 | 1; good: number; bad: number; recent: number; tokens: number }
type St = "ready" | "pull" | "hold" | "end";

/** GAME 13. Arkan tartysh, the Kyrgyz rope pull. Hammer on green; a tap on red makes your own side slip. */
export class TugGame extends BaseGame {
  private ps: P[] = []; private idx = new Map<string, P>(); private n = 1; private rounds = 3; private wins = [0, 0]; private st: St = "ready"; private left = 3; private end_ = 0; private pos = 0; private vel = 0; private power = [0, 0]; private winner: number | null = null; private T = 0; private beat = 0;
  protected setup() {
    const teams = this.ctx.settings.mode === "teams" && this.ctx.settings.teamCount === 2;
    this.ps = shuffle(this.players).map((p, i) => ({ id: p.id, side: (teams ? p.team % 2 : i % 2) as 0 | 1, good: 0, bad: 0, recent: 0, tokens: 3 }));
    this.idx = new Map(this.ps.map((p) => [p.id, p])); this.rounds = this.ctx.settings.pace === "fast" ? 2 : 3;
  }
  start() { this.begin(); }
  private begin() { this.pos = 0; this.vel = 0; this.power = [0, 0]; this.winner = null; this.st = "ready"; this.left = 3.4; this.end_ = 0; this.ctx.pushAll(); }
  handlePlayerAction(id: string, a: unknown) {
    const p = this.idx.get(id); if (!p || !isObj(a) || a.t !== 1) return;
    if (p.tokens < 1) return; p.tokens--; // nobody can tap faster than about 9 times a second
    if (this.st === "pull") { p.good++; p.recent = 0.25; this.power[p.side] += 1; }
    else if (this.st === "hold" && this.T - this.beat > 0.38) { p.bad++; this.power[p.side] -= 3; this.ctx.stat(id, "funny"); this.ctx.buzz(id, "bad"); this.ctx.cue("slip", { k: String(p.side) }); }
  }
  update(dtRaw: number) {
    const dt = Math.min(dtRaw, 0.1); this.T += dt; this.left -= dt;
    for (const p of this.ps) { p.tokens = Math.min(3, p.tokens + dt * 9); if (p.recent > 0) p.recent -= dt; }
    const size = [0, 1].map((s) => Math.max(1, this.ps.filter((p) => p.side === s && this.byId.get(p.id)!.online).length));
    if (this.st === "pull" || this.st === "hold") {
      const f = this.power[1] / size[1] - this.power[0] / size[0]; this.power = [0, 0];
      this.vel = this.vel * Math.exp(-dt * 1.6) + f * 5.2 * this.ctx.mods.speed; this.pos = clamp(this.pos + this.vel * dt, -100, 100); this.end_ -= dt;
      if (Math.abs(this.pos) >= 100 || this.end_ <= 0) {
        this.winner = Math.abs(this.pos) < 0.5 ? null : this.pos > 0 ? 1 : 0; if (this.winner !== null) this.wins[this.winner]++;
        this.st = "end"; this.left = 3.4; this.ctx.cue(this.winner === null ? "bad" : "good"); this.ctx.pushAll();
        for (const p of this.ps) this.ctx.buzz(p.id, p.side === this.winner ? "good" : "bad");
      } else if (this.left <= 0) { const hold = this.st === "pull"; this.st = hold ? "hold" : "pull"; this.beat = this.T; this.left = hold ? rnd(0.9, 1.7) : rnd(2, 4.5); this.ctx.cue(hold ? "stare" : "go"); this.ctx.pushAll(); }
    } else if (this.left <= 0) {
      if (this.st === "ready") { this.st = "pull"; this.beat = this.T; this.left = rnd(2.6, 4); this.end_ = 17 * this.ctx.mods.time; this.ctx.cue("go"); this.ctx.pushAll(); }
      else if (++this.n > this.rounds || (this.rounds === 3 && this.wins.includes(2))) this.ctx.finish(); else this.begin();
    }
    this.ctx.frame({ p: [Math.round(this.pos * 10)], a: this.ps.map((p) => (p.recent > 0 ? 1 : 0)), t: Math.max(0, Math.round(this.end_ * 10)) });
  }
  calculateResults(): GameResult[] {
    const best = Math.max(1, ...this.ps.map((p) => p.good - p.bad * 2)), total = Math.max(1, this.wins[0] + this.wins[1]);
    return this.ps.map((p) => ({ id: p.id, played: p.good + p.bad > 0, survived: this.wins[p.side] > this.wins[1 - p.side], perf: 0.5 * (this.wins[p.side] / total) + 0.5 * clamp((p.good - p.bad * 2) / best, 0, 1), label: { ky: `${p.good} жолу тарттың, ${p.bad} жолу тайгаландың`, en: `${p.good} pulls, ${p.bad} slips` } }));
  }
  private common() { return { n: Math.min(this.n, this.rounds), rounds: this.rounds, st: this.st, wins: this.wins, winner: this.winner }; }
  hostView() { return { ...this.common(), order: this.ps.map((q) => { const p = this.byId.get(q.id)!; return { id: p.id, nick: p.nick, avatar: p.avatar, color: p.color, side: q.side }; }) }; }
  playerView(id: string) { const p = this.idx.get(id); return p && { ...this.common(), side: p.side }; }
}
