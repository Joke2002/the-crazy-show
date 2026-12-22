/** Finale timeline shared by the server (total length) and the big screen (which beat is on). */
export interface Beat { k: "intro" | "moment" | "award" | "drum" | "third" | "second" | "first"; i: number; ms: number }
export function finaleBeats(moments: number, awards: number, players: number): Beat[] {
  const b: Beat[] = [{ k: "intro", i: 0, ms: 3500 }];
  for (let i = 0; i < moments; i++) b.push({ k: "moment", i, ms: 3600 });
  for (let i = 0; i < awards; i++) b.push({ k: "award", i, ms: 3000 });
  b.push({ k: "drum", i: 0, ms: 4000 });
  if (players > 2) b.push({ k: "third", i: 0, ms: 3200 });
  if (players > 1) b.push({ k: "second", i: 0, ms: 3400 });
  b.push({ k: "first", i: 0, ms: 7500 });
  return b;
}
export const finaleLength = (b: Beat[]) => b.reduce((s, x) => s + x.ms, 0);
