import { HALF, LAP, TRACKS, obLat, type Obstacle, type ObKind } from "../../shared/race.ts";
import type { GameResult } from "../engine/types.ts";
import { BaseGame, clamp, irnd, isNum, isObj, pick, rnd } from "../engine/base.ts";
import { reversedNow } from "./inputs.ts";

const LAPS = 2, GOAL = LAP * LAPS, VMAX = 262, JUMP = 0.62;
interface P { id: string; s: number; lat: number; v: number; vl: number; steer: number; air: number; stun: number; boost: number; cd: number; done: number; hit: number; turbo: number; mercy: number }

/** GAME 8. Auto-running obstacle race on a closed circuit with a fresh layout every time. */
export class RaceGame extends BaseGame {
  private T = 0; private total = 70; private until = 0; private t0 = 0; private obs: Obstacle[] = []; private track = 0; private flip = false;
  private ps: P[] = []; private idx = new Map<string, P>(); private done = 0; private wind = 0; private windT = 0; private nextEvent = 13; private tick = 0; private jumpQ = new Set<string>(); private boostQ = new Set<string>(); private closing = 0; private used = new Set<string>();

  protected setup() {
    this.total = 70 * this.ctx.mods.time;
    this.track = irnd(0, TRACKS.length - 1); this.flip = Math.random() < 0.5;
    const kinds: ObKind[] = ["hurdle", "gap", "rock", "mud", "ice", "pad", "hammer"];
    let prev: ObKind | null = null;
    for (let s = 620; s < LAP - 260; s += rnd(330, 430) - this.ctx.difficulty * 20) {
      const k: ObKind = pick(kinds.filter((x) => x !== prev)); prev = k;
      const side = pick([-1, 1]);
      const o: Obstacle = { k, s: Math.round(s), len: 26, lat: 0, w: HALF, amp: 0, om: 0, ph: 0 };
      if (k === "gap") o.len = 74;
      if (k === "rock") Object.assign(o, { len: 44, w: 42, amp: 105, om: rnd(1, 1.9), ph: rnd(0, 6) });
      if (k === "hammer") Object.assign(o, { len: 34, w: 66, lat: side * 45, amp: 75, om: rnd(1.6, 2.4), ph: rnd(0, 6) });
      if (k === "mud") Object.assign(o, { len: 130, w: 72, lat: side * 74 });
      if (k === "ice") o.len = 190;
      if (k === "pad") Object.assign(o, { len: 80, w: 44, lat: side * rnd(20, 90) });
      this.obs.push(o);
    }
    const n = this.players.length, perRow = 7;
    this.ps = this.players.map((p, i) => ({ id: p.id, s: -Math.floor(i / perRow) * 24 + Math.ceil(n / perRow) * 24, lat: ((i % perRow) - 3) * 42, v: 0, vl: 0, steer: 0, air: 0, stun: 0, boost: 0, cd: 0, done: 0, hit: 0, turbo: 0, mercy: 0 }));
    this.idx = new Map(this.ps.map((p) => [p.id, p]));
  }
  start() { this.t0 = this.ctx.now(); this.until = this.t0 + this.total * 1000; this.ctx.pushAll(); }

  handlePlayerAction(id: string, a: unknown) {
    const p = this.idx.get(id);
    if (!p || !isObj(a)) return;
    this.used.add(id);
    if (isNum(a.d)) p.steer = clamp(Math.round(a.d), -1, 1);
    if (a.j === 1) this.jumpQ.add(id);
    if (a.b === 1) this.boostQ.add(id);
  }

  update(dtRaw: number) {
    const dt = Math.min(dtRaw, 0.1), sp = this.ctx.mods.speed;
    this.T += dt; this.tick++;
    const rev = reversedNow(this.ctx.mods.reverse, this.T, this.total);
    this.nextEvent -= dt;
    if (this.windT > 0) { this.windT -= dt; if (this.windT <= 0) { this.wind = 0; this.ctx.pushAll(); } }
    else if (this.nextEvent <= 0) {
      this.nextEvent = 14;
      if (Math.random() < 0.6) { this.wind = pick([-1, 1]); this.windT = 3.5; this.ctx.cue("wind", { dir: this.wind }); this.ctx.pushAll(); }
      else {
        // tailwind for the slowest quarter: keeps the pack together, never overtakes for anybody
        const back = [...this.ps].filter((p) => !p.done).sort((a, b) => a.s - b.s).slice(0, Math.ceil(this.ps.length / 4));
        for (const p of back) { p.turbo = 3; this.ctx.buzz(p.id, "good"); }
        this.ctx.cue("tailwind");
      }
    }
    const time = (this.ctx.now() - this.t0) / 1000;
    for (const p of this.ps) this.move(p, dt, sp, rev, time);
    this.jumpQ.clear(); this.boostQ.clear();
    if (this.tick % 2 === 0) {
      const sorted = [...this.ps].sort((a, b) => (a.done && b.done ? a.done - b.done : a.done ? -1 : b.done ? 1 : b.s - a.s));
      const pos = new Map(sorted.map((p, i) => [p.id, i + 1]));
      for (let i = 0; i < sorted.length; i++) {
        const p = sorted[i];
        if (p.done && this.tick % 20) continue;
        const near = [sorted[i - 1], sorted[i + 1]].filter((q): q is P => !!q && Math.abs(q.s - p.s) < 600);
        this.ctx.tell(p.id, [Math.round(p.s), Math.round(p.lat), this.zOf(p), p.stun > 0 ? 1 : 0, pos.get(p.id)!, p.cd > 0 ? Math.round(p.cd * 10) : 0, p.boost > 0 || p.turbo > 0 ? 1 : 0, ...near.flatMap((q) => [Math.round(q.s), Math.round(q.lat), this.byId.get(q.id)!.avatar, this.byId.get(q.id)!.color])]);
      }
    }
    this.ctx.frame({ p: this.ps.flatMap((p) => [Math.round(p.s), Math.round(p.lat), this.zOf(p), (p.stun > 0 ? 1 : 0) + (p.done ? 2 : 0) + (p.boost > 0 || p.turbo > 0 ? 4 : 0)]) });
    const racing = this.ps.filter((p) => !p.done && this.byId.get(p.id)!.online);
    if (this.done >= Math.ceil(this.ps.length * 0.6) && !this.closing) { this.closing = this.T + 12; this.until = Math.min(this.until, this.ctx.now() + 12000); this.ctx.pushAll(); this.ctx.cue("hurry"); }
    if (!racing.length || this.T >= this.total || (this.closing && this.T >= this.closing)) this.ctx.finish();
  }
  private zOf(p: P) { return p.air > 0 ? Math.round(Math.sin((1 - p.air / JUMP) * Math.PI) * 100) : 0; }

  private move(p: P, dt: number, sp: number, rev: boolean, time: number) {
    if (p.done) return;
    p.cd -= dt; p.mercy -= dt;
    if (p.stun > 0) { p.stun -= dt; p.v = 0; return; }
    if (this.boostQ.has(p.id) && p.cd <= 0) { p.boost = 1.15; p.cd = 5; this.ctx.cue("boost", { id: p.id }); }
    if (this.jumpQ.has(p.id) && p.air <= 0) { p.air = JUMP; this.ctx.cue("hop"); }
    p.boost -= dt; p.turbo -= dt; if (p.air > 0) p.air -= dt;
    const seg = ((p.s % LAP) + LAP) % LAP;
    let max = VMAX * sp, grip = 9;
    for (const o of this.obs) {
      const d = seg - o.s;
      if (d < -10 || d > o.len) continue;
      const inLat = Math.abs(p.lat - obLat(o, time)) < o.w + 12;
      if (p.air > 0) continue;
      if (o.k === "mud" && inLat) max *= 0.5;
      else if (o.k === "ice") grip = 1.1;
      else if (o.k === "pad" && inLat) { if (p.boost < 0.5) this.ctx.buzz(p.id, "good"); p.boost = Math.max(p.boost, 0.9); }
      else if (p.mercy <= 0 && o.k === "hurdle") this.crash(p, 0.55);
      else if (p.mercy <= 0 && o.k === "gap" && d > 8 && d < o.len - 8) { this.crash(p, 1.05); this.ctx.stat(p.id, "falls"); }
      else if (p.mercy <= 0 && (o.k === "rock" || o.k === "hammer") && inLat) this.crash(p, 0.7);
    }
    if (p.stun > 0) return;
    if (p.boost > 0) max *= 1.6;
    if (p.turbo > 0) max *= 1.3;
    p.v += (max - p.v) * Math.min(1, dt * 4);
    const want = (rev ? -p.steer : p.steer) * 235;
    p.vl += (want - p.vl) * Math.min(1, dt * grip);
    p.lat += (p.vl + this.wind * 70) * dt;
    if (Math.abs(p.lat) > HALF - 14) { p.lat = clamp(p.lat, -HALF + 14, HALF - 14); p.vl *= -0.3; }
    p.s += p.v * dt;
    if (p.s >= GOAL) {
      const over = (p.s - GOAL) / Math.max(60, p.v);
      p.done = this.T - over; this.done++;
      this.ctx.buzz(p.id, "good"); this.ctx.cue("finish", { id: p.id, place: this.done }); this.ctx.pushPlayer(p.id); this.ctx.pushHost();
      const left = this.total - this.T;
      if (left < 3) this.ctx.highlight("closeCall", [p.id], 5, { s: Math.max(1, Math.ceil(left)) });
    }
  }
  private crash(p: P, stun: number) {
    p.stun = stun; p.v = 0; p.vl = 0; p.mercy = stun + 0.9; p.hit++; p.boost = 0;
    if (p.hit % 4 === 0) this.ctx.stat(p.id, "funny");
    this.ctx.buzz(p.id, "hit"); this.ctx.cue("crash", { id: p.id });
  }

  end() {
    const f = this.ps.filter((p) => p.done).sort((a, b) => a.done - b.done);
    if (f.length > 1 && f[1].done - f[0].done < 0.35) this.ctx.highlight("photoFinish", [f[0].id, f[1].id], 7, { ms: Math.max(1, Math.round((f[1].done - f[0].done) * 1000)) });
  }
  calculateResults(): GameResult[] {
    const fin = this.ps.filter((p) => p.done).sort((a, b) => a.done - b.done);
    const best = fin[0]?.done ?? this.T;
    const far = Math.max(1, ...this.ps.map((p) => p.s));
    return this.ps.map((p) => ({
      id: p.id, played: this.used.has(p.id), survived: !!p.done,
      perf: p.done ? 0.5 + 0.5 * clamp(1 - (p.done - best) / 20, 0, 1) : 0.5 * clamp(p.s / Math.min(GOAL, far), 0, 1),
      label: p.done ? { ky: `Мара: ${p.done.toFixed(1)} сек`, en: `Finished in ${p.done.toFixed(1)}s` } : { ky: `Жолдун ${Math.round((p.s / GOAL) * 100)}%ын өттүң`, en: `Covered ${Math.round((p.s / GOAL) * 100)}% of the track` },
    }));
  }
  private common() { return { until: this.until, t0: this.t0, obs: this.obs, laps: LAPS, wind: this.wind }; }
  hostView() {
    return { ...this.common(), track: this.track, flip: this.flip, done: this.done, order: this.players.map((p) => ({ id: p.id, nick: p.nick, avatar: p.avatar, color: p.color })) };
  }
  playerView(id: string) { const p = this.idx.get(id); return p && { ...this.common(), done: p.done ? 1 : 0, n: this.ps.length }; }
}
