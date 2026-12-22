"use client";
import { useState } from "react";
import { GAMES, GAME_IDS } from "@/shared/games";
import { LangCtx, useStoredLang } from "@/client/lib/hooks";
import { Avatar, Scene } from "@/client/ui/bits";
import { LangSwitch } from "@/client/ui/LangSwitch";
import { Logo, Mascot } from "@/client/ui/Mascot";
export default function Home() {
  const [lang, setLang] = useStoredLang(), t = (ky: string, en: string) => (lang === "ky" ? ky : en), [code, setCode] = useState("");
  return <LangCtx.Provider value={lang}><Scene className="min-h-dvh"><div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-5 py-6"><div className="flex justify-end"><LangSwitch l={lang} set={setLang} /></div>
    <main className="grid flex-1 items-center gap-8 lg:grid-cols-[1.25fr_1fr]"><div className="flex flex-col items-center gap-6 text-center lg:items-start lg:text-left"><h1 className="m-0"><Logo size="min(86vw, 34rem)" /></h1><p className="display m-0 max-w-[34rem] text-[clamp(1.9rem,4.4vw,3.2rem)]">{t("Бүт аудитория үчүн жинди мини-оюндар. Телефон — пультуң.", "Crazy mini-games for the whole room. Your phone is the controller.")}</p>
      <form className="flex w-full max-w-md gap-3" onSubmit={(e) => { e.preventDefault(); if (code.length === 6) location.href = `/play?c=${code}`; }}><input className="field text-center font-mono !text-2xl font-bold uppercase tracking-[.25em]" aria-label={t("Бөлмөнүн коду", "Room code")} placeholder={t("КОД", "CODE")} maxLength={6} value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} autoComplete="off" /><button className="btn red shrink-0" disabled={code.length !== 6}>{t("Кирүү", "Join")}</button></form>
      <div className="flex flex-wrap items-center justify-center gap-4"><a className="btn violet no-underline" href="/host">{t("Шоу ачуу", "Host a show")}</a><a className="font-bold text-inherit" href="/me">{t("Менин жетишкендиктерим", "My achievements")}</a></div></div>
      <div className="relative hidden justify-center lg:flex"><Mascot mood="yell" size="min(26vw, 20rem)" />{[0, 1, 3, 5, 10].map((a, i) => <span key={a} className="absolute" style={{ left: `${[-6, 82, -2, 86, 40][i]}%`, top: `${[8, 2, 66, 60, 92][i]}%` }}><Avatar i={a} c={[0, 2, 4, 3, 7][i]} size={92} className={i % 2 ? "a-bob" : "a-hop"} style={{ animationDelay: `${i * 0.2}s` }} /></span>)}</div></main>
    <ul className="m-0 mt-10 flex list-none flex-wrap justify-center gap-2 p-0">{GAME_IDS.map((g) => <li key={g} className="display rounded-full border-[3px] border-[var(--ink)] px-4 py-1 text-xl" style={{ background: GAMES[g].bg, color: GAMES[g].fg }}>{GAMES[g].name[lang]}</li>)}</ul></div></Scene></LangCtx.Provider>;
}
