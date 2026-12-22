"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { EVENTS, GAMES, GAME_IDS, TEAMS } from "@/shared/games";
import { finaleBeats } from "@/shared/finale";
import { AWARDS, JOKES, fillHighlight } from "@/shared/text";
import type { BoardRow, EventId, PublicPlayer, RoomState, ShowResult } from "@/shared/types";
import { music, sfx } from "../audio/engine";
import { SCREENS } from "../games/registry";
import { u, type V } from "../games/shared";
import { useLang, useRoomTime, useT } from "../lib/hooks";
import { Avatar, Confetti, Count, Icon, Scene, Timer } from "../ui/bits";
import { Logo, Mascot, type Mood } from "../ui/Mascot";

export interface StageProps { state: RoomState; roster: PublicPlayer[]; board: BoardRow[]; view: V; result: ShowResult | null }
const outline = (n = 0.9) => ({ WebkitTextStroke: `calc(var(--u)*${n}) #1A1030`, paintOrder: "stroke" as const });

/** The big screen during a show: one scene per phase. */
export function Stage(p: StageProps) {
  const { state: s } = p, bulbs = s.phase === "finale" ? "win" : s.phase === "countdown" || s.phase === "select" ? "hot" : "calm";
  const game = ["rules", "countdown", "playing", "results"].includes(s.phase) ? s.game : null;
  useEffect(() => { music(s.clock.paused ? null : s.phase === "playing" ? s.game : s.phase === "finale" ? null : ["opening", "select"].includes(s.phase) ? "show" : "lobby"); }, [s.phase, s.game, s.clock.paused]);
  useEffect(() => () => music(null), []);
  return (
    <Scene game={game} bulbs={bulbs} className="h-full w-full" plain={s.phase === "playing" && !!s.game && !!SCREENS[s.game].arcade} style={["leaderboard", "transition"].includes(s.phase) ? ({ "--bg": "#7A4DFF", "--bg2": "#8E68FF", "--fg": "#FFF4DC" } as React.CSSProperties) : s.phase === "finale" ? ({ "--bg": "#2F2B7A", "--bg2": "#3D3891", "--fg": "#FFF4DC", "--accent": "#FFC814" } as React.CSSProperties) : undefined}>
      <AnimatePresence mode="wait">
        <motion.div key={`${s.phase === "countdown" || s.phase === "playing" ? "play" : s.phase}-${s.round}`} className="absolute inset-0" initial={{ clipPath: "circle(0% at 50% 55%)" }} animate={{ clipPath: "circle(120% at 50% 55%)" }} exit={{ opacity: 0 }} transition={{ duration: 0.45, ease: "easeOut" }}>
          {s.phase === "opening" && <Opening s={s} roster={p.roster} />}
          {s.phase === "select" && s.game && <Reel s={s} />}
          {s.phase === "rules" && s.game && <Rules s={s} roster={p.roster} />}
          {(s.phase === "countdown" || s.phase === "playing") && s.game && <Play s={s} view={p.view} />}
          {s.phase === "results" && <RoundResults board={p.board} s={s} />}
          {s.phase === "leaderboard" && <Leaderboard board={p.board} s={s} />}
          {s.phase === "transition" && <Joke i={s.joke} />}
          {s.phase === "finale" && p.result && <Finale r={p.result} s={s} />}
        </motion.div>
      </AnimatePresence>
      {s.clock.paused && <div className="absolute inset-0 z-20 grid place-items-center bg-[#1A1030cc] text-[var(--cream)]"><div className="flex flex-col items-center"><Mascot mood="sleep" size={u(20)} /><span className="display" style={{ fontSize: u(9) }}>{s.clock.paused ? <Paused /> : null}</span></div></div>}
    </Scene>
  );
}
const Paused = () => useT()("Тыныгуу", "Paused");

function Opening({ s, roster }: { s: RoomState; roster: PublicPlayer[] }) {
  const t = useT(), e = useRoomTime(100) - s.phaseStart; const step = e < 1500 ? 0 : e < 3700 ? 1 : e < 6200 ? 2 : 3;
  useEffect(() => { sfx(step === 1 ? "slam" : step === 0 ? "drumroll" : step === 3 ? "fanfare" : "whoosh"); }, [step]);
  const say = [t(`Салам! Мен Дуудумун. Бүгүн ${s.count} жинди чогулду!`, `Hi! I'm Duudu. We have ${s.count} crazy people tonight!`), t(`${s.rounds} раунд. Эреже оңой: эч нерсеге ишенбе!`, `${s.rounds} rounds. One rule: trust nothing!`)];
  return <div className="absolute inset-0 overflow-hidden">
    {step >= 1 && <motion.div className="absolute left-1/2" style={{ x: "-50%" }} initial={{ top: "20%", scale: 4, opacity: 0, rotate: -12 }} animate={step === 1 ? { top: "18%", scale: 1, opacity: 1, rotate: 0 } : { top: "5%", scale: 0.55, opacity: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 17 }}><Logo size={u(62)} /></motion.div>}
    {step >= 2 && <><motion.div className="absolute bottom-[-2%] left-[12%]" initial={{ y: "110%" }} animate={{ y: 0 }} transition={{ type: "spring", bounce: 0.4 }}><Mascot mood={step === 2 ? "happy" : "yell"} size={u(26)} /></motion.div><motion.div key={step} className="panel absolute font-bold" style={{ left: "42%", top: "50%", fontSize: u(3.6), padding: `${u(2)} ${u(3)}`, width: u(46) }} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", bounce: 0.5 }}>{say[step - 2]}</motion.div></>}
    {/* the crowd peeks from the bottom edge */}
    <div className="absolute inset-x-0 bottom-0 flex justify-center" style={{ gap: u(0.2), height: u(7) }}>{step === 1 && roster.slice(0, 26).map((p, i) => <Avatar key={p.id} i={p.avatar} c={p.color} size={u(6)} className="a-hop" style={{ animationDelay: `${(i % 7) * 0.09}s` }} />)}</div>
    {/* curtains */}
    {["left-0", "right-0"].map((side, i) => <motion.div key={side} className={`absolute inset-y-0 ${side} w-[52%]`} style={{ background: "repeating-linear-gradient(90deg,#C92A12 0 calc(var(--u)*3),#F2461D calc(var(--u)*3) calc(var(--u)*6))" }} initial={{ x: 0 }} animate={{ x: step >= 1 ? (i ? "101%" : "-101%") : 0 }} transition={{ duration: 0.8, ease: [0.7, 0, 0.2, 1] }} />)}
    {step === 0 && <div className="display absolute inset-0 grid place-items-center text-[var(--cream)]" style={{ fontSize: u(9), ...outline() }}><span className="a-blink">{t("Даярсыңарбы?", "Are you ready?")}</span></div>}
  </div>;
}
function Reel({ s }: { s: RoomState }) {
  const t = useT(), e = useRoomTime(50) - s.phaseStart, spin = 2600; const seq = useMemo(() => { const o = GAME_IDS.filter((g) => g !== s.game); return [...Array.from({ length: 20 }, (_, i) => o[(i * 7 + s.round) % o.length]), s.game!]; }, [s.game, s.round]);
  const k = Math.min(1, Math.max(0, e / spin)), idx = (seq.length - 1) * (1 - (1 - k) ** 3), at = Math.round(idx), done = k >= 1, g = GAMES[seq[at]];
  useEffect(() => { sfx(done ? "slam" : "reel"); }, [at, done]);
  return <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ gap: u(3), color: "#1A1030" }}>
    <div className="display" style={{ fontSize: u(5) }}>{t(`Раунд ${s.round}/${s.rounds}`, `Round ${s.round} of ${s.rounds}`)}</div>
    <div className="relative overflow-hidden rounded-[calc(var(--u)*3)]" style={{ width: u(80), height: u(26), border: `${"calc(var(--u)*.9)"} solid #1A1030`, background: g.bg, color: g.fg }}><div className="absolute inset-0 grid place-items-center" style={{ transform: done ? undefined : `translateY(${(idx - at) * -90}%)` }}><span className={`display text-center ${done ? "a-pop" : ""}`} style={{ fontSize: u(12) }}>{t(g.name)}</span></div></div>
    <div className="display" style={{ fontSize: u(4.4), opacity: done ? 1 : 0 }}>{t(g.genre)}</div>
  </div>;
}
export function EventBanner({ e, who, big }: { e: EventId; who?: string; big?: boolean }) {
  const t = useT(), m = EVENTS[e];
  return <div className="a-pop flex items-center" style={{ background: m.color, color: ["reverse", "sudden"].includes(e) ? "#fff" : "#1A1030", gap: u(2), padding: big ? `${u(1.4)} ${u(3.4)}` : `${u(0.5)} ${u(1.6)}`, borderRadius: 999, rotate: big ? "-1.5deg" : undefined }}><span className="display" style={{ fontSize: big ? u(5) : u(2.2) }}>{t(m.name)}{who ? `: ${who}` : ""}</span>{big && <span className="font-semibold" style={{ fontSize: u(2.2) }}>{t(m.how)}</span>}</div>;
}
/** Animated pictogram of the phone controls: enough on its own for the Silent Round. */
export function ControlsDemo({ kind, h }: { kind: string; h: string }) {
  return <div className="relative rounded-[12%/7%] bg-[#1A1030]" style={{ height: h, aspectRatio: "9/16", padding: `calc(${h} * .035)` }} aria-hidden><div className="flex h-full w-full flex-col items-center justify-end overflow-hidden rounded-[10%/6%] bg-[var(--cream)]" style={{ padding: "10%", gap: "7%" }}>
    {kind === "joystick" && <div className="flex w-full items-center justify-between"><span className="relative grid aspect-square w-[52%] place-items-center rounded-full bg-[#1A103033]"><span className="block h-[48%] w-[48%] rounded-full bg-[#3CA9FF]" style={{ animation: "demoStick 2s ease-in-out infinite" }} /></span><span className="block aspect-square w-[36%] rounded-full bg-[#FF4B2E]" style={{ animation: "demoTap 1.4s infinite" }} /></div>}
    {(kind === "tap" || kind === "hold") && <span className="mb-[25%] block aspect-square w-[74%] rounded-full bg-[#FF4B2E]" style={{ boxShadow: `0 calc(${h}*.04) 0 #8f2316`, animation: "demoTap 1.2s infinite" }} />}
    {kind === "choice" && <span className="mb-[10%] grid w-full grid-cols-2 gap-[8%]">{["#FF4B2E", "#3CA9FF", "#FFC814", "#7BD13B"].map((c, i) => <span key={c} className="block aspect-square rounded-[18%]" style={{ background: c, animation: "demoTap 1.6s infinite", animationDelay: `${i * 0.4}s` }} />)}</span>}
    {kind === "race" && <span className="grid w-full grid-cols-2 gap-[8%]">{["#3CA9FF", "#3CA9FF", "#FF4B2E", "#FFC814"].map((c, i) => <span key={i} className="grid aspect-[1.4] place-items-center rounded-[18%] font-black text-white" style={{ background: c, animation: "demoTap 1.6s infinite", animationDelay: `${i * 0.4}s`, fontSize: `calc(${h} * .07)` }}>{["◀", "▶", "▲", "»"][i]}</span>)}</span>}
    {kind === "draw" && <svg viewBox="0 0 100 130" className="w-full"><path d="M20 90 Q10 40 50 40 Q92 40 80 90 Q50 112 20 90 M36 66 v2 M64 66 v2 M36 84 Q50 96 64 84" fill="none" stroke="#7A4DFF" strokeWidth="7" strokeLinecap="round" pathLength="1" strokeDasharray="1"><animate attributeName="stroke-dashoffset" values="1;0;0" dur="2.4s" repeatCount="indefinite" /></path></svg>}
  </div></div>;
}
function Rules({ s, roster }: { s: RoomState; roster: PublicPlayer[] }) {
  const t = useT(), g = GAMES[s.game!], silent = s.event === "silent", who = roster.find((p) => p.id === s.luckyId)?.nick;
  useEffect(() => { sfx(s.event ? "event" : "whoosh"); }, [s.event]);
  return <div className="absolute inset-0 flex items-center justify-center" style={{ gap: u(7), padding: u(6) }}>
    <ControlsDemo kind={g.controls} h={u(38)} />
    <div style={{ width: u(54) }}><div className="font-bold" style={{ fontSize: u(2.4) }}>{t(g.genre)}</div><div className="display" style={{ fontSize: u(9.5) }}>{t(g.name)}</div>{!silent && <><p className="font-bold leading-tight" style={{ fontSize: u(3.4), margin: `${u(2.4)} 0` }}>{t(g.how)}</p><ul className="m-0 list-none p-0 font-medium" style={{ fontSize: u(2.2) }}>{g.tips.map((x) => <li key={x.en} style={{ marginBottom: u(0.9) }}>{t(x)}</li>)}</ul></>}</div>
    {s.event && <div className="absolute" style={{ bottom: u(5), left: "50%", transform: "translateX(-50%)", whiteSpace: "nowrap" }}><EventBanner e={s.event} who={who} big /></div>}
  </div>;
}
function Play({ s, view }: { s: RoomState; view: V }) {
  const t = useT(), g = GAMES[s.game!], S = SCREENS[s.game!], now = useRoomTime(100), n = Math.ceil((s.phaseEnd - now) / 1000 - 0.4);
  useEffect(() => { if (s.phase === "countdown" && n > 0 && n <= 3) sfx("count"); }, [n, s.phase]);
  useEffect(() => { if (s.phase === "playing") sfx("go"); }, [s.phase]);
  const left = view?.until ? Math.ceil((view.until - now) / 1000) : 99;
  useEffect(() => { if (left > 0 && left <= 5 && s.phase === "playing") sfx("tick"); }, [left, s.phase]);
  if (s.phase === "countdown" || !view) return <div className="absolute inset-0 grid place-items-center"><span key={n} className="display a-pop" style={{ fontSize: u(38), color: "var(--accent)", ...outline(2) }}>{n > 0 ? Math.min(3, n) : t("КЕТТИК!", "GO!")}</span></div>;
  const from = view.from ?? s.phaseStart;
  return <><div className="absolute inset-0" style={{ transform: s.event === "mirror" ? "scaleX(-1)" : undefined }}><S.Host view={view as never} /></div>
    <div className="absolute z-10 flex items-center" style={{ left: u(4), top: u(3.6), gap: u(1.4) }}><span className="pill display" style={{ fontSize: u(2.4) }}>{t(g.name)}</span>{s.event && <EventBanner e={s.event} />}</div>
    {!!view.until && <div className="absolute z-10" style={{ right: u(4), top: u(3.4) }}><Timer from={from} until={view.until} size={u(8)} /></div>}</>;
}
function RoundResults({ board, s }: { board: BoardRow[]; s: RoomState }) {
  const t = useT(), top = [...board].filter((b) => b.round + b.bonus > 0).sort((a, b) => b.round + b.bonus - a.round - a.bonus).slice(0, 5); const mood: Mood = top.length ? "yell" : "shock";
  useEffect(() => { sfx(top.length ? "fanfare" : "sadhorn"); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="absolute inset-0 flex items-center justify-center" style={{ gap: u(5), padding: u(5) }}><Confetti k={top.length ? s.round : 0} amount={90} /><Mascot mood={mood} size={u(24)} />
    <div style={{ width: u(56) }}><div className="display" style={{ fontSize: u(6.4), marginBottom: u(1.6) }}>{top.length ? t("Раунддун мыктылары", "Best of the round") : t("Эч ким упай алган жок!", "Nobody scored!")}</div>
      {top.map((b, i) => <motion.div key={b.id} initial={{ x: 300, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.25 + (top.length - i) * 0.22, type: "spring", bounce: 0.35 }} className="flex items-center rounded-full" style={{ background: i ? "#FFF4DC" : "#FFC814", color: "#1A1030", padding: `${u(0.7)} ${u(2.4)}`, marginBottom: u(1.1), gap: u(1.8), fontSize: i ? u(2.8) : u(3.6), marginLeft: u(i * 1.4) }}><b className="display" style={{ fontSize: u(4), width: u(3) }}>{i + 1}</b><Avatar i={b.avatar} c={b.color} size={u(i ? 5 : 6.4)} feet={false} /><b className="flex-1 truncate">{b.nick}</b><span className="display" style={{ fontSize: u(4) }}>+<Count to={b.round + b.bonus} /></span></motion.div>)}</div>
  </div>;
}
export function Leaderboard({ board, s }: { board: BoardRow[]; s: RoomState }) {
  const t = useT(); const [sorted, setSorted] = useState(false);
  useEffect(() => { sfx("whoosh"); const i = setTimeout(() => { setSorted(true); sfx("level"); }, 1300); return () => clearTimeout(i); }, []);
  const top = board.slice(0, 10), rows = sorted ? top : [...top].sort((a, b) => (a.prevRank || 99) - (b.prevRank || 99)), max = Math.max(1, top[0]?.score ?? 1);
  const teams = s.settings.mode === "teams" ? TEAMS.slice(0, s.settings.teamCount).map((x, i) => { const m = board.filter((b) => b.team === i); return { ...x, i, score: m.length ? Math.round(m.reduce((q, b) => q + b.score, 0) / m.length) : 0 }; }).sort((a, b) => b.score - a.score) : null;
  const climber = [...board].filter((b) => b.prevRank).sort((a, b) => b.prevRank - b.rank - (a.prevRank - a.rank))[0];
  return <div className="absolute inset-0 flex" style={{ gap: u(4), padding: `${u(5)} ${u(6)}` }}>
    <div className="flex flex-1 flex-col"><div className="display" style={{ fontSize: u(5.4), marginBottom: u(1) }}>{t("Таблица", "Leaderboard")}</div>
      {rows.map((b) => { const d = b.prevRank ? b.prevRank - b.rank : 0; return <motion.div layout key={b.id} transition={{ type: "spring", stiffness: 260, damping: 28 }} className="relative flex items-center" style={{ height: u(3.6), marginBottom: u(0.4), gap: u(1.2), fontSize: u(2.1), color: "#1A1030" }}><motion.div className="absolute inset-y-0 left-0 rounded-full" style={{ background: b.rank === 1 ? "#FFC814" : "#FFF4DC", minWidth: u(30) }} initial={{ width: "40%" }} animate={{ width: `${36 + (b.score / max) * 64}%` }} transition={{ duration: 0.9 }} /><b className="display relative text-right" style={{ width: u(4), fontSize: u(2.8) }}>{b.rank}</b><Avatar i={b.avatar} c={b.color} size={u(3.6)} feet={false} className="relative" /><b className="relative truncate" style={{ maxWidth: u(16) }}>{b.nick}</b>{sorted && d !== 0 && <b className="relative" style={{ color: d > 0 ? "#2E8B1F" : "#D93414", fontSize: u(1.8) }}>{d > 0 ? "▲" : "▼"}{Math.abs(d)}</b>}<b className="display relative" style={{ fontSize: u(2.8) }}><Count to={b.score} /></b></motion.div>; })}</div>
    <div className="flex flex-col items-center justify-center" style={{ width: u(28), gap: u(2.4) }}>{teams ? teams.map((x, i) => <div key={x.i} className="flex w-full items-center justify-between rounded-full" style={{ background: x.color, color: i === 0 && x.i === 0 ? "#fff" : "#1A1030", padding: `${u(1)} ${u(2.2)}`, scale: i ? undefined : "1.08" }}><b style={{ fontSize: u(2.2) }}>{t(x.name)}</b><b className="display" style={{ fontSize: u(3.6) }}><Count to={x.score} /></b></div>)
      : <><Mascot mood="wink" size={u(16)} />{climber && climber.prevRank - climber.rank > 0 ? <div className="text-center font-bold" style={{ fontSize: u(2.4) }}>{climber.nick}<span className="display block" style={{ fontSize: u(4.6), color: "#7BE3C8" }}>{t(`${climber.prevRank - climber.rank} орун жогору!`, `Up ${climber.prevRank - climber.rank} places!`)}</span></div> : <div className="text-center font-bold" style={{ fontSize: u(2.4) }}>{t("Баары али өзгөрөт", "It can all still change")}</div>}</>}</div>
  </div>;
}
function Joke({ i }: { i: number }) {
  const t = useT(); useEffect(() => { sfx("taunt"); }, []);
  return <div className="absolute inset-0 flex items-center justify-center" style={{ gap: u(4), padding: u(6) }}><motion.div initial={{ x: "-120%", rotate: -30 }} animate={{ x: 0, rotate: 0 }} transition={{ type: "spring", bounce: 0.5 }}><Mascot mood={(["evil", "wink", "shock", "happy"] as Mood[])[i % 4]} size={u(26)} /></motion.div><motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.35, type: "spring", bounce: 0.5 }} className="panel display" style={{ fontSize: u(6.4), padding: `${u(3)} ${u(4)}`, maxWidth: u(56) }}>{t(JOKES[i % JOKES.length])}</motion.div></div>;
}
function Finale({ r, s }: { r: ShowResult; s: RoomState }) {
  const t = useT(), lang = useLang(), e = useRoomTime(80) - s.phaseStart, awards = r.awards.filter((a) => a.id !== "legend"); const beats = useMemo(() => finaleBeats(r.highlights.length, awards.length, r.players), [r]); // eslint-disable-line react-hooks/exhaustive-deps
  let acc = 0, b = beats[beats.length - 1], bi = beats.length - 1; for (let i = 0; i < beats.length; i++) { if (e < acc + beats[i].ms) { b = beats[i]; bi = i; break; } acc += beats[i].ms; }
  useEffect(() => { sfx(b.k === "drum" ? "drumroll" : b.k === "first" ? "fanfare" : b.k === "intro" ? "slam" : b.k === "moment" ? "whoosh" : "good"); if (b.k === "first") { sfx("applause"); setTimeout(() => music("finale"), 1900); } }, [bi]); // eslint-disable-line react-hooks/exhaustive-deps
  const place = (n: number, row?: BoardRow) => row && <div className="flex flex-col items-center"><Avatar i={row.avatar} c={row.color} size={u(n === 1 ? 30 : 24)} className="a-hop" /><div className="display" style={{ fontSize: u(n === 1 ? 5 : 4), color: "var(--accent)" }}>{n === 1 ? t(AWARDS.legend) : t(`${n}-орун`, n === 2 ? "Second place" : "Third place")}</div><div className="display" style={{ fontSize: u(n === 1 ? 13 : 10) }}>{row.nick}</div><div className="display" style={{ fontSize: u(4.6) }}><Count to={row.score} ms={1600} /> {t("упай", "points")}</div></div>;
  const h = b.k === "moment" ? r.highlights[b.i] : null, a = b.k === "award" ? awards[b.i] : null;
  return <div className="absolute inset-0 grid place-items-center text-center"><Confetti k={b.k === "first" ? 1 : 0} amount={320} />
    <div key={bi} className="a-pop flex flex-col items-center" style={{ gap: u(1.6), maxWidth: u(86) }}>
      {b.k === "intro" && <><Mascot mood="yell" size={u(22)} /><div className="display" style={{ fontSize: u(10) }}>{t("Чоң финал!", "The grand finale!")}</div></>}
      {h && <><div className="display" style={{ fontSize: u(4), color: "var(--accent)" }}>{t("Шоунун учурлары", "Moments of the show")}</div>{h.players.length ? <div className="flex" style={{ gap: u(3) }}>{h.players.map((p, i) => <Avatar key={i} i={p.avatar} c={p.color} size={u(18)} className="a-wob" />)}</div> : <Mascot mood="shock" size={u(18)} />}<div className="display" style={{ fontSize: u(6.6) }}>{fillHighlight(h, lang)}</div>{h.game && <div className="pill" style={{ fontSize: u(1.9), background: GAMES[h.game].bg, color: GAMES[h.game].fg }}>{t(GAMES[h.game].name)}</div>}</>}
      {a && <><div className="display" style={{ fontSize: u(8), color: "var(--accent)" }}>{t(AWARDS[a.id])}</div><Avatar i={a.avatar} c={a.color} size={u(20)} className="a-hop" /><div className="display" style={{ fontSize: u(9) }}>{a.nick}</div><div className="font-semibold" style={{ fontSize: u(2.8) }}>{t(a.value)}</div></>}
      {b.k === "drum" && <><div className="display a-shake" style={{ fontSize: u(11), animationIterationCount: "infinite" }}>{t("Ким жеңди?", "Who won?")}</div><div className="flex" style={{ gap: u(1) }}>{r.top.map((_, i) => <Icon key={i} id="crown" size={u(8)} className="a-hop" style={{ animationDelay: `${i * 0.15}s` }} />)}</div></>}
      {b.k === "third" && place(3, r.top[2])}{b.k === "second" && place(2, r.top[1])}{b.k === "first" && place(1, r.top[0])}
    </div></div>;
}
/** Emoji-style reactions floating over the big screen. */
export const REACTIONS = ["heart", "star", "bomb", "sock", "bolt"];
export function Reactions({ subscribe }: { subscribe: (f: (r: { k: number; nick: string }) => void) => () => void }) {
  const [xs, set] = useState<{ id: number; k: number; nick: string; x: number }[]>([]), n = useRef(0);
  useEffect(() => subscribe((r) => { const id = ++n.current; set((a) => [...a.slice(-24), { id, ...r, x: 5 + Math.random() * 90 }]); setTimeout(() => set((a) => a.filter((q) => q.id !== id)), 2300); }), [subscribe]);
  return <div aria-hidden className="pointer-events-none absolute inset-0 z-30 overflow-hidden">{xs.map((r) => <span key={r.id} className="absolute bottom-0 flex flex-col items-center font-bold text-white" style={{ left: `${r.x}%`, animation: "floatUp 2.2s ease-out both", fontSize: u(1.5), textShadow: "0 0 4px #1A1030, 0 0 4px #1A1030" }}><Icon id={REACTIONS[r.k]} size={u(5)} />{r.nick}</span>)}</div>;
}

