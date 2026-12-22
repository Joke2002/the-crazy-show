"use client";
import { useEffect, useRef } from "react";
import { avatarSvg } from "@/shared/avatars";
import { iconSvg } from "@/shared/icons";
import { useEvent } from "../lib/hooks";

/** strip above the arena kept free for the round title and timer */
const TOP = 84;
export const W = 1600, H = 900, INK = "#1A1030";
export interface Order { id: string; nick: string; avatar: number; color: number }
type G = CanvasRenderingContext2D;

const cache = new Map<string, HTMLImageElement>();
function img(key: string, svg: () => string): HTMLImageElement {
  let i = cache.get(key);
  if (!i) { i = new Image(); i.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg())}`; cache.set(key, i); }
  return i;
}
export const avatarImg = (a: number, c: number) => img(`a${a}-${c}`, () => avatarSvg(a, c));
export const iconImg = (id: string) => img(`i${id}`, () => iconSvg(id));

/** Keeps the last two server frames and gives an interpolated blend factor. */
export class Frames<T extends { p: number[] }> {
  a: T | null = null; b: T | null = null; ta = 0; tb = 0;
  push(f: T) { this.a = this.b ?? f; this.ta = this.tb || performance.now() - 50; this.b = f; this.tb = performance.now(); }
  k(now: number) { return this.b ? Math.min(1.25, Math.max(0, (now - this.tb) / Math.max(25, this.tb - this.ta))) : 1; }
  at(i: number, k: number) { const b = this.b!.p[i], a = this.a!.p[i] ?? b; return Math.abs(b - a) > 260 ? b : a + (b - a) * k; }
}
export interface Part { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number; c: string; g: number }
export class Fx {
  ps: Part[] = []; shake = 0; pings = new Map<string, number>();
  burst(x: number, y: number, c: string[], n: number, sp = 260, g = 500) { for (let i = 0; i < n && this.ps.length < 500; i++) { const a = Math.random() * 6.28, v = sp * (0.3 + Math.random()); this.ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * 0.5, life: 0, max: 0.5 + Math.random() * 0.5, r: 4 + Math.random() * 7, c: c[i % c.length], g }); } }
  step(g: G, dt: number) {
    for (const p of this.ps) { p.life += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const k = 1 - p.life / p.max; if (k > 0) { g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r * k, 0, 7); g.fill(); } }
    this.ps = this.ps.filter((p) => p.life < p.max); this.shake = Math.max(0, this.shake - dt * 2.2);
  }
}
export function Stage2D({ draw, onCue }: { draw: (g: G, t: number, dt: number, fx: Fx) => void; onCue?: (c: { name: string; id?: string; a?: string; b?: string; x?: number; y?: number; k?: string; dir?: number }, fx: Fx) => void }) {
  const ref = useRef<HTMLCanvasElement>(null), d = useRef(draw), fx = useRef(new Fx()); d.current = draw;
  useEvent("cue", (c: never) => { const q = c as { name: string; id?: string }; if (q.name === "ping" && q.id) fx.current.pings.set(q.id, performance.now()); onCue?.(q, fx.current); });
  useEffect(() => {
    const c = ref.current!, g = c.getContext("2d")!; let id = 0, last = performance.now(), dead = false;
    const f = (t: number) => {
      if (dead) return; id = requestAnimationFrame(f);
      const dpr = Math.min(1.5, window.devicePixelRatio || 1), w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
      if (!w || !h) return; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      const s = Math.min(w / W, h / (H + TOP)), dt = Math.min(0.05, (t - last) / 1000); last = t;
      const q = fx.current.shake * 12;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
      g.setTransform(s, 0, 0, s, (w - W * s) / 2 + (Math.random() - 0.5) * q * s, (h - H * s + TOP * s) / 2 + (Math.random() - 0.5) * q * s);
      d.current(g, t, dt, fx.current);
    };
    id = requestAnimationFrame(f); return () => { dead = true; cancelAnimationFrame(id); };
  }, []);
  return <canvas ref={ref} className="absolute" style={{ inset: "calc(var(--u) * 2)", width: "calc(100% - var(--u) * 4)", height: "calc(100% - var(--u) * 4)" }} />;
}
export function label(g: G, text: string, x: number, y: number, size = 17, color = "#fff") {
  g.font = `600 ${size}px "Rubik Variable", sans-serif`; g.textAlign = "center"; g.lineWidth = size * 0.28; g.strokeStyle = INK; g.lineJoin = "round"; g.strokeText(text, x, y); g.fillStyle = color; g.fillText(text, x, y);
}
export function sprite(g: G, im: HTMLImageElement, x: number, y: number, size: number, rot = 0, sx = 1, sy = 1, alpha = 1) {
  if (!im.complete || !im.naturalWidth) return;
  g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(rot); g.scale(sx, sy); g.drawImage(im, -size / 2, -size * 0.93, size, size * 1.05); g.restore();
}
export function shadow(g: G, x: number, y: number, r: number, a = 0.28) { g.fillStyle = `rgba(26,16,48,${a})`; g.beginPath(); g.ellipse(x, y, r, r * 0.4, 0, 0, 7); g.fill(); }
export function ping(g: G, fx: Fx, id: string, x: number, y: number, t: number) {
  const at = fx.pings.get(id); if (at === undefined) return; const k = (t - at) / 1300; if (k > 1) { fx.pings.delete(id); return; }
  g.lineWidth = 7; g.strokeStyle = `rgba(255,255,255,${1 - k})`; for (const q of [0, 0.3]) { g.beginPath(); g.arc(x, y - 26, 30 + ((k + q) % 1) * 90, 0, 7); g.stroke(); }
}
export const mix = (c: string, d: string, k: number) => { const p = (x: string) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)); const a = p(c), b = p(d); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(",")})`; };
export function rr(g: G, x: number, y: number, w: number, h: number, r: number) { g.beginPath(); g.roundRect(x, y, w, h, r); }
