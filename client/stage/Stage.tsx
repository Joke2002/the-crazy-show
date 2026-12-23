"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { EVENTS, GAMES, GAME_IDS, NIGHT_THEME, TEAMS } from "@/shared/games";
import { finaleBeats } from "@/shared/finale";
import { AWARDS, JOKES, fillHighlight } from "@/shared/text";
import type { BoardRow, EventId, PublicPlayer, RoomState, ShowResult } from "@/shared/types";
import { music, sfx } from "../audio/engine";
import { SCREENS } from "../games/registry";
import { u, type V } from "../games/shared";
import { useLang, useRoomTime, useT } from "../lib/hooks";
import { Avatar, Confetti, Count, Horns, Icon, Plate, Scene, Timer } from "../ui/bits";
import { Logo, Mascot, type Mood } from "../ui/Mascot";

export interface StageProps { state: RoomState; roster: PublicPlayer[]; board: BoardRow[]; view: V; result: ShowResult | null }
const outline = (n = 0.9) => ({ WebkitTextStroke: `calc(var(--u)*${n}) var(--ol)`, paintOrder: "stroke" as const });

/** The big screen during a show: one scene per phase. */
export function Stage(p: StageProps) {
  const { state: s } = p, bulbs = s.phase === "finale" ? "win" : s.phase === "countdown" || s.phase === "select" ? "hot" : "calm";
  const game = ["rules", "countdown", "playing", "results"].includes(s.phase) ? s.game : null;
  useEffect(() => { music(s.clock.paused ? null : s.phase === "playing" ? s.game : s.phase === "finale" ? null : ["opening", "select"].includes(s.phase) ? "show" : "lobby"); }, [s.phase, s.game, s.clock.paused]);
  useEffect(() => () => music(null), []);
  return (
    <Scene game={game} theme={["leaderboard", "transition", "finale"].includes(s.phase) ? NIGHT_THEME : undefined} beams={["opening", "finale"].includes(s.phase)} bulbs={bulbs} className="h-full w-full" plain={s.phase === "playing" && !!s.game && !!SCREENS[s.game].arcade}>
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
  const lines = [[`Салам! Мен Дуудумун. Бүгүн ${s.count} жинди чогулду!`, `Hi! I'm Duudu. We have ${s.count} crazy people tonight!`], [`${s.count} адам кирди. Канчасы акыл-эси менен чыгат?`, `${s.count} people came in. How many leave sane?`], [`Салам, ${s.count} баатыр! Мен Дууду. Мага ишенбегиле.`, `Hello, ${s.count} heroes! I am Duudu. Do not trust me.`]], rules = [[`${s.rounds} раунд. Эреже оңой: эч нерсеге ишенбе!`, `${s.rounds} rounds. One rule: trust nothing!`], [`${s.rounds} раунд. Жылмайгыла, эртең бул жөнүндө айтасыңар!`, `${s.rounds} rounds. Smile, you'll talk about this tomorrow!`], [`${s.rounds} раунд. Кыйкырса болот. Ыйласа да болот.`, `${s.rounds} rounds. Screaming is fine. So is crying.`]]; const z = s.code.charCodeAt(0) % 3;
  const say = [t(lines[z][0], lines[z][1]), t(rules[z][0], rules[z][1])];
  return <div className="absolute inset-0 overflow-hidden">
    {step >= 1 && <motion.div className="absolute left-1/2" style={{ x: "-50%" }} initial={{ top: "20%", scale: 4, opacity: 0, rotate: -12 }} animate={step === 1 ? { top: "18%", scale: 1, opacity: 1, rotate: 0 } : { top: "5%", scale: 0.55, opacity: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 17 }}><Logo size={u(62)} /></motion.div>}
    {step >= 2 && <><motion.div className="absolute bottom-[-2%] left-[12%]" initial={{ y: "110%" }} animate={{ y: 0 }} transition={{ type: "spring", bounce: 0.4 }}><Mascot mood={step === 2 ? "happy" : "yell"} size={u(26)} /></motion.div><motion.div key={step} className="bubble absolute font-bold" style={{ left: "42%", top: "50%", fontSize: u(3.6), padding: `${u(2)} ${u(3)}`, width: u(46) }} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", bounce: 0.5 }}>{say[step - 2]}</motion.div></>}
    {/* the crowd peeks from the bottom edge */}
    <div className="absolute inset-x-0 bottom-0 flex justify-center" style={{ gap: u(0.2), height: u(7) }}>{step === 1 && roster.slice(0, 26).map((p, i) => <Avatar key={p.id} i={p.avatar} c={p.color} size={u(6)} className="a-hop" style={{ animationDelay: `${(i % 7) * 0.09}s` }} />)}</div>
    {/* curtains */}
    {["left-0", "right-0"].map((side, i) => <motion.div key={side} className={`absolute inset-y-0 ${side} w-[52%]`} style={{ background: "url(/felt.png) 0 0 / 240px, repeating-linear-gradient(90deg,#8A0A30 0 calc(var(--u)*2),#B80F3C calc(var(--u)*2.6) calc(var(--u)*5),#D42B54 calc(var(--u)*5.6) calc(var(--u)*6),#8A0A30 calc(var(--u)*6.6))" }} initial={{ x: 0 }} animate={{ x: step >= 1 ? (i ? "101%" : "-101%") : 0 }} transition={{ duration: 0.8, ease: [0.7, 0, 0.2, 1] }} />)}
    {step === 0 && <div className="title absolute inset-0 grid place-items-center text-[#FFC21A]" style={{ fontSize: u(9), ...outline() }}><span className="a-blink">{t("Даярсыңарбы?", "Are you ready?")}</span></div>}
  </div>;
}
/** The drum: a felt wheel with every game on it. It really stops on the chosen sector. */
function Reel({ s }: { s: RoomState }) {
  const t = useT(), e = useRoomTime(50) - s.phaseStart, spin = 2900, N = GAME_IDS.length, A = 360 / N, at = GAME_IDS.indexOf(s.game!), g = GAMES[s.game!];
  const k = Math.min(1, Math.max(0, e / spin)), ease = 1 - (1 - k) ** 3, end = 360 * 4 - at * A, ang = end * ease, done = k >= 1, tick = Math.floor(ang / A);
  useEffect(() => { sfx(done ? "slam" : "reel"); }, [tick, done]);
  const pt = (r: number, a: number) => `${(r * Math.cos((a * Math.PI) / 180)).toFixed(1)} ${(r * Math.sin((a * Math.PI) / 180)).toFixed(1)}`;
  return <div className="absolute inset-0 overflow-hidden">
    <div className="absolute" style={{ left: u(-19), top: "50%", width: u(76), height: u(76), marginTop: u(-38) }}>
      <svg viewBox="-520 -520 1040 1040" width="100%" height="100%" style={{ transform: `rotate(${ang}deg)`, transition: "transform 70ms linear", filter: "drop-shadow(0 12px 0 rgb(16 4 34 / .4))" }}>
        <circle r="512" fill="#1A1030" />
        {GAME_IDS.map((id, i) => <g key={id} transform={`rotate(${i * A})`}><path d={`M0 0L${pt(496, -A / 2)}A496 496 0 0 1 ${pt(496, A / 2)}Z`} fill={GAMES[id].bg} stroke="#1A1030" strokeWidth="6" /><path d={`M${pt(470, -A / 2 + 1.6)}A470 470 0 0 1 ${pt(470, A / 2 - 1.6)}`} fill="none" stroke={GAMES[id].fg} strokeOpacity=".55" strokeWidth="3.5" strokeDasharray="14 10" /><text x="454" dy=".34em" textAnchor="end" fontSize={t(GAMES[id].name).length > 15 ? 37 : 45} fill={GAMES[id].fg} style={{ fontFamily: "var(--display)", fontWeight: 900 }}>{t(GAMES[id].name)}</text></g>)}
      </svg>
      <div className="absolute inset-0 grid place-items-center"><Plate size={u(22)} b="#1A1030" a="#FFC21A"><Mascot mood={done ? "yell" : "shock"} size={u(9)} bounce={false} /></Plate></div>
      <div className="absolute" style={{ right: u(-3.4), top: "50%", marginTop: u(-3), width: 0, height: 0, border: `${"calc(var(--u)*3)"} solid transparent`, borderRight: `${"calc(var(--u)*6)"} solid #FFC21A`, borderLeft: 0, filter: "drop-shadow(0 5px 0 #1A1030)" }} /></div>
    <div className="absolute flex flex-col justify-center text-left" style={{ left: u(62), right: u(4), top: 0, bottom: 0, gap: u(1.6) }}><div className="display" style={{ fontSize: u(4) }}>{t(`Раунд ${s.round}/${s.rounds}`, `Round ${s.round} of ${s.rounds}`)}</div>
      {done ? <><div className="title a-pop" style={{ fontSize: u(Math.min(8, 42 / Math.max(...t(g.name).split(" ").map((w) => w.length)))), color: "#FFC21A", ...outline(0.9) }}>{t(g.name)}</div><div className="display" style={{ fontSize: u(3.4) }}>{t(g.genre)}</div></> : <div className="display" style={{ fontSize: u(6) }}>{t("Эмне чыгат?", "What will it be?")}</div>}</div>
  </div>;
}
export function EventBanner({ e, who, big }: { e: EventId; who?: string; big?: boolean }) {
  const t = useT(), m = EVENTS[e];
  return <div className="a-pop flex items-center" style={{ background: m.color, color: ["reverse", "sudden"].includes(e) ? "#fff" : "#1A1030", gap: u(2), padding: big ? `${u(1.4)} ${u(3.4)}` : `${u(0.5)} ${u(1.6)}`, borderRadius: big ? u(1.6) : u(0.8), rotate: big ? "-1.5deg" : undefined }}><span className="display" style={{ whiteSpace: "nowrap", fontSize: big ? u(5) : u(2.2) }}>{t(m.name)}{who ? `: ${who}` : ""}</span>{big && <span className="font-semibold" style={{ fontSize: u(2.2) }}>{t(m.how)}</span>}</div>;
}
/** Animated pictogram of the phone controls: enough on its own for the Silent Round. */
export function ControlsDemo({ kind, h }: { kind: string; h: string }) {
  return <div className="relative rounded-[12%/7%] bg-[#1A1030]" style={{ height: h, aspectRatio: "9/16", padding: `calc(${h} * .035)` }} aria-hidden><div className="flex h-full w-full flex-col items-center justify-end overflow-hidden rounded-[10%/6%] bg-[var(--felt)]" style={{ padding: "10%", gap: "7%" }}>
    {kind === "joystick" && <div className="flex w-full items-center justify-between"><span className="relative grid aspect-square w-[52%] place-items-center rounded-full bg-[#1A103033]"><span className="block h-[48%] w-[48%] rounded-full bg-[#3CA9FF]" style={{ animation: "demoStick 2s ease-in-out infinite" }} /></span><span className="block aspect-square w-[36%] rounded-full bg-[#EE3A24]" style={{ animation: "demoTap 1.4s infinite" }} /></div>}
    {(kind === "tap" || kind === "hold") && <span className="mb-[25%] block aspect-square w-[74%] rounded-full bg-[#EE3A24]" style={{ boxShadow: `0 calc(${h}*.04) 0 #8f2316`, animation: "demoTap 1.2s infinite" }} />}
    {kind === "choice" && <span className="mb-[10%] grid w-full grid-cols-2 gap-[8%]">{["#EE3A24", "#3CA9FF", "#FFC21A", "#7BD13B"].map((c, i) => <span key={c} className="block aspect-square rounded-[18%]" style={{ background: c, animation: "demoTap 1.6s infinite", animationDelay: `${i * 0.4}s` }} />)}</span>}
    {kind === "race" && <span className="grid w-full grid-cols-2 gap-[8%]">{["#3CA9FF", "#3CA9FF", "#EE3A24", "#FFC21A"].map((c, i) => <span key={i} className="grid aspect-[1.4] place-items-center rounded-[18%] font-black text-white" style={{ background: c, animation: "demoTap 1.6s infinite", animationDelay: `${i * 0.4}s`, fontSize: `calc(${h} * .07)` }}>{["◀", "▶", "▲", "»"][i]}</span>)}</span>}
    {kind === "draw" && <svg viewBox="0 0 100 130" className="w-full"><path d="M20 90 Q10 40 50 40 Q92 40 80 90 Q50 112 20 90 M36 66 v2 M64 66 v2 M36 84 Q50 96 64 84" fill="none" stroke="#7A4DFF" strokeWidth="7" strokeLinecap="round" pathLength="1" strokeDasharray="1"><animate attributeName="stroke-dashoffset" values="1;0;0" dur="2.4s" repeatCount="indefinite" /></path></svg>}
  </div></div>;
}
function Rules({ s, roster }: { s: RoomState; roster: PublicPlayer[] }) {
  const t = useT(), g = GAMES[s.game!], silent = s.event === "silent", who = roster.find((p) => p.id === s.luckyId)?.nick, quip = g.quips[(s.round + s.code.charCodeAt(1)) % g.quips.length];
  useEffect(() => { sfx(s.event ? "event" : "whoosh"); }, [s.event]);
  return <div className="absolute inset-0 flex items-center" style={{ gap: u(6), padding: `${u(4)} ${u(7)} ${u(s.event ? 12 : 4)}` }}>
    <div className="flex flex-col items-center" style={{ gap: u(1.6) }}><ControlsDemo kind={g.controls} h={u(s.event ? 27 : 34)} /></div>
    <div className="min-w-0 flex-1"><div className="title" style={{ fontSize: u(t(g.name).length > 11 ? 6.4 : 9), color: "var(--accent)", ...outline(0.9) }}>{t(g.name)}</div>{!silent && <><p className="font-bold leading-tight" style={{ fontSize: u(3.5), margin: `${u(2)} 0` }}>{t(g.how)}</p><ul className="m-0 list-none p-0 font-medium" style={{ fontSize: u(2.1) }}>{g.tips.map((x) => <li key={x.en} className="flex items-center" style={{ marginBottom: u(0.8), gap: u(1) }}><Horns size={u(2.6)} c="var(--accent)" />{t(x)}</li>)}</ul>
      {!s.event && <div className="flex items-end" style={{ gap: u(2), marginTop: u(1.6) }}><Mascot mood="wink" size={u(9)} /><div className="bubble font-bold" style={{ fontSize: u(2.2), padding: `${u(1.1)} ${u(2)}`, marginBottom: u(3) }}>{t(quip).replace(/[«»“”]/g, "")}</div></div>}</>}</div>
    {s.event && <div className="absolute" style={{ bottom: u(4), left: "50%", transform: "translateX(-50%)", whiteSpace: "nowrap" }}><EventBanner e={s.event} who={who} big /></div>}
  </div>;
}
function Play({ s, view }: { s: RoomState; view: V }) {
  const t = useT(), g = GAMES[s.game!], S = SCREENS[s.game!], now = useRoomTime(100), n = Math.ceil((s.phaseEnd - now) / 1000 - 0.4);
  useEffect(() => { if (s.phase === "countdown" && n > 0 && n <= 3) sfx("count"); }, [n, s.phase]);
  useEffect(() => { if (s.phase === "playing") sfx("go"); }, [s.phase]);
  const left = view?.until ? Math.ceil((view.until - now) / 1000) : 99;
  useEffect(() => { if (left > 0 && left <= 5 && s.phase === "playing") sfx("tick"); }, [left, s.phase]);
  if (s.phase === "countdown" || !view) return <div className="absolute inset-0 grid place-items-center"><span key={n} className="title a-pop" style={{ fontSize: u(n > 0 ? 38 : 20), color: "var(--accent)", ...outline(2) }}>{n > 0 ? Math.min(3, n) : t("КЕТТИК!", "GO!")}</span></div>;
  const from = view.from ?? s.phaseStart;
  return <><div className="absolute inset-0" style={{ transform: s.event === "mirror" ? "scaleX(-1)" : undefined }}><S.Host view={view as never} /></div>
    <div className="absolute z-10 flex items-center" style={{ left: u(4), top: u(3.6), gap: u(1.4) }}><span className="pill display" style={{ fontSize: u(2.4) }}>{t(g.name)}</span>{s.event && <EventBanner e={s.event} />}</div>
    {!!view.until && <div className="absolute z-10" style={{ right: u(4), top: u(3.4) }}><Timer from={from} until={view.until} size={u(8)} /></div>}</>;
}
function RoundResults({ board, s }: { board: BoardRow[]; s: RoomState }) {
  const t = useT(), top = [...board].filter((b) => b.round + b.bonus > 0).sort((a, b) => b.round + b.bonus - a.round - a.bonus).slice(0, 5); const mood: Mood = top.length ? "yell" : "shock";
  useEffect(() => { sfx(top.length ? "fanfare" : "sadhorn"); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="absolute inset-0 flex items-center justify-center" style={{ gap: u(5), padding: u(5) }}><Confetti k={top.length ? s.round : 0} amount={90} /><Mascot mood={mood} size={u(24)} />
    <div style={{ width: u(56) }}><div className="title" style={{ fontSize: u(4.4), whiteSpace: "nowrap", marginBottom: u(1.6), color: "var(--accent)", ...outline(0.7) }}>{top.length ? t("Раунддун мыктылары", "Best of the round") : t("Эч ким упай алган жок!", "Nobody scored!")}</div>
      {top.map((b, i) => <motion.div key={b.id} initial={{ x: 300, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.25 + (top.length - i) * 0.22, type: "spring", bounce: 0.35 }} className="panel flex items-center" style={{ background: i ? undefined : "#FFC21A", color: "#1A1030", padding: `${u(0.7)} ${u(2.4)}`, marginBottom: u(1.1), gap: u(1.8), fontSize: i ? u(2.8) : u(3.6), marginLeft: u(i * 1.4) }}><b className="display" style={{ fontSize: u(4), width: u(3) }}>{i + 1}</b><Avatar i={b.avatar} c={b.color} size={u(i ? 5 : 6.4)} feet={false} /><b className="flex-1 truncate">{b.nick}</b><span className="display" style={{ fontSize: u(4) }}>+<Count to={b.round + b.bonus} /></span></motion.div>)}</div>
  </div>;
}
export function Leaderboard({ board, s }: { board: BoardRow[]; s: RoomState }) {
  const t = useT(); const [sorted, setSorted] = useState(false);
  useEffect(() => { sfx("whoosh"); const i = setTimeout(() => { setSorted(true); sfx("level"); }, 1300); return () => clearTimeout(i); }, []);
  const top = board.slice(0, 10), rows = sorted ? top : [...top].sort((a, b) => (a.prevRank || 99) - (b.prevRank || 99)), max = Math.max(1, top[0]?.score ?? 1);
  const teams = s.settings.mode === "teams" ? TEAMS.slice(0, s.settings.teamCount).map((x, i) => { const m = board.filter((b) => b.team === i); return { ...x, i, score: m.length ? Math.round(m.reduce((q, b) => q + b.score, 0) / m.length) : 0 }; }).sort((a, b) => b.score - a.score) : null;
  const climber = [...board].filter((b) => b.prevRank).sort((a, b) => b.prevRank - b.rank - (a.prevRank - a.rank))[0];
  return <div className="absolute inset-0 flex" style={{ gap: u(4), padding: `${u(5)} ${u(6)}` }}>
    <div className="flex flex-1 flex-col"><div className="title" style={{ fontSize: u(4.6), marginBottom: u(1.2), color: "var(--accent)" }}>{t("Таблица", "Leaderboard")}</div>
      {rows.map((b) => { const d = b.prevRank ? b.prevRank - b.rank : 0; return <motion.div layout key={b.id} transition={{ type: "spring", stiffness: 260, damping: 28 }} className="relative flex items-center" style={{ height: u(3.6), marginBottom: u(0.4), gap: u(1.2), fontSize: u(2.1), color: "#1A1030" }}><motion.div className="absolute inset-y-0 left-0 rounded-[calc(var(--u)*1)]" style={{ background: b.rank === 1 ? "#FFC21A" : "#FFFAF2", minWidth: u(30) }} initial={{ width: "40%" }} animate={{ width: `${36 + (b.score / max) * 64}%` }} transition={{ duration: 0.9 }} /><b className="display relative text-right" style={{ width: u(4), fontSize: u(2.8) }}>{b.rank}</b><Avatar i={b.avatar} c={b.color} size={u(3.6)} feet={false} className="relative" /><b className="relative truncate" style={{ maxWidth: u(16) }}>{b.nick}</b>{sorted && d !== 0 && <b className="relative" style={{ color: d > 0 ? "#2E8B1F" : "#D93414", fontSize: u(1.8) }}>{d > 0 ? "▲" : "▼"}{Math.abs(d)}</b>}<b className="display relative" style={{ fontSize: u(2.8) }}><Count to={b.score} /></b></motion.div>; })}</div>
    <div className="flex flex-col items-center justify-center" style={{ width: u(28), gap: u(2.4) }}>{teams ? teams.map((x, i) => <div key={x.i} className="flex w-full items-center justify-between rounded-full" style={{ background: x.color, color: i === 0 && x.i === 0 ? "#fff" : "#1A1030", padding: `${u(1)} ${u(2.2)}`, scale: i ? undefined : "1.08" }}><b style={{ fontSize: u(2.2) }}>{t(x.name)}</b><b className="display" style={{ fontSize: u(3.6) }}><Count to={x.score} /></b></div>)
      : <><Mascot mood="wink" size={u(16)} />{climber && climber.prevRank - climber.rank > 0 ? <div className="text-center font-bold" style={{ fontSize: u(2.4) }}>{climber.nick}<span className="display block" style={{ fontSize: u(4.6), color: "#7BE3C8" }}>{t(`${climber.prevRank - climber.rank} орун жогору!`, `Up ${climber.prevRank - climber.rank} places!`)}</span></div> : <div className="text-center font-bold" style={{ fontSize: u(2.4) }}>{t("Баары али өзгөрөт", "It can all still change")}</div>}</>}</div>
  </div>;
}
function Joke({ i }: { i: number }) {
  const t = useT(); useEffect(() => { sfx("taunt"); }, []);
  return <div className="absolute inset-0 flex items-center justify-center" style={{ gap: u(4), padding: u(6) }}><motion.div initial={{ x: "-120%", rotate: -30 }} animate={{ x: 0, rotate: 0 }} transition={{ type: "spring", bounce: 0.5 }}><Mascot mood={(["evil", "wink", "shock", "happy"] as Mood[])[i % 4]} size={u(26)} /></motion.div><motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.35, type: "spring", bounce: 0.5 }} className="bubble display" style={{ fontSize: u(6.4), padding: `${u(3)} ${u(4)}`, maxWidth: u(56) }}>{t(JOKES[i % JOKES.length])}</motion.div></div>;
}
function Finale({ r, s }: { r: ShowResult; s: RoomState }) {
  const t = useT(), lang = useLang(), e = useRoomTime(80) - s.phaseStart, awards = r.awards.filter((a) => a.id !== "legend"); const beats = useMemo(() => finaleBeats(r.highlights.length, awards.length, r.players), [r]); // eslint-disable-line react-hooks/exhaustive-deps
  let acc = 0, b = beats[beats.length - 1], bi = beats.length - 1; for (let i = 0; i < beats.length; i++) { if (e < acc + beats[i].ms) { b = beats[i]; bi = i; break; } acc += beats[i].ms; }
  useEffect(() => { sfx(b.k === "drum" ? "drumroll" : b.k === "first" ? "fanfare" : b.k === "intro" ? "slam" : b.k === "moment" ? "whoosh" : "good"); if (b.k === "first") { sfx("applause"); setTimeout(() => music("finale"), 1900); } }, [bi]); // eslint-disable-line react-hooks/exhaustive-deps
  const place = (n: number, row?: BoardRow) => row && <div className="flex flex-col items-center"><Plate size={u(n === 1 ? 33 : 27)} a={n === 1 ? "#FFC21A" : "#FFFAF2"} b={n === 1 ? "#B80F3C" : "#5B2BD9"} spin><Avatar i={row.avatar} c={row.color} size={u(n === 1 ? 19 : 15)} className="a-hop" /></Plate><div className="display" style={{ fontSize: u(n === 1 ? 5 : 4), color: "var(--accent)" }}>{n === 1 ? t(AWARDS.legend) : t(`${n}-орун`, n === 2 ? "Second place" : "Third place")}</div><div className="display" style={{ fontSize: u(n === 1 ? 10 : 8) }}>{row.nick}</div><div className="display" style={{ fontSize: u(4.6) }}><Count to={row.score} ms={1600} /> {t("упай", "points")}</div></div>;
  const h = b.k === "moment" ? r.highlights[b.i] : null, a = b.k === "award" ? awards[b.i] : null;
  return <div className="absolute inset-0 grid place-items-center text-center"><Confetti k={b.k === "first" ? 1 : 0} amount={320} />
    <div key={bi} className="a-pop flex flex-col items-center" style={{ gap: u(1.6), maxWidth: u(86) }}>
      {b.k === "intro" && <><Mascot mood="yell" size={u(22)} /><div className="title" style={{ fontSize: u(11), color: "var(--accent)", ...outline(1) }}>{t("Чоң финал!", "The grand finale!")}</div></>}
      {h && <><div className="display" style={{ fontSize: u(4), color: "var(--accent)" }}>{t("Шоунун учурлары", "Moments of the show")}</div>{h.players.length ? <div className="flex" style={{ gap: u(3) }}>{h.players.map((p, i) => <Avatar key={i} i={p.avatar} c={p.color} size={u(18)} className="a-wob" />)}</div> : <Mascot mood="shock" size={u(18)} />}<div className="display" style={{ fontSize: u(6.6) }}>{fillHighlight(h, lang)}</div>{h.game && <div className="pill" style={{ fontSize: u(1.9), background: GAMES[h.game].bg, color: GAMES[h.game].fg }}>{t(GAMES[h.game].name)}</div>}</>}
      {a && <><div className="title" style={{ fontSize: u(6.4), color: "var(--accent)", ...outline(0.8) }}>{t(AWARDS[a.id])}</div><Plate size={u(25)} spin><Avatar i={a.avatar} c={a.color} size={u(14)} className="a-hop" /></Plate><div className="display" style={{ fontSize: u(9) }}>{a.nick}</div><div className="font-semibold" style={{ fontSize: u(2.8) }}>{t(a.value)}</div></>}
      {b.k === "drum" && <><div className="title a-shake" style={{ fontSize: u(11), animationIterationCount: "infinite", color: "var(--accent)", ...outline(1) }}>{t("Ким жеңди?", "Who won?")}</div><div className="flex" style={{ gap: u(1) }}>{r.top.map((_, i) => <Icon key={i} id="crown" size={u(8)} className="a-hop" style={{ animationDelay: `${i * 0.15}s` }} />)}</div></>}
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

