"use client";
/** Synthesis recipes for Sound Hunter. Each one returns its length in seconds. */
import { noise, sfxOut, tone, type Out } from "./engine";
const N = (m: number) => 440 * 2 ** ((m - 69) / 12);
/** Voice-like source: sawtooth through two moving formants. */
function voice(o: Out, at: number, dur: number, pitch: [number, number, number], f1: [number, number], f2: [number, number], g: number, type: OscillatorType = "sawtooth", vib = 0) {
  const { c, r } = o, t = o.t + at / r, d = dur / r, s = c.createOscillator(), a = c.createGain(); s.type = type;
  s.frequency.setValueAtTime(pitch[0] * r, t); s.frequency.linearRampToValueAtTime(pitch[1] * r, t + d * 0.4); s.frequency.linearRampToValueAtTime(pitch[2] * r, t + d);
  if (vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = vib * r; lg.gain.value = pitch[1] * 0.06; l.connect(lg); lg.connect(s.frequency); l.start(t); l.stop(t + d); }
  a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(g, t + d * 0.15); a.gain.setValueAtTime(g, t + d * 0.7); a.gain.linearRampToValueAtTime(0.0001, t + d); a.connect(o.to);
  for (const [f, q, k] of [[f1, 5, 1], [f2, 7, 0.7]] as const) { const b = c.createBiquadFilter(), bg = c.createGain(); b.type = "bandpass"; b.Q.value = q; b.frequency.setValueAtTime(f[0] * r, t); b.frequency.linearRampToValueAtTime(f[1] * r, t + d); bg.gain.value = k * 3; s.connect(b); b.connect(bg); bg.connect(a); }
  s.start(t); s.stop(t + d + 0.03);
}
/** Continuous tone with tremolo: engines, bees, rotors. */
function drone(o: Out, dur: number, type: OscillatorType, f: [number, number], trem: number, depth: number, g: number, lp = 4000) {
  const { c, r } = o, t = o.t, d = dur / r, s = c.createOscillator(), a = c.createGain(), l = c.createOscillator(), lg = c.createGain(), fl = c.createBiquadFilter(); s.type = type; fl.type = "lowpass"; fl.frequency.value = lp * r;
  s.frequency.setValueAtTime(f[0] * r, t); s.frequency.linearRampToValueAtTime(f[1] * r, t + d); a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(g, t + 0.1); a.gain.setValueAtTime(g, t + d - 0.15); a.gain.linearRampToValueAtTime(0.0001, t + d);
  l.type = "sine"; l.frequency.value = trem * r; lg.gain.value = g * depth; l.connect(lg); lg.connect(a.gain); s.connect(fl); fl.connect(a); a.connect(o.to); s.start(t); l.start(t); s.stop(t + d); l.stop(t + d);
}
const pluck = (o: Out, m: number, at: number, len: number, g: number) => { [1, 2, 3, 4.02].forEach((h, i) => tone(o, i ? "sine" : "triangle", N(m) * h, N(m) * h, at, len / (i + 1), g / (i * 1.6 + 1), 0.002)); };
type Rec = (o: Out) => number;
export const RECIPES: Record<string, Rec> = {
  cow: (o) => { voice(o, 0, 1.9, [95, 150, 105], [280, 620], [700, 950], 0.5); return 2; },
  cat: (o) => { voice(o, 0, 0.95, [480, 760, 420], [800, 1300], [2400, 1500], 0.4, "sawtooth", 7); voice(o, 1.15, 0.8, [520, 820, 460], [800, 1200], [2500, 1500], 0.35, "sawtooth", 7); return 2; },
  dog: (o) => { [0, 0.32, 0.95, 1.27].forEach((a) => { voice(o, a, 0.17, [240, 420, 170], [700, 900], [1500, 1100], 0.75); noise(o, "bandpass", 1100, 600, 1.5, a, 0.13, 0.5); }); return 1.6; },
  frog: (o) => { [0, 0.55, 1.1].forEach((a) => { for (let i = 0; i < 9; i++) tone(o, "sawtooth", 210 + i * 9, 170, a + i * 0.032, 0.03, 0.3); }); return 1.6; },
  bird: (o) => { [0, 0.13, 0.26, 0.7, 0.83, 1.2, 1.3, 1.4].forEach((a, i) => tone(o, "sine", 2600 + (i % 3) * 500, 4200 - (i % 2) * 1200, a, 0.1, 0.25, 0.015)); return 1.6; },
  bee: (o) => { drone(o, 2.2, "sawtooth", [190, 235], 21, 0.35, 0.2, 2200); drone(o, 2.2, "sawtooth", [194, 229], 17, 0.35, 0.14, 2600); return 2.2; },
  cuckoo: (o) => { [0, 1.05].forEach((a) => { tone(o, "sine", 700, 690, a, 0.28, 0.5, 0.03); tone(o, "sine", 556, 545, a + 0.36, 0.42, 0.5, 0.03); }); return 2; },
  phone: (o) => { [0, 1.3].forEach((a) => { for (let i = 0; i < 18; i++) { tone(o, "square", i % 2 ? 1330 : 1060, i % 2 ? 1330 : 1060, a + i * 0.045, 0.06, 0.1); } }); return 2.2; },
  clock: (o) => { for (let i = 0; i < 6; i++) { noise(o, "bandpass", i % 2 ? 1900 : 2700, 1500, 9, i * 0.5, 0.05, 1.3); tone(o, "square", i % 2 ? 900 : 1300, 700, i * 0.5, 0.02, 0.12); } return 3; },
  doorbell: (o) => { ([[659, 0], [523, 0.55]] as const).forEach(([f, a]) => [1, 2, 3].forEach((h, i) => tone(o, "sine", f * h, f * h, a, 1.3 / (i + 1), 0.4 / (i * 2 + 1)))); return 1.9; },
  knock: (o) => { [0, 0.24, 0.48].forEach((a) => { tone(o, "sine", 190, 95, a, 0.11, 1); noise(o, "bandpass", 750, 380, 2.4, a, 0.06, 0.9); }); return 1; },
  camera: (o) => { noise(o, "highpass", 3500, 2500, 1, 0, 0.035, 0.8); noise(o, "bandpass", 1500, 900, 2, 0.09, 0.05, 0.9); tone(o, "sawtooth", 260, 620, 0.2, 0.45, 0.04, 0.05); return 0.9; },
  typing: (o) => { let a = 0; for (let i = 0; i < 20; i++) { noise(o, "bandpass", 2300 + Math.random() * 1600, 1400, 3, a, 0.028, 0.75); tone(o, "sine", 240, 160, a, 0.03, 0.14); a += 0.055 + Math.random() * 0.1; } noise(o, "bandpass", 1200, 700, 2, a + 0.1, 0.07, 1); return a + 0.3; },
  siren: (o) => { const { c, r } = o, s = c.createOscillator(), g = c.createGain(), d = 2.8 / r; s.type = "square"; for (let i = 0; i <= 4; i++) s.frequency[i ? "linearRampToValueAtTime" : "setValueAtTime"]((i % 2 ? 1150 : 620) * r, o.t + (i * d) / 4); g.gain.value = 0.12; s.connect(g); g.connect(o.to); s.start(o.t); s.stop(o.t + d); return 2.8; },
  heli: (o) => { for (let i = 0; i < 28; i++) { noise(o, "lowpass", 520, 160, 1.4, i * 0.085, 0.075, 1); tone(o, "sine", 85, 50, i * 0.085, 0.06, 0.5); } drone(o, 2.4, "sawtooth", [118, 122], 11, 0.6, 0.06, 900); return 2.4; },
  train: (o) => { [311, 370, 466].forEach((f) => { tone(o, "sawtooth", f, f * 0.985, 0, 1.2, 0.09, 0.08); }); noise(o, "bandpass", 1800, 1500, 1, 0, 1.2, 0.1, 0.08); for (let i = 0; i < 4; i++) [0, 0.12].forEach((k) => noise(o, "lowpass", 700, 200, 2, 1.35 + i * 0.4 + k, 0.09, 0.9)); return 3; },
  horn: (o) => { [0, 0.42].forEach((a) => [392, 494].forEach((f) => tone(o, "sawtooth", f, f, a, a ? 0.75 : 0.28, 0.17, 0.02))); return 1.2; },
  engine: (o) => { drone(o, 1.1, "sawtooth", [55, 145], 27, 0.7, 0.36, 900); drone({ ...o, t: o.t + 1.05 / o.r }, 1.4, "sawtooth", [80, 210], 34, 0.6, 0.36, 1200); return 2.5; },
  spring: (o) => { const { c, r } = o, s = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(), d = 1.3 / r; s.type = "triangle"; s.frequency.setValueAtTime(170 * r, o.t); s.frequency.exponentialRampToValueAtTime(420 * r, o.t + d); l.frequency.value = 13 * r; lg.gain.setValueAtTime(150 * r, o.t); lg.gain.linearRampToValueAtTime(8, o.t + d); l.connect(lg); lg.connect(s.frequency); g.gain.setValueAtTime(0.5, o.t); g.gain.exponentialRampToValueAtTime(0.001, o.t + d); s.connect(g); g.connect(o.to); s.start(o.t); l.start(o.t); s.stop(o.t + d); l.stop(o.t + d); return 1.4; },
  slide: (o) => { tone(o, "sine", 1700, 240, 0, 1.4, 0.4, 0.05); tone(o, "sine", 120, 40, 1.45, 0.3, 1); noise(o, "lowpass", 1500, 200, 1, 1.45, 0.25, 0.7); return 1.9; },
  laser: (o) => { [0, 0.24, 0.48, 0.95].forEach((a) => { tone(o, "sawtooth", 2400, 160, a, 0.19, 0.2); tone(o, "square", 1500, 90, a, 0.16, 0.08); }); return 1.3; },
  drum: (o) => { [0, 0.45, 0.67, 0.9, 1.35].forEach((a) => tone(o, "sine", 150, 45, a, 0.25, 1)); [0.22, 1.12, 1.57, 1.68].forEach((a) => { noise(o, "highpass", 1300, 800, 0.8, a, 0.14, 0.6); tone(o, "triangle", 220, 140, a, 0.1, 0.4); }); return 1.9; },
  piano: (o) => { ([[60, 0], [64, 0.25], [67, 0.5], [72, 0.75], [76, 1.15], [72, 1.15], [60, 1.15]] as const).forEach(([m, a]) => pluck(o, m, a, 1.3, 0.28)); return 2.4; },
  flute: (o) => { ([[74, 0, 0.5], [77, 0.5, 0.3], [79, 0.8, 0.8], [77, 1.6, 0.3], [74, 1.9, 0.7]] as const).forEach(([m, a, d]) => { const s = tone(o, "sine", N(m), N(m), a, d, 0.35, 0.09); const l = o.c.createOscillator(), g = o.c.createGain(); l.frequency.value = 5.5; g.gain.value = 9; l.connect(g); g.connect(s.frequency); l.start(o.t); l.stop(o.t + 3); tone(o, "sine", N(m + 12), N(m + 12), a, d, 0.05, 0.09); noise(o, "bandpass", N(m) * 2, N(m) * 2, 3, a, d, 0.1, 0.05); }); return 2.7; },
  guitar: (o) => { [40, 47, 52, 56, 59, 64].forEach((m, i) => { pluck(o, m, i * 0.09, 1.2, 0.26); }); [40, 47, 52, 56, 59, 64].forEach((m, i) => pluck(o, m + (i % 2 ? 0 : 0), 1 + i * 0.03, 1.4, 0.24)); return 2.4; },
  rain: (o) => { noise(o, "highpass", 2200, 2200, 0.5, 0, 2.6, 0.24, 0.4); for (let i = 0; i < 50; i++) tone(o, "sine", 1800 + Math.random() * 2600, 1200, Math.random() * 2.5, 0.02, 0.1); return 2.6; },
  thunder: (o) => { noise(o, "highpass", 1500, 500, 0.6, 0, 0.18, 0.9); noise(o, "lowpass", 420, 70, 1.2, 0.05, 2.5, 1.6, 0.02); noise(o, "lowpass", 160, 60, 2, 0.6, 2, 1.4, 0.4); return 2.7; },
  wind: (o) => { noise(o, "bandpass", 320, 780, 6, 0, 1.3, 1.6, 0.8); noise(o, "bandpass", 780, 340, 6, 1, 1.5, 1.6, 0.5); return 2.5; },
  drip: (o) => { [0, 0.75, 1.5, 2.1].forEach((a, i) => { tone(o, "sine", 620 + i * 40, 1650, a, 0.055, 0.55); tone(o, "sine", 1300, 1250, a + 0.05, 0.13, 0.12); }); return 2.4; },
};
/** Quiet recipes are lifted so every answer is equally audible in a noisy room. */
const LIFT: Record<string, number> = { clock: 3, frog: 2.2, typing: 2.2, wind: 2.5, train: 1.8, laser: 1.8, camera: 1.6, phone: 2, bird: 1.6, drip: 1.6, horn: 1.6 };
function lifted(id: string, o: Out): Out { const g = o.c.createGain(); g.gain.value = LIFT[id] ?? 1; g.connect(o.to); return { ...o, to: g }; }
/** Mix = both at once, second = one after the other. */
export function playHunter(ids: string[], mode: string, rate: number) {
  const o = sfxOut(); if (!o) return;
  if (mode === "second") { const d = RECIPES[ids[0]]?.({ ...lifted(ids[0], o), r: 1.25 }) ?? 0; RECIPES[ids[1]]?.({ ...lifted(ids[1], o), r: 1.25, t: o.t + d / 1.25 + 0.35 }); }
  else for (const id of ids) RECIPES[id]?.({ ...lifted(id, o), r: rate });
}
