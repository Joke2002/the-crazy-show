"use client";
import { useEffect, useState } from "react";
import type { Settings, ShowResult } from "@/shared/types";
import { fillHighlight } from "@/shared/text";
import { LangCtx } from "@/client/lib/hooks";
import { api } from "@/client/lib/net";
import { Avatar, Scene } from "@/client/ui/bits";
import { Logo, Mascot } from "@/client/ui/Mascot";
import { ResultCard } from "@/client/ui/ResultCard";
export default function Page() {
  const [d, setD] = useState<{ result: ShowResult; settings: Settings } | null>(null), [bad, setBad] = useState(false), [base, setBase] = useState("");
  useEffect(() => { setBase(location.origin); const id = new URLSearchParams(location.search).get("id") ?? ""; let n = 0; const go = () => api<{ result: ShowResult; settings: Settings }>(`/results/${encodeURIComponent(id)}`).then(setD).catch(() => { if (++n < 3) setTimeout(go, 1200); else setBad(true); }); void go(); }, []);
  const r = d?.result, l = r?.lang ?? "ky", t = (ky: string, en: string) => (l === "ky" ? ky : en);
  return <LangCtx.Provider value={l}><Scene className="min-h-dvh"><div className="mx-auto max-w-6xl px-5 py-6"><a href="/" aria-label="THE CRAZY SHOW"><Logo size={150} /></a>
    {!r ? <div className="grid min-h-[60vh] place-items-center text-center"><div><Mascot mood={bad ? "sad" : "happy"} size={150} />{bad && <p className="display text-4xl">{t("Мындай шоу табылган жок.", "No such show.")}</p>}</div></div> : <div className="mt-6 grid items-start gap-10 lg:grid-cols-[minmax(0,28rem)_1fr]"><ResultCard r={r} base={base} /><div className="grid gap-6"><section><h1 className="display m-0 text-6xl">{t("Бул рекордду сындыра аласыңбы?", "Can you beat this?")}</h1><p className="mb-6 mt-3 text-lg font-semibold">{t(`${r.top[0]?.nick} ${r.top[0]?.score} упай топтоду. Досторуңду чакырып, ушундай эле шоу ач.`, `${r.top[0]?.nick} scored ${r.top[0]?.score}. Call your friends and run the same show.`)}</p><a className="btn red no-underline" href={`/host?from=${r.showId}`}>{t("Ушундай шоу ачуу", "Run this show")}</a></section>
      {r.highlights.length > 0 && <section className="panel p-5"><h2 className="display m-0 mb-2 text-4xl">{t("Шоунун учурлары", "Moments of the show")}</h2><ul className="m-0 grid list-none gap-2 p-0 text-lg font-semibold">{r.highlights.map((h, i) => <li key={i} className="flex items-center gap-3">{h.players[0] ? <Avatar i={h.players[0].avatar} c={h.players[0].color} size={42} /> : <Mascot mood="shock" size={34} bounce={false} />}{fillHighlight(h, l)}</li>)}</ul></section>}
      <section className="panel p-5"><h2 className="display m-0 mb-2 text-4xl">{t("Баары", "Everyone")}</h2>{r.board.map((b) => <div key={b.id} className="flex items-center gap-3 border-b-2 border-[#1A103018] py-1.5"><b className="display w-9 text-right text-2xl">{b.rank}</b><Avatar i={b.avatar} c={b.color} size={34} /><b className="flex-1 truncate">{b.nick}</b><b className="tab">{b.score}</b></div>)}</section></div></div>}</div></Scene></LangCtx.Provider>;
}
