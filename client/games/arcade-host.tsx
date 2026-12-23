"use client";
import { useEffect, useMemo, useRef } from "react";
import { HALF, LAP, TRACKS, obLat, type Obstacle } from "@/shared/race";
import { useEvent, useT } from "../lib/hooks";
import { roomNow } from "../lib/net";
import { avatarImg, Frames, H, iconImg, INK, label, mix, ping, rr, shadow, sprite, Stage2D, W, type Fx, type Order } from "../stage/arena";

const AliveChip = ({ n, ky, en }: { n: number; ky: string; en: string }) => { const t = useT(); return <div className="pill absolute top-[calc(var(--u)*3.7)] left-1/2 z-10 -translate-x-1/2" style={{ fontSize: "calc(var(--u)*1.9)" }}><span className="tab">{n}</span> {t(ky, en)}</div>; };

/* ------------------------------------------------------------------ LAVA */
interface LavaV { order: Order[]; tile: [number, number]; kinds: number[]; alive: number }
export function LavaHost({ view }: { view: LavaV }) {
  const fr = useRef(new Frames<{ p: number[]; t: number[] }>()), deep = useRef<number[]>([]), v = useRef(view); v.current = view;
  const t0 = useRef(performance.now()), pos = useRef(new Map<string, [number, number]>());
  useEvent("f", (f: never) => fr.current.push(f));
  const draw = (g: CanvasRenderingContext2D, t: number, dt: number, fx: Fx) => {
    const f = fr.current, V = v.current, [TW, TH] = V.tile, T = t / 1000;
    g.fillStyle = "#C92A12"; g.fillRect(-900, -900, W + 1800, H + 1800);
    for (let i = 0; i < 26; i++) { const x = ((i * 397) % 1900) - 150 + Math.sin(T * 0.4 + i) * 50, y = ((i * 211) % 1000) - 50 + Math.cos(T * 0.5 + i * 2) * 30; g.fillStyle = i % 3 ? "#F2501F" : "#FF8A1F"; g.beginPath(); g.ellipse(x, y, 110 + Math.sin(T + i) * 24, 42 + Math.cos(T * 1.2 + i) * 12, Math.sin(i), 0, 7); g.fill(); }
    if (Math.random() < 0.3) fx.burst(Math.random() * W, Math.random() * H, ["#FFC21A", "#FF8A1F"], 2, 110, 260);
    if (!f.b) return;
    const k = f.k(t);
    for (let i = 0; i < f.b.t.length / 4; i++) {
      const a = f.a!.t, b = f.b.t, st = b[i * 4 + 2];
      const x = a[i * 4] + (b[i * 4] - a[i * 4]) * k, y = a[i * 4 + 1] + (b[i * 4 + 1] - a[i * 4 + 1]) * k, rot = (a[i * 4 + 3] + (b[i * 4 + 3] - a[i * 4 + 3]) * k) / 100;
      const d = (deep.current[i] = (deep.current[i] ?? 0) + ((st === 2 ? 1 : 0) - (deep.current[i] ?? 0)) * Math.min(1, dt * 7)); if (d > 0.97) continue;
      const j = st === 1 ? Math.sin(t / 22 + i) * 5 : 0, kind = V.kinds[i], top = st === 1 ? mix("#FFFAF2", "#EE3A24", 0.35 + 0.35 * Math.sin(t / 70)) : kind === 1 ? "#8FD8FF" : kind === 2 ? "#FFCF4D" : "#FFFAF2";
      g.save(); g.translate(x + j, y + d * 40); g.scale(1 - d * 0.3, 1 - d * 0.3); g.globalAlpha = 1 - d * 0.8;
      g.save(); g.translate(0, 18); g.rotate(rot); g.fillStyle = INK; rr(g, -TW / 2 - 5, -TH / 2 - 5, TW + 10, TH + 10, 30); g.fill(); g.restore();
      g.rotate(rot); g.lineWidth = 6; g.strokeStyle = INK; g.fillStyle = top; rr(g, -TW / 2, -TH / 2, TW, TH, 26); g.fill(); g.stroke();
      g.globalAlpha *= 0.16; g.fillStyle = INK; for (const [q, w] of [[-44, -30], [38, 26], [30, -36], [-34, 34]]) { g.beginPath(); g.arc(q, w, 9, 0, 7); g.fill(); }
      g.restore();
      if (st === 1) { g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(x + j - 40, y - 26); g.lineTo(x + j - 8, y - 4); g.lineTo(x + j - 20, y + 16); g.lineTo(x + j + 30, y + 38); g.stroke(); }
    }
    const intro = t - t0.current < 3600, big = V.order.length > 32 ? 66 : 78;
    const list = V.order.map((o, i) => ({ o, i, x: f.at(i * 4, k), y: f.at(i * 4 + 1, k), z: f.b!.p[i * 4 + 2], fl: f.b!.p[i * 4 + 3], vx: f.b!.p[i * 4] - f.a!.p[i * 4] })).sort((a, b) => a.y - b.y);
    for (const p of list) {
      pos.current.set(p.o.id, [p.x, p.y]); const st = p.fl & 3, safe = !!(p.fl & 4), im = avatarImg(p.o.avatar, p.o.color), walk = Math.abs(p.vx) > 1 ? Math.sin(t / 60 + p.i) * 0.16 : 0;
      if (st === 1) { sprite(g, im, p.x, p.y - 60 - Math.abs(Math.sin(t / 130)) * 70, big, t / 90, 1, 1); if (Math.random() < 0.4) fx.burst(p.x, p.y - 80, ["#4A3F6B", "#FF8A1F"], 1, 60, -200); continue; }
      if (st === 2) { sprite(g, im, p.x, p.y + Math.sin(t / 300 + p.i) * 8, big * 0.75, 0, 1, 1, 0.38); continue; }
      const z = p.z * 0.75; shadow(g, p.x, p.y + 4, 24 - z * 0.1);
      if (safe && Math.floor(t / 120) % 2) { g.strokeStyle = "#fff"; g.lineWidth = 5; g.beginPath(); g.ellipse(p.x, p.y, 34, 15, 0, 0, 7); g.stroke(); }
      sprite(g, im, p.x, p.y + 6 - z, big, walk + Math.max(-0.3, Math.min(0.3, p.vx * 0.012)), 1 + z * 0.001, 1 + z * 0.0025);
      ping(g, fx, p.o.id, p.x, p.y, t); label(g, p.o.nick, p.x, p.y + 26, intro ? 24 : 16);
    }
    fx.step(g, dt);
  };
  return <><Stage2D draw={draw} onCue={(c, fx) => { const p = c.id && pos.current.get(c.id); if (c.name === "burn" && p) { fx.burst(p[0], p[1], ["#FFC21A", "#EE3A24", "#FF8A1F"], 22, 330); fx.shake = Math.max(fx.shake, 0.35); } if (c.name === "rumble") fx.shake = Math.max(fx.shake, 0.4); if (c.name === "sudden") fx.shake = 1; if (c.name === "curse" && c.x) fx.burst(c.x, c.y!, ["#7A4DFF", "#fff"], 14, 200, 100); }} /><AliveChip n={view.alive} ky="аман" en="still alive" /></>;
}

/* ---------------------------------------------------------------- WOBBLE */
interface WobV { order: Order[]; ice: { x: number; y: number; r: number }[]; arena: number[]; r: number; alive: number }
const PW = ["egg", "bolt", "bomb"];
export function WobbleHost({ view }: { view: WobV }) {
  const fr = useRef(new Frames<{ p: number[]; z: number; b: number; i: number[] }>()), v = useRef(view), sz = useRef(1), t0 = useRef(performance.now()), pos = useRef(new Map<string, [number, number]>()), sq = useRef(new Map<number, number>()); v.current = view;
  useEvent("f", (f: never) => fr.current.push(f));
  const draw = (g: CanvasRenderingContext2D, t: number, dt: number, fx: Fx) => {
    const f = fr.current, V = v.current, [CX, CY, AX, AY] = V.arena, T = t / 1000;
    g.fillStyle = "#1677C9"; g.fillRect(-900, -900, W + 1800, H + 1800); g.strokeStyle = "#3AA3F5"; g.lineWidth = 9; g.lineCap = "round";
    for (let i = 0; i < 34; i++) { const x = ((i * 283) % 1750) - 80 + Math.sin(T * 0.7 + i) * 26, y = ((i * 167) % 960) - 20; g.beginPath(); g.moveTo(x - 28, y); g.quadraticCurveTo(x - 14, y - 13, x, y); g.quadraticCurveTo(x + 14, y + 13, x + 28, y); g.stroke(); }
    if (!f.b) return;
    const k = f.k(t); sz.current += (f.b.z / 1000 - sz.current) * Math.min(1, dt * 5); const z = sz.current;
    const oval = (dy: number, grow: number, c: string) => { g.fillStyle = c; g.beginPath(); g.ellipse(CX, CY + dy, AX * z + grow, AY * z + grow, 0, 0, 7); g.fill(); };
    oval(46, 8, INK); oval(38, 0, "#C98B2E"); oval(0, 8, INK); oval(0, 0, "#FFD98A"); g.save(); g.beginPath(); g.ellipse(CX, CY, AX * z, AY * z, 0, 0, 7); g.clip();
    g.strokeStyle = "#EE3A24"; g.lineWidth = 26; g.setLineDash([60, 60]); g.beginPath(); g.ellipse(CX, CY, AX * z - 6, AY * z - 6, 0, 0, 7); g.stroke(); g.setLineDash([]);
    for (const c of V.ice) { g.fillStyle = "#C8EEFF"; g.strokeStyle = "#8FD8FF"; g.lineWidth = 6; g.beginPath(); g.ellipse(c.x, c.y, c.r, c.r / 1.4, 0, 0, 7); g.fill(); g.stroke(); g.strokeStyle = "#fff"; g.beginPath(); g.moveTo(c.x - 40, c.y - 12); g.lineTo(c.x - 6, c.y - 30); g.moveTo(c.x - 20, c.y + 14); g.lineTo(c.x + 34, c.y - 14); g.stroke(); }
    g.restore();
    const list = V.order.map((o, i) => ({ o, i, x: f.at(i * 4, k), y: f.at(i * 4 + 1, k), fall: f.b!.p[i * 4 + 2], fl: f.b!.p[i * 4 + 3], vx: f.b!.p[i * 4] - f.a!.p[i * 4], vy: f.b!.p[i * 4 + 1] - f.a!.p[i * 4 + 1] })).sort((a, b) => a.y - b.y);
    const base = V.r * 2.5;
    for (const p of list) if ((p.fl & 3) === 1) { const q = p.fall / 100; sprite(g, avatarImg(p.o.avatar, p.o.color), p.x, p.y + 30 + q * q * 260, base * (1 - q * 0.6), q * 11, 1, 1, 1 - q * q); }
    for (let i = 0; i < f.b.i.length; i += 4) { const x = f.b.i[i + 1], y = f.b.i[i + 2] - Math.abs(Math.sin(T * 3 + i)) * 12; shadow(g, x, f.b.i[i + 2] + 20, 26); g.fillStyle = "#7A4DFF"; g.strokeStyle = INK; g.lineWidth = 5; rr(g, x - 28, y - 32, 56, 56, 12); g.fill(); g.stroke(); const im = iconImg(PW[f.b.i[i + 3]]); if (im.complete && im.naturalWidth) g.drawImage(im, x - 20, y - 24, 40, 40); }
    const intro = t - t0.current < 3600;
    const bar = f.a!.b + (f.b.b - f.a!.b) * k; g.save(); g.translate(CX, CY + 10); g.rotate(bar); g.fillStyle = INK; rr(g, -222, -17, 444, 44, 22); g.fill(); g.rotate(0); g.translate(0, -10); for (let q = -4; q < 4; q++) { g.fillStyle = q % 2 ? "#fff" : "#EE3A24"; g.fillRect(q * 54, -15, 54, 30); } g.lineWidth = 6; g.strokeStyle = INK; rr(g, -218, -16, 436, 32, 16); g.stroke(); g.restore(); g.fillStyle = "#FFC21A"; g.beginPath(); g.arc(CX, CY, 24, 0, 7); g.fill(); g.lineWidth = 6; g.stroke();
    for (const p of list) {
      pos.current.set(p.o.id, [p.x, p.y]); if ((p.fl & 3) !== 0) continue; const big = p.fl & 8 ? 1.6 : 1, sp = Math.hypot(p.vx, p.vy);
      const w = (sq.current.get(p.i) ?? 0) * 0.85 + p.vx * 0.022 * 0.15 * 6; sq.current.set(p.i, w);
      shadow(g, p.x, p.y + V.r * 0.7 * big, V.r * big); if (p.fl & 16) fx.burst(p.x, p.y + 10, ["#FFC21A"], 1, 60, 0);
      if (p.fl & 4 && Math.floor(t / 120) % 2) { g.strokeStyle = "#fff"; g.lineWidth = 5; g.beginPath(); g.ellipse(p.x, p.y + 14, V.r + 12, V.r * 0.6, 0, 0, 7); g.stroke(); }
      sprite(g, avatarImg(p.o.avatar, p.o.color), p.x, p.y + V.r * 0.85 * big, base * big, Math.max(-0.75, Math.min(0.75, w)) + Math.sin(t / 75 + p.i * 2) * Math.min(0.2, sp * 0.02), 1 + Math.min(0.22, sp * 0.012), 1 - Math.min(0.18, sp * 0.01));
      ping(g, fx, p.o.id, p.x, p.y, t); label(g, p.o.nick, p.x, p.y + V.r * big + 22, intro ? 24 : 16);
    }
    fx.step(g, dt);
  };
  return <><Stage2D draw={draw} onCue={(c, fx) => { if (c.name === "bonk" && c.x) { fx.burst(c.x, c.y!, ["#fff", "#FFC21A"], 9, 260, 300); fx.shake = Math.max(fx.shake, 0.25); } const p = pos.current.get(c.a ?? c.id ?? ""); if (c.name === "ko" && p) { fx.burst(p[0], p[1] - 40, ["#7BD13B", "#FFC21A", "#FF7FC1"], 20, 320); fx.shake = 0.6; } if (c.name === "power" && p) fx.burst(p[0], p[1], ["#7A4DFF", "#fff"], c.k === "blast" ? 40 : 16, c.k === "blast" ? 620 : 240, 0); if (c.name === "sudden") fx.shake = 1; }} /><AliveChip n={view.alive} ky="аренада" en="in the arena" /></>;
}

/* ------------------------------------------------------------------ RACE */
interface RaceV { order: Order[]; obs: Obstacle[]; track: number; flip: boolean; t0: number; laps: number; wind: number; done: number }
interface Pt { x: number; y: number; nx: number; ny: number; a: number }
function buildPath(i: number, flip: boolean): Pt[] {
  const P = TRACKS[i], raw: [number, number][] = [], n = P.length;
  for (let j = 0; j < n; j++) { const [p0, p1, p2, p3] = [P[(j + n - 1) % n], P[j], P[(j + 1) % n], P[(j + 2) % n]]; for (let s = 0; s < 40; s++) { const t = s / 40, c = (q: 0 | 1) => 0.5 * (2 * p1[q] + (p2[q] - p0[q]) * t + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * t * t + (3 * p1[q] - p0[q] - 3 * p2[q] + p3[q]) * t ** 3); raw.push([flip ? W - c(0) : c(0), c(1)]); } }
  const len = [0]; for (let k = 1; k <= raw.length; k++) { const a = raw[k - 1], b = raw[k % raw.length]; len.push(len[k - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const total = len[raw.length], N = 720, out: Pt[] = []; let k = 0;
  for (let m = 0; m < N; m++) { const want = (m / N) * total; while (len[k + 1] < want) k++; const a = raw[k], b = raw[(k + 1) % raw.length], f = (want - len[k]) / (len[k + 1] - len[k] || 1), an = Math.atan2(b[1] - a[1], b[0] - a[0]); out.push({ x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, nx: -Math.sin(an), ny: Math.cos(an), a: an }); }
  return out;
}
const RW = 0.3; // stage pixels per lateral unit
export function RaceHost({ view }: { view: RaceV }) {
  const t = useT(), fr = useRef(new Frames<{ p: number[] }>()), v = useRef(view), t0 = useRef(performance.now()), pos = useRef(new Map<string, [number, number]>()); v.current = view;
  useEvent("f", (f: never) => fr.current.push(f));
  const path = useMemo(() => buildPath(view.track, view.flip), [view.track, view.flip]);
  const ground = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!;
    g.fillStyle = "#4FA526"; g.fillRect(0, 0, W, H); for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? "#5DBB2F" : "#46941F"; g.beginPath(); g.ellipse((i * 379) % W, (i * 227) % H, 18 + (i % 5) * 7, 7 + (i % 3) * 3, 0, 0, 7); g.fill(); }
    const line = (w: number, col: string, dash: number[] = []) => { g.strokeStyle = col; g.lineWidth = w; g.lineJoin = "round"; g.setLineDash(dash); g.beginPath(); path.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.closePath(); g.stroke(); };
    const rw = HALF * 2 * RW; line(rw + 30, INK); line(rw + 20, "#fff"); line(rw + 20, "#EE3A24", [26, 26]); line(rw + 4, "#6B5F8C"); line(3, "#8B7FB0", [18, 22]);
    const s = path[0]; g.save(); g.setLineDash([]); g.translate(s.x, s.y); g.rotate(s.a); for (let a = 0; a < 3; a++) for (let b = 0; b < 9; b++) { g.fillStyle = (a + b) % 2 ? "#fff" : INK; g.fillRect(a * 10 - 15, b * 10 - 45, 10, 10); } g.restore(); ground.current = c;
  }, [path]);
  const at = (s: number, lat: number): Pt => { const q = ((((s % LAP) + LAP) % LAP) / LAP) * path.length, i = Math.floor(q) % path.length, j = (i + 1) % path.length, f = q - Math.floor(q), a = path[i], b = path[j]; return { x: a.x + (b.x - a.x) * f + a.nx * lat * RW, y: a.y + (b.y - a.y) * f + a.ny * lat * RW, nx: a.nx, ny: a.ny, a: a.a }; };
  const draw = (g: CanvasRenderingContext2D, now: number, dt: number, fx: Fx) => {
    const V = v.current, f = fr.current; g.fillStyle = "#4FA526"; g.fillRect(-900, -900, W + 1800, H + 1800); if (ground.current) g.drawImage(ground.current, 0, 0);
    const T = (roomNow() - V.t0) / 1000;
    for (const o of V.obs) {
      const c = at(o.s + o.len / 2, obLat(o, T)); g.save(); g.translate(c.x, c.y); g.rotate(c.a); const L = Math.max(10, o.len * 0.62), hw = HALF * RW;
      if (o.k === "hurdle") { g.fillStyle = INK; g.fillRect(-7, -hw - 5, 14, hw * 2 + 10); for (let q = 0; q < 6; q++) { g.fillStyle = q % 2 ? "#fff" : "#EE3A24"; g.fillRect(-4, -hw + (q * hw) / 3, 8, hw / 3); } }
      else if (o.k === "gap") { g.fillStyle = INK; g.fillRect(-L / 2, -hw - 4, L, hw * 2 + 8); g.fillStyle = "#3B2F63"; g.fillRect(-L / 2 + 8, -hw - 4, L - 12, hw * 2 + 8); }
      else if (o.k === "ice") { g.fillStyle = "#C8EEFF"; g.fillRect(-L / 2, -hw, L, hw * 2); g.fillStyle = "#fff"; g.fillRect(-L / 4, -hw / 2, L / 3, 4); g.fillRect(0, hw / 3, L / 4, 4); }
      else if (o.k === "mud") { g.fillStyle = "#6B4423"; g.beginPath(); g.ellipse(0, 0, L / 2, o.w * RW, 0, 0, 7); g.fill(); g.fillStyle = "#8A5A30"; g.beginPath(); g.ellipse(-L / 8, -3, L / 5, 7, 0, 0, 7); g.fill(); }
      else if (o.k === "pad") { g.fillStyle = "#FFC21A"; g.strokeStyle = INK; g.lineWidth = 4; for (const q of [-14, 4]) { g.beginPath(); g.moveTo(q, -12); g.lineTo(q + 14, 0); g.lineTo(q, 12); g.lineTo(q + 6, 0); g.closePath(); g.stroke(); g.fill(); } }
      else { g.rotate(o.k === "rock" ? T * 3 * Math.cos(o.om * T + o.ph) : 0); g.fillStyle = o.k === "rock" ? "#9A93B5" : "#EE3A24"; g.strokeStyle = INK; g.lineWidth = 5; if (o.k === "rock") { g.beginPath(); g.arc(0, 0, 17, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.arc(-5, -4, 4, 0, 7); g.stroke(); } else { rr(g, -10, -22, 20, 44, 7); g.fill(); g.stroke(); g.fillStyle = "#fff"; g.fillRect(-7, -4, 14, 8); } }
      g.restore();
    }
    if (V.wind) { g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 6; g.lineCap = "round"; for (let i = 0; i < 12; i++) { const x = ((i * 157 + now * 0.9 * V.wind) % (W + 200)) - 100, y = (i * 83) % H; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 90 * V.wind, y); g.stroke(); } }
    if (!f.b) return; const k = f.k(now), intro = now - t0.current < 4000;
    const list = V.order.map((o, i) => ({ o, i, s: f.at(i * 4, k), lat: f.at(i * 4 + 1, k), z: f.b!.p[i * 4 + 2], fl: f.b!.p[i * 4 + 3] })), lead = [...list].sort((a, b) => b.s - a.s).slice(0, 5).map((x) => x.i);
    const all = list.map((p) => ({ ...p, c: at(p.s, p.lat) })).sort((a, b) => a.c.y - b.c.y);
    for (const p of all) {
      pos.current.set(p.o.id, [p.c.x, p.c.y]); if (p.fl & 2) continue; const face = Math.cos(p.c.a) < 0 ? -1 : 1; shadow(g, p.c.x, p.c.y + 3, 15);
      if (p.fl & 4) fx.burst(p.c.x, p.c.y, ["#FFC21A", "#fff"], 1, 50, 0);
      sprite(g, avatarImg(p.o.avatar, p.o.color), p.c.x, p.c.y + 5 - p.z * 0.42, 50, p.fl & 1 ? now / 80 : Math.sin(now / 55 + p.i) * 0.16, face, 1);
      ping(g, fx, p.o.id, p.c.x, p.c.y, now); if (intro || lead.includes(p.i)) label(g, p.o.nick, p.c.x, p.c.y + 22, intro ? 17 : 18, lead[0] === p.i ? "#FFC21A" : "#fff");
    }
    fx.step(g, dt);
  };
  return <><Stage2D draw={draw} onCue={(c, fx) => { const p = c.id && pos.current.get(c.id); if (c.name === "crash" && p) fx.burst(p[0], p[1], ["#fff", "#9A93B5"], 10, 180); if (c.name === "finish" && p) fx.burst(p[0], p[1], ["#EE3A24", "#FFC21A", "#3CA9FF", "#7BD13B"], 30, 420); }} /><AliveChip n={view.done} ky="марага жетти" en="finished" />{view.wind !== 0 && <div className="display a-pop absolute left-1/2 top-[18%] -translate-x-1/2 text-white" style={{ fontSize: "calc(var(--u)*6)", WebkitTextStroke: "calc(var(--u)*.9) #1A1030", paintOrder: "stroke" }}>{t("ШАМАЛ!", "WIND!")}</div>}</>;
}
