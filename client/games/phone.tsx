"use client";
import { useEffect, useRef, useState, type PointerEvent as PE } from "react";
import { TEAMS } from "@/shared/games";
import { HALF, LAP, obLat, type Obstacle } from "@/shared/race";
import { sfx } from "../audio/engine";
import { useEvent, useRoomTime, useT } from "../lib/hooks";
import { act, roomNow } from "../lib/net";
import { avatarImg, INK, rr, shadow, sprite } from "../stage/arena";
import { Avatar, Bar, Icon } from "../ui/bits";
import { BigButton, Canvas, MemoryRow, modeText, RuleBadge, SignalFace } from "./party-host";
import { Code, COL, Mask, OPT, SHAPES, type V } from "./shared";
import { drawStrokes, INKS, type Stroke } from "./strokes";
import type { Me } from "@/shared/types";

export interface PhoneProps { view: V; me: Me; silent?: boolean }
const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* unsupported */ } };
export const Fill = ({ children, className = "", style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) => <div className={`flex min-h-0 flex-1 flex-col ${className}`} style={style}>{children}</div>;
const Msg = ({ children }: { children: React.ReactNode }) => <Fill className="items-center justify-center gap-4 p-6 text-center">{children}</Fill>;

/* --------------------------------------------------- joystick + button pad */
export function Joystick() {
  const box = useRef<HTMLDivElement>(null), knob = useRef<HTMLDivElement>(null), pid = useRef<number | null>(null), last = useRef({ t: 0, x: 0, y: 0 }), keys = useRef(new Set<string>());
  const send = (x: number, y: number, force = false) => { const n = performance.now(), l = last.current; if (!force && (n - l.t < 75 || (Math.abs(x - l.x) < 6 && Math.abs(y - l.y) < 6))) return; last.current = { t: n, x, y }; act({ m: [Math.round(x), Math.round(y)] }); };
  const at = (e: PE) => { const r = box.current!.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / (R * 0.72), y = (e.clientY - r.top - R) / (R * 0.72); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } knob.current!.style.transform = `translate(${x * R * 0.55}px, ${y * R * 0.55}px)`; if (Math.hypot(x, y) < 0.14) x = y = 0; return [x * 100, y * 100] as const; };
  const end = () => { pid.current = null; knob.current!.style.transform = ""; send(0, 0, true); };
  useEffect(() => {
    const map: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const go = () => { let x = 0, y = 0; for (const k of keys.current) { x += map[k][0]; y += map[k][1]; } send(x * 100, y * 100, true); };
    const d = (e: KeyboardEvent) => { if (map[e.key] && !e.repeat) { keys.current.add(e.key); go(); } if (e.key === " " && !e.repeat) act({ j: 1 }); }, up = (e: KeyboardEvent) => { if (keys.current.delete(e.key)) go(); };
    const lost = () => { if (document.hidden) end(); };
    addEventListener("keydown", d); addEventListener("keyup", up); document.addEventListener("visibilitychange", lost); return () => { removeEventListener("keydown", d); removeEventListener("keyup", up); document.removeEventListener("visibilitychange", lost); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={box} role="application" aria-label="Joystick" className="relative aspect-square w-[min(56vw,40vh)] touch-none select-none rounded-full border-4 border-[var(--ink)] bg-[color-mix(in_srgb,var(--fg)_22%,transparent)]"
    onPointerDown={(e) => { pid.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); const [x, y] = at(e); send(x, y, true); }} onPointerMove={(e) => { if (e.pointerId === pid.current) { const [x, y] = at(e); send(x, y); } }} onPointerUp={(e) => { if (e.pointerId === pid.current) end(); }} onPointerCancel={end}>
    <div ref={knob} className="absolute left-[27%] top-[27%] grid h-[46%] w-[46%] place-items-center rounded-full border-4 border-[var(--ink)] bg-[var(--felt)]"><span className="block h-1/3 w-1/3 rounded-full bg-[var(--accent)]" /></div>
  </div>;
}
export function PadPhone({ view: v, me, silent }: PhoneProps) {
  const t = useT(), now = useRoomTime(200), cd = Math.max(0, Math.ceil(((v.cd ?? 0) - now) / 1000)); const [down, setDown] = useState(false);
  const out = v.st === 2 && v.button === "dash", down1 = v.st === 1;
  const word = v.button === "jump" ? t("СЕКИР", "JUMP") : v.button === "dash" ? t("СҮЗ", "RAM") : cd ? `${cd}` : v.button === "splash" ? t("ЧАЧ", "SPLASH") : t("КАРГА", "CURSE");
  return <Fill className="items-center justify-between px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3">
    <button onClick={() => { act({ p: 1 }); buzz(15); }} className="flex items-center gap-3 rounded-3xl bg-[color-mix(in_srgb,var(--fg)_14%,transparent)] px-4 py-2 text-left"><Avatar i={me.avatar} c={me.color} size={64} className={down1 ? "a-wob" : "a-bob"} style={{ opacity: v.st === 2 ? 0.45 : 1 }} />
      <span className="font-semibold leading-tight">{v.st === 2 && v.button === "curse" ? t("Сен арбаксың! Плитага барып, аны карга.", "You're a ghost! Float to a tile and curse it.") : out ? t("Сен учуп кеттиң. Экранды кара!", "You're out. Watch the screen!") : down1 ? t("Кайра келатасың…", "Coming back…") : silent ? "" : t("Кайдасың? Мени бас — экранда жаркырайсың", "Lost? Tap me to flash on screen")}{v.ko > 0 && <b className="block">{t("Нокаут", "Knockouts")}: {v.ko}</b>}{v.lives !== null && v.lives !== undefined && v.st !== 2 && <b className="block">{t("Бир гана жан!", "One life only!")}</b>}</span></button>
    {v.sq !== undefined && <span className="display rounded-2xl px-5 py-2 text-3xl text-[var(--ink)]" style={{ background: TEAMS[v.sq].color }}>{t(TEAMS[v.sq].name)}</span>}
    <div className="flex w-full flex-1 items-center justify-between gap-3"><Joystick />
      <button disabled={out || cd > 0} className={`btn round red grid aspect-square w-[min(34vw,26vh)] touch-none select-none place-items-center !p-0 !text-[clamp(1.4rem,7.4vw,2.6rem)] ${down ? "down" : ""}`} onPointerDown={(e) => { e.preventDefault(); setDown(true); act({ j: 1 }); buzz(18); }} onPointerUp={() => setDown(false)} onPointerLeave={() => setDown(false)} onContextMenu={(e) => e.preventDefault()}>{word}</button></div>
  </Fill>;
}
/* ------------------------------------------------------------------ RACE */
export function RacePhone({ view: v, me, silent }: PhoneProps) {
  const t = useT(), ref = useRef<HTMLCanvasElement>(null), vr = useRef(v), prev = useRef<number[]>([0, 0]), cur = useRef<number[]>([0, 0]), ta = useRef(0), tb = useRef(0), dir = useRef(0); vr.current = v;
  const [pos, setPos] = useState(0), [cd, setCd] = useState(0), [lap, setLap] = useState(1);
  useEvent("f", (f: never) => { const x = f as number[]; prev.current = cur.current.length > 2 ? cur.current : x; cur.current = x; ta.current = tb.current; tb.current = performance.now(); setPos(x[4]); setCd(x[5]); setLap(Math.min(v.laps, Math.floor(Math.max(0, x[0]) / LAP) + 1)); });
  useEffect(() => {
    const c = ref.current!, g = c.getContext("2d")!; let id = 0;
    const f = (now: number) => {
      id = requestAnimationFrame(f); const dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr); if (!w || !h) return; if (c.width !== w) c.width = w; if (c.height !== h) c.height = h;
      const V = vr.current, k = Math.min(1.6, (now - tb.current) / Math.max(60, tb.current - ta.current)), S = prev.current[0] + (cur.current[0] - prev.current[0]) * k, L = prev.current[1] + (cur.current[1] - prev.current[1]) * k, q = w / (HALF * 2 + 70), X = (l: number) => w / 2 + l * q, AH = 560, Y = (s: number) => h * 0.8 - ((s - S) / AH) * h * 0.8, un = (h * 0.8) / AH, T = (roomNow() - V.t0) / 1000;
      g.fillStyle = "#5DBB2F"; g.fillRect(0, 0, w, h); g.fillStyle = "#6B5F8C"; g.fillRect(X(-HALF), 0, HALF * 2 * q, h);
      for (let s = Math.floor((S - 200) / 40) * 40; s < S + AH + 40; s += 40) { g.fillStyle = (s / 40) % 2 ? "#fff" : "#EE3A24"; g.fillRect(X(-HALF) - 9 * q, Y(s) - 40 * un, 9 * q, 40 * un + 1); g.fillRect(X(HALF), Y(s) - 40 * un, 9 * q, 40 * un + 1); if ((s / 40) % 2) { g.fillStyle = "#8B7FB0"; g.fillRect(X(-2), Y(s) - 22 * un, 4 * q, 22 * un); } }
      const l0 = Math.floor(S / LAP);
      for (const lp of [l0 - 1, l0, l0 + 1]) { if (lp < 0) continue; const st = lp * LAP; if (Math.abs(st - S) < 800) for (let a = 0; a < 2; a++) for (let b = 0; b < 12; b++) { g.fillStyle = (a + b) % 2 ? "#fff" : INK; g.fillRect(X(-HALF + b * 25), Y(st + a * 14) - 14 * un, 25 * q + 1, 14 * un); }
        for (const o of V.obs as Obstacle[]) { const s = o.s + st; if (s > S + AH + 60 || s + o.len < S - 160) continue; const x = X(obLat(o, T)), y1 = Y(s + o.len), hh = o.len * un; g.lineWidth = 3 * dpr; g.strokeStyle = INK;
          if (o.k === "hurdle") { for (let z = 0; z < 6; z++) { g.fillStyle = z % 2 ? "#fff" : "#EE3A24"; g.fillRect(X(-HALF + z * 50), y1, 50 * q + 1, hh); } g.strokeRect(X(-HALF), y1, HALF * 2 * q, hh); }
          else if (o.k === "gap") { g.fillStyle = INK; g.fillRect(X(-HALF), y1, HALF * 2 * q, hh); g.fillStyle = "#3B2F63"; g.fillRect(X(-HALF), y1 + hh * 0.18, HALF * 2 * q, hh * 0.7); }
          else if (o.k === "ice") { g.fillStyle = "#C8EEFF"; g.fillRect(X(-HALF), y1, HALF * 2 * q, hh); }
          else if (o.k === "mud") { g.fillStyle = "#6B4423"; g.beginPath(); g.ellipse(x, y1 + hh / 2, o.w * q, hh / 2, 0, 0, 7); g.fill(); }
          else if (o.k === "pad") { g.fillStyle = "#FFC21A"; for (const z of [0, 0.5]) { const y = y1 + hh * z; g.beginPath(); g.moveTo(x - o.w * q, y + hh * 0.45); g.lineTo(x, y); g.lineTo(x + o.w * q, y + hh * 0.45); g.lineTo(x, y + hh * 0.25); g.closePath(); g.stroke(); g.fill(); } }
          else if (o.k === "rock") { g.fillStyle = "#9A93B5"; g.beginPath(); g.arc(x, y1 + hh / 2, o.w * q, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.arc(x - 12 * q, y1 + hh / 2 - 10 * q, 8 * q, 0, 7); g.stroke(); }
          else { g.fillStyle = "#EE3A24"; rr(g, x - o.w * q, y1, o.w * 2 * q, hh, 8 * q); g.fill(); g.stroke(); g.fillStyle = "#fff"; g.fillRect(x - o.w * q * 0.5, y1 + hh * 0.35, o.w * q, hh * 0.3); } } }
      const sz = 78 * q, me1 = cur.current;
      for (let z = 7; z + 3 < me1.length; z += 4) sprite(g, avatarImg(me1[z + 2], me1[z + 3]), X(me1[z + 1]), Y(me1[z]), sz, 0, 1, 1, 0.65);
      const zz = (me1[2] ?? 0) * 0.55 * q; shadow(g, X(L), Y(S) + 3, 24 * q); if (me1[6]) { g.fillStyle = "#FFC21A"; g.beginPath(); g.moveTo(X(L) - 16 * q, Y(S)); g.lineTo(X(L), Y(S) + (40 + Math.random() * 20) * q); g.lineTo(X(L) + 16 * q, Y(S)); g.fill(); }
      sprite(g, avatarImg(me.avatar, me.color), X(L), Y(S) + 6 * q - zz, sz * (1 + zz / (260 * q)), me1[3] ? now / 80 : Math.sin(now / 60) * 0.12 + dir.current * 0.18);
      if (V.wind) { g.strokeStyle = "rgba(255,255,255,.6)"; g.lineWidth = 4 * dpr; for (let z = 0; z < 6; z++) { const x = ((z * 137 + now * 0.7 * V.wind) % (w + 100) + w + 100) % (w + 100) - 50, y = ((z * 211) % 100) / 100 * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 60 * V.wind, y); g.stroke(); } }
    };
    id = requestAnimationFrame(f);
    const kd = (e: KeyboardEvent) => { if (e.repeat) return; if (e.key === "ArrowLeft") steer(-1); if (e.key === "ArrowRight") steer(1); if (e.key === " " || e.key === "ArrowUp") act({ j: 1 }); if (e.key === "Shift") act({ b: 1 }); }, ku = (e: KeyboardEvent) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") steer(0); };
    addEventListener("keydown", kd); addEventListener("keyup", ku); return () => { cancelAnimationFrame(id); removeEventListener("keydown", kd); removeEventListener("keyup", ku); };
  }, [me.avatar, me.color]); // eslint-disable-line react-hooks/exhaustive-deps
  const steer = (d: number) => { if (dir.current === d) return; dir.current = d; act({ d }); };
  const side = (d: number, s: string, l: string) => <button aria-label={l} className="btn cream grid h-full flex-1 touch-none select-none place-items-center !rounded-3xl !p-0 !text-5xl" onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); steer(d); buzz(10); }} onPointerUp={() => steer(0)} onPointerCancel={() => steer(0)} onContextMenu={(e) => e.preventDefault()}>{s}</button>;
  return <Fill>
    <div className="relative min-h-0 flex-1"><canvas ref={ref} className="absolute inset-0 h-full w-full" />{!silent && <div className="absolute left-3 top-3 flex gap-2"><span className="pill display text-2xl">{pos || "–"}<span className="text-base">/{v.n}</span></span><span className="pill">{t("Айлампа", "Lap")} {lap}/{v.laps}</span></div>}{v.done === 1 && <div className="display a-pop absolute inset-0 grid place-items-center text-center text-7xl text-white" style={{ WebkitTextStroke: "12px #1A1030", paintOrder: "stroke" }}>{t("МАРА!", "FINISH!")}</div>}</div>
    <div className="flex h-[36%] flex-col gap-4 bg-[var(--ink)] px-4 pb-[max(1.4rem,env(safe-area-inset-bottom))] pt-4"><div className="flex flex-1 gap-4">{side(-1, "◀", t("Солго", "Left"))}{side(1, "▶", t("Оңго", "Right"))}</div><div className="flex flex-1 gap-4"><button className="btn red h-full flex-[1.5] touch-none select-none !rounded-3xl !text-4xl" onPointerDown={(e) => { e.preventDefault(); act({ j: 1 }); buzz(18); }} onContextMenu={(e) => e.preventDefault()}>{t("СЕКИР", "JUMP")}</button><button disabled={cd > 0} className="btn h-full flex-1 touch-none select-none !rounded-3xl !text-2xl" onPointerDown={(e) => { e.preventDefault(); act({ b: 1 }); buzz(30); }} onContextMenu={(e) => e.preventDefault()}>{cd > 0 ? Math.ceil(cd / 10) : t("ТУРБО", "BOOST")}</button></div></div>
  </Fill>;
}
/* ---------------------------------------------------------------- REFLEX */
export function ReflexPhone({ view: v }: PhoneProps) {
  const t = useT(), live = v.stage === "wait" || v.stage === "signal";
  const bg = v.my > 0 ? "#7BD13B" : v.my < 0 ? "#4A3F6B" : v.s ? COL[v.s.c] : v.stage === "wait" ? "#1A1030" : undefined;
  return <button disabled={!live || !!v.my} onPointerDown={() => { act({ t: 1 }); buzz(20); }} className="flex min-h-0 flex-1 touch-none select-none flex-col items-center justify-center gap-5 border-0 p-5 text-center" style={{ background: bg ?? "transparent", color: bg ? "#fff" : undefined }}>
    {v.stage === "rule" && <><RuleBadge r={v.rule} size="34vw" /><span className="display text-5xl">{v.rule.text}</span></>}
    {live && !v.my && (v.s ? <SignalFace key={v.sig} s={v.s} big={v.s.i2 ? "36vw" : "52vw"} /> : <span className="display a-blink text-5xl">{t("Күт…", "Wait…")}</span>)}
    {v.my > 0 && <span className="display a-pop text-8xl text-[var(--ink)]">{v.my}<span className="text-4xl"> {t("мс", "ms")}</span></span>}
    {v.my < 0 && <span className="display a-pop text-5xl">{t("Шашып кеттиң! Бул алдамчы эле", "Too soon! That was a fake")}</span>}
    {v.stage === "reveal" && !v.my && <span className="display text-5xl">{t("Баскан жоксуң", "You didn't tap")}</span>}
  </button>;
}
/* ---------------------------------------------------------------- MEMORY */
export function MemoryPhone({ view: v, silent }: PhoneProps) {
  const t = useT();
  if (v.stage === "show") return <Msg>{!silent && <span className="display text-4xl">{modeText(v.mode, t)}</span>}<MemoryRow v={v} size={v.mode === "wheel" ? "19vw" : "21vw"} /></Msg>;
  const seq = v.seq as string[] | null;
  return <Fill className="justify-between gap-4 p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
    <div className="flex flex-1 flex-wrap content-center justify-center gap-2">{Array.from({ length: v.len }, (_, i) => { const m = v.mine[i]; const ok = seq && m === seq[i]; return <span key={i} className="grid h-[17vw] w-[17vw] place-items-center rounded-2xl border-4 border-dashed" style={{ borderColor: seq ? (ok ? "#7BD13B" : "#EE3A24") : "color-mix(in srgb, var(--fg) 55%, transparent)", background: m ? "#FFFAF2" : undefined }}>{(m || seq) && <Icon id={seq ? seq[i] : m} size="12vw" className="a-pop" style={seq && !ok ? { opacity: 0.55 } : undefined} />}</span>; })}</div>
    {v.done && !seq && <span className="display text-center text-3xl">{t("Кабыл алынды. Эми күт!", "Locked in. Now wait!")}</span>}
    {v.palette && !v.done && <><button className="btn cream sm self-end" disabled={!v.mine.length} onClick={() => act({ b: 1 })}>{t("Артка", "Undo")}</button><div className="grid grid-cols-4 gap-3">{(v.palette as string[]).map((id, i) => <button key={id} aria-label={id} className="btn cream grid aspect-square place-items-center !rounded-3xl !p-0" onPointerDown={() => { act({ i }); sfx("tap"); buzz(12); }}><Icon id={id} size="70%" /></button>)}</div></>}
  </Fill>;
}
/* ------------------------------------------------------------ DON'T PRESS */
export function DontPressPhone({ view: v }: PhoneProps) {
  const t = useT(), now = useRoomTime(60), [down, setDown] = useState(false), live = v.stage === "live", el = (now - v.from) / 1000;
  const once = v.kind !== "count", used = once && v.my > 0; const bg = live && v.kind === "blue" ? COL[v.col] : undefined;
  const rel = () => { if (!down) return; setDown(false); if (v.kind === "balloon") act({ h: 0 }); };
  useEffect(() => { if (!live) setDown(false); }, [live, v.i]);
  return <Fill className="items-center justify-between gap-3 p-4 text-center" style={{ background: bg }}>
    <span className="display text-[clamp(1.7rem,8vw,2.6rem)]">{v.text}</span>{v.code && <Code size="0.85rem">{v.code}</Code>}{v.q && <span className="ticket px-8 py-3 text-lg font-bold">{v.q}</span>}
    {live && v.kind === "at" && <span className="display tab text-6xl">{el > 2 ? "??.?" : el.toFixed(1)}</span>}{live && v.kind === "last" && <span className="display tab text-6xl">{v.until - now < 3000 ? "?" : ((v.until - now) / 1000).toFixed(1)}</span>}{live && v.kind === "count" && <span className="display tab text-6xl">{v.my}/{v.x}</span>}{live && v.kind === "after" && <span className="display text-4xl">{v.someone ? t("Бирөө басты! Кеттик!", "Someone pressed! Go!") : t("Ким чыдабайт?", "Who will crack?")}</span>}
    {v.stage === "reveal" ? <div className="a-pop flex flex-1 flex-col items-center justify-center"><span className="display text-7xl" style={{ color: v.res >= 0.5 ? "#fff" : "#1A1030" }}>{v.res >= 0.95 ? t("Мыкты!", "Perfect!") : v.res >= 0.5 ? t("Жакшы!", "Nice!") : v.res > 0 ? t("Дээрлик…", "Almost…") : t("Түштүң!", "Gotcha!")}</span></div>
      : <button aria-label={t("Баскыч", "The button")} disabled={!live || (used && !down)} className="flex flex-1 touch-none select-none items-center border-0 bg-transparent p-0 disabled:opacity-60" onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); setDown(true); act({ h: 1 }); buzz(25); sfx("tap"); }} onPointerUp={rel} onPointerCancel={rel} onLostPointerCapture={rel} onContextMenu={(e) => e.preventDefault()}><BigButton size="min(80vw, 46vh)" down={down || used} /></button>}
    <span className="h-8 text-lg font-bold">{live && used && (v.kind === "balloon" ? (v.off ? t("Коё бердиң. Эми күт…", "Let go. Now wait…") : t("Кармап тур…", "Keep holding…")) : t("Бастың!", "You pressed!"))}</span>
  </Fill>;
}
/* --------------------------------------------------------- 4 answers (sound, quiz) */
export function Answers({ opts, my, ans, wrongMode, order, onPick }: { opts: string[]; my: number | null; ans: number | null; wrongMode?: boolean; order?: number[]; onPick: (i: number) => void }) {
  return <div className="grid min-h-0 flex-1 auto-rows-fr grid-cols-2 gap-4">{opts.map((o, i) => { const good = ans !== null && (wrongMode ? i !== ans : i === ans); return <button key={i} disabled={my !== null || ans !== null} onClick={() => { onPick(i); buzz(18); sfx("tap"); }} className={`btn !flex !flex-col items-center justify-center gap-2 !rounded-3xl !px-2 !font-[family-name:var(--body)] text-xl !font-bold leading-tight ${my === i ? "down" : ""}`} style={{ "--c": OPT[i], color: i === 0 ? "#fff" : undefined, filter: "none", fontSize: o.split(" ").some((w) => w.length > 12) ? "1rem" : "1.25rem", overflowWrap: "anywhere", order: order ? order.indexOf(i) : undefined, opacity: ans !== null ? (good ? 1 : 0.35) : my !== null && my !== i ? 0.4 : 1 } as React.CSSProperties}><span aria-hidden className="text-3xl">{SHAPES[i]}</span>{o}</button>; })}</div>;
}
export function SoundPhone({ view: v }: PhoneProps) {
  const t = useT();
  return <Fill className="gap-3 p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]"><div className="flex items-center justify-between gap-3"><span className="display text-3xl">{v.stage === "reveal" ? (v.my === v.ans ? t("Туура уктуң!", "Good ears!") : t("Жок, башка эле", "Nope")) : v.twist}</span>{!v.clue && <button className="btn cream sm !px-3" aria-label={t("Көрүнмө жардам", "Visual clue")} onClick={() => act({ c: 1 })}><Icon id="eye" size={30} /></button>}</div>{v.clue && <div className="panel px-4 py-3 text-base font-semibold">{v.clue.map((c: string) => <p key={c} className="m-0">{c}</p>)}</div>}<Bar from={v.from} until={v.until} /><Answers opts={v.opts} my={v.my} ans={v.ans} onPick={(o) => act({ o })} /></Fill>;
}
/** Where each answer runs to. The colour and shape stay with the answer, only the place changes. */
const FLEE = [[0, 1, 2, 3], [2, 0, 3, 1], [3, 2, 1, 0], [1, 3, 0, 2], [0, 3, 2, 1], [2, 1, 3, 0]];
export function QuizPhone({ view: v }: PhoneProps) {
  const t = useT(), rev = v.stage === "reveal"; const [n, setN] = useState(0); const now = useRoomTime(200);
  const flee = v.kind === "flee" && !rev && v.my === null ? FLEE[Math.max(0, Math.floor((now - v.from - 1400) / 1500)) % FLEE.length] : undefined;
  useEffect(() => { if (v.kind === "number") setN(Math.round((v.min + v.max) / 2)); }, [v.i, v.kind, v.min, v.max]);
  const step = Math.max(1, Math.round(((v.max ?? 0) - (v.min ?? 0)) / 200)), set = (x: number) => setN(Math.min(v.max, Math.max(v.min, x)));
  return <Fill className="gap-3 p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
    <span className="display self-center rounded-full px-5 py-2 text-center text-2xl text-white" style={{ background: v.kind === "wrong" ? "#EE3A24" : "#1A1030" }}>{rev ? (v.good ? t("Азамат!", "Nailed it!") : v.my === null ? t("Үлгүргөн жоксуң", "Out of time") : t("Болбой калды", "Not this time")) : v.twist}</span>
    {v.q && <span className="text-center text-xl font-bold leading-snug">{v.q}</span>}{v.code && <Code size="0.85rem">{v.code}</Code>}{rev && v.why && <span className="panel px-4 py-3 text-center font-bold">{v.why}</span>}{!rev && <Bar from={v.from} until={v.until} />}
    {v.opts && <Answers order={flee} opts={v.opts} my={v.my} ans={v.ans} wrongMode={v.kind === "wrong"} onPick={(x) => act({ v: x })} />}
    {v.kind === "number" && <div className="flex flex-1 flex-col items-center justify-center gap-6"><span className="display tab text-8xl">{rev ? v.ans : v.my ?? n}<span className="text-3xl"> {v.unit}</span></span>{rev && v.my !== null && <span className="text-lg font-bold">{t("Сенин жообуң", "You said")}: {v.my}</span>}{!rev && v.my === null && <><input aria-label={v.q} type="range" min={v.min} max={v.max} value={n} onChange={(e) => setN(+e.target.value)} className="h-12 w-full accent-[var(--ink)]" /><div className="flex w-full justify-between gap-2">{[-step * 10, -1, 1, step * 10].map((d) => <button key={d} className="btn cream sm flex-1 !px-1" onClick={() => set(n + d)}>{d > 0 ? `+${d}` : d}</button>)}</div><button className="btn violet xl w-full" onClick={() => { act({ v: n }); buzz(20); }}>{t("Жооп берүү", "Lock it in")}</button></>}</div>}
    {v.grid && <div className="grid flex-1 grid-cols-5 content-center gap-1.5">{(v.grid as string[]).map((id, i) => <button key={i} aria-label={`${id} ${i + 1}`} disabled={v.my !== null || rev} onClick={() => { act({ v: i }); buzz(15); }} className="grid aspect-square place-items-center rounded-2xl border-0" style={{ background: rev && i === v.ans ? "#7BD13B" : v.my === i ? "#1A1030" : "#FFFAF2", opacity: rev && i !== v.ans ? 0.35 : 1 }}><Icon id={id} size="78%" /></button>)}</div>}
  </Fill>;
}
/* ------------------------------------------------------------------ DRAW */
function Pad({ v }: { v: V }) {
  const t = useT(), ref = useRef<HTMLCanvasElement>(null), mine = useRef<Stroke[]>((v.strokes ?? []) as Stroke[]), buf = useRef<number[]>([]), on = useRef<number | null>(null), sent = useRef(0); const [c, setC] = useState(0), [w, setW] = useState(14);
  const paint = () => { const x = ref.current; if (!x) return; const s = Math.round(x.clientWidth * Math.min(2, devicePixelRatio || 1)); if (x.width !== s) x.width = x.height = s; drawStrokes(x.getContext("2d")!, mine.current, s); };
  useEffect(() => { requestAnimationFrame(paint); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const flush = () => { if (buf.current.length) { act({ o: "p", p: buf.current.splice(0, 100) }); sent.current = performance.now(); } };
  const pt = (e: { clientX: number; clientY: number }) => { const r = ref.current!.getBoundingClientRect(); return [Math.round(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * 1000), Math.round(Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) * 1000)]; };
  const up = () => { if (on.current === null) return; on.current = null; flush(); };
  return <Fill className="gap-3 p-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
    <div className="flex items-center justify-between"><span className="display text-4xl">{v.word}</span><span className="pill">{t(`${v.solved} тапты`, `${v.solved} got it`)}</span></div><Bar from={v.from} until={v.until} />
    <div className="flex min-h-0 flex-1 items-center justify-center"><canvas ref={ref} className="aspect-square w-[min(100%,56vh)] touch-none rounded-3xl border-4 border-[var(--ink)] bg-white"
      onPointerDown={(e) => { if (on.current !== null) return; on.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); const p = pt(e); mine.current.push({ c, w, p: [...p] }); act({ o: "s", c, w, p }); sent.current = performance.now(); paint(); }}
      onPointerMove={(e) => { if (e.pointerId !== on.current) return; const s = mine.current[mine.current.length - 1]; const evs = e.nativeEvent.getCoalescedEvents?.() ?? []; for (const q of evs.length ? evs : [e.nativeEvent]) { const p = pt(q), n = s.p.length; if (Math.abs(p[0] - s.p[n - 2]) + Math.abs(p[1] - s.p[n - 1]) < 6) continue; s.p.push(...p); buf.current.push(...p); } if (performance.now() - sent.current > 60) flush(); paint(); }} onPointerUp={up} onPointerCancel={up} /></div>
    <div className="grid grid-cols-10 gap-1.5">{INKS.map((k, i) => <button key={k} aria-label={`${t("Түс", "Colour")} ${i + 1}`} aria-pressed={c === i} onClick={() => setC(i)} className="aspect-square rounded-full border-4" style={{ background: k, borderColor: c === i ? "#EE3A24" : "#1A1030", transform: c === i ? "scale(1.15)" : undefined }} />)}</div>
    <div className="flex items-center justify-between gap-2">{[7, 14, 34].map((k) => <button key={k} aria-label={`${t("Калыңдык", "Width")} ${k}`} aria-pressed={w === k} onClick={() => setW(k)} className="opt grid h-12 w-12 place-items-center !p-0"><span className="block rounded-full bg-current" style={{ width: 4 + k * 0.7, height: 4 + k * 0.7 }} /></button>)}<button className="btn cream sm" onClick={() => { mine.current.pop(); act({ o: "u" }); paint(); }}>{t("Артка", "Undo")}</button><button className="btn cream sm" onClick={() => { mine.current = []; act({ o: "c" }); paint(); }}>{t("Тазала", "Clear")}</button></div>
  </Fill>;
}
export function DrawPhone({ view: v, me }: PhoneProps) {
  const t = useT(), [g, setG] = useState(""), [log, setLog] = useState<string[]>([]), inp = useRef<HTMLInputElement>(null);
  useEffect(() => { setLog([]); setG(""); }, [v.i]);
  if (v.role === "vote") return <Fill className="gap-3 overflow-y-auto p-4">{(["laugh", "art"] as const).map((k) => <section key={k}><h2 className="display m-0 mb-2 text-3xl">{k === "laugh" ? t("Эң күлкүлүүсү?", "Funniest?") : t("Эң көркөмү?", "Best art?")}</h2><div className="grid grid-cols-2 gap-3">{v.gallery.map((x: V, i: number) => <button key={i} disabled={x.id === me.id} aria-pressed={v[k] === i} onClick={() => { act({ v: i, k }); buzz(15); }} className="rounded-3xl border-[6px] bg-white p-1 disabled:opacity-40" style={{ borderColor: v[k] === i ? "#EE3A24" : "#1A1030" }}><Canvas strokes={x.s} className="w-full rounded-2xl" label={x.w} /><b>{x.id === me.id ? t("Сеники", "Yours") : x.w}</b></button>)}</div></section>)}</Fill>;
  if (v.role === "draw") {
    if (v.stage === "pick") return <Msg><span className="display text-5xl">{t("Сен сүрөтчүсүң! Эмне тартасың?", "You're the artist! Pick a word")}</span>{v.words.map((w: string, i: number) => <button key={w} className="btn xl w-full" onClick={() => { act({ pick: i }); buzz(20); }}>{w}</button>)}</Msg>;
    if (v.stage === "draw") return <Pad v={v} />;
  }
  if (v.stage === "pick") return <Msg><Avatar i={v.drawer.avatar} c={v.drawer.color} size={150} className="a-bob" /><span className="display text-4xl">{t(`${v.drawer.nick} сөз тандап жатат`, `${v.drawer.nick} is picking a word`)}</span></Msg>;
  if (v.stage === "reveal") return <Msg><span className="font-bold">{t("Бул", "It was")}</span><span className="display text-6xl">{v.word}</span>{v.role === "guess" && <span className="text-xl font-bold">{v.ok ? t("Сен таптың!", "You got it!") : t("Бул жолу болбоду", "Not this time")}</span>}</Msg>;
  if (v.ok) return <Msg><Icon id="star" size={140} className="a-hop" /><span className="display text-6xl">{t("Таптың!", "You got it!")}</span><span className="text-lg font-semibold">{t("Башкаларга айтпа!", "Don't tell the others!")}</span></Msg>;
  const send = () => { const x = g.trim(); if (!x) return; act({ g: x }); setLog((l) => [...l, x].slice(-6)); setG(""); inp.current?.focus(); };
  return <Fill className="gap-4 p-4"><Bar from={v.from} until={v.until} /><span className="display text-center text-3xl">{t("Экранды кара. Бул эмне?", "Watch the screen. What is it?")}</span><Mask w={v.mask} size="3rem" />{v.near && <span className="a-pop pill self-center !bg-[var(--yolk)] !text-[var(--ink)]">{t("Абдан жакын калды!", "So close!")}</span>}
    <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); send(); }}><input ref={inp} autoFocus value={g} maxLength={32} onChange={(e) => setG(e.target.value)} className="field !text-xl" placeholder={t("Жообуңду жаз", "Type your guess")} autoComplete="off" autoCapitalize="off" enterKeyHint="send" /><button className="btn red">{t("Жөнөт", "Send")}</button></form>
    <div className="flex flex-wrap gap-2">{log.map((x, i) => <span key={i} className="pill opacity-70 line-through">{x}</span>)}</div></Fill>;
}
/* -------------------------------------------------------------- WHO AM I */
export function WhoPhone({ view: v }: PhoneProps) {
  const t = useT(), now = useRoomTime(250), [guess, setGuess] = useState(false); const yn = (y: boolean) => (y ? t("Ооба", "Yes") : t("Жок", "No"));
  useEffect(() => { setGuess(false); }, [v.stage]);
  const Pick = ({ on }: { on: (i: number) => void }) => <div className="grid auto-rows-fr grid-cols-2 gap-3 overflow-y-auto p-1 pb-3">{v.cands.map((c: string, i: number) => <button key={c} className="btn cream sm !rounded-2xl !font-[family-name:var(--body)] !text-base" onClick={() => on(i)}>{c}</button>)}</div>;
  if (v.stage === "solo") {
    if (v.me) return <Msg><span className="font-bold">{t("Туура! Сен", "Correct! You are")}</span><span className="display a-pop text-6xl text-[var(--accent)]">{v.me}</span></Msg>;
    const lock = Math.ceil((v.lock - now) / 1000);
    return <Fill className="gap-3 p-4"><Bar from={v.from} until={v.until} />{v.clue && <div className="a-pop ticket px-8 py-3 text-center font-semibold">{v.clue}</div>}
      <div className="grid grid-cols-2 gap-2"><button className="opt" aria-pressed={!guess} style={{ color: !guess ? undefined : "#1A1030" }} onClick={() => setGuess(false)}>{t("Суроо", "Ask")}</button><button className="opt" aria-pressed={guess} style={{ color: guess ? undefined : "#1A1030" }} onClick={() => setGuess(true)}>{t("Мен билем!", "I know!")}</button></div>
      {lock > 0 ? <Msg><span className="display text-5xl">{t("Туура эмес!", "Wrong!")} {lock}</span></Msg> : guess ? <Pick on={(g) => { act({ g }); buzz(20); }} /> : <div className="grid auto-rows-fr grid-cols-2 gap-2 overflow-y-auto pb-2">{v.qs.map((q: string, i: number) => { const a = v.asked.find((x: V) => x.i === i); return <button key={q} disabled={!!a} onClick={() => { act({ q: i }); buzz(12); }} className="rounded-2xl border-[3px] border-[var(--ink)] px-3 py-2 text-left font-semibold leading-tight" style={{ background: a ? (a.yes ? "#7BD13B" : "#EE3A24") : "#FFFAF2", color: a && !a.yes ? "#fff" : "#1A1030" }}>{q}{a && <b className="block">{yn(a.yes)}</b>}</button>; })}</div>}
    </Fill>;
  }
  if (v.role === "crowd") return <Msg>{v.stage !== "end" && <><span className="font-semibold">{t(`${v.seat.nick} билбейт, сен билесиң:`, `${v.seat.nick} doesn't know, you do:`)}</span><span className="display text-5xl text-[var(--accent)]">{v.secret}</span></>}
    {v.stage === "vote" && <><span className="ticket display px-8 py-4 text-4xl">{v.q}</span><div className="grid w-full grid-cols-2 gap-4">{[true, false].map((y) => <button key={String(y)} disabled={v.my !== null} className={`btn xl ${y ? "grass" : "red"} ${v.my === y ? "down" : ""}`} style={{ opacity: v.my !== null && v.my !== y ? 0.4 : 1 }} onClick={() => { act({ y }); buzz(18); }}>{yn(y)}</button>)}</div></>}
    {v.stage === "ask" && <span className="display a-blink text-3xl">{t("Суроо келатат…", "A question is coming…")}</span>}{v.stage === "end" && <span className="display text-5xl">{v.win ? t("Тапты!", "They got it!") : t("Таба албады!", "They missed it!")}</span>}</Msg>;
  if (v.stage === "ask") return <Fill className="gap-3 p-4"><Bar from={v.from} until={v.until} /><div className="grid grid-cols-2 gap-2"><button className="opt" style={{ color: guess ? "#1A1030" : undefined }} aria-pressed={!guess} onClick={() => setGuess(false)}>{t("Суроо", "Ask")}</button><button className="opt" style={{ color: guess ? undefined : "#1A1030" }} aria-pressed={guess} onClick={() => setGuess(true)}>{t("Мен билем!", "I know!")}</button></div>{guess ? <Pick on={(g) => { act({ g }); buzz(20); }} /> : <div className="grid auto-rows-fr grid-cols-2 gap-2 overflow-y-auto pb-2">{v.qs.map((q: string, i: number) => { const l = v.log.find((x: V) => x.q === q); return <button key={q} disabled={!!l} onClick={() => act({ q: i })} className="rounded-2xl border-[3px] border-[var(--ink)] px-3 py-2 text-left font-semibold leading-tight" style={{ background: l ? (l.yes >= l.no ? "#7BD13B" : "#EE3A24") : "#FFFAF2", color: "#1A1030" }}>{q}{l && <b className="block">{yn(l.yes >= l.no)} {l.yes}:{l.no}</b>}</button>; })}</div>}</Fill>;
  return <Msg><span className="display text-6xl">{v.stage === "seat" ? t("Ысык отургуч — СЕНИКИ!", "YOU are in the hot seat!") : v.stage === "end" ? (v.win ? t("Таптың!", "You got it!") : t(`Сен «${v.reveal}» болчусуң`, `You were “${v.reveal}”`)) : v.q}</span>{v.stage === "vote" && <span className="a-blink font-bold">{t("Аудитория жооп берип жатат…", "The room is answering…")}</span>}</Msg>;
}
