import type { GameResult } from "../engine/types.ts";
import { BaseGame, clamp, pick, rnd } from "../engine/base.ts";
import { Inputs, reversedNow } from "./inputs.ts";

const CX = 800, CY = 455, AX = 700, AY = 390;
type Power = "big" | "turbo" | "blast";
interface Item { x: number; y: number; k: Power; id: number }
interface P { id: string; x: number; y: number; vx: number; vy: number; st: 0 | 1 | 2; t: number; big: number; turbo: number; cd: number; safe: number; by: string | null; byT: number; ko: number; falls: number; alive: number }

/** GAME 5. Sumo with exaggerated knockback on a shrinking island. */
export class WobbleGame extends BaseGame {
  private T = 0; private total = 60; private until = 0; private size = 1;
  private ps: P[] = []; private idx = new Map<string, P>(); private items: Item[] = []; private nextItem = 4; private itemId = 1;
  private ice: { x: number; y: number; r: number }[] = []; private bar = 0; private inputs = new Inputs(); private last = -1; private finaleOn = false; private r = 30;

  protected setup() {
    this.total = 60 * this.ctx.mods.time;
    this.r = this.players.length > 30 ? 26 : 32;
    const n = this.players.length;
    this.ps = this.players.map((p, i) => {
      const a = (i / n) * Math.PI * 2 * 3, d = 0.45 + 0.4 * ((i % 3) / 2);
      return { id: p.id, x: CX + Math.cos(a) * AX * d, y: CY + Math.sin(a) * AY * d, vx: 0, vy: 0, st: 0, t: 0, big: 0, turbo: 0, cd: 0, safe: 3, by: null, byT: 0, ko: 0, falls: 0, alive: 0 };
    });
    this.idx = new Map(this.ps.map((p) => [p.id, p]));
    this.ice = [0, 1, 2].map((i) => ({ x: CX + Math.cos(i * 2.1 + 0.6) * AX * 0.5, y: CY + Math.sin(i * 2.1 + 0.6) * AY * 0.5, r: 105 }));
  }
  start() { this.until = this.ctx.now() + this.total * 1000; this.ctx.pushAll(); }
  handlePlayerAction(id: string, a: unknown) {
    if (this.inputs.apply(id, a, this.ctx.now()) === "ping") this.ctx.cue("ping", { id });
  }

  update(dtRaw: number) {
    const dt = Math.min(dtRaw, 0.1);
    this.T += dt;
    const left = this.total - this.T;
    if (!this.finaleOn && left < 18) { this.finaleOn = true; this.ctx.cue("sudden"); }
    this.size = left < 18 ? clamp(0.72 - (18 - left) * 0.026, 0.28, 0.72) : clamp(1 - (this.T / this.total) * 0.38, 0.72, 1);
    this.bar += dt * 0.85 * this.ctx.mods.speed;
    this.nextItem -= dt;
    if (this.nextItem <= 0 && this.items.length < 4) {
      this.nextItem = 4.5;
      const a = rnd(0, 6.28), d = rnd(0.25, 0.8) * this.size;
      this.items.push({ x: CX + Math.cos(a) * AX * d, y: CY + Math.sin(a) * AY * d, k: pick(["big", "turbo", "blast"] as const), id: this.itemId++ });
      this.ctx.cue("item");
    }
    for (let k = 0; k < 3; k++) this.step(dt / 3, left);
    const alive = this.ps.filter((p) => p.st !== 2).length;
    if (alive !== this.last) { this.last = alive; this.ctx.pushHost(); }
    this.ctx.frame({
      z: Math.round(this.size * 1000), b: Math.round(this.bar * 1000) / 1000,
      i: this.items.flatMap((i) => [i.id, Math.round(i.x), Math.round(i.y), i.k === "big" ? 0 : i.k === "turbo" ? 1 : 2]),
      p: this.ps.flatMap((p) => [Math.round(p.x), Math.round(p.y), p.st === 1 ? Math.round((1 - p.t / 2.2) * 100) : 0, p.st + (p.safe > 0 ? 4 : 0) + (p.big > 0 ? 8 : 0) + (p.turbo > 0 ? 16 : 0)]),
    });
    if (left <= 0 || (alive <= 1 && this.T > 6 && this.ps.length > 1 && (this.finaleOn || this.ctx.mods.sudden)) || alive === 0) this.ctx.finish();
  }

  private step(dt: number, left: number) {
    const sp = this.ctx.mods.speed, rev = reversedNow(this.ctx.mods.reverse, this.T, this.total);
    const live: P[] = [];
    for (const p of this.ps) {
      const m = this.inputs.move(p.id, rev), btn = this.inputs.take(p.id);
      if (p.st === 1) {
        p.t -= dt; p.x += p.vx * dt * 0.4; p.y += p.vy * dt * 0.4;
        if (p.t <= 0) {
          if (left > 18 && !this.ctx.mods.sudden) {
            const a = rnd(0, 6.28);
            Object.assign(p, { st: 0, x: CX + Math.cos(a) * 120, y: CY + Math.sin(a) * 90, vx: 0, vy: 0, safe: 1.5, by: null });
            this.ctx.buzz(p.id, "go");
          } else p.st = 2;
          this.ctx.pushPlayer(p.id);
        }
        continue;
      }
      if (p.st === 2) continue;
      p.alive += dt; p.cd -= dt; p.big -= dt; p.turbo -= dt; p.safe -= dt;
      const onIce = this.ice.some((c) => Math.hypot(p.x - c.x, (p.y - c.y) * 1.4) < c.r);
      const acc = (p.turbo > 0 ? 1500 : 980) * sp * (onIce ? 0.45 : 1);
      p.vx += m.x * acc * dt; p.vy += m.y * acc * dt;
      if (btn && p.cd <= 0) {
        const l = Math.hypot(m.x, m.y);
        const dx = l > 0.15 ? m.x / l : Math.sign(p.vx) || 1, dy = l > 0.15 ? m.y / l : 0;
        p.vx += dx * 520; p.vy += dy * 520; p.cd = 1.1; this.ctx.cue("dash", { id: p.id });
      }
      const fr = Math.exp(-(onIce ? 0.7 : 3.6) * dt);
      p.vx *= fr; p.vy *= fr;
      p.x += p.vx * dt; p.y += p.vy * dt;
      live.push(p);
    }
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) this.collide(live[i], live[j]);
    // the spinning bar in the middle: a fair obstacle, everybody sees it coming
    const bx = Math.cos(this.bar), by = Math.sin(this.bar), len = 210;
    for (const p of live) {
      const rx = p.x - CX, ry = p.y - CY, along = clamp(rx * bx + ry * by, -len, len);
      const nx = rx - bx * along, ny = ry - by * along, d = Math.hypot(nx, ny), rad = this.r + 15;
      if (d < rad && d > 0.01 && p.safe <= 0) {
        const push = 330 + Math.abs(along) * 1.5;
        p.x += (nx / d) * (rad - d); p.y += (ny / d) * (rad - d);
        p.vx += (nx / d) * push; p.vy += (ny / d) * push;
        this.ctx.cue("bonk", { x: Math.round(p.x), y: Math.round(p.y) }); this.ctx.buzz(p.id, "hit");
      }
      const it = this.items.findIndex((q) => Math.hypot(q.x - p.x, q.y - p.y) < this.r + 24);
      if (it >= 0) this.grab(p, this.items.splice(it, 1)[0], live);
      const ex = (p.x - CX) / (AX * this.size), ey = (p.y - CY) / (AY * this.size);
      if (ex * ex + ey * ey > 1) {
        if (p.safe > 0) { p.x = CX + (p.x - CX) * 0.97; p.y = CY + (p.y - CY) * 0.97; }
        else this.fall(p, left);
      }
    }
  }
  private collide(a: P, b: P) {
    const ra = this.r * (a.big > 0 ? 1.6 : 1), rb = this.r * (b.big > 0 ? 1.6 : 1);
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d >= ra + rb || d < 0.01) return;
    const nx = dx / d, ny = dy / d, over = ra + rb - d;
    const ma = a.big > 0 ? 3.2 : 1, mb = b.big > 0 ? 3.2 : 1, sum = ma + mb;
    a.x -= nx * over * (mb / sum); a.y -= ny * over * (mb / sum);
    b.x += nx * over * (ma / sum); b.y += ny * over * (ma / sum);
    const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (rel <= 0) return;
    const j = rel * 1.75; // more bounce than physics allows: that is the joke
    a.vx -= nx * j * (mb / sum); a.vy -= ny * j * (mb / sum);
    b.vx += nx * j * (ma / sum); b.vy += ny * j * (ma / sum);
    if (rel > 140) {
      const aHits = Math.hypot(a.vx, a.vy) < Math.hypot(b.vx, b.vy);
      if (aHits) { b.by = a.id; b.byT = this.T; } else { a.by = b.id; a.byT = this.T; }
      if (rel > 330) { this.ctx.cue("bonk", { x: Math.round((a.x + b.x) / 2), y: Math.round((a.y + b.y) / 2) }); this.ctx.buzz(a.id, "hit"); this.ctx.buzz(b.id, "hit"); }
    }
  }
  private grab(p: P, it: Item, live: P[]) {
    this.ctx.stat(p.id, "chaos"); this.ctx.buzz(p.id, "good"); this.ctx.cue("power", { id: p.id, k: it.k });
    if (it.k === "big") p.big = 6;
    else if (it.k === "turbo") p.turbo = 5;
    else for (const q of live) {
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (q !== p && d < 230 && d > 1 && q.safe <= 0) { const f = 900 * (1 - d / 260); q.vx += ((q.x - p.x) / d) * f; q.vy += ((q.y - p.y) / d) * f; q.by = p.id; q.byT = this.T; }
    }
  }
  private fall(p: P, left: number) {
    p.st = 1; p.t = 2.2; p.falls++; p.big = p.turbo = 0;
    this.ctx.stat(p.id, "falls"); this.ctx.buzz(p.id, "bad"); this.ctx.cue("fall", { id: p.id });
    const k = p.by && this.T - p.byT < 3 ? this.idx.get(p.by) : undefined;
    if (k) {
      k.ko++; this.ctx.stat(k.id, "ko"); this.ctx.buzz(k.id, "good"); this.ctx.cue("ko", { a: k.id, b: p.id });
      if (k.st !== 0) this.ctx.highlight("helpedEnemy", [p.id, k.id], 4);
      if (k.ko >= 3) this.ctx.highlight("tripleKo", [k.id], 4 + k.ko, { n: k.ko });
      this.ctx.pushPlayer(k.id);
    }
    if (left > 0 && left < 5) this.ctx.highlight("lastSecondFall", [p.id], 7 - left, { s: Math.ceil(left) });
    this.ctx.pushPlayer(p.id);
  }

  calculateResults(): GameResult[] {
    const maxA = Math.max(1, ...this.ps.map((p) => p.alive)), maxK = Math.max(3, ...this.ps.map((p) => p.ko));
    const up = this.ps.filter((p) => p.st === 0);
    return this.ps.map((p) => {
      const survived = p.st === 0;
      if (this.inputs.used.has(p.id)) this.ctx.stat(p.id, "survive", p.alive);
      return {
        id: p.id, played: this.inputs.used.has(p.id), survived,
        perf: 0.45 * (p.alive / maxA) + 0.4 * (p.ko / maxK) + (survived ? 0.15 : 0), bonus: survived && up.length === 1 ? 150 : 0,
        label: { ky: `Кулатканың: ${p.ko}, кулаганың: ${p.falls}`, en: `Knockouts: ${p.ko}, falls: ${p.falls}` },
      };
    });
  }
  hostView() {
    return {
      until: this.until, alive: this.ps.filter((p) => p.st !== 2).length, r: this.r, ice: this.ice, arena: [CX, CY, AX, AY],
      order: this.players.map((p) => ({ id: p.id, nick: p.nick, avatar: p.avatar, color: p.color })),
    };
  }
  playerView(id: string) {
    const p = this.idx.get(id);
    return p && { until: this.until, st: p.st, ko: p.ko, button: "dash", falls: p.falls };
  }
}
