"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { sfx } from "../audio/engine";
import { playHunter } from "../audio/hunter";
import { useEvent, useRoomTime, useT } from "../lib/hooks";
import { Avatar, Icon } from "../ui/bits";
import { Mascot } from "../ui/Mascot";
import { Center, Code, COL, HostOptions, Mask, Progress, u, type V } from "./shared";
import { drawStrokes, INKS, type Stroke } from "./strokes";

/* ---------------------------------------------------------------- REFLEX */
export function SignalFace({ s, big }: { s: { c: string; i?: string; i2?: string; w?: string; n?: number }; big: string }) {
  return <div className="flex items-center justify-center" style={{ gap: `calc(${big} * .2)`, color: "#fff" }}>
    {s.i && <Icon id={s.i} size={big} />}{s.i2 && <Icon id={s.i2} size={big} />}
    {s.w && <span className="display uppercase" style={{ fontSize: `calc(${big} * .62)`, WebkitTextStroke: `calc(${big} * .07) #1A1030`, paintOrder: "stroke" }}>{s.w}</span>}
    {s.n !== undefined && <span className="display tab" style={{ fontSize: big, WebkitTextStroke: `calc(${big} * .08) #1A1030`, paintOrder: "stroke" }}>{s.n}</span>}
  </div>;
}
export function RuleBadge({ r, size }: { r: V; size: string }) {
  if (r.i) return <Icon id={r.i} size={size} />;
  if (r.c) return <span className="relative inline-block rounded-full" style={{ width: size, height: size, background: COL[r.c], border: `calc(${size} * .06) solid #1A1030` }}>{r.kind === "not" && <span className="absolute left-1/2 top-1/2 block rounded bg-[#1A1030]" style={{ width: `calc(${size} * 1.05)`, height: `calc(${size} * .12)`, transform: "translate(-50%,-50%) rotate(-45deg)" }} />}</span>;
  return null;
}
export function ReflexHost({ view: v }: { view: V }) {
  const t = useT(); const bg = v.s ? COL[v.s.c] : v.stage === "wait" ? "#1A1030" : undefined;
  return <div className="absolute inset-0" style={{ background: bg }}>
    <Center>
      {v.stage === "rule" && <div key={v.wave} className="a-pop flex flex-col items-center" style={{ gap: u(3) }}><RuleBadge r={v.rule} size={u(16)} /><div className="display" style={{ fontSize: u(8), maxWidth: u(80) }}>{v.rule.text}</div></div>}
      {v.stage === "wait" && <div className="display a-blink text-white" style={{ fontSize: u(9) }}>{t("Күт…", "Wait…")}</div>}
      {v.s && <div key={v.sig} className="a-pop"><SignalFace s={v.s} big={u(26)} /></div>}
      {v.stage === "reveal" && <div className="a-pop"><div className="display" style={{ fontSize: u(7) }}>{v.best ? <>{v.best.nick}<br /><span className="tab text-[var(--accent)]" style={{ fontSize: u(15) }}>{v.best.ms} {t("мс", "ms")}</span></> : t("Эч ким үлгүргөн жок!", "Nobody made it!")}</div><p className="font-semibold" style={{ fontSize: u(2.6) }}>{t(`Туура: ${v.hits} · Эрте баскан: ${v.fails}`, `Hits: ${v.hits} · Too early: ${v.fails}`)}</p></div>}
    </Center>
    <div className="pill absolute left-1/2 -translate-x-1/2" style={{ bottom: u(4), fontSize: u(1.8) }}>{t(`Толкун ${v.wave}/${v.waves}`, `Wave ${v.wave}/${v.waves}`)}{(v.stage === "signal" || v.stage === "wait") && <> · {v.rule.text}</>}</div>
  </div>;
}
/* ---------------------------------------------------------------- MEMORY */
export function MemoryRow({ v, size }: { v: V; size: string }) {
  const now = useRoomTime(80), items = v.items as { i: string; f: boolean }[]; const t0 = (now - v.from - 500) / 1000;
  if (v.mode === "flash") { const k = Math.floor(t0 / Math.max(0.5, ((v.until - v.from) / 1000 - 1) / items.length)), x = items[k]; return <div className="grid place-items-center" style={{ height: `calc(${size} * 2)` }}>{x && <Icon key={k} id={x.i} size={`calc(${size} * 1.9)`} className="a-pop" />}</div>; }
  if (v.mode === "wheel") return <div className="relative" style={{ width: `calc(${size} * 4.4)`, height: `calc(${size} * 4.4)`, transform: `rotate(${t0 * 34}deg)` }}>{items.map((x, k) => { const a = (k / items.length) * 6.283 - 1.57; return <span key={k} className="absolute" style={{ left: `calc(50% + ${Math.cos(a)} * ${size} * 1.65 - ${size} / 2)`, top: `calc(50% + ${Math.sin(a)} * ${size} * 1.65 - ${size} / 2)` }}><Icon id={x.i} size={size} /><b className="absolute grid place-items-center rounded-full bg-[#1A1030] text-white" style={{ right: "-12%", top: "-12%", width: "42%", height: "42%", fontSize: `calc(${size} * .27)` }}>{k + 1}</b></span>; })}</div>;
  return <div className="flex flex-wrap justify-center" style={{ gap: `calc(${size} * .22)` }}>{items.map((x, k) => <span key={k} className="a-pop relative" style={{ animationDelay: `${k * 0.09}s` }}><Icon id={x.i} size={size} style={x.f ? { opacity: 0.45 } : undefined} />{x.f && <svg viewBox="0 0 48 48" className="absolute inset-0"><path d="M6 6L42 42M42 6L6 42" stroke="#EE3A24" strokeWidth="7" strokeLinecap="round" /></svg>}</span>)}</div>;
}
export const modeText = (m: string, t: (a: string, b: string) => string) => ({ row: t("Катарды эсте!", "Remember the row!"), fakes: t("Чийилгендерин эсептебе!", "Ignore the crossed-out ones!"), flash: t("Бирден жарк этет. Көзүңдү ирмебе!", "One at a time. Don't blink!"), wheel: t("Айланып жатса да, 1ден баштап эсте!", "It spins! Start from number 1!"), reverse: t("Азыр эсте, анан АРТЫНАН АЛДЫГА бас!", "Remember it, then tap it BACKWARDS!") })[m];
export function MemoryHost({ view: v }: { view: V }) {
  const t = useT();
  return <Center style={{ gap: u(2.6) }}>
    <div className="pill" style={{ fontSize: u(2) }}>{t(`Деңгээл ${v.level}/${v.levels}`, `Level ${v.level}/${v.levels}`)}</div>
    <div className="display" style={{ fontSize: u(6) }}>{modeText(v.mode, t)}</div>
    {v.items && <MemoryRow v={v} size={u(v.mode === "wheel" ? 6.4 : 10)} />}
    {v.stage === "input" && <><Mascot mood="evil" size={u(12)} /><div className="display" style={{ fontSize: u(5) }}>{t("Телефонуңда бас!", "Tap it on your phone!")}</div><Progress a={v.done} b={v.n} label={t("бүттү", "done")} /></>}
    {v.seq && <div className="flex" style={{ gap: u(2) }}>{(v.seq as string[]).map((i, k) => <Icon key={k} id={i} size={u(10)} className="a-pop" style={{ animationDelay: `${k * 0.12}s` }} />)}</div>}
  </Center>;
}
/* ------------------------------------------------------------- DON'T PRESS */
export function BigButton({ down, color = "#EE3A24", size }: { down?: boolean; color?: string; size: string }) {
  return <svg viewBox="0 0 200 170" style={{ width: size }} aria-hidden><ellipse cx="100" cy="126" rx="96" ry="42" fill="#1A1030" /><ellipse cx="100" cy="118" rx="90" ry="38" fill="#FFFAF2" stroke="#1A1030" strokeWidth="6" /><g style={{ transform: down ? "translateY(22px)" : undefined, transition: "transform .08s" }}><path d="M34 66 V108 C34 142 166 142 166 108 V66Z" fill={color} stroke="#1A1030" strokeWidth="6" style={{ filter: "brightness(.72)" }} /><ellipse cx="100" cy="64" rx="66" ry="34" fill={color} stroke="#1A1030" strokeWidth="6" /><ellipse cx="82" cy="52" rx="24" ry="8" fill="#fff" opacity=".45" /></g></svg>;
}
export function DontPressHost({ view: v }: { view: V }) {
  const t = useT(), now = useRoomTime(50), el = (now - v.from) / 1000, live = v.stage === "live";
  const hide = v.kind === "at" ? el > 2 : v.kind === "last" ? v.until - now < 3000 : false;
  const bg = live && v.kind === "blue" ? COL[v.col] : undefined;
  return <div className="absolute inset-0" style={{ background: bg }}><Center style={{ gap: u(2) }}>
    <div className="display" style={{ fontSize: v.stage === "rule" ? u(7.4) : u(4.2), maxWidth: u(86) }}>{v.text}</div>
    {v.code && <Code size={u(2)}>{v.code}</Code>}{v.q && <div className="ticket font-bold" style={{ fontSize: u(3.6), padding: `${u(2)} ${u(5)}`, maxWidth: u(84) }}>{v.q}</div>}
    {live && v.kind === "at" && <div className="display tab" style={{ fontSize: u(14) }}>{hide ? "??.?" : el.toFixed(1)}</div>}
    {live && v.kind === "last" && <div className="display tab" style={{ fontSize: u(14) }}>{hide ? "?" : ((v.until - now) / 1000).toFixed(1)}</div>}
    {live && v.kind === "count" && <div className="display tab" style={{ fontSize: u(16) }}>{v.x}×</div>}
    {live && v.kind === "balloon" && <div style={{ width: u(12 + Math.min(20, el * 2.2)), transition: "width .1s" }} className="a-wob"><svg viewBox="0 0 100 130"><path d="M50 98 q8 12 0 30" stroke="#1A1030" strokeWidth="3" fill="none" /><ellipse cx="50" cy="50" rx="44" ry="48" fill="#FF7FC1" stroke="#1A1030" strokeWidth="4" /><path d="M42 98h16l-8-8z" fill="#FF7FC1" stroke="#1A1030" strokeWidth="4" /><ellipse cx="34" cy="32" rx="9" ry="14" fill="#fff" opacity=".6" /></svg></div>}
    {(v.stage === "rule" || (live && ["never", "blue", "minority", "after", "truth"].includes(v.kind))) && <div className="relative"><BigButton size={u(v.q ? 18 : 27)} />{v.taunt && <div key={v.taunt} className="a-pop panel absolute left-[95%] top-[-10%] whitespace-nowrap font-bold" style={{ fontSize: u(2.4), padding: `${u(1.2)} ${u(2)}` }}>{v.taunt}</div>}</div>}
    {live && v.first && <div className="font-bold" style={{ fontSize: u(3) }}>{t(`${v.first} чыдабай койду. Эми бас!`, `${v.first} cracked first. Now press!`)}</div>}
    {v.stage === "reveal" && <div className="a-pop flex items-center" style={{ gap: u(3) }}><Mascot mood={v.ok > v.total / 2 ? "yell" : v.ok ? "wink" : "shock"} size={u(18)} /><div className="text-left">{v.truth !== undefined && <div className="display" style={{ fontSize: u(6) }}>{v.truth ? t("Бул ЧЫНДЫК эле", "It was TRUE") : t("Бул КАЛП эле", "It was FALSE")}</div>}{v.kind === "balloon" && <div className="display" style={{ fontSize: u(5) }}>{t(`${(v.pop / 1000).toFixed(1)} секундда жарылды`, `It popped at ${(v.pop / 1000).toFixed(1)}s`)}</div>}<div className="display" style={{ fontSize: u(9) }}><span className="tab text-[var(--accent)]">{v.ok}</span> {t("адам кутулду", v.ok === 1 ? "player survived" : "players survived")}</div></div></div>}
    {live && v.pressed !== null && <Progress a={v.kind === "balloon" ? v.holding : v.pressed} b={v.total} label={v.kind === "balloon" ? t("кармап турат", "holding") : t("басты", "pressed")} />}
  </Center></div>;
}
/* ----------------------------------------------------------------- SOUND */
export function SoundHost({ view: v }: { view: V }) {
  const t = useT();
  useEffect(() => { if (v.stage !== "play") return; playHunter(v.play, v.mode, v.rate); const i = setTimeout(() => playHunter(v.play, v.mode, v.rate), v.play.length > 1 ? 5600 : 4200); return () => clearTimeout(i); }, [v.key, v.stage]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Center style={{ gap: u(3) }}>
    <div className="display" style={{ fontSize: u(5), maxWidth: u(76) }}>{v.twist}</div>
    <div className="flex items-center" style={{ height: u(15), gap: u(1) }} aria-hidden>{Array.from({ length: 23 }, (_, i) => <i key={i} className="block rounded-full bg-[var(--ink)]" style={{ width: u(1), height: v.stage === "play" ? u(3 + ((i * 7) % 11)) : u(1), animation: v.stage === "play" ? `hop ${0.35 + (i % 5) * 0.09}s ease-in-out ${i * 0.03}s infinite` : undefined, transition: "height .3s" }} />)}</div>
    <HostOptions opts={v.opts} ans={v.ans} counts={v.counts} /><Progress a={v.done} b={v.total} label={t("жооп", "answers")} />
  </Center>;
}
/* ------------------------------------------------------------------ QUIZ */
export function QuizHost({ view: v }: { view: V }) {
  const t = useT(), now = useRoomTime(120), k = Math.min(1, (now - v.from) / Math.max(1, v.until - v.from)), rev = v.stage === "reveal";
  return <Center style={{ gap: u(2.4) }}>
    <div className={`display ${v.kind === "wrong" ? "a-wob" : ""}`} style={{ fontSize: u(4), background: v.kind === "wrong" ? "#EE3A24" : "#1A1030", color: "#fff", borderRadius: 999, padding: `${u(0.9)} ${u(3)} ${u(1.1)}` }}>{v.twist}</div>
    {v.q && <div className="display" style={{ fontSize: u(v.code || v.icon ? 4.6 : v.q.length > 60 ? 4.8 : 6.4), maxWidth: u(86) }}>{v.q}</div>}
    {v.code && <Code size={u(2.1)}>{v.code}</Code>}
    {v.icon && <div className="grid shrink-0 place-items-center overflow-hidden rounded-3xl bg-[var(--cream)]" style={{ width: u(15), height: u(15) }}><Icon id={v.icon} size={rev ? "78%" : `${(3.4 - k * 2.4) * 78}%`} style={{ filter: rev ? undefined : `blur(calc(var(--u) * ${(1 - k) * 1.6})) saturate(${k})`, transform: rev ? undefined : `rotate(${(1 - k) * 160}deg)`, transition: "all .15s linear" }} /></div>}
    {v.opts && <HostOptions opts={v.opts} ans={v.ans} counts={v.counts} wrongMode={v.kind === "wrong"} />}
    {v.kind === "number" && (rev ? <div className="a-pop"><div className="display tab" style={{ fontSize: u(15) }}>{v.ans} <span style={{ fontSize: u(5) }}>{v.unit}</span></div>{v.best.length > 0 && <div className="font-bold" style={{ fontSize: u(2.8) }}>{t("Эң жакын", "Closest")}: {v.best.map((b: V) => `${b.nick} (${b.v})`).join(", ")}</div>}</div> : <Mascot mood="wink" size={u(20)} />)}
    {v.grid && <div className="grid rounded-3xl bg-[var(--cream)]" style={{ gridTemplateColumns: "repeat(7, auto)", gap: u(0.6), padding: u(1.2) }}>{(v.grid as string[]).map((i, n) => <span key={n} style={{ borderRadius: 14, background: rev && n === v.ans ? "#7BD13B" : undefined, opacity: rev && n !== v.ans ? 0.25 : 1, transform: rev && n === v.ans ? "scale(1.25)" : undefined, transition: "all .3s" }}><Icon id={i} size={u(4.7)} /></span>)}</div>}
    {v.why && <div className="font-semibold" style={{ fontSize: u(2.6) }}>{v.why}</div>}
    <Progress a={v.done} b={v.total} label={t("жооп", "answers")} />
  </Center>;
}
/* ------------------------------------------------------------------ DRAW */
export function Canvas({ strokes, replay, className = "", label }: { strokes: Stroke[]; replay?: number; className?: string; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!; let id = 0; const s = c.clientWidth || 300; c.width = c.height = Math.round(s * Math.min(2, devicePixelRatio || 1)); const g = c.getContext("2d")!;
    if (!replay) { drawStrokes(g, strokes, c.width); return; }
    const total = strokes.reduce((n, x) => n + x.p.length / 2, 0), t0 = performance.now();
    const f = (t: number) => { const k = Math.min(1, (t - t0) / replay); drawStrokes(g, strokes, c.width, Math.floor(total * k)); if (k < 1) id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id);
  }, [strokes, replay]);
  return <canvas ref={ref} role="img" aria-label={label ?? ""} className={`aspect-square bg-white ${className}`} />;
}
export function DrawHost({ view: v }: { view: V }) {
  const t = useT(), live = useRef<Stroke[]>(v.strokes), box = useRef<HTMLCanvasElement>(null); const [feed, setFeed] = useState<V[]>(v.feed), [solved, setSolved] = useState<number>(v.solved);
  const paint = () => { const c = box.current; if (!c) return; const s = Math.round(c.clientWidth * Math.min(2, devicePixelRatio || 1)); if (c.width !== s) c.width = c.height = s; drawStrokes(c.getContext("2d")!, live.current, s); };
  useEffect(() => { live.current = (v.strokes as Stroke[]).map((s) => ({ ...s, p: [...s.p] })); setFeed(v.feed); setSolved(v.solved); requestAnimationFrame(paint); }, [v]); // eslint-disable-line react-hooks/exhaustive-deps
  useEvent("st", (d: never) => {
    const m = d as V; if (m.feed) { setFeed((x) => [...x, m.feed].slice(-40)); setSolved(m.solved); return; }
    if (m.o === "s") live.current.push({ c: m.c, w: m.w, p: m.p }); else if (m.o === "p") live.current[live.current.length - 1]?.p.push(...m.p); else if (m.o === "u") live.current.pop(); else if (m.o === "c") live.current = [];
    paint();
  });
  if (v.stage === "vote") return <Center style={{ gap: u(2) }}><div className="display" style={{ fontSize: u(5) }}>{t("Кайсы сүрөт күлкүлүү? Кайсы көркөм?", "Which is funniest? Which is best?")}</div><div className="flex" style={{ gap: u(3) }}>{v.gallery.map((g: V, i: number) => <figure key={i} className="a-pop panel m-0" style={{ padding: u(1.2), width: u(v.gallery.length > 2 ? 24 : 28), rotate: `${i % 2 ? 2 : -2}deg` }}><Canvas strokes={g.s} replay={2500} className="w-full rounded-xl" label={g.w} /><figcaption className="display" style={{ fontSize: u(3), paddingTop: u(1) }}>{i + 1}. {g.w} · {g.nick}</figcaption></figure>)}</div><Progress a={v.voted} b={v.total} label={t("добуш", "votes")} /></Center>;
  if (v.stage === "pick") return <Center style={{ gap: u(2) }}><Avatar i={v.drawer.avatar} c={v.drawer.color} size={u(24)} className="a-hop" /><div className="display" style={{ fontSize: u(8) }}>{v.drawer.nick}</div><div className="font-semibold" style={{ fontSize: u(3) }}>{t("сөз тандап жатат…", "is choosing a word…")}</div></Center>;
  return <div className="absolute inset-0 flex items-center justify-center" style={{ gap: u(3), padding: `${u(9)} ${u(5)} ${u(4)}` }}>
    <div className="relative" style={{ height: "100%", aspectRatio: "1" }}>{v.stage === "reveal" ? <Canvas strokes={v.strokes} replay={3200} className="h-full w-full rounded-3xl" label={v.word} /> : <canvas ref={box} className="h-full w-full rounded-3xl bg-white" />}
      <div className="pill absolute" style={{ left: u(1.5), bottom: u(1.5), fontSize: u(1.8) }}><Avatar i={v.drawer.avatar} c={v.drawer.color} size={u(3)} feet={false} />{v.drawer.nick}</div></div>
    <div className="flex h-full flex-col" style={{ width: u(36), gap: u(1.6) }}>
      {v.stage === "reveal" ? <div className="a-pop display" style={{ fontSize: u(8) }}>{v.word}</div> : <div className="self-start"><Mask w={v.mask} size={u(5)} /></div>}
      <div className="font-bold" style={{ fontSize: u(2.4) }}>{t(`${solved} адам тапты`, `${solved} guessed it`)}</div>
      <div className="flex min-h-0 flex-1 flex-col justify-end overflow-hidden" style={{ gap: u(0.8) }}><AnimatePresence initial={false}>{feed.slice(-9).map((f, i) => <motion.div key={feed.length - Math.min(9, feed.length) + i} initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="self-start rounded-2xl font-semibold" style={{ fontSize: u(2.1), padding: `${u(0.6)} ${u(1.4)}`, background: f.k === "ok" ? "#7BD13B" : f.k === "close" ? "#FFC21A" : "#FFFAF2", color: "#1A1030" }}>{f.n ?? t("Белгисиз", "Someone")}{f.k === "ok" ? t(" тапты!", " got it!") : `: ${f.t}`}</motion.div>)}</AnimatePresence></div>
    </div>
  </div>;
}
/* --------------------------------------------------------------- WHO AM I */
export function WhoHost({ view: v }: { view: V }) {
  const t = useT(); const [feed, setFeed] = useState<V[]>(v.feed ?? []);
  useEffect(() => { if (v.feed) setFeed(v.feed); }, [v.feed]);
  useEvent("st", (d: never) => { const m = d as V; if (m.feed) { setFeed((x) => [...x, m.feed].slice(-14)); sfx("tick"); } });
  const yn = (y: boolean) => (y ? t("Ооба", "Yes") : t("Жок", "No"));
  if (v.stage === "solo") return <div className="absolute inset-0 flex items-stretch" style={{ gap: u(3), padding: `${u(11)} ${u(5)} ${u(5)}` }}>
    <div className="flex min-w-0 flex-1 flex-col" style={{ gap: u(1.4) }}><div className="display" style={{ fontSize: u(3.8), whiteSpace: "nowrap" }}>{t("Сен ушулардын бирисиң. Кимсиң?", "You are one of these. Which one?")}</div><div className="grid min-h-0 flex-1 auto-rows-fr grid-cols-3" style={{ gap: u(1) }}>{v.cands.map((c: string, i: number) => <div key={c} className="ticket a-pop grid place-items-center text-center font-bold leading-tight" style={{ fontSize: u(2.2), animationDelay: `${i * 0.05}s`, padding: `${u(0.4)} ${u(1)}` }}>{c}</div>)}</div></div>
    <div className="flex flex-col justify-end overflow-hidden" style={{ width: u(32), gap: u(0.8) }}>{feed.slice(-9).map((f, i) => <div key={i} className="a-rise rounded-2xl bg-[var(--cream)] font-semibold text-[var(--ink)]" style={{ fontSize: u(1.9), padding: `${u(0.6)} ${u(1.3)}` }}>{f.n}: {f.q} <b style={{ color: f.yes ? "#2E8B1F" : "#D93414" }}>{yn(f.yes)}</b></div>)}<div className="pill self-start" style={{ fontSize: u(1.9) }}><span className="tab">{v.solved}/{v.total}</span> {t("өзүн тапты", "found out")}</div></div>
  </div>;
  return <Center style={{ gap: u(2) }}>
    <div className="flex items-center" style={{ gap: u(3) }}><Avatar i={v.seat.avatar} c={v.seat.color} size={u(18)} className={v.win ? "a-hop" : "a-bob"} /><div className="text-left"><div className="display" style={{ fontSize: u(3.4), color: "var(--accent)" }}>{t("Ысык отургуч", "Hot seat")}</div><div className="display" style={{ fontSize: u(8) }}>{v.seat.nick}</div></div></div>
    {v.stage === "seat" && <div className="font-semibold" style={{ fontSize: u(3), maxWidth: u(70) }}>{t("Калгандар: жашыруун сөз телефонуңарда. Кыйкырбагыла!", "Everyone else: the secret is on your phone. Don't shout it!")}</div>}
    {v.stage === "ask" && <div className="display a-blink" style={{ fontSize: u(5) }}>{t("Суроо тандап жатат…", "Choosing a question…")}</div>}
    {(v.stage === "vote" || v.stage === "answer") && <div className="ticket a-pop display" style={{ fontSize: u(7), padding: `${u(2)} ${u(6)}` }}>{v.q}</div>}
    {v.stage === "vote" && <div className="pill" style={{ fontSize: u(2.2) }}><span className="tab">{v.votes}</span> {t("жооп келди", "votes in")}</div>}
    {v.stage !== "vote" && v.log.length > 0 && v.stage !== "end" && <div className="flex flex-wrap justify-center" style={{ gap: u(1), maxWidth: u(84) }}>{v.log.map((l: V, i: number) => <span key={i} className="pill" style={{ fontSize: u(2), background: l.yes >= l.no ? "#7BD13B" : "#EE3A24", color: l.yes >= l.no ? "#1A1030" : "#fff" }}>{l.q} {yn(l.yes >= l.no)} ({l.yes}:{l.no})</span>)}</div>}
    {v.stage === "end" && <div className="a-pop"><div className="display" style={{ fontSize: u(4) }}>{v.win ? t("Тапты! Ал чындап эле", "Got it! They really were") : t("Таба албады. Ал", "No luck. They were")}</div><div className="display" style={{ fontSize: u(12), color: "var(--accent)" }}>{v.reveal}</div></div>}
  </Center>;
}
export { INKS };
