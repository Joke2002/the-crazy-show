import { randomBytes } from "node:crypto";
import { GAMES, PLAYER_COLORS } from "../../shared/games.ts";
import { finaleBeats, finaleLength } from "../../shared/finale.ts";
import { JOKES } from "../../shared/text.ts";
import type { AchievementId, BoardRow, EventId, GameId, Highlight, LText, Me, Phase, PublicPlayer, RoomState, Settings, ShowResult } from "../../shared/types.ts";
import type { EduQ } from "../content/edu.ts";
import { REGISTRY } from "../games/registry.ts";
import { computeAwards } from "./awards.ts";
import { drawEvent, modifiersFor, planGames } from "./events.ts";
import { newPlayer, resetForShow, type Player } from "./player.ts";
import { ranks, scoreRound } from "./scoring.ts";
import type { GameContext, GameModule, GameResult } from "./types.ts";

/** What a room needs from the outside world. The socket layer and tests provide it. */
export interface RoomPort {
  toHost(event: string, data: unknown, droppable?: boolean): void;
  toPlayers(event: string, data: unknown): void;
  toPlayer(p: Player, event: string, data: unknown, droppable?: boolean): void;
  persist: {
    showStarted(room: Room): Promise<string | null>;
    roundEnded(room: Room, scores: { p: Player; points: number; bonus: number; rank: number; played: boolean }[]): void;
    showEnded(room: Room, result: ShowResult, newly: Map<string, AchievementId[]>): void;
  };
  loadEdu(s: Settings): Promise<EduQ[]>;
}

const DUR: Partial<Record<Phase, number>> = { opening: 9500, select: 5200, rules: 7500, countdown: 3900, results: 6500, leaderboard: 7500, transition: 3800 };
export const TICK = 50;

export class Room {
  phase: Phase = "lobby"; phaseStart = Date.now(); phaseEnd = 0;
  clock = { paused: false, pausedAt: 0, pausedTotal: 0 };
  players = new Map<string, Player>();
  hostSockets = new Set<string>(); hostOffAt = 0; autoPaused = false;
  locked = false; round = 0; plan: GameId[] = []; event: EventId | null = null; luckyId: string | null = null; joke = 0;
  sessionId: string | null = null; showId: string | null = null; result: ShowResult | null = null;
  highlights: Highlight[] = []; touched = Date.now(); destroyed = false;
  private game: GameModule | null = null; private gameCtx: GameContext | null = null; private finished = false; private inRound = new Set<string>(); private acted = new Set<string>();
  private hostDirty = false; private playerDirty = new Set<string>(); private allDirty = false;
  private timer: NodeJS.Timeout; private lastTick = Date.now(); private countAt = 0; private countDirty = false;
  /** Cues, buzzes and strokes wait until the frame of the tick is out: a droppable frame is lost if anything is already in the pipe. */
  private outbox: (() => void)[] = [];
  private edu: EduQ[] = []; private starting = false;

  constructor(readonly code: string, readonly hostId: string, public settings: Settings, readonly port: RoomPort, public dbId: string | null = null) {
    this.timer = setInterval(() => this.safeTick(), TICK);
  }

  // ---- clock ---------------------------------------------------------------
  now(): number { return (this.clock.paused ? this.clock.pausedAt : Date.now()) - this.clock.pausedTotal; }
  pause(auto = false): void {
    if (this.clock.paused || this.phase === "lobby" || this.phase === "ended") return;
    this.clock.pausedAt = Date.now(); this.clock.paused = true; this.autoPaused = auto; this.sendState();
  }
  resume(): void {
    if (!this.clock.paused) return;
    this.clock.pausedTotal += Date.now() - this.clock.pausedAt; this.clock.paused = false; this.autoPaused = false; this.lastTick = Date.now(); this.sendState();
  }

  // ---- players -------------------------------------------------------------
  get live(): boolean { return this.phase !== "lobby" && this.phase !== "ended"; }
  join(nick: string, avatar: number, guestId: string | null): Player | "full" | "locked" {
    this.touched = Date.now();
    if (this.locked) return "locked";
    if (this.players.size >= this.settings.maxPlayers) return "full";
    const taken = new Set([...this.players.values()].map((p) => p.nick.toLowerCase()));
    let name = nick; for (let i = 2; taken.has(name.toLowerCase()); i++) name = `${nick.slice(0, 12)} ${i}`;
    const used = PLAYER_COLORS.map((_, c) => [...this.players.values()].filter((p) => p.color === c && p.avatar === avatar).length * 100 + [...this.players.values()].filter((p) => p.color === c).length);
    const color = used.indexOf(Math.min(...used));
    const sizes = Array.from({ length: this.settings.teamCount }, (_, t) => [...this.players.values()].filter((p) => p.team === t).length);
    const p = newPlayer({ id: randomBytes(4).toString("hex"), guestId, token: randomBytes(18).toString("base64url"), nick: name, avatar, color, team: sizes.indexOf(Math.min(...sizes)) });
    this.players.set(p.id, p);
    if (this.live) this.rerank();
    this.port.toHost("joined", this.pub(p)); this.countDirty = true;
    return p;
  }
  attach(p: Player, socketId: string): void { p.socketId = socketId; p.online = true; this.touched = Date.now(); this.port.toHost("online", { id: p.id, on: true }); this.countDirty = true; }
  detach(p: Player, socketId: string): void {
    if (p.socketId !== socketId) return;
    p.socketId = null; p.online = false; p.offAt = Date.now(); this.port.toHost("online", { id: p.id, on: false }); this.countDirty = true;
  }
  kick(id: string): Player | null {
    const p = this.players.get(id); if (!p) return null;
    p.online = false; this.players.delete(id); this.port.toHost("left", { id }); this.countDirty = true; if (this.live) this.rerank();
    return p;
  }
  shuffleTeams(): void {
    const ps = [...this.players.values()].sort(() => Math.random() - 0.5);
    ps.forEach((p, i) => { p.team = i % this.settings.teamCount; p.color = i % PLAYER_COLORS.length; });
    this.port.toHost("roster", this.roster()); for (const p of ps) this.port.toPlayer(p, "me", this.me(p));
  }
  hostOnline(): boolean { return this.hostSockets.size > 0; }

  // ---- show flow -----------------------------------------------------------
  async startShow(): Promise<string | null> {
    if (this.live || this.starting) return "busy";
    const ps = [...this.players.values()].filter((p) => p.online);
    if (!ps.length) return "noPlayers";
    this.starting = true;
    try {
      for (const p of [...this.players.values()]) if (!p.online) this.players.delete(p.id);
      for (const p of this.players.values()) resetForShow(p);
      const allowed = (Object.keys(REGISTRY) as GameId[]).filter((g) => REGISTRY[g].minPlayers <= ps.length);
      this.plan = planGames(this.settings, allowed);
      this.round = 0; this.event = null; this.highlights = []; this.result = null; this.showId = null;
      this.clock = { paused: false, pausedAt: 0, pausedTotal: 0 };
      this.edu = this.settings.edu.on ? await this.port.loadEdu(this.settings).catch(() => []) : [];
      this.sessionId = await this.port.persist.showStarted(this).catch((e) => { console.error("[room] session not saved:", e.message); return null; });
      this.port.toHost("roster", this.roster());
      this.enter("opening");
      return null;
    } finally { this.starting = false; }
  }
  /** Host pressed "next": jump to the following phase. */
  skip(): void {
    if (!this.live) return;
    if (this.clock.paused) this.resume();
    this.advance();
  }
  endShow(): void {
    if (!this.live || this.phase === "finale") return;
    if (this.clock.paused) this.resume();
    this.dropGame();
    if (this.phase === "opening" || (this.round <= 1 && ["select", "rules", "countdown", "playing"].includes(this.phase))) return this.toLobby();
    if (this.phase !== "results" && this.phase !== "leaderboard" && this.phase !== "transition") this.round--;
    this.startFinale();
  }
  toLobby(): void {
    this.dropGame(); this.clock = { paused: false, pausedAt: 0, pausedTotal: 0 };
    for (const p of this.players.values()) resetForShow(p);
    this.round = 0; this.event = null; this.result = null; this.showId = null; this.sessionId = null; this.phase = "lobby"; this.phaseStart = this.now(); this.phaseEnd = 0;
    this.port.toHost("roster", this.roster()); this.sendState(); for (const p of this.players.values()) this.port.toPlayer(p, "me", this.me(p));
  }

  private enter(phase: Phase, ms = DUR[phase] ?? 0): void {
    this.phase = phase; this.phaseStart = this.now(); this.phaseEnd = this.phaseStart + ms; this.sendState();
  }
  private advance(): void {
    switch (this.phase) {
      case "opening": case "transition": return this.nextRound();
      case "select": return this.enter("rules");
      case "rules": this.prepareGame(); return this.enter("countdown");
      case "countdown": return this.play();
      case "playing": return this.endRound();
      case "results": return this.round >= this.plan.length ? this.startFinale() : this.enter("leaderboard");
      case "leaderboard": this.joke = Math.floor(Math.random() * JOKES.length); return this.enter("transition");
      case "finale": this.enter("ended"); return;
    }
  }
  private nextRound(): void {
    this.round++;
    const id = this.plan[this.round - 1], last = this.event;
    this.event = drawEvent(this.settings, id, this.round, last);
    this.luckyId = null;
    if (this.event === "lucky") {
      // luck goes to somebody outside the top three, so it cannot snowball
      const pool = [...this.players.values()].filter((p) => p.online && (p.rank > 3 || this.players.size < 6));
      this.luckyId = pool.length ? pool[Math.floor(Math.random() * pool.length)].id : null;
      if (!this.luckyId) this.event = null;
    }
    this.enter("select");
  }
  private prepareGame(): void {
    const id = this.plan[this.round - 1];
    this.finished = false; this.acted.clear();
    for (const p of this.players.values()) p.roundStats = {};
    const list = [...this.players.values()].filter((p) => p.online || Date.now() - p.offAt < 20000);
    this.inRound = new Set(list.map((p) => p.id));
    this.game = REGISTRY[id].create();
    this.gameCtx = this.context(list, id);
    this.game.initialize(this.gameCtx);
  }
  private context(list: Player[], game: GameId): GameContext {
    const room = this;
    const self = this.game;
    const active = () => room.game === self && !room.finished;
    return {
      settings: this.settings, difficulty: this.settings.difficulty, mods: modifiersFor(this.settings, this.event), edu: this.edu,
      participants: list.map((p) => ({ id: p.id, nick: p.nick, avatar: p.avatar, color: p.color, team: p.team, get online() { return p.online && room.players.has(p.id); } })),
      now: () => room.now(), t: (x) => x[room.settings.lang],
      pushHost: () => { room.hostDirty = true; }, pushPlayer: (id) => { room.playerDirty.add(id); }, pushAll: () => { room.hostDirty = true; room.allDirty = true; },
      frame: (d) => room.port.toHost("f", d, true), stream: (d) => { room.outbox.push(() => room.port.toHost("st", d)); },
      tell: (id, d) => { const p = room.players.get(id); if (p) room.port.toPlayer(p, "f", d, true); },
      cue: (name, data) => { room.outbox.push(() => room.port.toHost("cue", { name, ...data })); },
      buzz: (id, k) => { const p = room.players.get(id); if (p?.online) room.outbox.push(() => room.port.toPlayer(p, "bz", k)); },
      stat: (id, k, by = 1) => { const p = room.players.get(id); if (p) { p.stats[k] = (p.stats[k] ?? 0) + by; p.roundStats[k] = (p.roundStats[k] ?? 0) + by; } },
      highlight: (type, ids, weight, data = {}) => {
        if (room.highlights.filter((h) => h.type === type).length > 6) return;
        room.highlights.push({ type, weight, data, round: room.round, game, players: ids.map((i) => room.players.get(i)).filter((p): p is Player => !!p).map((p) => ({ nick: p.nick, avatar: p.avatar, color: p.color })) });
      },
      finish: () => { if (active()) room.finished = true; },
    };
  }
  private play(): void {
    if (!this.game) this.prepareGame();
    const cap = GAMES[this.plan[this.round - 1]].seconds * 3 * 1000; // safety net; games end themselves
    this.enter("playing", cap); this.lastTick = Date.now();
    this.game!.start(); this.flush();
  }
  private endRound(): void {
    const g = this.game; if (!g) return;
    let results: GameResult[] = [];
    try { g.end(); results = g.calculateResults(); } catch (e) { console.error(`[room ${this.code}] results failed:`, e); }
    this.hostDirty = this.allDirty = true; this.flush();
    // a phone that never touched the screen did not take part, whatever the module says
    this.applyScores(results.filter((r) => this.players.has(r.id)).map((r) => ({ ...r, played: r.played && this.acted.has(r.id) })));
    this.dropGame();
    this.enter("results");
    this.port.toHost("board", this.board()); for (const p of this.players.values()) this.port.toPlayer(p, "me", this.me(p));
  }
  /** Runs exactly once per round: dropGame() clears the module, so a second call finds nothing to score. */
  private applyScores(results: GameResult[]): void {
    const before = [...this.players.values()], n = before.length;
    const bottom = new Set(before.filter((p) => p.rank > n / 2).map((p) => p.id));
    const scored = scoreRound(results, { event: this.event, luckyId: this.luckyId, rule: this.settings.scoring, round: this.round, rounds: this.plan.length, bottomHalf: bottom });
    const by = new Map(scored.map((s) => [s.id, s]));
    for (const p of before) { p.prevRank = p.rank; p.round = 0; p.bonus = 0; p.label = null; }
    for (const p of before) {
      const s = by.get(p.id);
      if (!s) { p.missed++; p.places.push(n); continue; }
      p.places.push(s.rank); if (s.result.played) p.roundsPlayed++; else p.missed++;
      p.label = s.result.label; p.stats.luck = (p.stats.luck ?? 0) + s.luck;
      p.round = s.points; p.bonus = s.bonus;
      const fresh = this.roundAchievements(p, s.result);
      p.bonus += fresh * 50;
      p.score += p.round + p.bonus;
    }
    this.rerank();
    for (const p of before) {
      p.path.push(p.rank);
      const jump = p.prevRank - p.rank;
      if (this.round > 1 && jump >= Math.max(3, n * 0.25)) this.highlights.push({ type: "comeback", weight: 3 + (jump / n) * 5, round: this.round, game: this.plan[this.round - 1], players: [{ nick: p.nick, avatar: p.avatar, color: p.color }], data: { n: jump } });
    }
    this.port.persist.roundEnded(this, before.filter((p) => by.has(p.id)).map((p) => ({ p, points: p.round, bonus: p.bonus, rank: by.get(p.id)!.rank, played: by.get(p.id)!.result.played })));
  }
  private roundAchievements(p: Player, r: GameResult): number {
    const g = this.plan[this.round - 1], got: AchievementId[] = [], rs = p.roundStats;
    if (g === "reflex" && rs.best) got.push("perfectReflex");
    if (g === "sound" && rs.best) got.push("goldenEar");
    if (g === "memory" && rs.best) got.push("elephantMemory");
    if ((g === "lava" || g === "wobble") && r.survived && !rs.falls && this.inRound.size > 1) got.push("chaosSurvivor");
    if (g === "draw" && rs.creative) got.push("artist");
    if (g === "wobble" && (rs.ko ?? 0) >= 3) got.push("koMachine");
    if (!r.played) return 0;
    const fresh = got.filter((a) => !p.achievements.has(a));
    fresh.forEach((a) => p.achievements.add(a));
    return fresh.length;
  }
  private rerank(): void { for (const [p, r] of ranks([...this.players.values()])) p.rank = r; }

  private startFinale(): void {
    this.dropGame();
    const ps = [...this.players.values()], n = ps.length, sorted = [...ps].sort((a, b) => a.rank - b.rank);
    for (const p of ps) {
      if (p.rank === 1 && p.score > 0 && n > 1) p.achievements.add("firstWin");
      if (p.rank <= 3 && n >= 8 && p.path.slice(0, -1).some((r, i) => i >= 1 && r > n * 0.75)) p.achievements.add("impossibleComeback");
      if (n >= 4 && p.rank === n && p.missed === 0) p.achievements.add("unluckyLegend");
    }
    const awards = computeAwards(ps.map((p) => ({ id: p.id, nick: p.nick, avatar: p.avatar, color: p.color, score: p.score, rank: p.rank, path: p.path, places: p.places, stats: p.stats })));
    const seen = new Map<string, number>();
    const highlights = [...this.highlights].sort((a, b) => b.weight - a.weight).filter((h) => { const c = seen.get(h.type) ?? 0; seen.set(h.type, c + 1); return c < 1; }).slice(0, 5);
    const board = this.board();
    const sum = (k: keyof Player["stats"]) => ps.reduce((s, p) => s + (p.stats[k] ?? 0), 0);
    const facts: LText[] = ([
      [sum("falls"), (x: number): LText => ({ ky: `${x} жолу кулаган`, en: `${x} falls` })],
      [sum("falseStart"), (x: number): LText => ({ ky: `${x} эрте басуу`, en: `${x} false starts` })],
      [sum("ko"), (x: number): LText => ({ ky: `${x} нокаут`, en: `${x} knockouts` })],
      [sum("wrong"), (x: number): LText => ({ ky: `${x} ката жооп`, en: `${x} wrong answers` })],
      [sum("laughs"), (x: number): LText => ({ ky: `${x} күлкү добушу`, en: `${x} laugh votes` })],
    ] as [number, (x: number) => LText][]).filter((f) => f[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 3).map((f) => f[1](f[0]));
    this.showId = randomBytes(5).toString("hex").toUpperCase();
    const teams = this.settings.mode === "teams" ? this.teamScores() : null;
    this.result = { showId: this.showId, showName: this.settings.showName, lang: this.settings.lang, playedAt: new Date().toISOString(), players: n, rounds: this.round, top: board.slice(0, 3), board, awards, highlights, facts, games: this.plan.slice(0, this.round), teams };
    const newly = new Map(sorted.map((p): [string, AchievementId[]] => [p.id, [...p.achievements]]));
    this.port.persist.showEnded(this, this.result, newly);
    const beats = finaleBeats(highlights.length, awards.filter((a) => a.id !== "legend").length, n);
    this.port.toHost("result", this.result);
    this.enter("finale", finaleLength(beats));
    for (const p of ps) this.port.toPlayer(p, "me", { ...this.me(p), achievements: [...p.achievements], titles: awards.filter((a) => a.playerId === p.id).map((a) => a.id) });
  }
  teamScores() {
    return Array.from({ length: this.settings.teamCount }, (_, t) => {
      const m = [...this.players.values()].filter((p) => p.team === t);
      return { team: t, count: m.length, score: m.length ? Math.round(m.reduce((s, p) => s + p.score, 0) / m.length) : 0 };
    }).sort((a, b) => b.score - a.score);
  }

  // ---- input & tick --------------------------------------------------------
  action(p: Player, a: unknown): void {
    if (this.phase !== "playing" || this.clock.paused || !this.game || this.finished || !this.inRound.has(p.id)) return;
    this.acted.add(p.id);
    try { this.game.handlePlayerAction(p.id, a, { at: this.now(), rtt: Math.min(p.rtt, 300) }); }
    catch (e) { console.error(`[room ${this.code}] action failed:`, e); }
  }
  private safeTick(): void { try { this.tick(); } catch (e) { console.error(`[room ${this.code}] tick failed:`, e); if (this.phase === "playing") this.finished = true; } }
  private tick(): void {
    const t = Date.now(), dt = (t - this.lastTick) / 1000; this.lastTick = t;
    if (this.countDirty && t - this.countAt > 400) { this.countDirty = false; this.countAt = t; this.port.toPlayers("count", this.players.size); }
    if (this.live && !this.hostOnline() && !this.clock.paused && this.hostOffAt && t - this.hostOffAt > 4000) this.pause(true);
    if (this.clock.paused || !this.live) return;
    if (this.phase === "playing" && this.game) {
      if (!this.finished) this.game.update(dt);
      this.flush();
      if (this.finished || this.now() >= this.phaseEnd) this.endRound();
    } else if (this.now() >= this.phaseEnd) this.advance();
  }
  private flush(): void {
    const out = this.outbox; this.outbox = []; for (const f of out) f();
    const g = this.game; if (!g) return;
    if (this.hostDirty) { this.hostDirty = false; this.port.toHost("gh", g.hostView()); }
    const ids = this.allDirty ? [...this.inRound] : [...this.playerDirty];
    this.allDirty = false; this.playerDirty.clear();
    for (const id of ids) { const p = this.players.get(id); if (p?.online) this.port.toPlayer(p, "gp", g.playerView(id)); }
  }
  private dropGame(): void {
    if (this.game) { try { this.game.cleanup(); } catch { /* already gone */ } }
    this.game = null; this.gameCtx = null; this.outbox = []; this.inRound.clear(); this.playerDirty.clear(); this.hostDirty = this.allDirty = false; this.finished = false;
  }
  destroy(): void { this.destroyed = true; clearInterval(this.timer); this.dropGame(); }

  // ---- views ---------------------------------------------------------------
  pub(p: Player): PublicPlayer { return { id: p.id, nick: p.nick, avatar: p.avatar, color: p.color, team: p.team, online: p.online }; }
  roster(): PublicPlayer[] { return [...this.players.values()].map((p) => this.pub(p)); }
  board(): BoardRow[] {
    return [...this.players.values()].map((p) => ({ ...this.pub(p), score: p.score, rank: p.rank, prevRank: p.prevRank, round: p.round, bonus: p.bonus })).sort((a, b) => a.rank - b.rank || a.nick.localeCompare(b.nick));
  }
  me(p: Player): Me {
    const ahead = [...this.players.values()].filter((q) => q.score > p.score).sort((a, b) => a.score - b.score)[0];
    return { ...this.pub(p), score: p.score, rank: p.rank, prevRank: p.prevRank, total: this.players.size, round: p.round, bonus: p.bonus, label: p.label, joinedLate: this.phase === "playing" && !this.inRound.has(p.id), behind: ahead ? { nick: ahead.nick, gap: ahead.score - p.score } : null };
  }
  state(): RoomState {
    return { code: this.code, phase: this.phase, phaseStart: this.phaseStart, phaseEnd: this.phaseEnd, clock: this.clock, hostOnline: this.hostOnline(), locked: this.locked, round: this.round, rounds: this.plan.length || this.settings.rounds, game: this.round && this.phase !== "opening" ? this.plan[this.round - 1] ?? null : null, event: this.event, luckyId: this.luckyId, joke: this.joke, count: this.players.size, settings: this.settings, showId: this.showId };
  }
  sendState(): void { const s = this.state(); this.port.toHost("state", s); this.port.toPlayers("state", s); }
  /** Everything a returning client needs to be back in sync. */
  hostSnapshot() { return { state: this.state(), roster: this.roster(), board: this.board(), view: this.game && this.phase === "playing" ? this.game.hostView() : null, result: this.result, now: Date.now() }; }
  playerSnapshot(p: Player) { return { state: this.state(), me: this.me(p), view: this.game && this.phase === "playing" && this.inRound.has(p.id) ? this.game.playerView(p.id) : null, now: Date.now() }; }
}
