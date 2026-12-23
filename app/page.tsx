"use client";
import { useState } from "react";
import { GAMES, GAME_IDS } from "@/shared/games";
import { LangCtx, useStoredLang } from "@/client/lib/hooks";
import { Avatar, Plate, Scene } from "@/client/ui/bits";
import { LangSwitch } from "@/client/ui/LangSwitch";
import { Logo } from "@/client/ui/Mascot";
export default function Home() {
  const [lang, setLang] = useStoredLang(), t = (ky: string, en: string) => (lang === "ky" ? ky : en), [code, setCode] = useState("");
  return <LangCtx.Provider value={lang}><Scene className="min-h-dvh"><div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-5 py-6"><div className="flex justify-end"><LangSwitch l={lang} set={setLang} /></div>
    <main className="flex flex-1 flex-col items-center justify-center gap-7 text-center"><div className="relative grid place-items-center"><Plate size="min(92vw, 31rem)" spin b="#74062F" c="#B80F3C" /><div className="absolute inset-0 grid place-items-center"><h1 className="m-0"><Logo size="min(74vw, 25rem)" /></h1></div>{[0, 1, 3, 5, 10, 8].map((a, i) => <span key={a} className="absolute hidden md:block" style={{ left: `${[-24, 104, -34, 112, -16, 98][i]}%`, top: `${[6, 2, 42, 40, 78, 80][i]}%` }}><Avatar i={a} c={[1, 2, 4, 3, 7, 6][i]} size={96} className={i % 2 ? "a-bob" : "a-hop"} style={{ animationDelay: `${i * 0.2}s` }} /></span>)}</div>
      <p className="display m-0 max-w-[40rem] text-[clamp(1.9rem,4vw,3rem)]">{t("Бүт аудитория үчүн 16 жинди оюн. Телефон — пультуң.", "16 crazy games for the whole room. Your phone is the controller.")}</p>
      <form className="flex w-full max-w-md gap-3" onSubmit={(e) => { e.preventDefault(); if (code.length === 6) location.href = `/play?c=${code}`; }}><input className="field text-center font-mono !text-2xl font-bold uppercase tracking-[.25em]" aria-label={t("Бөлмөнүн коду", "Room code")} placeholder={t("КОД", "CODE")} maxLength={6} value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} autoComplete="off" /><button className="btn red shrink-0" disabled={code.length !== 6}>{t("Кирүү", "Join")}</button></form>
      <div className="flex flex-wrap items-center justify-center gap-6"><a className="btn no-underline" href="/host">{t("Шоу ачуу", "Host a show")}</a><a className="font-bold text-inherit" href="/me">{t("Менин жетишкендиктерим", "My achievements")}</a></div></main>
    <ul className="m-0 mt-10 flex list-none flex-wrap justify-center gap-2 p-0">{GAME_IDS.map((g) => <li key={g} className="display rounded-xl px-4 py-1.5 text-xl" style={{ background: GAMES[g].bg, color: GAMES[g].fg, boxShadow: `0 4px 0 ${GAMES[g].bg3}` }}>{GAMES[g].name[lang]}</li>)}</ul></div></Scene></LangCtx.Provider>;
}
