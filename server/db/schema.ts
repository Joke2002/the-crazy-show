import { relations } from "drizzle-orm";
import { boolean, index, integer, jsonb, pgTable, primaryKey, serial, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

const created = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

/** Hosts and teachers. A device gets an anonymous user; adding a login makes it portable. */
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  tokenHash: text("token_hash").notNull().unique(),
  login: text("login").unique(),
  passwordHash: text("password_hash"),
  createdAt: created(),
});

/** One row per student device. Nothing personal: a nickname and counters. */
export const guestPlayers = pgTable("guest_players", {
  id: uuid("id").primaryKey().defaultRandom(),
  tokenHash: text("token_hash").notNull().unique(),
  nick: text("nick").notNull(),
  avatar: integer("avatar").notNull().default(0),
  games: integer("games").notNull().default(0),
  wins: integer("wins").notNull().default(0),
  podiums: integer("podiums").notNull().default(0),
  bestScore: integer("best_score").notNull().default(0),
  createdAt: created(),
});

export const gameRooms = pgTable("game_rooms", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull(),
  hostId: uuid("host_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  settings: jsonb("settings").notNull(),
  createdAt: created(),
}, (t) => [index("rooms_host_idx").on(t.hostId), index("rooms_code_idx").on(t.code)]);

export const roomPlayers = pgTable("room_players", {
  roomId: uuid("room_id").notNull().references(() => gameRooms.id, { onDelete: "cascade" }),
  guestId: uuid("guest_id").notNull().references(() => guestPlayers.id, { onDelete: "cascade" }),
  nick: text("nick").notNull(),
  joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.roomId, t.guestId] })]);

export const gameSessions = pgTable("game_sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  roomId: uuid("room_id").notNull().references(() => gameRooms.id, { onDelete: "cascade" }),
  hostId: uuid("host_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  status: text("status").notNull().default("live"),
  playerCount: integer("player_count").notNull().default(0),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
}, (t) => [index("sessions_host_idx").on(t.hostId, t.startedAt)]);

export const miniGames = pgTable("mini_games", {
  id: text("id").primaryKey(),
  name: jsonb("name").notNull(),
  timesPlayed: integer("times_played").notNull().default(0),
});

export const gameRounds = pgTable("game_rounds", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionId: uuid("session_id").notNull().references(() => gameSessions.id, { onDelete: "cascade" }),
  number: integer("number").notNull(),
  gameId: text("game_id").notNull().references(() => miniGames.id),
  event: text("event"),
  participants: integer("participants").notNull(),
  createdAt: created(),
}, (t) => [uniqueIndex("rounds_session_number_idx").on(t.sessionId, t.number)]);

export const playerScores = pgTable("player_scores", {
  roundId: uuid("round_id").notNull().references(() => gameRounds.id, { onDelete: "cascade" }),
  playerKey: text("player_key").notNull(),
  guestId: uuid("guest_id").references(() => guestPlayers.id, { onDelete: "set null" }),
  nick: text("nick").notNull(),
  points: integer("points").notNull(),
  bonus: integer("bonus").notNull().default(0),
  rank: integer("rank").notNull(),
  played: boolean("played").notNull(),
}, (t) => [primaryKey({ columns: [t.roundId, t.playerKey] }), index("scores_guest_idx").on(t.guestId)]);

export const playerAchievements = pgTable("player_achievements", {
  guestId: uuid("guest_id").notNull().references(() => guestPlayers.id, { onDelete: "cascade" }),
  achievement: text("achievement").notNull(),
  sessionId: uuid("session_id").references(() => gameSessions.id, { onDelete: "set null" }),
  createdAt: created(),
}, (t) => [primaryKey({ columns: [t.guestId, t.achievement] })]);

export const gameEvents = pgTable("game_events", {
  id: serial("id").primaryKey(),
  sessionId: uuid("session_id").notNull().references(() => gameSessions.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  round: integer("round").notNull(),
  data: jsonb("data").notNull(),
  createdAt: created(),
}, (t) => [index("events_session_idx").on(t.sessionId)]);

export const questionPacks = pgTable("question_packs", {
  id: uuid("id").primaryKey().defaultRandom(),
  ownerId: uuid("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  subject: text("subject").notNull().default(""),
  createdAt: created(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("packs_owner_idx").on(t.ownerId)]);

export const customQuestions = pgTable("custom_questions", {
  id: uuid("id").primaryKey().defaultRandom(),
  packId: uuid("pack_id").notNull().references(() => questionPacks.id, { onDelete: "cascade" }),
  position: integer("position").notNull(),
  kind: text("kind").notNull(),
  text: text("text").notNull(),
  code: text("code"),
  options: jsonb("options"),
  answer: integer("answer").notNull(),
}, (t) => [index("questions_pack_idx").on(t.packId, t.position)]);

export const shareableResults = pgTable("shareable_results", {
  id: text("id").primaryKey(),
  sessionId: uuid("session_id").notNull().unique().references(() => gameSessions.id, { onDelete: "cascade" }),
  payload: jsonb("payload").notNull(),
  settings: jsonb("settings").notNull(),
  createdAt: created(),
});

export const sessionRelations = relations(gameSessions, ({ one, many }) => ({
  room: one(gameRooms, { fields: [gameSessions.roomId], references: [gameRooms.id] }),
  rounds: many(gameRounds),
  events: many(gameEvents),
}));
export const roundRelations = relations(gameRounds, ({ one, many }) => ({
  session: one(gameSessions, { fields: [gameRounds.sessionId], references: [gameSessions.id] }),
  scores: many(playerScores),
}));
export const scoreRelations = relations(playerScores, ({ one }) => ({
  round: one(gameRounds, { fields: [playerScores.roundId], references: [gameRounds.id] }),
}));
export const packRelations = relations(questionPacks, ({ many }) => ({ questions: many(customQuestions) }));
export const questionRelations = relations(customQuestions, ({ one }) => ({
  pack: one(questionPacks, { fields: [customQuestions.packId], references: [questionPacks.id] }),
}));
