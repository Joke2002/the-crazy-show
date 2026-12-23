import type { Award, AwardId, LText, StatKey } from "../../shared/types.ts";

export interface AwardInput {
  id: string; nick: string; avatar: number; color: number; score: number; rank: number;
  /** leaderboard rank after each round */
  path: number[];
  /** placement inside each round */
  places: number[];
  stats: Partial<Record<StatKey, number>>;
}

const stdev = (xs: number[]) => {
  if (xs.length < 3) return 0;
  const m = xs.reduce((a, b) => a + b, 0) / xs.length;
  return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / xs.length);
};

/** Titles come from recorded statistics. A title nobody earned is simply not given. */
export function computeAwards(ps: AwardInput[]): Award[] {
  const out: Award[] = [];
  const given = new Map<string, number>();
  const s = (p: AwardInput, k: StatKey) => p.stats[k] ?? 0;
  const give = (id: AwardId, metric: (p: AwardInput) => number, min: number, value: (p: AwardInput) => LText) => {
    // On near-ties prefer someone without a title yet, so more people get a moment on stage.
    const best = ps.map((p) => ({ p, v: metric(p) })).filter((x) => x.v >= min)
      .sort((a, b) => b.v - a.v || (given.get(a.p.id) ?? 0) - (given.get(b.p.id) ?? 0) || a.p.rank - b.p.rank)[0];
    if (!best) return;
    given.set(best.p.id, (given.get(best.p.id) ?? 0) + 1);
    out.push({ id, playerId: best.p.id, nick: best.p.nick, avatar: best.p.avatar, color: best.p.color, value: value(best.p) });
  };
  const climb = (p: AwardInput) => (p.path.length > 1 ? Math.max(...p.path.slice(0, -1)) - p.path[p.path.length - 1] : 0);
  const avg = (p: AwardInput) => s(p, "reactSum") / s(p, "reactN");

  give("comeback", climb, 2, (p) => ({ ky: `${climb(p)} орун жогору чыкты`, en: `Climbed ${climb(p)} places` }));
  give("speed", (p) => (s(p, "reactN") >= 3 ? 10000 - avg(p) : -1), 0, (p) => ({ ky: `Орточо реакция: ${Math.round(avg(p))} мс`, en: `Average reaction: ${Math.round(avg(p))} ms` }));
  give("lucky", (p) => s(p, "luck"), 50, (p) => ({ ky: `Кокустуктан ${Math.round(s(p, "luck"))} упай`, en: `${Math.round(s(p, "luck"))} points from pure luck` }));
  give("chaos", (p) => s(p, "chaos") + s(p, "ko") * 2, 3, (p) => (s(p, "ko") ? { ky: `${s(p, "ko")} адамды кулатты`, en: `Knocked out ${s(p, "ko")} players` } : { ky: "Баарына тынчтык берген жок", en: "Gave nobody a moment of peace" }));
  give("funny", (p) => s(p, "laughs") * 3 + s(p, "funny") + s(p, "falls") + s(p, "falseStart"), 3, (p) =>
    s(p, "laughs") > 0
      ? { ky: `${s(p, "laughs")} күлкү добушу`, en: `${s(p, "laughs")} laugh votes` }
      : { ky: `${s(p, "falls") + s(p, "falseStart") + s(p, "funny")} күлкүлүү кырсык`, en: `${s(p, "falls") + s(p, "falseStart") + s(p, "funny")} glorious fails` });
  give("unpredictable", (p) => stdev(p.places), 1.2, (p) => ({ ky: `Орундары: ${p.places.join(" → ")}`, en: `Places: ${p.places.join(" → ")}` }));
  give("survivor", (p) => s(p, "survive"), 10, (p) => ({ ky: `Аренада ${Math.round(s(p, "survive"))} секунд`, en: `${Math.round(s(p, "survive"))} seconds in the arena` }));
  give("legend", (p) => (p.rank === 1 && p.score > 0 ? 1 : 0), 1, (p) => ({ ky: `${p.score} упай`, en: `${p.score} points` }));
  return out;
}
