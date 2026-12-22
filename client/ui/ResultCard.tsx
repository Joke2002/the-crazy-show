"use client";
import { useEffect, useRef, useState } from "react";
import type { ShowResult } from "@/shared/types";
import { useLang, useT } from "../lib/hooks";
import { copyText, resultCard, shareCard } from "./share";
export function ResultCard({ r, base, className = "" }: { r: ShowResult; base: string; className?: string }) {
  const t = useT(), lang = useLang(), box = useRef<HTMLDivElement>(null), card = useRef<HTMLCanvasElement | null>(null); const [msg, setMsg] = useState(""), [ready, setReady] = useState(false); const url = `${base}/r?id=${r.showId}`;
  useEffect(() => { let dead = false; resultCard(r, lang).then((c) => { if (dead) return; card.current = c; c.style.width = "100%"; c.style.display = "block"; c.setAttribute("role", "img"); c.setAttribute("aria-label", `${r.showName}: ${r.top.map((p, i) => `${i + 1}. ${p.nick}`).join(", ")}`); box.current?.replaceChildren(c); setReady(true); }).catch(() => setMsg(t("Карта түзүлбөй калды", "Could not draw the card"))); return () => { dead = true; }; }, [r, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className={className}><div ref={box} className="aspect-[4/5] w-full overflow-hidden rounded-3xl bg-[var(--yolk)]" />
    <div className="mt-5 flex flex-wrap justify-center gap-3"><button className="btn teal" disabled={!ready} onClick={async () => { const x = await shareCard(card.current!, r, url); if (x === "saved") setMsg(t("Сүрөт жүктөлдү", "Image downloaded")); }}>{t("Картаны бөлүшүү", "Share the card")}</button><button className="btn cream" onClick={async () => setMsg((await copyText(url)) ? t("Шилтеме көчүрүлдү", "Link copied") : url)}>{t("Шилтемени көчүрүү", "Copy link")}</button></div><p role="status" className="m-0 mt-3 min-h-6 text-center font-semibold">{msg}</p></div>;
}
