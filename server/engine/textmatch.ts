import { BLOCKED } from "../content/words.ts";
/** Lower-case, fold Kyrgyz letters people skip on phone keyboards, drop punctuation. */
export const fold = (s: string) => s.toLowerCase().normalize("NFC").replace(/ү/g, "у").replace(/ө/g, "о").replace(/ң/g, "н").replace(/ё/g, "е").replace(/[^\p{L}\p{N} ]/gu, " ").replace(/\s+/g, " ").trim();
export function distance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 3) return 9;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
export function judgeGuess(guess: string, answers: string[]): "ok" | "close" | "no" {
  const g = fold(guess); if (!g) return "no";
  let close = false;
  for (const raw of answers) {
    const a = fold(raw), d = distance(g, a);
    if (d === 0 || (a.length >= 5 && d === 1)) return "ok";
    if (d <= 2 && a.length >= 4) close = true;
  }
  return close ? "close" : "no";
}
export const isRude = (s: string) => fold(s).split(" ").some((w) => BLOCKED.some((b) => w.startsWith(fold(b))));
export const cleanName = (s: string) => s.normalize("NFC").replace(/[\p{C}<>]/gu, "").replace(/\s+/g, " ").trim().slice(0, 14);
