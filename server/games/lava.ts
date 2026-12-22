import type { GameResult } from "../engine/types.ts";
import { BaseGame, clamp, pick, rnd } from "../engine/base.ts";
import { Inputs, reversedNow } from "./inputs.ts";

const W = 1600, H = 900, COLS = 8, ROWS = 5, TW = 158, TH = 132;
const SPEED = 250, AIR = 0.58, AIR_SPEED = 400;
const SAFE = 0, WARN = 1, SUNK = 2;
const ALIVE = 0, BURN = 1, GHOST = 2;

interface Tile { bx: number; by: number; x: number; y: number; vx: number; vy: number; kind: 0 | 1 | 2; ph: number; st: number; t: number; by_: string | null; byT: number; rot: number }
interface P { id: string; x: number; y: number; air: number; dx: number; dy: number; st: number; t: number; lives: number; safe: number; alive: number; off: number; cd: number; falls: number; lastTile: Tile | null }

/** GAME 1. Server-side arena: tiles shake, sink, drift and spin; players hop between them. */
export class LavaGame extends BaseGame {
  private T = 0; private total = 60; private until = 0;
  private tiles: Tile[] = []; private ps: P[] = []; private inputs = new Inputs();
  private nextDrop = 3; private last = -1; private finaleOn = false;

  protected setup() {
    this.total = 60 * this.ctx.mods.time;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const kind = Math.random() < 0.12 ? 1 : Math.random() < 0.1 ? 2 : 0;
      const bx = 130 + c * 191.5, by = 115 + r * 167;
      this.tiles.push({ bx, by, x: bx, y: by, vx: 0, vy: 0, kind, ph: rnd(0, 6.28), st: SAFE, t: 0, by_: null, byT: 0, rot: 0 });
    }
    // respawns are free until the final 16 seconds; only the Sudden Death event takes them away
    const lives = this.ctx.mods.sudden ? 1 : 99;
    this.ps = this.players.map((p, i) => {
      const tl = this.tiles[(i * 7) % this.tiles.length];
      return { id: p.id, x: tl.x + rnd(-40, 40), y: tl.y + rnd(-30, 30), air: 0, dx: 0, dy: 0, st: ALIVE, t: 0, lives, safe: 3, alive: 0, off: 0, cd: 0, falls: 0, lastTile: tl };
    });
  }
  start() { this.until = this.ctx.now() + this.total * 1000; this.ctx.pushAll(); }

  handlePlayerAction(id: string, a: unknown) {
    if (this.inputs.apply(id, a, this.ctx.now()) === "ping") this.ctx.cue("ping", { id });
  }

  update(dtRaw: number) {
    const dt = Math.min(dtRaw, 0.1);
    this.T += dt;
    const left = this.total - this.T;
    if (!this.finaleOn && left < 16) { this.finaleOn = true; this.ctx.cue("sudden"); }
    this.updateTiles(dt, left);
    for (let k = 0; k < 2; k++) this.updatePlayers(dt / 2, left);
    const alive = this.ps.filter((p) => p.st !== GHOST);
    if (alive.length !== this.last) { this.last = alive.length; this.ctx.pushHost(); }
    this.ctx.frame({
      p: this.ps.flatMap((p) => [Math.round(p.x), Math.round(p.y), p.air > 0 ? Math.round(Math.sin((1 - p.air / AIR) * Math.PI) * 100) : 0, p.st + (p.safe > 0 ? 4 : 0)]),
      t: this.tiles.flatMap((t) => [Math.round(t.x), Math.round(t.y), t.st, Math.round(t.rot * 100)]),
    });
    if (left <= 0 || (alive.length <= 1 && this.T > 6 && this.ps.length > 1 && (this.finaleOn || this.ctx.mods.sudden)) || alive.length === 0) this.ctx.finish();
  }

  private updateTiles(dt: number, left: number) {
    const sp = this.ctx.mods.speed, prog = clamp(this.T / this.total, 0, 1);
    for (const t of this.tiles) {
      const ox = t.x, oy = t.y;
      if (t.kind === 1) { t.x = t.bx + Math.sin(this.T * 0.9 * sp + t.ph) * 60; t.y = t.by + Math.cos(this.T * 0.7 * sp + t.ph) * 22; }
      if (t.kind === 2) t.rot += dt * 1.1 * sp;
      t.vx = (t.x - ox) / dt; t.vy = (t.y - oy) / dt;
      if (t.st !== SAFE) {
        t.t -= dt;
        if (t.t <= 0) {
          if (t.st === WARN) { t.st = SUNK; t.t = left < 16 ? 99 : rnd(3, 5.5); }
          else { t.st = SAFE; t.by_ = null; }
        }
      }
    }
    this.nextDrop -= dt;
    if (this.nextDrop <= 0) {
      this.nextDrop = (3 - prog * 1.5) / sp;
      const safe = this.tiles.filter((t) => t.st === SAFE);
      const floor = left < 16 ? 2 : Math.round(26 - prog * 16);
      const n = clamp(Math.round(4 + prog * 5), 0, Math.max(0, safe.length - floor));
      for (let i = 0; i < n; i++) { const t = safe.splice(Math.floor(Math.random() * safe.length), 1)[0]; if (t) this.warn(t, null); }
      if (n) this.ctx.cue("rumble");
    }
  }
  private warn(t: Tile, by: string | null) { t.st = WARN; t.t = (this.finaleOn ? 1.1 : 1.7) / this.ctx.mods.speed; t.by_ = by; t.byT = this.T; }
  private tileAt(x: number, y: number) {
    for (const t of this.tiles) if (t.st !== SUNK && Math.abs(x - t.x) < TW / 2 + 9 && Math.abs(y - t.y) < TH / 2 + 9) return t;
    return null;
  }

  private updatePlayers(dt: number, left: number) {
    const rev = reversedNow(this.ctx.mods.reverse, this.T, this.total);
    for (const p of this.ps) {
      const m = this.inputs.move(p.id, rev);
      const btn = this.inputs.take(p.id);
      if (p.cd > 0) p.cd -= dt;
      if (p.st === GHOST) {
        p.x = clamp(p.x + m.x * 300 * dt, 20, W - 20); p.y = clamp(p.y + m.y * 300 * dt, 20, H - 20);
        if (btn && p.cd <= 0) {
          const t = this.tileAt(p.x, p.y);
          if (t && t.st === SAFE && this.tiles.filter((q) => q.st === SAFE).length > 3) {
            this.warn(t, p.id); p.cd = 6; this.ctx.stat(p.id, "chaos"); this.ctx.cue("curse", { x: t.x, y: t.y }); this.ctx.pushPlayer(p.id);
          }
        }
        continue;
      }
      if (p.st === BURN) {
        p.t -= dt;
        if (p.t <= 0) {
          if (p.lives > 0 && left > 16) this.respawn(p);
          else { p.st = GHOST; this.ctx.pushPlayer(p.id); }
        }
        continue;
      }
      p.alive += dt;
      if (p.safe > 0) p.safe -= dt;
      if (p.air > 0) {
        p.air -= dt; p.x += p.dx * AIR_SPEED * dt; p.y += p.dy * AIR_SPEED * dt;
      } else {
        const t = this.tileAt(p.x, p.y);
        if (t) {
          p.off = 0; p.lastTile = t;
          p.x += t.vx * dt; p.y += t.vy * dt;
          if (t.kind === 2) { const a = 1.1 * this.ctx.mods.speed * dt, rx = p.x - t.x, ry = p.y - t.y; p.x = t.x + rx * Math.cos(a) - ry * Math.sin(a); p.y = t.y + rx * Math.sin(a) + ry * Math.cos(a); }
        } else p.off += dt;
        p.x += m.x * SPEED * dt; p.y += m.y * SPEED * dt;
        if (btn) { p.air = AIR; const l = Math.hypot(m.x, m.y); p.dx = l > 0.2 ? m.x / l : 0; p.dy = l > 0.2 ? m.y / l : 0; p.off = 0; }
        else if (p.off > 0.1 && p.safe <= 0) this.burn(p, left);
      }
      p.x = clamp(p.x, 24, W - 24); p.y = clamp(p.y, 24, H - 24);
    }
  }
  private burn(p: P, left: number) {
    p.st = BURN; p.t = 1.6; p.lives--; p.falls++;
    this.ctx.stat(p.id, "falls"); this.ctx.buzz(p.id, "hit"); this.ctx.cue("burn", { id: p.id });
    if (left > 0 && left < 6) this.ctx.highlight("lastSecondFall", [p.id], 7 - left, { s: Math.ceil(left) });
    const g = p.lastTile;
    if (g?.by_ && g.by_ !== p.id && this.T - g.byT < 4) { this.ctx.stat(g.by_, "chaos", 2); this.ctx.highlight("ghostRevenge", [g.by_, p.id], 5); }
    this.ctx.pushPlayer(p.id);
  }
  private respawn(p: P) {
    const t = pick(this.tiles.filter((q) => q.st === SAFE)) ?? pick(this.tiles);
    p.st = ALIVE; p.x = t.x; p.y = t.y; p.safe = 1.8; p.off = 0; p.air = 0;
    this.ctx.buzz(p.id, "go"); this.ctx.pushPlayer(p.id);
  }

  end() {
    const up = this.ps.filter((p) => p.st === ALIVE);
    if (up.length === 1 && this.ps.length > 2) this.ctx.cue("solo", { id: up[0].id });
  }
  calculateResults(): GameResult[] {
    const max = Math.max(1, ...this.ps.map((p) => p.alive));
    const up = this.ps.filter((p) => p.st === ALIVE);
    return this.ps.map((p) => {
      if (this.inputs.used.has(p.id)) this.ctx.stat(p.id, "survive", p.alive);
      const survived = p.st === ALIVE;
      return {
        id: p.id, played: this.inputs.used.has(p.id), survived,
        perf: 0.85 * (p.alive / max) + (survived ? 0.15 : 0), bonus: survived && up.length === 1 ? 150 : 0,
        label: { ky: `${Math.round(p.alive)} секунд чыдадың`, en: `You lasted ${Math.round(p.alive)} seconds` },
      };
    });
  }
  hostView() {
    return {
      until: this.until, tile: [TW, TH], alive: this.ps.filter((p) => p.st !== GHOST).length,
      order: this.players.map((p) => ({ id: p.id, nick: p.nick, avatar: p.avatar, color: p.color })),
      kinds: this.tiles.map((t) => t.kind),
    };
  }
  playerView(id: string) {
    const p = this.ps.find((q) => q.id === id);
    return p && { until: this.until, st: p.st, lives: p.lives > 9 ? null : p.lives, button: p.st === GHOST ? "curse" : "jump", cd: p.cd > 0 ? Math.round(this.ctx.now() + p.cd * 1000) : 0 };
  }
}
