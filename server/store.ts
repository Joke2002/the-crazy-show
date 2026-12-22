import { and, asc, count, desc, eq, inArray, sql } from "drizzle-orm";
import type { AchievementId, QuestionInput, Settings, ShowResult } from "../shared/types.ts";
import { EDU, type EduQ } from "./content/edu.ts";
import { schema as s, type Db } from "./db/index.ts";
import { sha } from "./lib.ts";
import type { Player } from "./engine/player.ts";
import type { Room } from "./engine/room.ts";

/** Every database query of the app. Gameplay never waits for these except when a show starts. */
export class Store {
  private queue: Promise<unknown> = Promise.resolve();
  constructor(readonly db: Db) {}
  /** Writes run in order in the background; a failed write is logged and never stops a show. */
  private later(what: string, fn: () => Promise<unknown>): void { this.queue = this.queue.then(fn).catch((e) => console.error(`[db] ${what} failed:`, e.message)); }
  idle(): Promise<unknown> { return this.queue; }

  // users
  async userByToken(token: unknown) { if (typeof token !== "string" || token.length < 20 || token.length > 64) return null; return (await this.db.select().from(s.users).where(eq(s.users.tokenHash, sha(token))).limit(1))[0] ?? null; }
  async createUser(token: string) { return (await this.db.insert(s.users).values({ tokenHash: sha(token) }).returning())[0]; }
  async userByLogin(login: string) { return (await this.db.select().from(s.users).where(eq(s.users.login, login)).limit(1))[0] ?? null; }
  async setLogin(id: string, login: string, passwordHash: string) { await this.db.update(s.users).set({ login, passwordHash }).where(eq(s.users.id, id)); }
  async setToken(id: string, token: string) { await this.db.update(s.users).set({ tokenHash: sha(token) }).where(eq(s.users.id, id)); }

  // guests
  async guestByToken(token: unknown) { if (typeof token !== "string" || token.length < 20 || token.length > 64) return null; return (await this.db.select().from(s.guestPlayers).where(eq(s.guestPlayers.tokenHash, sha(token))).limit(1))[0] ?? null; }
  async createGuest(token: string, nick: string, avatar: number) { return (await this.db.insert(s.guestPlayers).values({ tokenHash: sha(token), nick, avatar }).returning())[0]; }
  async profile(token: unknown) {
    const g = await this.guestByToken(token); if (!g) return null;
    const a = await this.db.select().from(s.playerAchievements).where(eq(s.playerAchievements.guestId, g.id));
    return { nick: g.nick, avatar: g.avatar, games: g.games, wins: g.wins, podiums: g.podiums, bestScore: g.bestScore, achievements: a.map((x) => x.achievement as AchievementId) };
  }

  // rooms and shows
  async createRoom(code: string, hostId: string, settings: Settings) { return (await this.db.insert(s.gameRooms).values({ code, hostId, settings }).returning({ id: s.gameRooms.id }))[0].id; }
  joined(roomId: string, guestId: string, nick: string, avatar: number) {
    this.later("join", async () => {
      await this.db.insert(s.roomPlayers).values({ roomId, guestId, nick }).onConflictDoUpdate({ target: [s.roomPlayers.roomId, s.roomPlayers.guestId], set: { nick } });
      await this.db.update(s.guestPlayers).set({ nick, avatar }).where(eq(s.guestPlayers.id, guestId));
    });
  }
  async showStarted(r: Room) {
    if (!r.dbId) return null;
    return (await this.db.insert(s.gameSessions).values({ roomId: r.dbId, hostId: r.hostId, name: r.settings.showName, playerCount: r.players.size }).returning({ id: s.gameSessions.id }))[0].id;
  }
  roundEnded(r: Room, scores: { p: Player; points: number; bonus: number; rank: number; played: boolean }[]) {
    const sessionId = r.sessionId; if (!sessionId || !scores.length) return;
    const row = { sessionId, number: r.round, gameId: r.plan[r.round - 1], event: r.event, participants: scores.length };
    const list = scores.map((x) => ({ playerKey: x.p.id, guestId: x.p.guestId, nick: x.p.nick, points: x.points, bonus: x.bonus, rank: x.rank, played: x.played }));
    this.later("round", () => this.db.transaction(async (tx) => {
      // the unique (session, number) index makes a repeated save a no-op
      const [round] = await tx.insert(s.gameRounds).values(row).onConflictDoNothing().returning({ id: s.gameRounds.id });
      if (!round) return;
      await tx.insert(s.playerScores).values(list.map((x) => ({ ...x, roundId: round.id })));
      await tx.update(s.miniGames).set({ timesPlayed: sql`${s.miniGames.timesPlayed} + 1` }).where(eq(s.miniGames.id, row.gameId));
    }));
  }
  showEnded(r: Room, result: ShowResult, ach: Map<string, AchievementId[]>) {
    const sessionId = r.sessionId; if (!sessionId) return;
    const settings = r.settings, players = [...r.players.values()].map((p) => ({ id: p.id, guestId: p.guestId, score: p.score, rank: p.rank, played: p.roundsPlayed > 0 }));
    this.later("show", () => this.db.transaction(async (tx) => {
      const done = await tx.update(s.gameSessions).set({ status: "finished", endedAt: new Date(), playerCount: result.players }).where(and(eq(s.gameSessions.id, sessionId), eq(s.gameSessions.status, "live"))).returning({ id: s.gameSessions.id });
      if (!done.length) return;
      await tx.insert(s.shareableResults).values({ id: result.showId, sessionId, payload: result, settings: { ...settings, edu: { on: false, subjects: [], packIds: [] } } });
      if (result.highlights.length) await tx.insert(s.gameEvents).values(result.highlights.map((h) => ({ sessionId, type: h.type, round: h.round, data: { players: h.players.map((p) => p.nick), ...h.data } })));
      for (const p of players) {
        if (!p.guestId || !p.played) continue;
        const [g] = await tx.update(s.guestPlayers).set({
          games: sql`${s.guestPlayers.games} + 1`, wins: sql`${s.guestPlayers.wins} + ${p.rank === 1 && players.length > 1 && p.score > 0 ? 1 : 0}`,
          podiums: sql`${s.guestPlayers.podiums} + ${p.rank <= 3 ? 1 : 0}`, bestScore: sql`greatest(${s.guestPlayers.bestScore}, ${p.score})`,
        }).where(eq(s.guestPlayers.id, p.guestId)).returning({ games: s.guestPlayers.games });
        const list = [...(ach.get(p.id) ?? [])]; if (g && g.games >= 10) list.push("tenGames");
        if (list.length) await tx.insert(s.playerAchievements).values(list.map((a) => ({ guestId: p.guestId!, achievement: a, sessionId }))).onConflictDoNothing();
      }
    }));
  }
  async result(id: string) { return (await this.db.select().from(s.shareableResults).where(eq(s.shareableResults.id, id.toUpperCase())).limit(1))[0] ?? null; }

  // teacher area
  async sessions(hostId: string) {
    return this.db.select({ id: s.gameSessions.id, name: s.gameSessions.name, status: s.gameSessions.status, players: s.gameSessions.playerCount, startedAt: s.gameSessions.startedAt, showId: s.shareableResults.id })
      .from(s.gameSessions).leftJoin(s.shareableResults, eq(s.shareableResults.sessionId, s.gameSessions.id)).where(eq(s.gameSessions.hostId, hostId)).orderBy(desc(s.gameSessions.startedAt)).limit(60);
  }
  async stats(hostId: string) {
    const [a] = await this.db.select({ shows: count(), players: sql<number>`coalesce(sum(${s.gameSessions.playerCount}),0)::int` }).from(s.gameSessions).where(eq(s.gameSessions.hostId, hostId));
    const games = await this.db.select({ id: s.gameRounds.gameId, n: count() }).from(s.gameRounds).innerJoin(s.gameSessions, eq(s.gameRounds.sessionId, s.gameSessions.id)).where(eq(s.gameSessions.hostId, hostId)).groupBy(s.gameRounds.gameId).orderBy(desc(count()));
    return { shows: a.shows, players: a.players, games };
  }
  async sessionDetail(hostId: string, id: string) {
    const [ses] = await this.db.select().from(s.gameSessions).where(and(eq(s.gameSessions.id, id), eq(s.gameSessions.hostId, hostId))).limit(1);
    if (!ses) return null;
    const rounds = await this.db.select().from(s.gameRounds).where(eq(s.gameRounds.sessionId, id)).orderBy(asc(s.gameRounds.number));
    const scores = rounds.length ? await this.db.select().from(s.playerScores).where(inArray(s.playerScores.roundId, rounds.map((r) => r.id))) : [];
    const ach = await this.db.select().from(s.playerAchievements).where(eq(s.playerAchievements.sessionId, id));
    const by = new Map<string, { nick: string; total: number; played: number; per: (number | null)[]; achievements: string[] }>();
    for (const sc of scores) {
      const i = rounds.findIndex((r) => r.id === sc.roundId);
      let p = by.get(sc.playerKey); if (!p) by.set(sc.playerKey, (p = { nick: sc.nick, total: 0, played: 0, per: rounds.map(() => null), achievements: ach.filter((a) => a.guestId === sc.guestId).map((a) => a.achievement) }));
      p.per[i] = sc.points + sc.bonus; p.total += sc.points + sc.bonus; if (sc.played) p.played++;
    }
    return { id, name: ses.name, startedAt: ses.startedAt, status: ses.status, rounds: rounds.map((r) => ({ number: r.number, game: r.gameId, event: r.event })), players: [...by.values()].sort((a, b) => b.total - a.total) };
  }
  async deleteSession(hostId: string, id: string) { return (await this.db.delete(s.gameSessions).where(and(eq(s.gameSessions.id, id), eq(s.gameSessions.hostId, hostId))).returning({ id: s.gameSessions.id })).length > 0; }

  // question packs
  async packs(ownerId: string) {
    return this.db.select({ id: s.questionPacks.id, title: s.questionPacks.title, subject: s.questionPacks.subject, count: count(s.customQuestions.id) }).from(s.questionPacks)
      .leftJoin(s.customQuestions, eq(s.customQuestions.packId, s.questionPacks.id)).where(eq(s.questionPacks.ownerId, ownerId)).groupBy(s.questionPacks.id).orderBy(desc(s.questionPacks.updatedAt));
  }
  async pack(ownerId: string, id: string) {
    const [p] = await this.db.select().from(s.questionPacks).where(and(eq(s.questionPacks.id, id), eq(s.questionPacks.ownerId, ownerId))).limit(1);
    if (!p) return null;
    const q = await this.db.select().from(s.customQuestions).where(eq(s.customQuestions.packId, id)).orderBy(asc(s.customQuestions.position));
    return { id, title: p.title, subject: p.subject, questions: q.map((x) => ({ kind: x.kind, text: x.text, code: x.code ?? undefined, options: x.options as string[] | undefined, answer: x.answer }) as QuestionInput) };
  }
  async savePack(ownerId: string, id: string | null, d: { title: string; subject: string; questions: Omit<QuestionInput, never>[] }) {
    return this.db.transaction(async (tx) => {
      let pid = id;
      if (pid) {
        const u = await tx.update(s.questionPacks).set({ title: d.title, subject: d.subject, updatedAt: new Date() }).where(and(eq(s.questionPacks.id, pid), eq(s.questionPacks.ownerId, ownerId))).returning({ id: s.questionPacks.id });
        if (!u.length) return null;
        await tx.delete(s.customQuestions).where(eq(s.customQuestions.packId, pid));
      } else pid = (await tx.insert(s.questionPacks).values({ ownerId, title: d.title, subject: d.subject }).returning({ id: s.questionPacks.id }))[0].id;
      if (d.questions.length) await tx.insert(s.customQuestions).values(d.questions.map((q, i) => ({ packId: pid!, position: i, kind: q.kind, text: q.text, code: q.code || null, options: q.options ?? null, answer: q.answer })));
      return pid;
    });
  }
  async deletePack(ownerId: string, id: string) { return (await this.db.delete(s.questionPacks).where(and(eq(s.questionPacks.id, id), eq(s.questionPacks.ownerId, ownerId))).returning({ id: s.questionPacks.id })).length > 0; }

  /** Built-in subjects + the host's own packs, in the shape the mini-games read. */
  async loadEdu(hostId: string, st: Settings): Promise<EduQ[]> {
    const out: EduQ[] = st.edu.subjects.flatMap((k) => EDU[k]);
    const same = (x: string) => ({ ky: x, en: x });
    for (const id of st.edu.packIds) {
      const p = await this.pack(hostId, id); if (!p) continue;
      const own = p.questions.flatMap((q): EduQ[] => {
        if (q.kind === "word") return [{ k: "word", w: same(q.text) }];
        if (q.kind === "truefalse") return [{ k: "tf", q: same(q.text), a: q.answer === 1, code: q.code }];
        if (q.kind === "choice" && q.options) return [{ k: "choice", q: same(q.text), o: [q.options[q.answer], ...q.options.filter((_, i) => i !== q.answer)].map(same), code: q.code }];
        return [];
      });
      // the teacher's own material is the reason the mode is on, so it replaces built-ins of the same type
      if (own.length >= 6) { for (const kind of ["choice", "tf", "word"] as const) if (own.some((q) => q.k === kind)) for (let i = out.length - 1; i >= 0; i--) if (out[i].k === kind && EDU_SET.has(out[i])) out.splice(i, 1); }
      out.push(...own);
    }
    return out;
  }
}
const EDU_SET = new Set<EduQ>(Object.values(EDU).flat());
