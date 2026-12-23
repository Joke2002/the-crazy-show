"use client";
import { useEffect, useState } from "react";
import { ACHIEVEMENTS } from "@/shared/text";
import type { AchievementId } from "@/shared/types";
import { LangCtx, useStoredLang } from "@/client/lib/hooks";
import { api, ls } from "@/client/lib/net";
import { Avatar, Icon, Scene } from "@/client/ui/bits";
import { LangSwitch } from "@/client/ui/LangSwitch";
import { Logo } from "@/client/ui/Mascot";
interface P { nick: string; avatar: number; games: number; wins: number; podiums: number; bestScore: number; achievements: AchievementId[] }
export default function Page() {
  const [lang, setLang] = useStoredLang(), t = (ky: string, en: string) => (lang === "ky" ? ky : en), [p, setP] = useState<P | null>(null); useEffect(() => { const g = ls.get("guest"); if (g) api<P>("/profile", { guest: g }).then(setP).catch(() => {}); }, []);
  const has = new Set(p?.achievements ?? []);
  return <LangCtx.Provider value={lang}><Scene className="min-h-dvh"><div className="mx-auto max-w-2xl px-5 py-6"><div className="flex items-start justify-between"><a href="/" aria-label="THE CRAZY SHOW"><Logo size={150} /></a><LangSwitch l={lang} set={setLang} /></div>
    <div className="my-6 flex items-center gap-5"><Avatar i={p?.avatar ?? 3} c={(p?.avatar ?? 3) % 12} size={120} className="a-bob" /><div className="min-w-0"><h1 className="display m-0 text-5xl sm:text-6xl">{p?.nick ?? t("Азырынча бош", "Nothing yet")}</h1><p className="m-0 text-lg font-semibold">{p ? t(`${p.games} шоу, ${p.wins} жеңиш, үчтүктө ${p.podiums} жолу. Рекорд: ${p.bestScore}`, `${p.games} shows, ${p.wins} wins, ${p.podiums} podiums. Best score: ${p.bestScore}`) : t("Бир шоуга катышсаң, ушул жер толо баштайт.", "Play one show and this page starts to fill up.")}</p></div></div>
    <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">{(Object.keys(ACHIEVEMENTS) as AchievementId[]).map((a) => <li key={a} className="panel flex items-center gap-3 p-3" style={{ background: has.has(a) ? undefined : "#DCCFE0" }}><Icon id={ACHIEVEMENTS[a].icon} size={52} style={{ filter: has.has(a) ? undefined : "grayscale(1)", opacity: has.has(a) ? 1 : 0.5 }} /><span><b className="block">{ACHIEVEMENTS[a].n[lang]}</b><span className="text-sm">{ACHIEVEMENTS[a].d[lang]}</span></span></li>)}</ul></div></Scene></LangCtx.Provider>;
}
