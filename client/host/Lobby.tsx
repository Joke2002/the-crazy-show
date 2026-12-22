"use client";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import QRCode from "qrcode";
import { TEAMS } from "@/shared/games";
import type { PublicPlayer, RoomState } from "@/shared/types";
import { u } from "../games/shared";
import { useT } from "../lib/hooks";
import { copyText } from "../ui/share";
import { Avatar, Scene } from "../ui/bits";
import { Logo, Mascot } from "../ui/Mascot";
export function Qr({ text, size }: { text: string; size: string }) {
  const m = useMemo(() => { const q = QRCode.create(text, { errorCorrectionLevel: "M" }).modules, n = q.size; let d = ""; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.data[y * n + x]) d += `M${x} ${y}h1v1h-1z`; return { n, d }; }, [text]);
  return <svg role="img" aria-label={`QR: ${text}`} viewBox={`-3 -3 ${m.n + 6} ${m.n + 6}`} style={{ width: size, height: size, background: "#fff", borderRadius: "6%" }} shapeRendering="crispEdges"><path d={m.d} fill="#1A1030" /></svg>;
}
/** Largest avatar (in stage units) that still fits everybody into the 52 x 27 area. */
function fitSize(n: number) { for (let s = 10; s > 2.6; s -= 0.2) { const cols = Math.floor(52 / (s + 2.6)), rows = Math.ceil(n / cols); if (rows * (s * 1.02 + 2.7) <= 27) return s; } return 2.6; }
export function Lobby({ s, roster, base, bases, setBase, onStart, onKick, toast }: { s: RoomState; roster: PublicPlayer[]; base: string; bases: string[]; setBase: (b: string) => void; onStart: () => void; onKick: (p: PublicPlayer) => void; toast: { id: number; p: PublicPlayer } | null }) {
  const t = useT(), url = `${base}/j/${s.code}`, [copied, setCopied] = useState(false), n = roster.filter((p) => p.online).length; const size = fitSize(roster.length);
  useEffect(() => { if (copied) { const i = setTimeout(() => setCopied(false), 1500); return () => clearTimeout(i); } }, [copied]);
  const local = /localhost|127\.0\.0\.1/.test(base);
  return <Scene bulbs="calm" className="h-full w-full"><div className="absolute inset-0 flex" style={{ padding: `${u(4)} ${u(5)}`, gap: u(4) }}>
    <div className="flex flex-col items-center justify-center" style={{ width: u(34), gap: u(1) }}><Logo size={u(16)} />
      <div className="rounded-[calc(var(--u)*2.4)] bg-white" style={{ padding: u(1), border: "calc(var(--u)*.6) solid #1A1030" }}><Qr text={url} size={u(21)} /></div>
      <button className="border-0 bg-transparent p-0 text-center" title={t("Шилтемени көчүрүү", "Copy link")} onClick={async () => setCopied(await copyText(url))}><span className="display block tracking-[.12em]" style={{ fontSize: u(7) }}>{s.code}</span><span className="font-bold" style={{ fontSize: u(1.7) }}>{copied ? t("Көчүрүлдү!", "Copied!") : base.replace(/^https?:\/\//, "")}</span></button>
      {bases.length > 1 && <label className="font-semibold" style={{ fontSize: "max(12px, calc(var(--u)*1.3))" }}>{t("QR ачылбаса, башка дарек:", "QR not opening? Try:")} <select className="rounded-lg border-2 border-[var(--ink)] bg-white p-1" value={base} onChange={(e) => setBase(e.target.value)}>{bases.map((b) => <option key={b}>{b}</option>)}</select></label>}
      {local && <p className="m-0 text-center font-bold text-[#C92A12]" style={{ fontSize: u(1.6) }}>{t("Бул дарек телефондон ачылбайт. Ноутбукту Wi-Fi'га туташтыр.", "Phones can't open this address. Connect the laptop to Wi-Fi.")}</p>}</div>
    <div className="flex min-w-0 flex-1 flex-col"><div className="flex items-end justify-between"><div className="display" style={{ fontSize: u(5), maxWidth: u(36) }}>{s.settings.showName}</div><div className="display text-right" style={{ fontSize: u(9), lineHeight: 0.8 }}><span className="tab">{n}</span><span className="block" style={{ fontSize: u(2.2) }}>{t("оюнчу", n === 1 ? "player" : "players")}{s.locked && ` · ${t("кулпуланды", "locked")}`}</span></div></div>
      <div className="relative min-h-0 flex-1 overflow-hidden" style={{ margin: `${u(1.6)} 0` }}>{!roster.length && <div className="absolute inset-0 flex flex-col items-center justify-center text-center" style={{ gap: u(1.4) }}><Mascot mood="sleep" size={u(16)} /><div className="display" style={{ fontSize: u(4.4), maxWidth: u(44) }}>{t("Телефонуңду алып, кодду сканерле. Мен күтүп жатам…", "Grab your phone and scan the code. I'm waiting…")}</div></div>}
        <div className="flex flex-wrap content-start justify-center" style={{ gap: `${u(0.6)} ${u(0.2)}` }}><AnimatePresence>{roster.map((p, i) => <motion.button layout key={p.id} title={t("Оюнчуну чыгаруу", "Remove player")} onClick={() => onKick(p)} initial={{ y: -300, scale: 0.3 }} animate={{ y: 0, scale: 1, opacity: p.online ? 1 : 0.35 }} exit={{ scale: 0, rotate: 200 }} transition={{ type: "spring", stiffness: 260, damping: 15 }} className="flex flex-col items-center border-0 bg-transparent p-0" style={{ width: u(size + 2.4) }}><Avatar i={p.avatar} c={p.color} size={u(size)} className={i % 3 ? "a-bob" : "a-hop"} style={{ animationDelay: `${(i % 9) * 0.17}s`, animationDuration: i % 3 ? "2.4s" : "1.6s" }} /><span className="w-full truncate rounded-full text-center font-bold" style={{ fontSize: u(Math.max(1.05, size * 0.17 + 0.3)), background: s.settings.mode === "teams" ? TEAMS[p.team].color : "#1A1030", color: s.settings.mode === "teams" ? "#1A1030" : "#FFF4DC", padding: `0 ${u(0.6)}` }}>{p.nick}</span></motion.button>)}</AnimatePresence></div></div>
      <div className="flex items-center justify-between" style={{ height: u(7) }}><AnimatePresence mode="wait">{toast && <motion.div key={toast.id} initial={{ x: -60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ opacity: 0 }} className="pill" style={{ fontSize: u(2) }}><Avatar i={toast.p.avatar} c={toast.p.color} size={u(3.2)} feet={false} />{t(`${toast.p.nick} аренага кирди!`, `${toast.p.nick} just entered the arena!`)}</motion.div>}</AnimatePresence><button className="btn red ml-auto shrink-0 whitespace-nowrap" style={{ fontSize: u(3.4) }} disabled={!n} onClick={onStart}>{t("Шоуну баштоо", "Start the show")}</button></div></div>
  </div></Scene>;
}
