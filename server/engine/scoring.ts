import type { EventId, ScoringRule } from "../../shared/types.ts";
import type { GameResult } from "./types.ts";

export interface RoundScore { id: string; points: number; bonus: number; luck: number; rank: number; result: GameResult }

const RULE: Record<ScoringRule, { perf: number; rank: number }> = {
  classic: { perf: 650, rank: 350 },
  showdown: { perf: 550, rank: 450 },
  chill: { perf: 900, rank: 100 },
};
export const WIN_BONUS = 100;

/**
 * Every mini-game reports performance as 0..1. Points = performance part + placement part,
 * so a reflex game and a drawing game are worth the same and one great round cannot decide a show.
 */
export function scoreRound(results: GameResult[], o: {
  event: EventId | null; luckyId: string | null; rule: ScoringRule; round: number; rounds: number;
  /** ids of players in the lower half of the leaderboard before this round */
  bottomHalf: Set<string>;
}): RoundScore[] {
  const w = RULE[o.rule];
  const clean = results.map((r) => ({ ...r, perf: Number.isFinite(r.perf) ? Math.min(1, Math.max(0, r.perf)) : 0 }));
  const played = clean.filter((r) => r.played && r.perf > 0).sort((a, b) => b.perf - a.perf);
  const n = played.length;
  const rankOf = new Map<string, number>();
  played.forEach((r, i) => rankOf.set(r.id, i > 0 && Math.abs(played[i - 1].perf - r.perf) < 1e-9 ? rankOf.get(played[i - 1].id)! : i + 1));
  // Half of the performance part is relative to the best player, so games with harsh or generous scales pay alike.
  const top = Math.max(0.35, played[0]?.perf ?? 1);
  const finaleBoost = o.rule === "showdown" ? (o.round === o.rounds ? 2 : o.round > o.rounds * 0.66 ? 1.5 : 1) : 1;

  const out: RoundScore[] = clean.map((r) => {
    const rank = rankOf.get(r.id) ?? n + 1;
    if (!rankOf.has(r.id)) return { id: r.id, points: 0, bonus: 0, luck: 0, rank, result: r };
    const place = n > 1 ? 1 - (rank - 1) / (n - 1) : 1;
    let points = w.perf * (0.5 * r.perf + 0.5 * Math.min(1, r.perf / top)) + w.rank * place;
    let bonus = Math.min(200, Math.max(0, r.bonus ?? 0)) + (rank === 1 ? WIN_BONUS : 0);
    points *= finaleBoost;
    let luck = 0;
    if (o.event === "double") { points *= 2; bonus *= 2; }
    if (o.event === "lucky" && r.id === o.luckyId) luck += Math.round(points * 0.25);
    if (o.event === "everyone" && r.survived) luck += 150;
    return { id: r.id, points: Math.round(points), bonus: Math.round(bonus) + luck, luck, rank, result: r };
  });
  if (o.event === "comeback" && n > 1) {
    const sorted = out.filter((s) => s.points > 0).map((s) => s.points).sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    for (const s of out) if (o.bottomHalf.has(s.id) && s.points >= median && s.points > 0) s.bonus += 200;
  }
  return out;
}

export function ranks<T extends { score: number }>(xs: T[]): Map<T, number> {
  const sorted = [...xs].sort((a, b) => b.score - a.score);
  const m = new Map<T, number>();
  sorted.forEach((x, i) => m.set(x, i > 0 && sorted[i - 1].score === x.score ? m.get(sorted[i - 1])! : i + 1));
  return m;
}
