/** Types shared by the server and both interfaces. */
export type Lang = "ky" | "en";
export type LText = { ky: string; en: string };

export type GameId =
  | "lava" | "reflex" | "draw" | "memory" | "wobble"
  | "dontpress" | "sound" | "race" | "whoami" | "quiz"
  | "freeze" | "paint" | "tug" | "tower" | "bluff" | "herd";

export type EventId =
  | "double" | "reverse" | "sudden" | "chaos" | "lucky"
  | "everyone" | "silent" | "mirror" | "speedup" | "comeback";

export type Phase =
  | "lobby" | "opening" | "select" | "rules" | "countdown" | "playing"
  | "results" | "leaderboard" | "transition" | "finale" | "ended";

export type Pace = "fast" | "normal" | "long";
export type ScoringRule = "classic" | "showdown" | "chill";
export type SubjectId = "programming" | "math" | "physics" | "history" | "languages" | "cs";

export interface Settings {
  showName: string;
  lang: Lang;
  rounds: number;
  maxPlayers: number;
  pace: Pace;
  difficulty: 1 | 2 | 3;
  /** random: engine draws from `games`; manual: `games` is the exact running order */
  order: "random" | "manual";
  games: GameId[];
  mode: "solo" | "teams";
  teamCount: number;
  music: boolean;
  sfx: boolean;
  events: boolean;
  scoring: ScoringRule;
  anonGuess: boolean;
  edu: { on: boolean; subjects: SubjectId[]; packIds: string[] };
}

/** Pausable room clock. Every timestamp the server sends is in "room time". */
export interface RoomClock { paused: boolean; pausedAt: number; pausedTotal: number }

export interface RoomState {
  code: string;
  phase: Phase;
  phaseStart: number;
  phaseEnd: number;
  clock: RoomClock;
  hostOnline: boolean;
  locked: boolean;
  round: number;
  rounds: number;
  game: GameId | null;
  event: EventId | null;
  luckyId: string | null;
  joke: number;
  count: number;
  settings: Settings;
  showId: string | null;
}

export interface PublicPlayer {
  id: string; nick: string; avatar: number; color: number; team: number; online: boolean;
}

export interface BoardRow extends PublicPlayer {
  score: number; rank: number; prevRank: number; round: number; bonus: number;
}

export interface Me extends PublicPlayer {
  score: number; rank: number; prevRank: number; total: number;
  round: number; bonus: number; label: LText | null; joinedLate: boolean;
  behind: { nick: string; gap: number } | null;
}

export type StatKey =
  | "reactN" | "reactSum" | "falls" | "ko" | "chaos" | "luck" | "funny"
  | "survive" | "correct" | "wrong" | "falseStart" | "creative" | "laughs" | "best";

export type AwardId =
  | "legend" | "comeback" | "speed" | "lucky" | "chaos" | "funny" | "unpredictable" | "survivor";

export interface Award { id: AwardId; playerId: string; nick: string; avatar: number; color: number; value: LText }

export type HighlightType =
  | "lastSecondFall" | "comeback" | "missedObvious" | "closeCall" | "helpedEnemy"
  | "tripleKo" | "photoFinish" | "lightning" | "nobody" | "funnyGuess" | "soloWin" | "ghostRevenge" | "perfect";

export interface Highlight {
  type: HighlightType; round: number; game: GameId | null;
  players: { nick: string; avatar: number; color: number }[];
  data: Record<string, string | number>; weight: number;
}

export interface ShowResult {
  showId: string; showName: string; lang: Lang; playedAt: string; players: number; rounds: number;
  top: BoardRow[]; board: BoardRow[]; awards: Award[]; highlights: Highlight[];
  facts: LText[]; games: GameId[]; teams: { team: number; score: number; count: number }[] | null;
}

export type AchievementId =
  | "firstWin" | "tenGames" | "impossibleComeback" | "perfectReflex" | "unluckyLegend"
  | "chaosSurvivor" | "artist" | "goldenEar" | "elephantMemory" | "koMachine";

export interface QuestionInput {
  kind: "choice" | "number" | "truefalse" | "word";
  text: string;
  options?: string[];
  /** choice: index in options; number: the number; truefalse: 1/0; word: unused */
  answer: number;
  code?: string;
}

export type Ack<T> = (r: { ok: true; data: T } | { ok: false; error: string }) => void;
