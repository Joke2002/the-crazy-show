"use client";
/** All audio is synthesised in the browser: nothing to download, nothing to license. */
import type { GameId } from "@/shared/types";
import { ls } from "../lib/net";

let ctx: AudioContext | null = null, master: GainNode, musicBus: GainNode, sfxBus: GainNode, noiseBuf: AudioBuffer;
export const vol = { muted: false, music: true, sfx: true };
export function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!C) return null;
    ctx = new C(); master = ctx.createGain(); const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
    musicBus = ctx.createGain(); sfxBus = ctx.createGain(); musicBus.connect(master); sfxBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    vol.muted = ls.get("mute") === "1"; applyVol();
  }
  return ctx;
}
export function applyVol() { if (!ctx) return; const t = ctx.currentTime; master.gain.setTargetAtTime(vol.muted ? 0 : 0.9, t, 0.03); musicBus.gain.setTargetAtTime(vol.music ? 0.34 : 0, t, 0.05); sfxBus.gain.setTargetAtTime(vol.sfx ? 1 : 0, t, 0.02); }
export function setMuted(m: boolean) { vol.muted = m; ls.set("mute", m ? "1" : "0"); audio(); applyVol(); }
/** Must be called from a tap or click (browser autoplay rule). */
export function unlock(): Promise<void> { const c = audio(); return c && c.state !== "running" ? c.resume() : Promise.resolve(); }
export const isRunning = () => ctx?.state === "running";

export interface Out { c: AudioContext; to: AudioNode; t: number; r: number }
/** Oscillator with pitch glide and a percussive envelope. */
export function tone(o: Out, type: OscillatorType, f0: number, f1: number, at: number, dur: number, g: number, attack = 0.005): OscillatorNode {
  const { c, to, r } = o, t = o.t + at / r, d = dur / r, osc = c.createOscillator(), a = c.createGain();
  osc.type = type; osc.frequency.setValueAtTime(Math.max(1, f0 * r), t); osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1 * r), t + d);
  a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + Math.min(attack, d / 2)); a.gain.exponentialRampToValueAtTime(0.0001, t + d);
  osc.connect(a); a.connect(to); osc.start(t); osc.stop(t + d + 0.02); return osc;
}
export function noise(o: Out, kind: BiquadFilterType, f0: number, f1: number, q: number, at: number, dur: number, g: number, attack = 0.004): GainNode {
  const { c, to, r } = o, t = o.t + at / r, d = dur / r, s = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain();
  s.buffer = noiseBuf; s.loop = true; f.type = kind; f.Q.value = q; f.frequency.setValueAtTime(f0 * r, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * r), t + d);
  a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + Math.min(attack, d / 2)); a.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(f); f.connect(a); a.connect(to); s.start(t, Math.random()); s.stop(t + d + 0.02); return a;
}
export const sfxOut = (): Out | null => { const c = audio(); return c && c.state === "running" ? { c, to: sfxBus, t: c.currentTime + 0.01, r: 1 } : null; };

const N = (m: number) => 440 * 2 ** ((m - 69) / 12);
type Fx = (o: Out) => void;
const arp = (ms: number[], step: number, type: OscillatorType = "square", g = 0.12, len = 0.16): Fx => (o) => ms.forEach((m, i) => tone(o, type, N(m), N(m), i * step, len, g));
const FX: Record<string, Fx> = {
  join: (o) => { tone(o, "square", 300, 900, 0, 0.12, 0.12); tone(o, "square", 900, 1200, 0.09, 0.1, 0.1); },
  tap: (o) => tone(o, "triangle", 520, 300, 0, 0.06, 0.2),
  tick: (o) => tone(o, "square", 880, 860, 0, 0.05, 0.08),
  count: (o) => { tone(o, "square", N(60), N(60), 0, 0.22, 0.2); tone(o, "sine", 90, 40, 0, 0.25, 0.5); },
  go: (o) => { arp([72, 76, 79, 84], 0.05, "square", 0.13, 0.3)(o); noise(o, "highpass", 3000, 8000, 1, 0, 0.35, 0.1); },
  good: arp([72, 76, 79, 84], 0.07, "square", 0.1, 0.18),
  bad: (o) => { tone(o, "sawtooth", 220, 200, 0, 0.18, 0.16); tone(o, "sawtooth", 185, 120, 0.18, 0.4, 0.16); },
  solved: arp([79, 84], 0.06, "triangle", 0.18, 0.14),
  signal: (o) => tone(o, "sine", 600, 640, 0, 0.05, 0.12),
  fakeDing: (o) => { tone(o, "sine", 1320, 1310, 0, 0.7, 0.28); tone(o, "sine", 2640, 2630, 0, 0.4, 0.1); },
  level: arp([67, 74], 0.09, "triangle", 0.2, 0.2),
  item: arp([84, 88, 91], 0.05, "sine", 0.14, 0.15),
  power: arp([60, 67, 72, 79, 84], 0.035, "sawtooth", 0.07, 0.12),
  bonk: (o) => { tone(o, "sine", 260, 70, 0, 0.14, 0.5); tone(o, "square", 900, 300, 0, 0.05, 0.08); },
  fall: (o) => tone(o, "triangle", 1100, 140, 0, 0.75, 0.2, 0.03),
  ko: (o) => { FX.bonk(o); arp([76, 83], 0.07, "square", 0.08, 0.12)({ ...o, t: o.t + 0.08 }); },
  burn: (o) => { noise(o, "bandpass", 2400, 500, 1.2, 0, 0.5, 0.35); tone(o, "sawtooth", 500, 1100, 0, 0.35, 0.07); },
  rumble: (o) => noise(o, "lowpass", 180, 60, 1, 0, 0.6, 0.6, 0.05),
  curse: (o) => tone(o, "sawtooth", 160, 90, 0, 0.5, 0.12, 0.05),
  dash: (o) => noise(o, "bandpass", 700, 2600, 1.4, 0, 0.16, 0.2),
  hop: (o) => tone(o, "sine", 300, 640, 0, 0.11, 0.1),
  boost: (o) => { noise(o, "bandpass", 500, 3200, 1, 0, 0.4, 0.14); tone(o, "sawtooth", 180, 520, 0, 0.35, 0.05); },
  crash: (o) => { noise(o, "lowpass", 1400, 200, 1, 0, 0.22, 0.32); tone(o, "square", 160, 60, 0, 0.18, 0.12); },
  finish: arp([72, 76, 79], 0.05, "square", 0.09, 0.14),
  wind: (o) => noise(o, "bandpass", 300, 900, 2, 0, 1.8, 0.4, 0.5),
  tailwind: (o) => noise(o, "bandpass", 500, 2200, 2, 0, 0.8, 0.25, 0.2),
  sudden: (o) => [0, 0.32, 0.64].forEach((a) => { tone(o, "sawtooth", 440, 440, a, 0.16, 0.16); tone(o, "sawtooth", 330, 330, a + 0.16, 0.16, 0.16); }),
  hurry: (o) => FX.sudden(o),
  oops: (o) => tone(o, "square", 420, 160, 0, 0.2, 0.1),
  taunt: (o) => [0, 0.11, 0.22].forEach((a, i) => tone(o, "triangle", 500 + i * 60, 380, a, 0.09, 0.18)),
  pop: (o) => { noise(o, "highpass", 1200, 300, 0.7, 0, 0.18, 0.7); tone(o, "sine", 200, 40, 0, 0.3, 0.6); },
  spot: arp([60, 63, 66, 69, 72], 0.08, "triangle", 0.18, 0.2),
  solo: (o) => FX.fanfare(o),
  reel: (o) => tone(o, "square", 700, 500, 0, 0.035, 0.07),
  slam: (o) => { tone(o, "sine", 130, 36, 0, 0.5, 0.9); noise(o, "lowpass", 2500, 200, 1, 0, 0.28, 0.4); },
  whoosh: (o) => noise(o, "bandpass", 300, 2400, 1.1, 0, 0.45, 0.3, 0.18),
  drumroll: (o) => { for (let i = 0; i < 62; i++) noise(o, "bandpass", 420, 300, 0.9, i * 0.06, 0.07, 0.1 + i * 0.004); },
  fanfare: (o) => { ([[67, 0], [67, 0.14], [67, 0.28], [72, 0.42], [76, 0.72], [79, 0.9], [84, 1.15]] as const).forEach(([m, a]) => { tone(o, "sawtooth", N(m), N(m), a, 0.32, 0.09, 0.02); tone(o, "square", N(m - 12), N(m - 12), a, 0.32, 0.07, 0.02); }); noise(o, "highpass", 5000, 3000, 0.6, 1.15, 1.6, 0.16); },
  sadhorn: (o) => { [62, 61, 60].forEach((m, i) => tone(o, "sawtooth", N(m), N(m), i * 0.3, 0.28, 0.12, 0.03)); tone(o, "sawtooth", N(59), N(56), 0.9, 0.9, 0.13, 0.04); },
  event: (o) => { arp([72, 71, 72, 71, 72, 79], 0.07, "sawtooth", 0.08, 0.1)(o); FX.slam({ ...o, t: o.t + 0.42 }); },
  creak: (o) => { for (let i = 0; i < 7; i++) tone(o, "sawtooth", 180 + i * 22, 210 + i * 24, i * 0.07, 0.06, 0.12); },
  stare: (o) => { tone(o, "sawtooth", N(47), N(47), 0, 0.5, 0.16, 0.01); tone(o, "sawtooth", N(53), N(53), 0, 0.5, 0.14, 0.01); tone(o, "sine", 70, 40, 0, 0.4, 0.6); },
  hum: (o) => [0, 2, 4, 2].forEach((m, i) => tone(o, "triangle", N(72 + m), N(72 + m), i * 0.13, 0.12, 0.16, 0.02)),
  caught: (o) => { tone(o, "square", 700, 180, 0, 0.3, 0.13); tone(o, "square", 500, 120, 0.12, 0.35, 0.1); },
  slip: (o) => tone(o, "sine", 900, 220, 0, 0.28, 0.16, 0.02),
  thud: (o) => { tone(o, "sine", 170, 60, 0, 0.12, 0.5); noise(o, "lowpass", 900, 300, 1, 0, 0.06, 0.2); },
  perfect: (o) => { FX.thud(o); arp([79, 86, 91], 0.05, "triangle", 0.16, 0.16)({ ...o, t: o.t + 0.03 }); },
  topple: (o) => { [0, 0.09, 0.2, 0.33].forEach((a) => { noise(o, "lowpass", 1200, 200, 1, a, 0.12, 0.35); tone(o, "sine", 200 - a * 200, 50, a, 0.12, 0.35); }); },
  splat: (o) => { noise(o, "lowpass", 1700, 260, 2, 0, 0.18, 0.5); tone(o, "sine", 420, 90, 0, 0.14, 0.25); },
  ping: (o) => tone(o, "sine", 1500, 1500, 0, 0.12, 0.12), applause: (o) => { for (let i = 0; i < 70; i++) noise(o, "bandpass", 900 + Math.random() * 1800, 900, 2, Math.random() * 2.2, 0.05, 0.13); },
};
const lastAt = new Map<string, number>();
export function sfx(name: string) {
  const o = sfxOut(), f = FX[name]; if (!o || !f) return;
  const n = performance.now(); if (n - (lastAt.get(name) ?? -1e9) < 45) return; lastAt.set(name, n); f(o);
}

/* ---- music: a 16-step sequencer with one groove per game ------------------------------------ */
interface Groove { bpm: number; root: number; scale: number[]; kick: string; snare: string; hat: string; bass: string; lead: string; wave: OscillatorType; swing?: number }
const MIN = [0, 3, 5, 7, 10, 12, 15, 17], MAJ = [0, 2, 4, 7, 9, 12, 14, 16], PHR = [0, 1, 4, 5, 7, 8, 12, 13];
const G: Record<string, Groove> = {
  lobby: { bpm: 104, root: 43, scale: MAJ, kick: "x...x...x...x...", snare: "....x.......x..x", hat: "..x...x...x...x.", bass: "0..0..2.4..4..2.", lead: "4.5.7..5....4.2.", wave: "triangle", swing: 0.18 },
  show: { bpm: 126, root: 45, scale: MAJ, kick: "x...x...x...x...", snare: "....x.......x...", hat: "x.xxx.xxx.xxx.xx", bass: "0.00..0.3.33..4.", lead: "7.5.4.5.7...2.4.", wave: "square" },
  lava: { bpm: 148, root: 40, scale: PHR, kick: "x..x..x.x..x..x.", snare: "....x.......x...", hat: "xxxxxxxxxxxxxxxx", bass: "0000101000004310", lead: "4...3...1...0.1.", wave: "sawtooth" },
  reflex: { bpm: 96, root: 45, scale: MIN, kick: "x.........x.....", snare: "................", hat: "x...x...x...x...", bass: "0.......0.....1.", lead: "................", wave: "square" },
  draw: { bpm: 112, root: 48, scale: MAJ, kick: "x.....x.x.......", snare: "....x.......x...", hat: "x.x.x.x.x.x.x.x.", bass: "0...3...4...2...", lead: "4..5..7...5.4...", wave: "triangle", swing: 0.22 },
  memory: { bpm: 90, root: 50, scale: MIN, kick: "x.......x.......", snare: "............x...", hat: "....x.......x...", bass: "0.......2.......", lead: "0.2.4.2.5.4.2.4.", wave: "sine" },
  wobble: { bpm: 138, root: 41, scale: MAJ, kick: "x...x...x...x...", snare: "..x...x...x...x.", hat: "................", bass: "0...3...0...3...", lead: "4.4.5.4.2.2.0.2.", wave: "square" },
  dontpress: { bpm: 100, root: 43, scale: PHR, kick: "x.....x.........", snare: "........x.......", hat: "x.x.x.x.x.x.x.x.", bass: "0..1..0.....3...", lead: "......4.....5...", wave: "triangle", swing: 0.15 },
  race: { bpm: 160, root: 45, scale: MAJ, kick: "x...x...x...x...", snare: "....x.......x.x.", hat: "x.x.x.x.x.x.x.x.", bass: "0.0.0.0.3.3.4.4.", lead: "7..7..5.4..4..2.", wave: "sawtooth" },
  whoami: { bpm: 108, root: 38, scale: MIN, kick: "x.......x..x....", snare: "....x.......x...", hat: "x..x..x.x..x..x.", bass: "0..2..3..2..0..5", lead: "....7.5.....4.2.", wave: "triangle", swing: 0.25 },
  quiz: { bpm: 122, root: 43, scale: MAJ, kick: "x...x...x...x...", snare: "....x.......x...", hat: "..x...x...x...x.", bass: "0..0..3.4..4..5.", lead: "2.4.....5.4.....", wave: "square" },
  freeze: { bpm: 116, root: 48, scale: MAJ, kick: "x...x...x...x...", snare: "................", hat: "..x...x...x...x.", bass: "0...4...0...4...", lead: "7.7.5.5.4.4.2...", wave: "triangle" },
  paint: { bpm: 144, root: 42, scale: MIN, kick: "x..x..x.x..x..x.", snare: "....x.......x...", hat: "x.xxx.xxx.xxx.xx", bass: "0.0.3.3.5.5.4.4.", lead: "7...5.7...4.5...", wave: "square" },
  tug: { bpm: 150, root: 38, scale: MIN, kick: "x...x...x...x...", snare: "x.x...x.x.x...x.", hat: "................", bass: "0.0.0.0.0.0.3.4.", lead: "0...4...0...5.4.", wave: "sawtooth" },
  tower: { bpm: 102, root: 45, scale: MAJ, kick: "x.......x.......", snare: "....x.......x...", hat: "x.x.x.x.x.x.x.x.", bass: "0..0..3...4..4..", lead: "0.2.4.5.7.5.4.2.", wave: "sine" },
  bluff: { bpm: 94, root: 40, scale: PHR, kick: "x.....x...x.....", snare: "....x.......x...", hat: "x.xxx.xxx.xxx.xx", bass: "0..0.1..0..4.3..", lead: "....7...5...4...", wave: "triangle", swing: 0.3 },
  herd: { bpm: 118, root: 45, scale: MAJ, kick: "x...x...x...x...", snare: "....x..x....x...", hat: "..x...x...x...x.", bass: "0..2..4..2..0..5", lead: "4.4.2...4.4.7...", wave: "square", swing: 0.12 },
  finale: { bpm: 132, root: 45, scale: MAJ, kick: "x...x...x...x...", snare: "....x.......x.xx", hat: "x.xxx.xxx.xxx.xx", bass: "0.003.334.445.45", lead: "7.7.5.7.4.5.7...", wave: "sawtooth" },
};
let timer: ReturnType<typeof setInterval> | null = null, cur: string | null = null, step = 0, nextT = 0, bus: GainNode | null = null;
export function music(name: GameId | "lobby" | "show" | "finale" | null) {
  if (name === "sound") name = null; // Sound Hunter needs silence
  if (cur === name) return; cur = name;
  if (timer) clearInterval(timer); timer = null;
  const c = audio(); if (!c) return;
  if (bus) { const b = bus; b.gain.setTargetAtTime(0, c.currentTime, 0.12); setTimeout(() => b.disconnect(), 800); bus = null; }
  if (!name) return;
  const g = G[name], b = (bus = c.createGain()); b.connect(musicBus); step = 0; nextT = 0;
  const s16 = 60 / g.bpm / 4;
  timer = setInterval(() => {
    if (c.state !== "running") return;
    if (nextT < c.currentTime) nextT = c.currentTime + 0.06;
    while (nextT < c.currentTime + 0.18) {
      const i = step % 16, bar = Math.floor(step / 16), o: Out = { c, to: b, t: nextT + (i % 2 ? s16 * (g.swing ?? 0) : 0), r: 1 };
      if (g.kick[i] === "x") tone(o, "sine", 130, 42, 0, 0.18, 0.9);
      if (g.snare[i] === "x") { noise(o, "highpass", 1400, 900, 0.8, 0, 0.12, 0.35); tone(o, "triangle", 210, 130, 0, 0.09, 0.25); }
      if (g.hat[i] === "x") noise(o, "highpass", 7500, 7000, 1, 0, 0.035, 0.12);
      const shift = [0, 0, 5, 7][Math.floor(bar / 2) % 4];
      if (g.bass[i] !== ".") tone(o, "sawtooth", N(g.root - 12 + g.scale[+g.bass[i]] + shift), N(g.root - 12 + g.scale[+g.bass[i]] + shift), 0, s16 * 1.7, 0.22);
      if (g.lead[i] !== "." && bar % 4 !== 3) { const m = N(g.root + 24 + g.scale[+g.lead[i]] + shift); tone(o, g.wave, m, m, 0, s16 * 1.8, g.wave === "sine" || g.wave === "triangle" ? 0.24 : 0.07); }
      step++; nextT += s16;
    }
  }, 60);
}
