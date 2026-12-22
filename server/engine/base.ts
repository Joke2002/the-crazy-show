import type { ActionMeta, GameContext, GameModule, GamePlayer, GameResult } from "./types.ts";

/** Small helper base: participant lookup and tidy cleanup. */
export abstract class BaseGame implements GameModule {
  protected ctx!: GameContext;
  protected players: GamePlayer[] = [];
  protected byId = new Map<string, GamePlayer>();

  initialize(ctx: GameContext): void {
    this.ctx = ctx;
    this.players = [...ctx.participants];
    this.byId = new Map(this.players.map((p) => [p.id, p]));
    this.setup();
  }
  protected abstract setup(): void;
  abstract start(): void;
  abstract handlePlayerAction(id: string, action: unknown, meta: ActionMeta): void;
  abstract update(dt: number): void;
  end(): void {}
  abstract calculateResults(): GameResult[];
  cleanup(): void { this.players = []; this.byId.clear(); }
  abstract hostView(): unknown;
  abstract playerView(id: string): unknown;

  /** seconds → ms, scaled by pace and events */
  protected ms(sec: number): number { return sec * 1000 * this.ctx.mods.time; }
  protected online(): GamePlayer[] { return this.players.filter((p) => p.online); }
}

export const rnd = (a: number, b: number) => a + Math.random() * (b - a);
export const irnd = (a: number, b: number) => Math.floor(rnd(a, b + 1));
export const pick = <T>(xs: readonly T[]): T => xs[Math.floor(Math.random() * xs.length)];
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export function shuffle<T>(xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
export const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
