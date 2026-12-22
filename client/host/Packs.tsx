"use client";
import { useCallback, useEffect, useState } from "react";
import type { QuestionInput } from "@/shared/types";
import { errText } from "../lib/errors";
import { useT } from "../lib/hooks";
import { api } from "../lib/net";
import type { PackRow } from "./SettingsForm";
interface Pack { id: string | null; title: string; subject: string; questions: QuestionInput[] }
const blank = (kind: QuestionInput["kind"]): QuestionInput => (kind === "choice" ? { kind, text: "", options: ["", "", "", ""], answer: 0 } : { kind, text: "", answer: 0 });
/** Paste format: question; right answer; wrong; wrong; wrong — one per line. Tabs work too (copied from Excel). */
export function parseBulk(src: string): QuestionInput[] {
  return src.split(/\r?\n/).flatMap((l): QuestionInput[] => {
    const c = l.split(/\t|;/).map((x) => x.trim()).filter(Boolean); if (!c.length) return [];
    if (c.length === 1) return c[0].length <= 24 ? [{ kind: "word", text: c[0], answer: 0 }] : [];
    if (c.length === 2 && /^(чын|туура|ооба|true|yes|\+)$/i.test(c[1])) return [{ kind: "truefalse", text: c[0], answer: 1 }];
    if (c.length === 2 && /^(калп|ката|жок|false|no|-)$/i.test(c[1])) return [{ kind: "truefalse", text: c[0], answer: 0 }];
    return c.length >= 3 ? [{ kind: "choice", text: c[0], options: c.slice(1, 5), answer: 0 }] : [];
  });
}
export function Packs({ token }: { token: string }) {
  const t = useT(); const [list, setList] = useState<PackRow[] | null>(null), [p, setP] = useState<Pack | null>(null), [err, setErr] = useState(""), [bulk, setBulk] = useState(""), [busy, setBusy] = useState(false);
  const load = useCallback(() => { api<PackRow[]>("/packs", { token }).then(setList).catch((e) => setErr(t(errText(e)))); }, [token]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(load, [load]);
  if (p) {
    const setQ = (i: number, q: QuestionInput) => setP({ ...p, questions: p.questions.map((x, k) => (k === i ? q : x)) });
    const save = async () => {
      const questions = p.questions.map((q) => ({ ...q, text: q.text.trim(), code: q.code?.trim() || undefined })).filter((q) => q.text).map((q) => { if (q.kind !== "choice") return { ...q, options: undefined }; const right = q.options![q.answer].trim(); const o = q.options!.map((x) => x.trim()).filter(Boolean); return { ...q, options: o, answer: Math.max(0, o.indexOf(right)) }; });
      setBusy(true); setErr(""); try { await api(p.id ? `/packs/${p.id}` : "/packs", { method: p.id ? "PUT" : "POST", token, body: { title: p.title, subject: p.subject, questions } }); setP(null); load(); } catch (e) { setErr(t(errText(e))); } finally { setBusy(false); }
    };
    return <div className="grid gap-4"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="display m-0 text-4xl">{p.id ? t("Топтомду оңдоо", "Edit pack") : t("Жаңы топтом", "New pack")}</h2><div className="flex gap-3"><button className="btn cream sm" onClick={() => setP(null)}>{t("Жокко чыгаруу", "Cancel")}</button><button className="btn teal sm" disabled={busy || !p.title.trim()} onClick={save}>{t("Сактоо", "Save")}</button></div></div>
      {err && <p role="alert" className="m-0 font-bold text-[#C92A12]">{err}</p>}
      <label className="font-bold">{t("Аталышы", "Title")}<input className="field mt-1" maxLength={60} value={p.title} onChange={(e) => setP({ ...p, title: e.target.value })} placeholder={t("мис.: Python, 3-апта", "e.g. Python, week 3")} /></label>
      {p.questions.map((q, i) => <fieldset key={i} className="m-0 grid gap-2 rounded-2xl border-[3px] border-[var(--ink)] bg-white p-4"><legend className="pill px-3 text-sm">{i + 1}. {q.kind === "choice" ? t("Тандоо", "Choice") : q.kind === "truefalse" ? t("Чын же калп", "True or false") : t("Сүрөт үчүн сөз", "Word to draw")}</legend>
        <input aria-label={t("Суроо", "Question")} className="field" value={q.text} maxLength={q.kind === "word" ? 24 : 240} onChange={(e) => setQ(i, { ...q, text: e.target.value })} placeholder={q.kind === "truefalse" ? t("Ырастоо", "Statement") : q.kind === "word" ? t("Сөз", "Word") : t("Суроо", "Question")} />
        {q.kind !== "word" && (q.code !== undefined ? <textarea aria-label={t("Код", "Code")} className="field font-mono text-sm" rows={3} maxLength={400} value={q.code} onChange={(e) => setQ(i, { ...q, code: e.target.value })} /> : <button type="button" className="justify-self-start border-0 bg-transparent p-0 text-sm font-bold underline" onClick={() => setQ(i, { ...q, code: "" })}>{t("Код кошуу", "Add code")}</button>)}
        {q.kind === "choice" && <div className="grid gap-2 sm:grid-cols-2">{q.options!.concat(Array(4 - q.options!.length).fill("")).map((o, k) => <label key={k} className="flex items-center gap-2"><input type="radio" name={`a${i}`} checked={q.answer === k} onChange={() => setQ(i, { ...q, answer: k })} aria-label={t("Туура жооп", "Correct answer")} className="h-6 w-6 accent-[#00A891]" /><input className="field" maxLength={80} value={o} placeholder={`${t("Жооп", "Answer")} ${k + 1}`} onChange={(e) => { const n = q.options!.concat(Array(4 - q.options!.length).fill("")); n[k] = e.target.value; setQ(i, { ...q, options: n }); }} /></label>)}</div>}
        {q.kind === "truefalse" && <div className="flex gap-2">{[1, 0].map((a) => <button type="button" key={a} className="opt" aria-pressed={q.answer === a} onClick={() => setQ(i, { ...q, answer: a })}>{a ? t("Чын", "True") : t("Калп", "False")}</button>)}</div>}
        <button type="button" className="justify-self-end border-0 bg-transparent font-bold text-[#C92A12] underline" onClick={() => setP({ ...p, questions: p.questions.filter((_, k) => k !== i) })}>{t("Өчүрүү", "Remove")}</button></fieldset>)}
      <div className="flex flex-wrap gap-3">{(["choice", "truefalse", "word"] as const).map((k) => <button key={k} className="btn sky sm" onClick={() => setP({ ...p, questions: [...p.questions, blank(k)] })}>+ {k === "choice" ? t("Тандоо суроосу", "Choice question") : k === "truefalse" ? t("Чын же калп", "True or false") : t("Сүрөт сөзү", "Word to draw")}</button>)}</div>
      <details><summary className="cursor-pointer font-bold">{t("Көп суроону бир жолу чаптоо", "Paste many at once")}</summary><p className="my-2 text-sm">{t("Ар бир сапта: суроо; туура жооп; ката; ката. Чын же калп үчүн: ырастоо; чын. Excel'ден да чаптаса болот.", "One per line: question; right answer; wrong; wrong. For true or false: statement; true. Pasting from Excel works too.")}</p><textarea aria-label={t("Суроолор", "Questions")} className="field" rows={5} value={bulk} onChange={(e) => setBulk(e.target.value)} /><button className="btn sm mt-3" disabled={!parseBulk(bulk).length} onClick={() => { setP({ ...p, questions: [...p.questions.filter((q) => q.text), ...parseBulk(bulk)] }); setBulk(""); }}>{t(`${parseBulk(bulk).length} суроону кошуу`, `Add ${parseBulk(bulk).length} questions`)}</button></details></div>;
  }
  return <div className="grid gap-4"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="display m-0 text-4xl">{t("Суроо топтомдору", "Question packs")}</h2><button className="btn sm" onClick={() => setP({ id: null, title: "", subject: "", questions: [blank("choice")] })}>{t("Жаңы топтом", "New pack")}</button></div>{err && <p role="alert" className="font-bold text-[#C92A12]">{err}</p>}
    {list?.length === 0 && <p className="text-lg">{t("Өз суроолоруңду кош. Алар шоунун ичине аралашып кетет.", "Add your own questions. They will be mixed into the show.")}</p>}
    {list?.map((x) => <div key={x.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[3px] border-[var(--ink)] bg-white px-5 py-3"><div><b className="text-lg">{x.title}</b><div className="text-sm">{t(`${x.count} суроо`, `${x.count} questions`)}</div></div><div className="flex gap-3"><button className="btn cream sm" onClick={() => api<Pack>(`/packs/${x.id}`, { token }).then(setP).catch((e) => setErr(t(errText(e))))}>{t("Оңдоо", "Edit")}</button><button className="btn red sm" onClick={() => { if (confirm(t(`«${x.title}» өчүрүлсүнбү?`, `Delete “${x.title}”?`))) api(`/packs/${x.id}`, { method: "DELETE", token }).then(load).catch((e) => setErr(t(errText(e)))); }}>{t("Өчүрүү", "Delete")}</button></div></div>)}</div>;
}
