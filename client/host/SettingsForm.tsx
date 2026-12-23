"use client";
import { useEffect, useState, type ReactNode } from "react";
import { GAMES, GAME_IDS } from "@/shared/games";
import { SUBJECTS } from "@/shared/text";
import type { GameId, Settings, SubjectId } from "@/shared/types";
import { useT } from "../lib/hooks";
import { api } from "../lib/net";

export interface PackRow { id: string; title: string; subject: string; count: number }
const Row = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => <div className="grid gap-2 border-b-2 border-[#1A103018] py-4 sm:grid-cols-[13rem_1fr]"><div><div className="font-bold">{label}</div>{hint && <div className="text-sm text-[#5a5070]">{hint}</div>}</div><div className="flex flex-wrap items-center gap-2">{children}</div></div>;
function Pick<T extends string | number | boolean>({ v, set, opts, label }: { v: T; set: (x: T) => void; opts: [T, string][]; label: string }) { return <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">{opts.map(([k, n]) => <button key={String(k)} type="button" role="radio" aria-checked={v === k} className="opt" onClick={() => set(k)}>{n}</button>)}</div>; }
function Num({ v, set, min, max, step = 1, label }: { v: number; set: (n: number) => void; min: number; max: number; step?: number; label: string }) { return <div className="flex items-center gap-2" role="group" aria-label={label}><button type="button" className="opt" aria-label={`${label} −`} disabled={v <= min} onClick={() => set(Math.max(min, v - step))}>−</button><b className="display tab w-12 text-center text-4xl">{v}</b><button type="button" className="opt" aria-label={`${label} +`} disabled={v >= max} onClick={() => set(Math.min(max, v + step))}>+</button></div>; }

export function SettingsForm({ value: s, onChange, token }: { value: Settings; onChange: (s: Settings) => void; token: string }) {
  const t = useT(), up = (p: Partial<Settings>) => onChange({ ...s, ...p }); const [packs, setPacks] = useState<PackRow[]>([]);
  useEffect(() => { api<PackRow[]>("/packs", { token }).then(setPacks).catch(() => {}); }, [token]);
  const setOrder = (o: Settings["order"]) => up({ order: o, games: [...GAME_IDS] });
  const yes: [boolean, string][] = [[true, t("Ооба", "On")], [false, t("Жок", "Off")]];
  const minutes = Math.round((s.rounds * (GAME_IDS.reduce((a, g) => a + GAMES[g].seconds, 0) / GAME_IDS.length) * { fast: 0.75, normal: 1, long: 1.25 }[s.pace] + s.rounds * 34 + 55) / 60);
  return <div>
    <Row label={t("Шоунун аты", "Show name")}><input aria-label={t("Шоунун аты", "Show name")} className="field" maxLength={40} value={s.showName} onChange={(e) => up({ showName: e.target.value })} /></Row>
    <Row label={t("Раунддар", "Rounds")} hint={t(`Болжол менен ${minutes} мүнөт`, `About ${minutes} minutes`)}><Num label={t("Раунддар", "Rounds")} v={s.rounds} set={(rounds) => up({ rounds })} min={1} max={20} /></Row>
    <Row label={t("Темп", "Pace")}><Pick label={t("Темп", "Pace")} v={s.pace} set={(pace) => up({ pace })} opts={[["fast", t("Тез", "Fast")], ["normal", t("Кадимки", "Normal")], ["long", t("Узун", "Long")]]} /></Row>
    <Row label={t("Кыйындык", "Difficulty")}><Pick label={t("Кыйындык", "Difficulty")} v={s.difficulty} set={(difficulty) => up({ difficulty })} opts={[[1, t("Оңой", "Easy")], [2, t("Орто", "Medium")], [3, t("Жинди", "Crazy")]]} /></Row>
    <Row label={t("Мини-оюндар", "Mini-games")} hint={s.order === "manual" ? t("Кайсы тартипте бассаң, ошол тартипте ойнолот", "They run in the order you tap them") : t("Каалабаганыңды өчүр", "Switch off the ones you don't want")}>
      <Pick label={t("Тартип", "Order")} v={s.order} set={setOrder} opts={[["random", t("Кокустан", "Random")], ["manual", t("Өзүм тандайм", "My own order")]]} />
      <div className="grid w-full grid-cols-2 gap-2 md:grid-cols-3">{GAME_IDS.map((g) => { const i = s.games.indexOf(g), on = i >= 0, fresh = s.order === "manual" && s.games.length === GAME_IDS.length && s.games.every((x, k) => x === GAME_IDS[k]);
        return <button type="button" key={g} aria-pressed={on} onClick={() => { let n: GameId[]; if (fresh) n = [g]; else n = on ? s.games.filter((x) => x !== g) : [...s.games, g]; if (n.length) up({ games: n, ...(s.order === "manual" ? { rounds: n.length } : {}) }); }} className="flex items-center gap-2 rounded-2xl border-[3px] border-[var(--ink)] px-3 py-2 text-left font-bold leading-tight" style={{ background: on ? GAMES[g].bg : "#ece6f2", color: on ? GAMES[g].fg : "#6b6180" }}>{s.order === "manual" && on && !fresh && <span className="display text-2xl">{i + 1}</span>}{t(GAMES[g].name)}</button>; })}</div></Row>
    <Row label={t("Режим", "Mode")}><Pick label={t("Режим", "Mode")} v={s.mode} set={(mode) => up({ mode })} opts={[["solo", t("Ар ким өзү үчүн", "Everyone for themselves")], ["teams", t("Командалар", "Teams")]]} />{s.mode === "teams" && <Num label={t("Командалардын саны", "Number of teams")} v={s.teamCount} set={(teamCount) => up({ teamCount })} min={2} max={4} />}</Row>
    <Row label={t("Окуу режими", "Educational mode")} hint={t("Суроолор викторинага, «Баспа дейм!» жана сүрөткө аралашат. Калган оюндар таза көңүл ачуу.", "Questions mix into the quiz, Don't Press That! and drawing. The rest stays pure fun.")}><Pick label={t("Окуу режими", "Educational mode")} v={s.edu.on} set={(on) => up({ edu: { ...s.edu, on } })} opts={yes} />
      {s.edu.on && <div className="flex w-full flex-wrap gap-2">{(Object.keys(SUBJECTS) as SubjectId[]).map((k) => { const on = s.edu.subjects.includes(k); return <button type="button" key={k} className="opt" aria-pressed={on} onClick={() => up({ edu: { ...s.edu, subjects: on ? s.edu.subjects.filter((x) => x !== k) : [...s.edu.subjects, k] } })}>{t(SUBJECTS[k])}</button>; })}{packs.map((p) => { const on = s.edu.packIds.includes(p.id); return <button type="button" key={p.id} className="opt !border-dashed" aria-pressed={on} onClick={() => up({ edu: { ...s.edu, packIds: on ? s.edu.packIds.filter((x) => x !== p.id) : [...s.edu.packIds, p.id] } })}>{p.title} ({p.count})</button>; })}</div>}</Row>
    <details className="group"><summary className="cursor-pointer py-4 text-lg font-bold">{t("Дагы жөндөөлөр", "More settings")}</summary>
      <Row label={t("Шоунун тили", "Show language")} hint={t("Оюнчулар да ушул тилде көрөт", "Players see this language too")}><Pick label={t("Тил", "Language")} v={s.lang} set={(lang) => up({ lang })} opts={[["ky", "Кыргызча"], ["en", "English"]]} /></Row>
      <Row label={t("Эң көп оюнчу", "Maximum players")}><Num label={t("Эң көп оюнчу", "Maximum players")} v={s.maxPlayers} set={(maxPlayers) => up({ maxPlayers })} min={2} max={60} step={s.maxPlayers >= 10 ? 5 : 1} /></Row>
      <Row label={t("Жинди окуялар", "Crazy events")} hint={t("Эки эсе упай, тескери башкаруу ж.б.", "Double points, reverse controls and more")}><Pick label={t("Жинди окуялар", "Crazy events")} v={s.events} set={(events) => up({ events })} opts={yes} /></Row>
      <Row label={t("Упай эрежеси", "Scoring")} hint={s.scoring === "showdown" ? t("Акыркы раунддар кымбатыраак", "The last rounds are worth more") : s.scoring === "chill" ? t("Орун дээрлик маанисиз, аракет маанилүү", "Placement hardly matters, effort does") : t("Аткаруу жана орун тең эсептелет", "Performance and placement both count")}><Pick label={t("Упай эрежеси", "Scoring")} v={s.scoring} set={(scoring) => up({ scoring })} opts={[["classic", t("Классика", "Classic")], ["showdown", t("Чечүүчү финал", "Showdown")], ["chill", t("Жай", "Chill")]]} /></Row>
      <Row label={t("Сүрөттө аты жашыруун", "Anonymous guesses")}><Pick label={t("Сүрөттө аты жашыруун", "Anonymous guesses")} v={s.anonGuess} set={(anonGuess) => up({ anonGuess })} opts={yes} /></Row>
      <Row label={t("Музыка", "Music")}><Pick label={t("Музыка", "Music")} v={s.music} set={(music) => up({ music })} opts={yes} /></Row><Row label={t("Үн эффекттери", "Sound effects")} hint={t("Үн мергенчиси үчүн керек", "Needed for Sound Hunter")}><Pick label={t("Үн эффекттери", "Sound effects")} v={s.sfx} set={(sfx) => up({ sfx })} opts={yes} /></Row>
    </details>
  </div>;
}
