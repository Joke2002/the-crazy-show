"use client";
import { memo, useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from "react";
import { avatarSvg } from "@/shared/avatars";
import { iconSvg } from "@/shared/icons";
import { GAMES, SHOW_THEME } from "@/shared/games";
import { RINGS, hornSvg } from "@/shared/shyrdak";
import type { GameId } from "@/shared/types";
import { reducedMotion, useRoomTime } from "../lib/hooks";
import { roomNow } from "../lib/net";

export function Avatar({ i, c, size, className = "", feet = true, style }: { i: number; c: number; size: number | string; className?: string; feet?: boolean; style?: CSSProperties }) {
  const html = useMemo(() => avatarSvg(i, c, feet).replace(/width="118" height="124"/, 'width="100%" height="100%"'), [i, c, feet]);
  return <span aria-hidden className={`inline-block shrink-0 ${className}`} style={{ width: size, height: size, ...style }} dangerouslySetInnerHTML={{ __html: html }} />;
}
export function Icon({ id, size, className = "", style }: { id: string; size: number | string; className?: string; style?: CSSProperties }) {
  const html = useMemo(() => iconSvg(id).replace(/width="48" height="48"/, 'width="100%" height="100%"'), [id]);
  return <span aria-hidden className={`inline-block shrink-0 ${className}`} style={{ width: size, height: size, ...style }} dangerouslySetInnerHTML={{ __html: html }} />;
}
type Theme = { bg: string; bg2: string; bg3: string; fg: string; accent: string };
export const vars = (t: Theme): CSSProperties => ({ "--bg": t.bg, "--bg2": t.bg2, "--bg3": t.bg3, "--fg": t.fg, "--accent": t.accent, "--ol": t.fg === "#1A1030" ? "#FFFAF2" : "#1A1030" }) as CSSProperties;
/** Two felt rings turning against each other. Static drawings, only the layers rotate, so it stays cheap. */
const Carpet = memo(function Carpet({ a, b }: { a: string; b: string }) {
  const [o, n] = useMemo(() => [RINGS.outer(a, b), RINGS.inner(a, b)], [a, b]);
  return <div className="carpet" aria-hidden><div className="ring o" dangerouslySetInnerHTML={{ __html: o }} /><div className="ring n" dangerouslySetInnerHTML={{ __html: n }} /></div>;
});
export function Scene({ game = null, theme, children, className = "", style, plain, bulbs, beams }: { game?: GameId | null; theme?: Theme; children: ReactNode; className?: string; style?: CSSProperties; plain?: boolean; bulbs?: "calm" | "hot" | "win"; beams?: boolean }) {
  const t = theme ?? (game ? GAMES[game] : SHOW_THEME);
  return <div className={`scene ${plain ? "plain" : ""} ${bulbs === "hot" ? "hot" : ""} ${className}`} style={{ ...vars(t), ...style }}><Carpet a={t.bg2} b={t.bg3} />{beams && <div className="beams" aria-hidden><i /><i /><i /></div>}{children}{bulbs && <div className={`bulbs ${bulbs}`}><i /><i /><i /><i /></div>}</div>;
}
export const Plate = ({ size, a = "#FFC21A", b = "#74062F", c = "#FFFAF2", children, spin }: { size: string; a?: string; b?: string; c?: string; children?: ReactNode; spin?: boolean }) => {
  const h = useMemo(() => RINGS.plate(a, b, c), [a, b, c]);
  return <span className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }}><span aria-hidden className="absolute inset-0" style={spin ? { animation: "spin 40s linear infinite" } : undefined} dangerouslySetInnerHTML={{ __html: h }} /><span className="relative grid place-items-center">{children}</span></span>;
};
export const Horns = ({ size, c = "currentColor", className = "", style }: { size: string; c?: string; className?: string; style?: CSSProperties }) => <span aria-hidden className={`inline-block shrink-0 ${className}`} style={{ width: size, aspectRatio: "280 / 200", ...style }} dangerouslySetInnerHTML={{ __html: hornSvg(c) }} />;
/** Round timer: a shrinking ring with a number in it. `until`/`from` are room times. */
export function Timer({ from, until, size = 84, dark }: { from: number; until: number; size?: number | string; dark?: boolean }) {
  const now = useRoomTime(100);
  if (!until) return null;
  const left = Math.max(0, until - now), f = Math.min(1, left / Math.max(1, until - from)), s = Math.ceil(left / 1000), hot = s <= 5;
  return (
    <span role="timer" aria-label={`${s}`} className={`relative inline-grid place-items-center ${hot && s > 0 ? "a-wob" : ""}`} style={{ width: size, height: size, containerType: "size" }}>
      <svg viewBox="0 0 40 40" className="absolute inset-0 h-full w-full -rotate-90"><circle cx="20" cy="20" r="17" fill={hot ? "#E8382A" : dark ? "#1A1030" : "#FFFAF2"} stroke="#1A1030" strokeWidth="3" /><circle cx="20" cy="20" r="17" fill="none" stroke={hot ? "#FFFAF2" : "#FFC21A"} strokeWidth="3" pathLength={1} strokeDasharray={`${f} 1`} /></svg>
      <span className="display tab relative" style={{ fontSize: "52cqh", color: hot || dark ? "#fff" : "#1A1030" }}>{s}</span>
    </span>
  );
}
export function Bar({ from, until, className = "" }: { from: number; until: number; className?: string }) {
  const r = useRef<HTMLDivElement>(null);
  useEffect(() => { let id = 0; const f = () => { if (r.current) { const x = Math.max(0, Math.min(1, (until - roomNow()) / Math.max(1, until - from))); r.current.style.transform = `scaleX(${x})`; r.current.style.background = until - roomNow() < 3000 ? "#EE3A24" : ""; } id = requestAnimationFrame(f); }; f(); return () => cancelAnimationFrame(id); }, [from, until]);
  return <div className={`h-3 overflow-hidden rounded-full bg-[var(--ink)] p-[3px] ${className}`}><div ref={r} className="h-full origin-left rounded-full bg-[var(--yolk)]" /></div>;
}
export function Count({ to, ms = 900 }: { to: number; ms?: number }) {
  const r = useRef<HTMLSpanElement>(null), prev = useRef(0);
  useEffect(() => {
    const a = prev.current, t0 = performance.now(); prev.current = to; let id = 0;
    if (reducedMotion()) { if (r.current) r.current.textContent = String(to); return; }
    const f = (t: number) => { const k = Math.min(1, (t - t0) / ms), e = 1 - (1 - k) ** 3; if (r.current) r.current.textContent = String(Math.round(a + (to - a) * e)); if (k < 1) id = requestAnimationFrame(f); };
    id = requestAnimationFrame(f); return () => cancelAnimationFrame(id);
  }, [to, ms]);
  return <span ref={r} className="tab">{to}</span>;
}
/** Fire confetti by changing `k`. */
export function Confetti({ k, amount = 160 }: { k: number | string; amount?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c || !k || reducedMotion()) return;
    const w = (c.width = c.clientWidth), h = (c.height = c.clientHeight), g = c.getContext("2d")!;
    const cols = ["#EE3A24", "#FFC21A", "#3CA9FF", "#7BD13B", "#FF7FC1", "#7A4DFF", "#00C2A8"];
    const ps = Array.from({ length: amount }, (_, i) => ({ x: i % 2 ? 0 : w, y: h * 0.75, vx: (i % 2 ? 1 : -1) * (0.25 + Math.random() * 0.85) * w * 0.9, vy: -(0.6 + Math.random() * 0.9) * h * 1.15, r: Math.random() * 6, s: 6 + Math.random() * 10, c: cols[i % cols.length] }));
    let id = 0, last = performance.now(); const end = last + 5200;
    const f = (t: number) => {
      const dt = Math.min(0.04, (t - last) / 1000); last = t; g.clearRect(0, 0, w, h);
      for (const p of ps) { p.vy += h * 1.25 * dt; p.vx *= 0.985; p.vy = Math.min(p.vy, h * 0.42); p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * 7; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.scale(1, Math.sin(p.r * 1.7)); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66); g.restore(); }
      if (t < end) id = requestAnimationFrame(f); else g.clearRect(0, 0, w, h);
    };
    id = requestAnimationFrame(f); return () => cancelAnimationFrame(id);
  }, [k, amount]);
  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 z-40 h-full w-full" />;
}
