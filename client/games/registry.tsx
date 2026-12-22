"use client";
import type { ComponentType } from "react";
import type { GameId } from "@/shared/types";
import { LavaHost, RaceHost, WobbleHost } from "./arcade-host";
import { DontPressHost, DrawHost, MemoryHost, QuizHost, ReflexHost, SoundHost, WhoHost } from "./party-host";
import { DontPressPhone, DrawPhone, MemoryPhone, PadPhone, QuizPhone, RacePhone, ReflexPhone, SoundPhone, WhoPhone, type PhoneProps } from "./phone";
/** Screens of every mini-game. `arcade` views fill the frame and may be mirrored by the Mirror event. */
export const SCREENS: Record<GameId, { Host: ComponentType<{ view: never }>; Phone: ComponentType<PhoneProps>; arcade?: boolean }> = {
  lava: { Host: LavaHost as never, Phone: PadPhone, arcade: true }, wobble: { Host: WobbleHost as never, Phone: PadPhone, arcade: true }, race: { Host: RaceHost as never, Phone: RacePhone, arcade: true },
  reflex: { Host: ReflexHost as never, Phone: ReflexPhone }, memory: { Host: MemoryHost as never, Phone: MemoryPhone }, dontpress: { Host: DontPressHost as never, Phone: DontPressPhone },
  sound: { Host: SoundHost as never, Phone: SoundPhone }, quiz: { Host: QuizHost as never, Phone: QuizPhone }, draw: { Host: DrawHost as never, Phone: DrawPhone }, whoami: { Host: WhoHost as never, Phone: WhoPhone },
};
