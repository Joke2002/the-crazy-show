"use client";
import { useEffect, useRef, useState } from "react";
import { PLAYER_COLORS, TEAMS } from "@/shared/games";
import { useEvent, useT } from "../lib/hooks";
import { avatarImg, Frames, H, iconImg, INK, label, ping, rr, shadow, sprite, Stage2D, W, type Fx, type Order } from "../stage/arena";
import { Mascot } from "../ui/Mascot";
import { Center, HostOptions, Progress, u, type V } from "./shared";
type G = CanvasRenderingContext2D;
const Chip = ({ children }: { children: React.ReactNode }) => <div className="pill absolute left-1/2 top-[calc(var(--u)*3.7)] z-10 -translate-x-1/2" style={{ fontSize: "calc(var(--u)*1.9)" }}>{children}</div>;
/** Zig-zag felt edging used on arena borders. */
function edging(g: G, x: number, y: number, w: number, s: number, a: string, b: string) { for (let i = 0; i * s < w; i++) { g.fillStyle = i % 2 ? a : b; g.beginPath(); g.moveTo(x + i * s, y); g.lineTo(x + (i + 1) * s, y); g.lineTo(x + (i + 0.5) * s, y + s * 0.8); g.fill(); } }

/* ---------------------------------------------------------------- FREEZE */
export function FreezeHost({ view: v }: { view: V }) {
  const t = useT(), fr = useRef(new Frames<{ p: number[] }>()), vr = useRef(v), t0 = useRef(performance.now()), pos = useRef(new Map<string, [number, number]>()), red = useRef(0); vr.current = v;
  useEvent("f", (f: never) => fr.current.push(f));
  const draw = (g: G, now: number, dt: number, fx: Fx) => {
    const V = vr.current, f = fr.current, look = V.st === "look"; red.current += ((look ? 1 : 0) - red.current) * Math.min(1, dt * 9);
    g.fillStyle = "#5DB0DC"; g.fillRect(-900, -900, W + 1800, H + 1800); for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? "#8BD3F3" : "#79C7EC"; g.fillRect(-900, i * 100, W + 1800, 100); }
    g.fillStyle = "#1D6FB8"; g.fillRect(96, 0, 12, H); edging(g, 0, -4, W, 40, "#1D6FB8", "#FFFAF2"); g.save(); g.translate(0, H + 4); g.scale(1, -1); edging(g, 0, 0, W, 40, "#1D6FB8", "#FFFAF2"); g.restore();
    for (let i = 0; i < 18; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? "#fff" : INK; g.fillRect(1290 + j * 25, i * 50, 25, 50); }
    if (red.current > 0.02) { g.fillStyle = `rgba(214,20,63,${0.42 * red.current})`; g.fillRect(-900, -900, W + 1800, H + 1800); g.fillStyle = `rgba(255,240,170,${0.3 * red.current})`; for (const y of [330, 390]) { g.beginPath(); g.moveTo(1440, y); g.lineTo(-100, y - 420 + Math.sin(now / 160) * 60); g.lineTo(-100, y + 420 + Math.sin(now / 160) * 60); g.fill(); } }
    if (!f.b) return; const k = f.k(now), n = V.order.length, intro = now - t0.current < 3600, size = n > 32 ? 62 : 78;
    const list = V.order.map((o: Order, i: number) => ({ o, i, x: 70 + f.at(i * 2, k) * 1.25, y: 225 + ((i * 0.618034) % 1) * 625, st: f.b!.p[i * 2 + 1] })).sort((a: { y: number }, b: { y: number }) => a.y - b.y);
    for (const p of list) {
      pos.current.set(p.o.id, [p.x, p.y]); const run = p.st === 3; shadow(g, p.x, p.y + 3, 22);
      sprite(g, avatarImg(p.o.avatar, p.o.color), p.x, p.y + 5 - (run ? Math.abs(Math.sin(now / 75 + p.i)) * 14 : p.st === 2 ? Math.abs(Math.sin(now / 150 + p.i)) * 24 : 0), size, p.st === 1 ? Math.PI / 2 : run ? 0.16 + Math.sin(now / 75 + p.i) * 0.12 : 0, 1, 1, p.st === 1 ? 0.7 : 1);
      ping(g, fx, p.o.id, p.x, p.y, now); label(g, p.o.nick, p.x, p.y + 23, intro ? 22 : 15);
    }
    fx.step(g, dt);
  };
  const look = v.st === "look", turn = v.st === "turn";
  return <><Stage2D draw={draw} onCue={(c, fx) => { const p = c.id && pos.current.get(c.id); if (c.name === "caught" && p) { fx.burst(p[0], p[1] - 30, ["#fff", "#FFC21A", "#C4123F"], 18, 300); fx.shake = Math.max(fx.shake, 0.3); } if (c.name === "finish" && p) fx.burst(p[0], p[1], ["#FFC21A", "#7BE3C8", "#FF5BA8"], 24, 380); if (c.name === "stare") fx.shake = 0.7; }} />
    <div className="absolute" style={{ right: u(3), top: u(19), width: u(16), transform: v.st === "go" ? "scaleX(-1) rotate(-4deg)" : turn ? "scaleX(.35)" : "scale(1.35)", transition: "transform .22s", transformOrigin: "50% 60%" }}><Mascot mood={look ? "evil" : v.st === "go" ? "sleep" : "wink"} size="100%" bounce={!look} /></div>
    <div key={v.st} className="title a-pop absolute left-1/2 -translate-x-1/2" style={{ top: u(7.4), fontSize: u(look ? 9 : 6), color: look ? "#fff" : "#FFC21A", WebkitTextStroke: `calc(var(--u)*1) ${look ? "#C4123F" : "#1A1030"}`, whiteSpace: "nowrap" }}>{look ? t("КЫЙМЫЛДАБА!", "FREEZE!") : turn ? "…" : t("Чурка!", "Run!")}</div>
    <Chip><span className="tab">{v.done}</span> {t("марага жетти", "finished")}</Chip></>;
}
/* ----------------------------------------------------------------- PAINT */
export function PaintHost({ view: v }: { view: V }) {
  const t = useT(), fr = useRef(new Frames<{ p: number[]; i: number[] }>()), vr = useRef(v), grid = useRef<number[]>(v.grid), can = useRef<HTMLCanvasElement | null>(null), t0 = useRef(performance.now()), pos = useRef(new Map<string, [number, number]>()), [share, setShare] = useState<number[]>([]); vr.current = v;
  const blob = (g: G, i: number, sq: number) => { const c = i % 32, r = Math.floor(i / 32), j = (i * 37) % 11; g.fillStyle = TEAMS[sq].color; g.beginPath(); g.arc(c * 50 + 25 + (j % 5) - 2, r * 50 + 25 + (j % 4) - 2, 33 + (j % 4), 0, 7); g.fill(); };
  useEffect(() => { const c = document.createElement("canvas"); c.width = 1600; c.height = 850; can.current = c; const g = c.getContext("2d")!; grid.current = [...v.grid]; grid.current.forEach((s, i) => { if (s >= 0) blob(g, i, s); }); }, [v.grid]);
  useEvent("st", (m: never) => { const d = (m as { d?: number[] }).d, g = can.current?.getContext("2d"); if (!d || !g) return; for (let i = 0; i < d.length; i += 2) { grid.current[d[i]] = d[i + 1]; blob(g, d[i], d[i + 1]); } });
  useEvent("f", (f: never) => fr.current.push(f));
  useEffect(() => { const i = setInterval(() => { const c = Array(v.squads).fill(0) as number[]; for (const g of grid.current) if (g >= 0) c[g]++; setShare(c); }, 300); return () => clearInterval(i); }, [v.squads]);
  const draw = (g: G, now: number, dt: number, fx: Fx) => {
    const V = vr.current, f = fr.current; g.fillStyle = "#5B2BD9"; g.fillRect(-900, -900, W + 1800, H + 1800); g.fillStyle = INK; rr(g, -10, 30, W + 20, 870, 26); g.fill(); g.save(); rr(g, 0, 40, W, 850, 18); g.clip(); g.fillStyle = "#FFFAF2"; g.fillRect(0, 40, W, 850);
    g.fillStyle = "#EFE4FF"; for (let r = 0; r < 17; r++) for (let c = r % 2; c < 32; c += 2) g.fillRect(c * 50, 40 + r * 50, 50, 50); if (can.current) g.drawImage(can.current, 0, 40); g.restore();
    if (!f.b) return; const k = f.k(now), size = V.order.length > 32 ? 58 : 70, intro = now - t0.current < 3600;
    for (let i = 0; i < f.b.i.length; i += 2) { const x = f.b.i[i], y = f.b.i[i + 1] + 40 - Math.abs(Math.sin(now / 300 + i)) * 14; shadow(g, x, f.b.i[i + 1] + 62, 26); const im = iconImg("bomb"); if (im.complete && im.naturalWidth) g.drawImage(im, x - 32, y - 34, 64, 64); }
    const list = V.order.map((o: Order & { sq: number }, i: number) => ({ o, i, x: f.at(i * 2, k), y: f.at(i * 2 + 1, k) + 40, vx: f.b!.p[i * 2] - f.a!.p[i * 2] })).sort((a: { y: number }, b: { y: number }) => a.y - b.y);
    for (const p of list) { pos.current.set(p.o.id, [p.x, p.y]); g.fillStyle = TEAMS[p.o.sq].color; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.ellipse(p.x, p.y + 6, 30, 14, 0, 0, 7); g.fill(); g.stroke(); sprite(g, avatarImg(p.o.avatar, p.o.color), p.x, p.y + 8, size, Math.sin(now / 70 + p.i) * Math.min(0.2, Math.abs(p.vx) * 0.03)); ping(g, fx, p.o.id, p.x, p.y, now); label(g, p.o.nick, p.x, p.y + 32, intro ? 22 : 15); }
    fx.step(g, dt);
  };
  const total = Math.max(1, share.reduce((a, b) => a + b, 0));
  return <><Stage2D draw={draw} onCue={(c, fx) => { if (c.name === "splat" && c.x) { const col = TEAMS[+(c.k ?? 0)].color; fx.burst(c.x, c.y! + 40, [col, col, "#fff"], (c as V).big ? 46 : 20, (c as V).big ? 560 : 330); if ((c as V).big) fx.shake = 0.5; } }} />
    <div className="absolute left-1/2 flex -translate-x-1/2 overflow-hidden rounded-full" style={{ top: u(3.5), width: u(46), height: u(3.4), border: "calc(var(--u)*.4) solid #1A1030", background: "#1A1030" }} aria-label={t("Аймактар", "Territory")}>{share.map((s, i) => <span key={i} className="display grid place-items-center overflow-hidden" style={{ width: `${(s / total) * 100}%`, background: TEAMS[i].color, color: "#1A1030", fontSize: u(2), transition: "width .3s" }}>{s / total > 0.1 ? `${Math.round((s / total) * 100)}%` : ""}</span>)}</div></>;
}
/* ------------------------------------------------------------------- TUG */
export const SIDES = [{ n: { ky: "Бүркүттөр", en: "Eagles" }, c: "#53B4FF" }, { n: { ky: "Илбирстер", en: "Snow leopards" }, c: "#FFC21A" }];
export function TugHost({ view: v }: { view: V }) {
  const t = useT(), fr = useRef(new Frames<{ p: number[]; a: number[]; t: number }>()), vr = useRef(v), tint = useRef(0), sh = useRef(0); vr.current = v; useEvent("f", (f: never) => fr.current.push(f));
  const slots = useRef<{ s: number; k: number }[]>([]); { const c = [0, 0]; slots.current = v.order.map((o: { side: number }) => ({ s: o.side, k: c[o.side]++ })); }
  const draw = (g: G, now: number, dt: number, fx: Fx) => {
    const V = vr.current, f = fr.current; tint.current += ((V.st === "pull" ? 1 : V.st === "hold" ? -1 : 0) - tint.current) * Math.min(1, dt * 10); const q = tint.current;
    g.fillStyle = q > 0.05 ? `rgb(${184 - 130 * q},${15 + 125 * q},${60 - 10 * q})` : q < -0.05 ? `rgb(${184 + 40 * -q},15,${60 - 40 * -q})` : "#B80F3C"; g.fillRect(-900, -900, W + 1800, H + 1800);
    g.fillStyle = "#74062F"; g.fillRect(-900, 640, W + 1800, 900); edging(g, -100, 640, W + 200, 46, "#FFC21A", "#FFFAF2"); g.fillStyle = "rgba(255,255,255,.13)"; for (const s of [0, 1]) { g.beginPath(); g.ellipse(s ? 1250 : 350, 720, 380, 70, 0, 0, 7); g.fill(); }
    const pos = f.b ? (f.a!.p[0] + (f.b.p[0] - f.a!.p[0]) * f.k(now)) / 10 : 0; sh.current += (pos * 3.3 - sh.current) * Math.min(1, dt * 14); const mid = W / 2 + sh.current, ry = 560;
    for (const s of [-1, 1]) { g.fillStyle = "#fff"; g.fillRect(W / 2 + s * 330 - 5, 480, 10, 190); }
    g.lineCap = "round"; const amp = V.st === "pull" ? 4 : 1; for (const [w, c] of [[30, INK], [19, "#D9A45B"]] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let x = -200; x <= W + 200; x += 40) { const y = ry + Math.sin(x / 90 + now / 60) * amp; if (x === -200) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke(); } g.strokeStyle = "#9A6A2B"; g.lineWidth = 5; for (let x = -200 + ((sh.current % 34) + 34) % 34; x < W + 200; x += 34) { g.beginPath(); g.moveTo(x, ry - 8); g.lineTo(x + 13, ry + 8); g.stroke(); }
    const per = [0, 1].map((s) => slots.current.filter((x) => x.s === s).length), order = V.order.map((o: Order, i: number) => ({ o, i, ...slots.current[i] })).sort((a: { k: number }, b: { k: number }) => (a.k % 3) - (b.k % 3));
    for (const p of order) { const d = p.s ? 1 : -1, gap = Math.min(74, 640 / Math.max(1, per[p.s])), x = mid + d * (120 + p.k * gap), y = ry + 74 + (p.k % 3) * 66 - 30, on = f.b?.a[p.i]; shadow(g, x, y + 4, 24); sprite(g, avatarImg(p.o.avatar, p.o.color), x + (on ? d * 7 : 0), y + 8, per[p.s] > 18 ? 98 : 112, d * (on ? 0.42 : 0.2) + (V.st === "end" ? Math.sin(now / 90 + p.i) * (V.winner === p.s ? 0.3 : 0.05) : 0), d > 0 ? -1 : 1, 1); label(g, p.o.nick, x, y + 30, per[p.s] > 18 ? 14 : 17); if (on && Math.random() < 0.1) fx.burst(x, y, ["#fff", "#D9A45B"], 1, 90, 300); }
    g.fillStyle = "#EE3A24"; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(mid, ry - 8); g.lineTo(mid - 30, ry - 86); g.lineTo(mid + 30, ry - 86); g.closePath(); g.fill(); g.stroke(); fx.step(g, dt);
  };
  const big = v.st === "pull" ? t("ТАРТ!", "PULL!") : v.st === "hold" ? t("ТИЙБЕ!", "HANDS OFF!") : v.st === "end" ? (v.winner === null ? t("Тең чыгышты!", "A draw!") : t(`${SIDES[v.winner].n.ky} жеңди!`, `${SIDES[v.winner].n.en} win!`)) : t(`${v.n}-тартыш`, `Pull ${v.n} of ${v.rounds}`);
  return <><Stage2D draw={draw} onCue={(c, fx) => { if (c.name === "slip") fx.shake = Math.max(fx.shake, 0.2); if (c.name === "good") fx.shake = 0.8; }} />
    {SIDES.map((s, i) => <div key={i} className="panel absolute flex items-center" style={{ [i ? "right" : "left"]: u(5), top: u(12), background: s.c, padding: `${u(0.9)} ${u(2.2)}`, gap: u(1.4) }}><b className="display" style={{ fontSize: u(3.2) }}>{t(s.n)}</b><b className="display" style={{ fontSize: u(5) }}>{v.wins[i]}</b></div>)}
    <div key={v.st + v.n} className="title a-pop absolute inset-x-0 text-center text-white" style={{ whiteSpace: "nowrap", top: u(v.st === "end" ? 19 : 11), fontSize: u(v.st === "end" ? 7.4 : 12), WebkitTextStroke: "calc(var(--u)*1) #1A1030", paintOrder: "stroke" }}>{big}</div></>;
}
/* ----------------------------------------------------------------- TOWER */
export function TowerHost({ view: v }: { view: V }) {
  const t = useT(), fr = useRef<number[] | null>(null), vr = useRef(v), hs = useRef<number[]>([]), top = useRef(10), bump = useRef(new Map<string, number>()), pos = useRef(new Map<string, [number, number]>()), [best, setBest] = useState(0); vr.current = v;
  useEvent("f", (f: never) => { fr.current = (f as { p: number[] }).p; }); useEffect(() => { const i = setInterval(() => setBest(Math.max(0, ...(fr.current ?? []).filter((_, k) => k % 2 === 0))), 400); return () => clearInterval(i); }, []);
  const draw = (g: G, now: number, dt: number, fx: Fx) => {
    const V = vr.current, n = V.order.length, p = fr.current; const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, "#1B0B45"); sky.addColorStop(0.65, "#5A1F86"); sky.addColorStop(1, "#E5562E"); g.fillStyle = sky; g.fillRect(-900, -900, W + 1800, H + 1800);
    g.fillStyle = "#FFE9A8"; for (let i = 0; i < 60; i++) { g.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(now / 900 + i)); g.beginPath(); g.arc((i * 263) % W, (i * 97) % 420, 1.5 + (i % 3), 0, 7); g.fill(); } g.globalAlpha = 1; g.beginPath(); g.arc(1330, 170, 74, 0, 7); g.fill(); g.fillStyle = "#1B0B45"; g.globalAlpha = 0.12; for (const [x, y, r] of [[1310, 150, 14], [1352, 190, 20], [1340, 130, 9]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.globalAlpha = 1;
    g.fillStyle = "#3A1466"; g.beginPath(); g.moveTo(-200, 800); for (const [x, y] of [[80, 560], [240, 690], [430, 480], [640, 700], [860, 540], [1050, 690], [1260, 500], [1500, 700], [1800, 560]]) g.lineTo(x, y); g.lineTo(1800, 900); g.lineTo(-200, 900); g.fill(); g.fillStyle = "#1B0B45"; g.fillRect(-900, 806, W + 1800, 900); edging(g, -100, 806, W + 200, 34, "#FF7A00", "#FFC21A");
    if (!p) return; const max = Math.max(9, ...p.filter((_, i) => i % 2 === 0)); top.current += (max - top.current) * Math.min(1, dt * 3); const bh = Math.min(40, 600 / top.current), cw = Math.min(120, 1540 / n), x0 = W / 2 - (cw * (n - 1)) / 2;
    V.order.forEach((o: Order, i: number) => {
      const h = p[i * 2], x = x0 + i * cw; hs.current[i] = (hs.current[i] ?? 0) + (h - (hs.current[i] ?? 0)) * Math.min(1, dt * 10); const cur = hs.current[i], bw = Math.min(cw * 0.86, 84), c = PLAYER_COLORS[o.color]; let y = 806;
      for (let k = 0; k < Math.ceil(cur); k++) { const a = Math.min(1, cur - k), off = ((k * 37 + i * 11) % 9) - 4; y -= bh * a; g.fillStyle = INK; g.fillRect(x - bw / 2 + off * 0.6 - 2, y - 1, bw + 4, bh * a + 2); g.fillStyle = c; g.fillRect(x - bw / 2 + off * 0.6, y + 1, bw, bh * a - 3); if (bh > 11) { g.fillStyle = k % 2 ? "rgba(255,240,170,.9)" : "rgba(26,16,48,.4)"; const m = Math.max(1, Math.floor(bw / 22)); for (let q = 0; q < m; q++) g.fillRect(x - bw / 2 + off * 0.6 + (q + 0.5) * (bw / m) - 4, y + bh * 0.3, 8, bh * 0.4); } }
      const b = Math.max(0, 1 - (now - (bump.current.get(o.id) ?? -1e9)) / 260), s = Math.min(74, cw * 1.15); pos.current.set(o.id, [x, y]); sprite(g, avatarImg(o.avatar, o.color), x, y + 3 - b * 16, s, Math.sin(now / 400 + i) * 0.05, 1, 1 + b * 0.12);
      if (h === max && h > 0) { const im = iconImg("crown"); if (im.complete && im.naturalWidth) g.drawImage(im, x - 17, y - s * 1.08 - 26, 34, 34); }
      if (cw > 46) label(g, o.nick, x, 868, Math.min(18, cw * 0.24)); if (h > 0) label(g, String(h), x, 838, Math.min(24, cw * 0.5), "#FFC21A");
    }); fx.step(g, dt);
  };
  return <><Stage2D draw={draw} onCue={(c, fx) => { const q = c.id && pos.current.get(c.id); if (!q) return; if (c.name === "topple") { fx.burst(q[0], q[1], ["#FF7A00", "#FFC21A", "#fff"], 20, 300); } else bump.current.set(c.id!, performance.now()); if (c.name === "perfect") fx.burst(q[0], q[1] - 20, ["#7BE3C8", "#fff"], 7, 200, 100); }} /><Chip>{t("Эң бийик", "Tallest")}: <span className="tab">{best}</span></Chip></>;
}
/* ----------------------------------------------------------------- BLUFF */
export function BluffHost({ view: v }: { view: V }) {
  const t = useT(), rev = v.stage === "reveal";
  return <Center style={{ gap: u(2) }}><div className="display cut" style={{ fontSize: u(7), color: "var(--accent)" }}>{v.lie ? t("Калпты тап!", "Find the LIE!") : t("Чындыкты тап!", "Find the TRUTH!")}</div><div className="font-semibold" style={{ fontSize: u(2.2) }}>{v.lie ? t("Экөө чын, бирөө калп", "Two are true, one is a lie") : t("Экөө калп, бирөө чын", "Two are lies, one is true")}</div>
    {(v.s as string[]).map((x, i) => { const hit = rev && i === v.ans; return <div key={i} className="panel flex w-full items-center text-left" style={{ maxWidth: u(80), padding: `${u(1.5)} ${u(2.6)}`, gap: u(2), fontSize: u(3), rotate: `${[-0.7, 0.5, -0.4][i]}deg`, background: hit ? "#FFC21A" : undefined, opacity: rev && !hit ? 0.45 : 1, scale: hit ? "1.05" : undefined, transition: "all .35s" }}><b className="display grid shrink-0 place-items-center rounded-2xl bg-[var(--ink)] text-white" style={{ width: u(5), height: u(5), fontSize: u(3.4) }}>{i + 1}</b><b className="flex-1 leading-tight">{x}</b>{v.counts && <span className="display text-right" style={{ fontSize: u(3.2) }}>{v.counts[i]}<span className="block font-[family-name:var(--body)] font-semibold" style={{ fontSize: u(1.4) }}>{t(`коюм ${v.bets[i]}`, `bets ${v.bets[i]}`)}</span></span>}</div>; })}
    <div className="font-bold" style={{ fontSize: u(2.7), minHeight: u(3.6) }}>{v.why}</div><Progress a={v.done} b={v.total} label={t("коюм", "bets in")} /></Center>;
}
/* ------------------------------------------------------------------ HERD */
export function HerdHost({ view: v }: { view: V }) {
  const t = useT(), max = v.counts ? Math.max(...v.counts) : 0;
  return <Center style={{ gap: u(3) }}><div className="font-bold" style={{ fontSize: u(2.4) }}>{t("Көпчүлүк эмнени тандайт?", "What will most people pick?")}</div><div className="display" style={{ fontSize: u(6.6), maxWidth: u(84) }}>{v.q}</div><HostOptions opts={v.opts} ans={null} counts={v.counts} best={v.counts ? max : undefined} />
    <div style={{ minHeight: u(5) }}>{v.lonely && <div className="a-pop flex items-center" style={{ gap: u(1.6), fontSize: u(2.6) }}><Mascot mood="shock" size={u(6)} /><b>{t(`${v.lonely} гана башкача ойлойт экен!`, `Only ${v.lonely} thinks differently!`)}</b></div>}</div><Progress a={v.done} b={v.total} label={t("жооп", "answers")} /></Center>;
}
