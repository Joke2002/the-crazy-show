"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import QRCode from "qrcode";
import { TEAMS } from "@/shared/games";
import type { PublicPlayer, RoomState } from "@/shared/types";
import { u } from "../games/shared";
import { reducedMotion, useT } from "../lib/hooks";
import { copyText } from "../ui/share";
import { Avatar, Plate, Scene } from "../ui/bits";
import { Logo, Mascot } from "../ui/Mascot";
export function Qr({ text, size }: { text: string; size: string }) {
  const m = useMemo(() => { const q = QRCode.create(text, { errorCorrectionLevel: "M" }).modules, n = q.size; let d = ""; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.data[y * n + x]) d += `M${x} ${y}h1v1h-1z`; return { n, d }; }, [text]);
  return <svg role="img" aria-label={`QR: ${text}`} viewBox={`-1.5 -1.5 ${m.n + 3} ${m.n + 3}`} style={{ width: size, height: size, background: "#fff", borderRadius: "4%", display: "block" }} shapeRendering="crispEdges"><path d={m.d} fill="#1A1030" /></svg>;
}
/** Places on the felt around the plate, like guests in a yurt: [radius x, radius y, seats, avatar size] in stage units. */
function seats(n: number): [number, number, number, number][] {
  if (n <= 12) return [[24, 17.6, Math.max(n, 6), 8.6]];
  if (n <= 22) return [[27, 18.4, n, 7]];
  if (n <= 34) { const a = Math.round(n * 0.4); return [[21.5, 15.6, a, 5.6], [34, 20, n - a, 5.6]]; }
  const a = Math.round(n * 0.27), b = Math.round(n * 0.34); return [[20.5, 14.2, a, 4.5], [29.5, 18, b, 4.5], [38.5, 21.2, n - a - b, 4.5]];
}
/** Everybody slowly travels round the circle; rings turn against each other. Moves the DOM directly to keep 50 people smooth. */
function Circle({ roster, teams, onKick }: { roster: PublicPlayer[]; teams: boolean; onKick: (p: PublicPlayer) => void }) {
  const t = useT(), box = useRef<HTMLDivElement>(null), plan = useMemo(() => { const out: { rx: number; ry: number; a: number; dir: number; size: number }[] = []; seats(roster.length).forEach(([rx, ry, k, size], ring) => { for (let i = 0; i < k; i++) out.push({ rx, ry, size, a: (i / k) * 6.283 - 1.57, dir: ring % 2 ? -1 : 1 }); }); return out; }, [roster.length]);
  useEffect(() => { let id = 0; const still = reducedMotion(), f = (now: number) => { const el = box.current; if (el) for (let i = 0; i < el.children.length && i < plan.length; i++) { const p = plan[i], q = plan.length > 34 ? 0.18 : 0, a = p.a + (still ? 0 : now * 0.00006 * p.dir); (el.children[i] as HTMLElement).style.transform = `translate(-50%, -50%) translate(calc(var(--u) * ${(Math.cos(a) * p.rx * (1 - q * Math.abs(Math.sin(2 * a)))).toFixed(3)}), calc(var(--u) * ${(Math.sin(a) * p.ry * (1 - q * 0.6 * Math.abs(Math.sin(2 * a)))).toFixed(3)}))`; } if (!still) id = requestAnimationFrame(f); }; f(performance.now()); return () => cancelAnimationFrame(id); }, [plan]);
  return <div ref={box}>{roster.map((p, i) => { const z = plan[i]?.size ?? 4.5; return <div key={p.id} className="absolute left-1/2 top-1/2"><button title={t("Оюнчуну чыгаруу", "Remove player")} onClick={() => onKick(p)} className="a-pop flex flex-col items-center border-0 bg-transparent p-0" style={{ width: u(z + 2.6), opacity: p.online ? 1 : 0.35 }}><Avatar i={p.avatar} c={p.color} size={u(z)} className={i % 3 ? "a-bob" : "a-hop"} style={{ animationDelay: `${(i % 9) * 0.17}s`, animationDuration: i % 3 ? "2.4s" : "1.6s" }} /><span className="max-w-full truncate font-bold" style={{ fontSize: u(Math.max(1.12, z * 0.19)), background: teams ? TEAMS[p.team].color : "#1A1030", color: teams ? "#1A1030" : "#FFFAF2", padding: `${u(0.12)} ${u(0.6)}`, borderRadius: u(0.6) }}>{p.nick}</span></button></div>; })}</div>;
}
export function Lobby({ s, roster, base, bases, setBase, onStart, onKick, toast }: { s: RoomState; roster: PublicPlayer[]; base: string; bases: string[]; setBase: (b: string) => void; onStart: () => void; onKick: (p: PublicPlayer) => void; toast: { id: number; p: PublicPlayer } | null }) {
  const t = useT(), url = `${base}/j/${s.code}`, [copied, setCopied] = useState(false), n = roster.filter((p) => p.online).length;
  useEffect(() => { if (copied) { const i = setTimeout(() => setCopied(false), 1500); return () => clearTimeout(i); } }, [copied]);
  const local = /localhost|127\.0\.0\.1/.test(base), small = roster.length > 22;
  return <Scene bulbs="calm" className="h-full w-full">
    <div className="absolute inset-0"><div className="absolute left-1/2 top-1/2" style={{ transform: "translate(-50%, -50%)" }}><Plate size={u(small ? 28 : 33)} spin><div className="rounded-[calc(var(--u)*.8)] bg-white" style={{ padding: u(0.2) }}><Qr text={url} size={u(small ? 14.6 : 17.4)} /></div></Plate></div>
      <Circle roster={roster} teams={s.settings.mode === "teams"} onKick={onKick} /></div>
    <div className="absolute flex flex-col items-start" style={{ left: u(4), top: u(3.6), gap: u(0.8), maxWidth: u(22) }}><Logo size={u(17)} />{s.settings.showName !== "THE CRAZY SHOW" && <div className="display" style={{ fontSize: u(2.6) }}>{s.settings.showName}</div>}</div>
    <div className="absolute text-right" style={{ right: u(4.4), top: u(3.4) }}><div className="display tab" style={{ fontSize: u(9), lineHeight: 0.85, color: "var(--accent)" }}>{n}</div><div className="display" style={{ fontSize: u(2.4) }}>{t("оюнчу", n === 1 ? "player" : "players")}{s.locked && <span className="block">{t("кулпуланды", "locked")}</span>}</div><div className="flex justify-end" style={{ marginTop: u(1.2) }}><AnimatePresence mode="wait">{toast && <motion.div key={toast.id} initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ opacity: 0 }} className="pill" style={{ fontSize: u(1.7) }}><Avatar i={toast.p.avatar} c={toast.p.color} size={u(2.8)} feet={false} />{t(`${toast.p.nick} аренага кирди!`, `${toast.p.nick} just entered the arena!`)}</motion.div>}</AnimatePresence></div></div>
    <div className="absolute flex flex-col items-start" style={{ left: u(4), bottom: u(3.4), gap: u(0.6) }}>
      <button className="border-0 bg-transparent p-0 text-left" title={t("Шилтемени көчүрүү", "Copy link")} onClick={async () => setCopied(await copyText(url))}><span className="font-bold" style={{ fontSize: u(1.5) }}>{copied ? t("Көчүрүлдү!", "Copied!") : base.replace(/^https?:\/\//, "")}</span><span className="display block tracking-[.08em]" style={{ fontSize: u(6.2), color: "var(--accent)" }}>{s.code}</span></button>
      {bases.length > 1 && <label className="font-semibold" style={{ fontSize: "max(11px, calc(var(--u)*1.1))" }}>{t("QR ачылбаса:", "QR not opening?")} <select className="rounded-lg border-2 border-[var(--ink)] bg-white p-0.5 text-[var(--ink)]" value={base} onChange={(e) => setBase(e.target.value)}>{bases.map((b) => <option key={b}>{b}</option>)}</select></label>}
      {local && <p className="pill m-0" style={{ fontSize: u(1.3), maxWidth: u(26) }}>{t("Бул дарек телефондон ачылбайт. Ноутбукту Wi-Fi'га туташтыр.", "Phones can't open this address. Connect the laptop to Wi-Fi.")}</p>}</div>
    <div className="absolute flex flex-col items-end" style={{ right: u(4.4), bottom: u(4), gap: u(1.4) }}>{!roster.length && <motion.div key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-end" style={{ gap: u(1.4) }}><div className="bubble font-bold" style={{ fontSize: u(1.9), padding: `${u(1)} ${u(1.6)}`, maxWidth: u(20) }}>{t("Телефонуңду алып, кодду сканерле. Орун бош!", "Grab your phone and scan the code. Plenty of seats!")}</div><Mascot mood="sleep" size={u(9)} /></motion.div>}
      <button className="btn red whitespace-nowrap" style={{ fontSize: u(small ? 2.8 : 3.4) }} disabled={!n} onClick={onStart}>{t("Шоуну баштоо", "Start the show")}</button></div>
  </Scene>;
}
