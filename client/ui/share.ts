"use client";
import { GAMES } from "@/shared/games";
import { avatarSvg } from "@/shared/avatars";
import { AWARDS } from "@/shared/text";
import { hornPath, RINGS } from "@/shared/shyrdak";
import type { Lang, ShowResult } from "@/shared/types";
const load = (svg: string) => new Promise<HTMLImageElement>((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; });
/** 1080x1350 results card, drawn on a canvas so it can be downloaded and shared as a PNG. */
export async function resultCard(r: ShowResult, lang: Lang): Promise<HTMLCanvasElement> {
  const W = 1080, H = 1350, K = "#1A1030", c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!; const t = (ky: string, en: string) => (lang === "ky" ? ky : en);
  await Promise.all([document.fonts.load('900 60px "Fira Sans Extra Condensed"', "Ңөү Aa"), document.fonts.load('700 30px "Rubik Variable"', "Ңөү Aa"), document.fonts.load('400 90px "Kablammo Variable"', "CRAZY")]);
  const D = (s: number) => `900 ${s}px "Fira Sans Extra Condensed", sans-serif`, B = (s: number, w = 600) => `${w} ${s}px "Rubik Variable", sans-serif`;
  const fit = (x: string, max: number, f: (s: number) => string, s: number) => { do { g.font = f(s); s -= 2; } while (g.measureText(x).width > max && s > 14); };
  const art = async (svg: string, x: number, y: number, size: number, rot = 0) => { const i = await load(svg.replace('width="100%" height="100%"', `width="${size}" height="${size}"`)); g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(i, -size / 2, -size / 2, size, size); g.restore(); };
  g.fillStyle = "#B80F3C"; g.fillRect(0, 0, W, H); await art(RINGS.outer("#D42B54", "#74062F"), W / 2, 580, 2100, 0.13); await art(RINGS.inner("#D42B54", "#74062F"), W / 2, 580, 1440);
  const v = g.createRadialGradient(W / 2, 560, 380, W / 2, 640, 1000); v.addColorStop(0, "rgba(16,4,34,0)"); v.addColorStop(1, "rgba(16,4,34,.72)"); g.fillStyle = v; g.fillRect(0, 0, W, H);
  // woven edge
  const b = 34, tri = (x: number, y: number, dx: number, dy: number, i: number) => { g.fillStyle = i % 2 ? "#E8382A" : "#FFC21A"; g.beginPath(); g.moveTo(x, y); g.lineTo(x + dy * 54, y + dx * 54); g.lineTo(x + dy * 27 + dx * 28, y + dx * 27 + dy * 28); g.fill(); };
  g.fillStyle = K; for (const [x, y, w, h] of [[0, 0, W, b], [0, H - b, W, b], [0, 0, b, H], [W - b, 0, b, H]]) g.fillRect(x, y, w, h); for (let i = 0; i < 20; i++) { tri(i * 54, 0, 0, 1, i); tri(i * 54, H, 0, 1, i); } for (let i = 0; i < 25; i++) { tri(0, i * 54, 1, 0, i); }
  g.save(); g.translate(W, 0); g.scale(-1, 1); for (let i = 0; i < 25; i++) tri(0, i * 54, 1, 0, i); g.restore(); g.fillStyle = K; g.fillRect(b, H - b, W - 2 * b, b); g.save(); g.translate(0, H); g.scale(1, -1); for (let i = 0; i < 20; i++) tri(i * 54, 0, 0, 1, i); g.restore();
  g.textAlign = "center"; g.lineJoin = "round"; g.lineCap = "round";
  // wordmark
  const horns = new Path2D(hornPath(1)); g.save(); g.translate(W / 2, 118); g.scale(0.5, 0.5); g.strokeStyle = K; g.lineWidth = 66; g.stroke(horns); g.strokeStyle = "#FFC21A"; g.lineWidth = 36; g.stroke(horns); g.restore();
  g.font = '400 140px "Kablammo Variable", sans-serif'; [..."CRAZY"].forEach((ch, i) => { g.save(); g.translate(336 + i * 102, 206 + [4, -5, 3, -4, 6][i]); g.rotate([-0.12, 0.07, -0.05, 0.09, -0.1][i]); g.strokeStyle = K; g.lineWidth = 24; g.strokeText(ch, 0, 0); g.fillStyle = ["#FFC21A", "#7BE3C8", "#FF6DB3", "#53B4FF", "#FF7A2E"][i]; g.fillText(ch, 0, 0); g.restore(); });
  g.fillStyle = "#fff"; g.font = D(44); g.fillText("THE", 212, 190); g.fillText("SHOW", 876, 190);
  g.fillStyle = "#fff"; fit(r.showName === "THE CRAZY SHOW" ? t("Жеңүүчүлөр", "The winners") : r.showName, 860, D, 62); g.fillText(r.showName === "THE CRAZY SHOW" ? t("Жеңүүчүлөр", "The winners") : r.showName, W / 2, 292);
  for (const [i, x, cy, d, col] of [[1, 212, 620, 270, "#5B2BD9"], [2, 868, 620, 270, "#00806F"], [0, 540, 540, 410, "#74062F"]] as const) { const p = r.top[i]; if (!p) continue; await art(RINGS.plate("#FFC21A", col, "#FFFAF2"), x, cy, d); const s = d * 0.5; g.drawImage(await load(avatarSvg(p.avatar, p.color)), x - s / 2, cy - s * 0.54, s, s * 1.05);
    const by = cy - d * 0.42; g.fillStyle = K; g.beginPath(); g.arc(x, by, i ? 34 : 44, 0, 7); g.fill(); g.fillStyle = "#FFC21A"; g.font = D(i ? 50 : 66); g.fillText(String(i + 1), x, by + (i ? 17 : 23)); g.fillStyle = "#fff"; fit(p.nick, i ? 290 : 420, D, i ? 54 : 84); g.fillText(p.nick, x, cy + d / 2 + (i ? 46 : 66)); g.fillStyle = "#FFC21A"; g.font = D(i ? 40 : 56); g.fillText(String(p.score), x, cy + d / 2 + (i ? 90 : 122)); }
  let y = 905; const aw = r.awards.filter((a) => a.id !== "legend").slice(0, 4);
  for (let k = 0; k < aw.length; k++) { const a = aw[k], x = k % 2 ? 555 : 75, yy = y + Math.floor(k / 2) * 126; g.fillStyle = "#FFFAF2"; g.beginPath(); g.roundRect(x, yy, 450, 110, 26); g.fill(); g.drawImage(await load(avatarSvg(a.avatar, a.color)), x + 14, yy + 12, 82, 86); g.textAlign = "left"; g.fillStyle = "#B80F3C"; fit(AWARDS[a.id][lang], 330, D, 32); g.fillText(AWARDS[a.id][lang], x + 108, yy + 42); g.fillStyle = K; fit(a.nick, 330, D, 46); g.fillText(a.nick, x + 108, yy + 88); g.textAlign = "center"; }
  y += Math.ceil(aw.length / 2) * 126 + 34; const facts = [t(`${r.players} оюнчу, ${r.rounds} раунд`, `${r.players} players, ${r.rounds} rounds`), ...r.facts.map((f) => f[lang])].join("  ·  "); g.fillStyle = "#fff"; fit(facts, 920, (s) => B(s, 700), 32); g.fillText(facts, W / 2, Math.min(y, 1210));
  const gs = [...new Set(r.games)], w = Math.min(90, 900 / gs.length); gs.forEach((q, i) => { g.fillStyle = K; g.beginPath(); g.arc(W / 2 + (i - (gs.length - 1) / 2) * w * 0.55, 1236, 17, 0, 7); g.fill(); g.fillStyle = GAMES[q].bg; g.beginPath(); g.arc(W / 2 + (i - (gs.length - 1) / 2) * w * 0.55, 1236, 12, 0, 7); g.fill(); });
  g.fillStyle = "#FFE9A8"; g.font = B(24, 600); g.fillText(`${t("Шоу", "Show")} #${r.showId}  ·  ${new Date(r.playedAt).toLocaleDateString(lang === "ky" ? "ru-RU" : "en-GB")}`, W / 2, 1294);
  return c;
}
export async function shareCard(c: HTMLCanvasElement, r: ShowResult, url: string): Promise<"shared" | "saved"> {
  const blob = await new Promise<Blob>((ok, bad) => c.toBlob((b) => (b ? ok(b) : bad(new Error("png"))), "image/png")); const file = new File([blob], `crazy-show-${r.showId}.png`, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: r.showName, url }); return "shared"; } catch (e) { if ((e as Error).name === "AbortError") return "shared"; } }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return "saved";
}
export async function copyText(x: string): Promise<boolean> { try { await navigator.clipboard.writeText(x); return true; } catch { const a = document.createElement("textarea"); a.value = x; document.body.append(a); a.select(); const ok = document.execCommand("copy"); a.remove(); return ok; } }
