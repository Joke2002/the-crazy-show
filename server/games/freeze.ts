import type { GameResult } from "../engine/types.ts";
import { BaseGame, clamp, isObj, rnd } from "../engine/base.ts";

type St = "go" | "turn" | "look";
interface P { id: string; x: number; v: number; hold: boolean; stun: number; done: number; caught: number; used: boolean }
export const FREEZE_GOAL = 1000;

/** GAME 11. Hold to run; let go before Duudu turns around. */
export class FreezeGame extends BaseGame {
  private T = 0; private total = 62; private until = 0; private st: St = "go"; private left = 3.2; private lookFor = 0; private fake = false; private ps: P[] = []; private idx = new Map<string, P>(); private done = 0; private tick = 0; private closing = 0;
  protected setup() {
    this.total = 62 * this.ctx.mods.time;
    this.ps = this.players.map((p) => ({ id: p.id, x: 0, v: 0, hold: false, stun: 0, done: 0, caught: 0, used: false }));
    this.idx = new Map(this.ps.map((p) => [p.id, p]));
  }
  start() { this.until = this.ctx.now() + this.total * 1000; this.ctx.pushAll(); }
  handlePlayerAction(id: string, a: unknown) {
    const p = this.idx.get(id); if (!p || !isObj(a) || p.done) return;
    if (a.h === 1) { p.hold = true; p.used = true; } else if (a.h === 0) p.hold = false;
  }
  update(dtRaw: number) {
    const dt = Math.min(dtRaw, 0.1), sp = this.ctx.mods.speed; this.T += dt; this.tick++; this.left -= dt;
    if (this.left <= 0) this.next();
    if (this.st === "look") this.lookFor += dt;
    for (const p of this.ps) {
      if (p.done) continue;
      if (p.stun > 0) { p.stun -= dt; p.v = 0; continue; }
      const max = 37 * sp / this.ctx.mods.time;
      p.v += ((p.hold ? max : 0) - p.v) * Math.min(1, dt * (p.hold ? 3 : 9));
      p.x += p.v * dt;
      // grace: human reaction plus this phone's share of latency is already inside the "turn" warning
      if (this.st === "look" && this.lookFor > 0.28 && p.hold && this.byId.get(p.id)!.online) this.caught(p);
      if (p.x >= FREEZE_GOAL) {
        p.x = FREEZE_GOAL; p.done = this.T; this.done++;
        this.ctx.buzz(p.id, "good"); this.ctx.cue("finish", { id: p.id }); this.ctx.pushPlayer(p.id); this.ctx.pushHost();
        const l = this.total - this.T; if (l < 3) this.ctx.highlight("closeCall", [p.id], 5, { s: Math.max(1, Math.ceil(l)) });
      }
    }
    this.ctx.frame({ p: this.ps.flatMap((p) => [Math.round(p.x), p.stun > 0 ? 1 : p.done ? 2 : p.v > 4 ? 3 : 0]) });
    const racing = this.ps.filter((p) => !p.done && this.byId.get(p.id)!.online);
    if (this.done >= Math.ceil(this.ps.length * 0.6) && !this.closing) { this.closing = this.T + 10; this.until = Math.min(this.until, this.ctx.now() + 10000); this.ctx.pushAll(); this.ctx.cue("hurry"); }
    if (!racing.length || this.T >= this.total || (this.closing && this.T >= this.closing)) this.ctx.finish();
  }
  private next() {
    const sp = this.ctx.mods.speed;
    if (this.st === "go") { this.st = "turn"; this.fake = Math.random() < 0.12 + this.ctx.difficulty * 0.08; this.left = rnd(0.55, 0.8) / Math.sqrt(sp); this.ctx.cue("creak"); }
    else if (this.st === "turn" && !this.fake) { this.st = "look"; this.lookFor = 0; this.left = rnd(1.3, 2.6); this.ctx.cue("stare"); }
    else { this.st = "go"; this.left = rnd(1.5, 4.2) / sp; this.ctx.cue("hum"); }
    this.ctx.pushAll();
  }
  private caught(p: P) {
    p.caught++; p.x = this.ctx.mods.sudden ? 0 : Math.max(0, p.x - 170); p.v = 0; p.stun = 1.3; p.hold = false;
    this.ctx.stat(p.id, "falls"); this.ctx.buzz(p.id, "bad"); this.ctx.cue("caught", { id: p.id }); this.ctx.pushPlayer(p.id);
    if (p.x > 760) this.ctx.highlight("lastSecondFall", [p.id], 3, { s: Math.max(1, Math.round(this.total - this.T)) });
  }
  calculateResults(): GameResult[] {
    const best = Math.min(...this.ps.filter((p) => p.done).map((p) => p.done), this.T);
    return this.ps.map((p) => {
      if (p.used && !p.caught && p.done) this.ctx.highlight("perfect", [p.id], 3);
      return { id: p.id, played: p.used, survived: !!p.done, bonus: p.done && !p.caught ? 60 : 0, perf: p.done ? 0.55 + 0.45 * clamp(1 - (p.done - best) / 25, 0, 1) : 0.5 * (p.x / FREEZE_GOAL),
        label: p.done ? { ky: `Мара: ${p.done.toFixed(1)} сек, ${p.caught} жолу карматтың`, en: `Finished in ${p.done.toFixed(1)}s, caught ${p.caught} times` } : { ky: `Жолдун ${Math.round(p.x / 10)}%ын өттүң, ${p.caught} жолу карматтың`, en: `Covered ${Math.round(p.x / 10)}%, caught ${p.caught} times` } };
    });
  }
  hostView() { return { until: this.until, st: this.st, done: this.done, order: this.players.map((p) => ({ id: p.id, nick: p.nick, avatar: p.avatar, color: p.color })) }; }
  playerView(id: string) { const p = this.idx.get(id); return p && { until: this.until, st: this.st, done: !!p.done, caught: p.caught, stun: p.stun > 0 ? Math.round(this.ctx.now() + p.stun * 1000) : 0 }; }
}
