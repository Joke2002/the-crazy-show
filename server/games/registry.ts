import type { GameId } from "../../shared/types.ts";
import type { GameDefinition } from "../engine/types.ts";
import { LavaGame } from "./lava.ts";
import { ReflexGame } from "./reflex.ts";
import { DrawGame } from "./draw.ts";
import { MemoryGame } from "./memory.ts";
import { WobbleGame } from "./wobble.ts";
import { DontPressGame } from "./dontpress.ts";
import { SoundGame } from "./sound.ts";
import { RaceGame } from "./race.ts";
import { WhoAmIGame } from "./whoami.ts";
import { QuizGame } from "./quiz.ts";

/** Add a new mini-game here (server) and in client/games/registry.tsx (screens). Nothing else changes. */
export const REGISTRY: Record<GameId, GameDefinition> = {
  lava: { id: "lava", minPlayers: 1, create: () => new LavaGame() },
  reflex: { id: "reflex", minPlayers: 1, create: () => new ReflexGame() },
  draw: { id: "draw", minPlayers: 2, create: () => new DrawGame() },
  memory: { id: "memory", minPlayers: 1, create: () => new MemoryGame() },
  wobble: { id: "wobble", minPlayers: 2, create: () => new WobbleGame() },
  dontpress: { id: "dontpress", minPlayers: 1, create: () => new DontPressGame() },
  sound: { id: "sound", minPlayers: 1, create: () => new SoundGame() },
  race: { id: "race", minPlayers: 1, create: () => new RaceGame() },
  whoami: { id: "whoami", minPlayers: 2, create: () => new WhoAmIGame() },
  quiz: { id: "quiz", minPlayers: 1, create: () => new QuizGame() },
};
