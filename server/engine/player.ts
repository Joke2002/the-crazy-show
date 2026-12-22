import type { AchievementId, LText, StatKey } from "../../shared/types.ts";

export interface Player {
  id: string; guestId: string | null; token: string; nick: string; avatar: number; color: number; team: number;
  socketId: string | null; online: boolean; offAt: number; rtt: number;
  score: number; rank: number; prevRank: number; round: number; bonus: number; label: LText | null;
  path: number[]; places: number[]; roundsPlayed: number; missed: number;
  stats: Partial<Record<StatKey, number>>; roundStats: Partial<Record<StatKey, number>>;
  achievements: Set<AchievementId>;
}
export function newPlayer(o: Pick<Player, "id" | "guestId" | "token" | "nick" | "avatar" | "color" | "team">): Player {
  return { ...o, socketId: null, online: true, offAt: 0, rtt: 60, score: 0, rank: 0, prevRank: 0, round: 0, bonus: 0, label: null, path: [], places: [], roundsPlayed: 0, missed: 0, stats: {}, roundStats: {}, achievements: new Set() };
}
export function resetForShow(p: Player): void {
  Object.assign(p, { score: 0, rank: 0, prevRank: 0, round: 0, bonus: 0, label: null, path: [], places: [], roundsPlayed: 0, missed: 0, stats: {}, roundStats: {}, achievements: new Set() });
}
