import type { GameId, HighlightType, LText, Settings, StatKey } from "../../shared/types.ts";
import type { EduQ } from "../content/edu.ts";

/** A participant as a mini-game sees it. */
export interface GamePlayer {
  readonly id: string; readonly nick: string; readonly avatar: number; readonly color: number; readonly team: number;
  readonly online: boolean;
}

/** Round modifiers. CRAZY EVENTS only ever change these numbers and flags, never a game's code. */
export interface Modifiers {
  /** simulation / tempo multiplier */
  speed: number;
  /** timer multiplier (pace setting x event) */
  time: number;
  /** movement is inverted in the middle third of the round */
  reverse: boolean;
  /** one life, one mistake */
  sudden: boolean;
}

export interface ActionMeta {
  /** room time when the server received the action */
  at: number;
  /** server-measured round trip in ms, capped; used to compensate reactions */
  rtt: number;
}

export interface GameContext {
  readonly settings: Settings;
  readonly difficulty: 1 | 2 | 3;
  readonly mods: Modifiers;
  readonly participants: readonly GamePlayer[];
  /** Questions gathered from Educational Mode (empty when it is off). */
  readonly edu: readonly EduQ[];
  /** pausable room time, ms */
  now(): number;
  t(text: LText): string;
  /** full view updates are coalesced and sent on the next tick */
  pushHost(): void;
  pushPlayer(id: string): void;
  pushAll(): void;
  /** droppable high-frequency data */
  frame(data: unknown): void;
  tell(id: string, data: unknown): void;
  /** ordered stream to the big screen (drawing strokes, feed lines) */
  stream(data: unknown): void;
  /** sound / animation cue for the big screen */
  cue(name: string, data?: Record<string, unknown>): void;
  /** haptic and audio feedback on one phone */
  buzz(id: string, kind: "good" | "bad" | "hit" | "go"): void;
  stat(id: string, key: StatKey, by?: number): void;
  highlight(type: HighlightType, ids: string[], weight: number, data?: Record<string, string | number>): void;
  /** ends the playing phase; the engine then calls end() and calculateResults() */
  finish(): void;
}

export interface GameResult {
  id: string;
  /** 0..1, normalised performance. The scoring engine turns it into points. */
  perf: number;
  /** extra points for objectives, at most 200 */
  bonus?: number;
  /** what the player did, shown on their phone */
  label: LText;
  played: boolean;
  survived?: boolean;
}

/** Shared lifecycle implemented by every mini-game. */
export interface GameModule {
  initialize(ctx: GameContext): void;
  start(): void;
  handlePlayerAction(id: string, action: unknown, meta: ActionMeta): void;
  update(dt: number): void;
  end(): void;
  calculateResults(): GameResult[];
  cleanup(): void;
  /** complete state for the big screen: safe to resend after a reconnect */
  hostView(): unknown;
  /** complete state for one phone: must never contain the answer */
  playerView(id: string): unknown;
}

export interface GameDefinition { id: GameId; minPlayers: number; create(): GameModule }
