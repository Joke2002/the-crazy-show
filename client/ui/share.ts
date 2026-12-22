"use client";
import { GAMES } from "@/shared/games";
import { avatarSvg } from "@/shared/avatars";
import { AWARDS } from "@/shared/text";
import type { Lang, ShowResult } from "@/shared/types";
const load = (svg: string) => new Promise<HTMLImageElement>((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; });
/** 1080x1350 results card, drawn on a canvas so it can be downloaded and shared as a PNG. */
export async function resultCard(r: ShowResult, lang: Lang): Promise<HTMLCanvasElement> {
  const W = 1080, H = 1350, K = "#1A1030", c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!; const t = (ky: string, en: string) => (lang === "ky" ? ky : en);
  await Promise.all([document.fonts.load('900 60px "Fira Sans Extra Condensed"', "Ңөү Aa"), document.fonts.load('700 30px "Rubik Variable"', "Ңөү Aa"), document.fonts.load('900 90px "Rubik Variable"', "A")]);
  const D = (s: number) => `900 ${s}px "Fira Sans Extra Condensed", sans-serif`, B = (s: number, w = 600) => `${w} ${s}px "Rubik Variable", sans-serif`;
  const fit = (x: string, max: number, f: (s: number) => string, s: number) => { do { g.font = f(s); s -= 2; } while (g.measureText(x).width > max && s > 14); };
  g.fillStyle = "#FFC814"; g.fillRect(0, 0, W, H); g.fillStyle = "#FFD84A"; for (let i = 0; i < 20; i++) { g.beginPath(); g.moveTo(W / 2, 560); g.arc(W / 2, 560, 1400, (i * Math.PI) / 10, (i * Math.PI) / 10 + Math.PI / 20); g.fill(); }
  g.fillStyle = K; for (const [x, y, w, h] of [[0, 0, W, 34], [0, H - 34, W, 34], [0, 0, 34, H], [W - 34, 0, 34, H]]) g.fillRect(x, y, w, h);
  const bulb = (x: number, y: number, i: number) => { g.fillStyle = i % 2 ? "#FFF7D6" : "#FFB800"; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }; for (let i = 0; i < 30; i++) { bulb(17 + i * 36, 17, i); bulb(17 + i * 36, H - 17, i + 1); } for (let i = 1; i < 37; i++) { bulb(17, 17 + i * 36, i); bulb(W - 17, 17 + i * 36, i + 1); }
  g.textAlign = "center"; g.lineJoin = "round";
  [..."CRAZY"].forEach((ch, i) => { g.save(); g.translate(330 + i * 105, 140 + [4, -5, 3, -2, 6][i]); g.rotate([-0.12, 0.07, -0.05, 0.1, -0.09][i]); g.fillStyle = K; g.beginPath(); g.roundRect(-53, -56, 106, 122, 22); g.fill(); g.fillStyle = ["#FF4B2E", "#FFF4DC", "#3CA9FF", "#7BD13B", "#FF7FC1"][i]; g.beginPath(); g.roundRect(-46, -58, 92, 104, 18); g.fill(); g.font = B(88, 900); g.fillStyle = K; g.fillText(ch, 0, 26); g.restore(); });
  g.fillStyle = K; g.font = B(34, 900); g.fillText("THE", 205, 150); g.fillText("SHOW", 885, 150);
  g.fillStyle = K; fit(r.showName, 860, D, 62); g.fillText(r.showName, W / 2, 270);
  const pod = [[1, 270, 210, "#FFF4DC"], [0, 540, 290, "#FF4B2E"], [2, 810, 160, "#FFF4DC"]] as const, base = 800;
  for (const [i, x, h, col] of pod) { const p = r.top[i]; if (!p) continue; g.fillStyle = K; g.beginPath(); g.roundRect(x - 130, base - h - 7, 260, h + 14, 22); g.fill(); g.fillStyle = col; g.beginPath(); g.roundRect(x - 122, base - h, 244, h, 16); g.fill(); g.fillStyle = i ? K : "#fff"; g.font = D(120); g.fillText(String(i + 1), x, base - h + 118); g.font = D(44); if (h > 200) g.fillText(String(p.score), x, base - 26); const s = i ? 150 : 200; g.drawImage(await load(avatarSvg(p.avatar, p.color)), x - s / 2, base - h - s * 1.02, s, s * 1.05); g.fillStyle = K; fit(p.nick, 250, D, 52); g.fillText(p.nick, x, base + 58); }
  let y = 905; const aw = r.awards.filter((a) => a.id !== "legend").slice(0, 4);
  for (let k = 0; k < aw.length; k++) { const a = aw[k], x = k % 2 ? 555 : 75, yy = y + Math.floor(k / 2) * 126; g.fillStyle = "#FFF4DC"; g.beginPath(); g.roundRect(x, yy, 450, 110, 26); g.fill(); g.drawImage(await load(avatarSvg(a.avatar, a.color)), x + 14, yy + 12, 82, 86); g.textAlign = "left"; g.fillStyle = "#D93414"; fit(AWARDS[a.id][lang], 330, D, 32); g.fillText(AWARDS[a.id][lang], x + 108, yy + 42); g.fillStyle = K; fit(a.nick, 330, D, 46); g.fillText(a.nick, x + 108, yy + 88); g.textAlign = "center"; }
  y += Math.ceil(aw.length / 2) * 126 + 34; const facts = [t(`${r.players} оюнчу, ${r.rounds} раунд`, `${r.players} players, ${r.rounds} rounds`), ...r.facts.map((f) => f[lang])].join("  ·  "); g.fillStyle = K; fit(facts, 920, (s) => B(s, 700), 32); g.fillText(facts, W / 2, Math.min(y, 1210));
  const gs = [...new Set(r.games)], w = Math.min(90, 900 / gs.length); gs.forEach((q, i) => { g.fillStyle = K; g.beginPath(); g.arc(W / 2 + (i - (gs.length - 1) / 2) * w * 0.55, 1236, 17, 0, 7); g.fill(); g.fillStyle = GAMES[q].bg; g.beginPath(); g.arc(W / 2 + (i - (gs.length - 1) / 2) * w * 0.55, 1236, 12, 0, 7); g.fill(); });
  g.fillStyle = K; g.font = B(24, 600); g.fillText(`${t("Шоу", "Show")} #${r.showId}  ·  ${new Date(r.playedAt).toLocaleDateString(lang === "ky" ? "ru-RU" : "en-GB")}`, W / 2, 1294);
  return c;
}
export async function shareCard(c: HTMLCanvasElement, r: ShowResult, url: string): Promise<"shared" | "saved"> {
  const blob = await new Promise<Blob>((ok, bad) => c.toBlob((b) => (b ? ok(b) : bad(new Error("png"))), "image/png")); const file = new File([blob], `crazy-show-${r.showId}.png`, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: r.showName, url }); return "shared"; } catch (e) { if ((e as Error).name === "AbortError") return "shared"; } }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return "saved";
}
export async function copyText(x: string): Promise<boolean> { try { await navigator.clipboard.writeText(x); return true; } catch { const a = document.createElement("textarea"); a.value = x; document.body.append(a); a.select(); const ok = document.execCommand("copy"); a.remove(); return ok; } }
