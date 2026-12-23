"use client";
import { useEffect, useRef, useState } from "react";
import { swingX } from "@/shared/tower";
import { PLAYER_COLORS } from "@/shared/games";
import { sfx } from "../audio/engine";
import { useRoomTime, useT } from "../lib/hooks";
import { act, roomNow } from "../lib/net";
import { avatarImg, INK, sprite } from "../stage/arena";
import { Bar } from "../ui/bits";
import { Mascot } from "../ui/Mascot";
import { SIDES } from "./more-host";
import { Answers, Fill, type PhoneProps } from "./phone";
const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* unsupported */ } };
const noMenu = (e: { preventDefault(): void }) => e.preventDefault();

export function FreezePhone({ view: v, silent }: PhoneProps) {
  const t = useT(), now = useRoomTime(150), [down, setDown] = useState(false), look = v.st === "look", stun = v.stun > now;
  const set = (d: boolean) => { if (d === down) return; setDown(d); act({ h: d ? 1 : 0 }); if (d) buzz(12); };
  useEffect(() => { const off = () => set(false); addEventListener("blur", off); return () => removeEventListener("blur", off); }); useEffect(() => { if (stun) setDown(false); }, [stun]);
  if (v.done) return <Fill className="items-center justify-center gap-4 text-center"><Mascot mood="yell" size={170} /><span className="title text-6xl text-[var(--accent)]">{t("Жеттиң!", "You made it!")}</span></Fill>;
  return <Fill className="items-center justify-between gap-3 p-4 text-center" style={{ background: look ? "#D6143F" : undefined, color: look ? "#fff" : undefined, transition: "background .1s" }}><div style={{ transform: v.st === "go" ? "scaleX(-1)" : v.st === "turn" ? "scaleX(.4)" : "scale(1.15)", transition: "transform .2s" }}><Mascot mood={look ? "evil" : v.st === "go" ? "sleep" : "wink"} size="min(26vw, 14vh)" bounce={false} /></div>
    <span className={`title text-5xl ${look ? "text-white [--ol:#1A1030]" : "text-[var(--accent)]"}`}>{stun ? t("Кармалдың!", "Caught!") : look ? t("КАТЫП КАЛ!", "FREEZE!") : t("Чурка!", "Run!")}</span>
    <button className={`btn round ${look ? "cream" : "red"} grid aspect-square w-[min(74vw,42vh)] touch-none select-none place-items-center !text-4xl ${down ? "down" : ""}`} disabled={stun} onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); set(true); }} onPointerUp={() => set(false)} onPointerCancel={() => set(false)} onLostPointerCapture={() => set(false)} onContextMenu={noMenu}>{silent ? "" : down ? t("Чуркап жатасың", "Running") : t("Кармап тур", "Hold")}</button><span className="h-6 font-bold">{v.caught > 0 && t(`${v.caught} жолу кармалдың`, `Caught ${v.caught} times`)}</span></Fill>;
}
export function TugPhone({ view: v }: PhoneProps) {
  const t = useT(), [n, setN] = useState(0), pull = v.st === "pull", hold = v.st === "hold", s = SIDES[v.side]; useEffect(() => { if (v.st === "ready") setN(0); }, [v.st, v.n]);
  return <button className="flex min-h-0 flex-1 touch-none select-none flex-col items-center justify-center gap-5 border-0 p-6 text-center text-white" style={{ background: pull ? "#2E9E3A" : hold ? "#D6143F" : "transparent" }} onPointerDown={(e) => { e.preventDefault(); act({ t: 1 }); if (pull) { setN((x) => x + 1); buzz(12); sfx("tap"); } }} onContextMenu={noMenu}>
    <span className="display rounded-2xl px-5 py-2 text-3xl text-[var(--ink)]" style={{ background: s.c }}>{t(s.n)}</span><span key={v.st} className="title a-pop text-[clamp(3.4rem,17vw,6.5rem)]" style={{ WebkitTextStroke: "14px #1A1030", paintOrder: "stroke" }}>{pull ? t("ТАРТ!", "PULL!") : hold ? t("ТИЙБЕ!", "STOP!") : v.st === "end" ? (v.winner === v.side ? t("Жеңдиңер!", "You won!") : v.winner === null ? t("Тең!", "Draw!") : t("Утулдуңар", "You lost")) : t("Даярдан", "Get ready")}</span>
    <span className="text-xl font-bold">{pull ? t("Тез-тез бас!", "Tap, tap, tap!") : hold ? t("Колуңду ал!", "Hands off the screen!") : `${v.wins[0]} : ${v.wins[1]}`}</span><span className="display tab text-6xl">{n || ""}</span></button>;
}
export function TowerPhone({ view: v, me }: PhoneProps) {
  const t = useT(), ref = useRef<HTMLCanvasElement>(null), vr = useRef(v), cam = useRef(0), hit = useRef(0); if (vr.current.h !== v.h) hit.current = typeof performance === "undefined" ? 0 : performance.now(); vr.current = v;
  useEffect(() => {
    const c = ref.current!, g = c.getContext("2d")!; let id = 0;
    const f = (now: number) => {
      id = requestAnimationFrame(f); const d = Math.min(2, devicePixelRatio || 1), w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d); if (!w || !h) return; if (c.width !== w) c.width = w; if (c.height !== h) c.height = h;
      const V = vr.current, q = w / 330, bh = 40 * q, bl = V.blocks as { x: number; w: number }[], last = bl[bl.length - 1], T = roomNow(), base = h * 0.86, col = PLAYER_COLORS[me.color];
      cam.current += (last.x - cam.current) * 0.12; const X = (x: number) => w / 2 + (x - cam.current) * q, sq = Math.max(0, 1 - (now - hit.current) / 180); g.clearRect(0, 0, w, h);
      const n = bl.length, step = Math.min(bh, (h * 0.52) / 9); if (V.base) { g.fillStyle = INK; g.fillRect(0, base + step * 0.1, w, h); }
      bl.forEach((b, i) => { const y = base - (i + 1) * step + (i === n - 1 ? sq * 8 * q : 0); g.fillStyle = INK; g.fillRect(X(b.x - b.w / 2) - 3 * d, y - 2 * d, b.w * q + 6 * d, step + 3 * d); g.fillStyle = i === 0 && V.base ? "#9A93B5" : col; g.globalAlpha = i % 2 ? 0.86 : 1; g.fillRect(X(b.x - b.w / 2), y, b.w * q, step - 3 * d); g.globalAlpha = 1; g.fillStyle = "rgba(255,240,170,.9)"; const m = Math.max(1, Math.floor(b.w / 24)); for (let k = 0; k < m; k++) g.fillRect(X(b.x - b.w / 2 + ((k + 0.5) * b.w) / m) - 4 * q, y + step * 0.28, 8 * q, step * 0.36); });
      const ty = base - n * step, sway = X(last.x + swingX(V, T)), yy = ty - step * 2.1; if (T >= V.lock) { g.strokeStyle = "#FFFAF2"; g.lineWidth = 4 * d; g.beginPath(); g.moveTo(X(last.x), -10); g.lineTo(sway, yy); g.stroke(); g.fillStyle = INK; g.fillRect(sway - (V.w / 2) * q - 3 * d, yy - 3 * d, V.w * q + 6 * d, step + 6 * d); g.fillStyle = "#FFC21A"; g.fillRect(sway - (V.w / 2) * q, yy, V.w * q, step); g.fillStyle = "rgba(255,255,255,.14)"; g.fillRect(X(last.x - last.w / 2), yy, last.w * q, ty - yy); sprite(g, avatarImg(me.avatar, me.color), sway, yy + 3, 46 * q); }
    }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id);
  }, [me.avatar, me.color]);
  const now = useRoomTime(150);
  return <button aria-label={t("Блокту түшүр", "Drop the block")} className="relative min-h-0 flex-1 touch-none select-none border-0 bg-transparent p-0" onPointerDown={(e) => { e.preventDefault(); act({ t: 1 }); buzz(15); }} onContextMenu={noMenu}><canvas ref={ref} className="absolute inset-0 h-full w-full" /><span className="display tab absolute left-1/2 top-4 -translate-x-1/2 text-8xl text-white" style={{ WebkitTextStroke: "12px #1A1030", paintOrder: "stroke" }}>{v.h}</span>{v.lock > now ? <span className="title a-pop absolute inset-x-0 top-[34%] text-6xl text-white" style={{ WebkitTextStroke: "12px #1A1030", paintOrder: "stroke" }}>{t("Кулады!", "Crash!")}</span> : v.h === 0 && <span className="absolute inset-x-0 bottom-3 text-lg font-bold text-white">{t("Каалаган жерди бас", "Tap anywhere")}</span>}</button>;
}
export function BluffPhone({ view: v }: PhoneProps) {
  const t = useT(), [o, setO] = useState<number | null>(null), rev = v.stage === "reveal"; useEffect(() => { setO(null); }, [v.i]); const mine = v.my?.o ?? o;
  return <Fill className="gap-3 overflow-y-auto p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]"><span className="display cut text-center text-4xl text-[var(--accent)]">{rev ? (v.my ? (v.my.o === v.ans ? t(`Туура! +${v.my.b}`, `Right! +${v.my.b}`) : t("Алдандың!", "Fooled you!")) : t("Үлгүргөн жоксуң", "Too late")) : v.lie ? t("КАЛПТЫ тап", "Find the LIE") : t("ЧЫНДЫКТЫ тап", "Find the TRUTH")}</span>{!rev && <Bar from={v.from} until={v.until} />}
    <div className="grid min-h-0 flex-1 auto-rows-fr gap-3">{(v.s as string[]).map((x, i) => <button key={i} disabled={!!v.my || rev} aria-pressed={mine === i} onClick={() => { setO(i); buzz(12); sfx("tap"); }} className="panel flex items-center gap-3 border-0 px-5 py-3 text-left text-lg font-bold leading-snug" style={{ background: rev && i === v.ans ? "#FFC21A" : mine === i ? "#7BE3C8" : undefined, opacity: rev && i !== v.ans ? 0.5 : 1 }}><b className="display text-4xl">{i + 1}</b>{x}</button>)}</div>
    {rev ? <p className="m-0 text-center text-lg font-bold">{v.why}</p> : v.my ? <p className="m-0 text-center text-xl font-bold">{t(`${v.my.b} упай сайдың. Күтөлү…`, `You bet ${v.my.b}. Fingers crossed…`)}</p> : <div className={o === null ? "pointer-events-none opacity-40" : ""}><p className="m-0 mb-2 text-center font-bold">{t("Канча ишенесиң?", "How sure are you?")}</p><div className="grid grid-cols-3 gap-3">{([[1, "Анча эмес", "Not very"], [2, "Ишенем", "Fairly"], [3, "Ант берем!", "I swear!"]] as const).map(([b, ky, en]) => <button key={b} className={`btn ${b === 3 ? "red" : b === 2 ? "" : "cream"} !px-1`} onClick={() => { act({ o, b }); buzz([20, 30, 20]); }}><span className="block text-4xl">{b}</span><span className="text-base">{t(ky, en)}</span></button>)}</div></div>}</Fill>;
}
export function HerdPhone({ view: v }: PhoneProps) {
  const t = useT(), rev = v.stage === "reveal";
  return <Fill className="gap-3 p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]"><span className="display text-center text-3xl">{v.q}</span>{!rev && <Bar from={v.from} until={v.until} />}{rev && <span className="display cut a-pop text-center text-4xl text-[var(--accent)]">{v.my === null ? t("Үлгүргөн жоксуң", "Too late") : v.best ? t("Топ менен бирге!", "One with the herd!") : t(`Сендейлер ${v.share}%`, `Only ${v.share}% like you`)}</span>}<Answers opts={v.opts} my={v.my} ans={null} onPick={(o) => act({ o })} /></Fill>;
}
