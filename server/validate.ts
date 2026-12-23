import { z } from "zod";
import { GAME_IDS } from "../shared/games.ts";
import type { GameId, Settings, SubjectId } from "../shared/types.ts";
const text = (max: number) => z.string().transform((s) => s.replace(/[\p{C}]/gu, (c) => (c === "\n" || c === "\t" ? c : "")).trim()).pipe(z.string().min(1).max(max));
const SUBJ = ["programming", "math", "physics", "history", "languages", "cs"] as const satisfies readonly SubjectId[];
export const settingsSchema: z.ZodType<Settings, unknown> = z.object({
  showName: text(40), lang: z.enum(["ky", "en"]), rounds: z.number().int().min(1).max(20), maxPlayers: z.number().int().min(2).max(60),
  pace: z.enum(["fast", "normal", "long"]), difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  order: z.enum(["random", "manual"]), games: z.array(z.enum(GAME_IDS as [GameId, ...GameId[]])).min(1).max(20),
  mode: z.enum(["solo", "teams"]), teamCount: z.number().int().min(2).max(4), music: z.boolean(), sfx: z.boolean(), events: z.boolean(),
  scoring: z.enum(["classic", "showdown", "chill"]), anonGuess: z.boolean(),
  edu: z.object({ on: z.boolean(), subjects: z.array(z.enum(SUBJ)).max(6), packIds: z.array(z.uuid()).max(20) }),
});
export const questionSchema = z.object({
  kind: z.enum(["choice", "truefalse", "word"]), text: text(240), code: z.string().max(400).optional(),
  options: z.array(text(80)).max(4).optional(), answer: z.number().int().min(0).max(3).default(0),
}).superRefine((q, c) => {
  if (q.kind === "choice") {
    if (!q.options || q.options.length < 2) c.addIssue({ code: "custom", message: "choice needs 2-4 options" });
    else if (q.answer >= q.options.length) c.addIssue({ code: "custom", message: "answer out of range" });
    else if (new Set(q.options.map((o) => o.toLowerCase())).size !== q.options.length) c.addIssue({ code: "custom", message: "options must differ" });
  }
  if (q.kind === "truefalse" && q.answer > 1) c.addIssue({ code: "custom", message: "answer must be 0 or 1" });
  if (q.kind === "word" && q.text.length > 24) c.addIssue({ code: "custom", message: "word is too long" });
});
export const packSchema = z.object({ title: text(60), subject: z.string().trim().max(40).default(""), questions: z.array(questionSchema).max(200) });
export const loginSchema = z.object({ login: z.string().trim().toLowerCase().regex(/^[\p{L}\p{N}._@-]{3,40}$/u), password: z.string().min(8).max(100) });
