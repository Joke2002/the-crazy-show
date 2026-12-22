import { EVENTS, GAMES, PACE } from "../../shared/games.ts";
import type { EventId, GameId, Settings } from "../../shared/types.ts";
import type { Modifiers } from "./types.ts";

export function modifiersFor(settings: Settings, event: EventId | null): Modifiers {
  return {
    speed: (event === "chaos" ? 1.35 : 1) * (0.85 + settings.difficulty * 0.075),
    time: PACE[settings.pace] * (event === "speedup" ? 0.7 : 1),
    reverse: event === "reverse",
    sudden: event === "sudden",
  };
}

/** Weighted draw among the events this game supports. Never in round 1, never the same event twice in a row. */
export function drawEvent(settings: Settings, game: GameId, round: number, last: EventId | null, rand = Math.random): EventId | null {
  if (!settings.events || round <= 1 || rand() > 0.5) return null;
  const pool = GAMES[game].events.filter((e) => e !== last);
  const total = pool.reduce((s, e) => s + EVENTS[e].weight, 0);
  let r = rand() * total;
  for (const e of pool) { r -= EVENTS[e].weight; if (r <= 0) return e; }
  return null;
}

/** Shuffled bag, so a show visits different games before repeating one. */
export function planGames(settings: Settings, allowed: GameId[], rand = Math.random): GameId[] {
  const pool = settings.games.filter((g) => allowed.includes(g));
  const base = pool.length ? pool : allowed;
  if (settings.order === "manual") return Array.from({ length: settings.rounds }, (_, i) => base[i % base.length]);
  const out: GameId[] = [];
  while (out.length < settings.rounds) {
    const bag = [...base].map((g) => [rand(), g] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    if (out.length && bag.length > 1 && bag[0] === out[out.length - 1]) bag.push(bag.shift()!);
    out.push(...bag);
  }
  return out.slice(0, settings.rounds);
}
