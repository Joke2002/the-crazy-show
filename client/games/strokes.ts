export interface Stroke { c: number; w: number; p: number[] }
export const INKS = ["#1A1030", "#FF4B2E", "#FFC814", "#3FB82F", "#1F8FE8", "#7A4DFF", "#FF7FC1", "#8A5A30", "#9A93B5", "#FFFFFF"];
/** Coordinates are 0..1000 so every screen shows the same picture. `limit` = number of points for the replay. */
export function drawStrokes(g: CanvasRenderingContext2D, strokes: Stroke[], size: number, limit = Infinity) {
  g.fillStyle = "#fff"; g.fillRect(0, 0, size, size); g.lineCap = g.lineJoin = "round"; const k = size / 1000; let left = limit;
  for (const s of strokes) {
    if (left <= 0) break; const n = Math.min(s.p.length / 2, left); left -= n; if (!n) continue;
    g.strokeStyle = g.fillStyle = INKS[s.c] ?? INKS[0]; g.lineWidth = s.w * k;
    if (n === 1) { g.beginPath(); g.arc(s.p[0] * k, s.p[1] * k, (s.w * k) / 2, 0, 7); g.fill(); continue; }
    g.beginPath(); g.moveTo(s.p[0] * k, s.p[1] * k);
    for (let i = 1; i < n - 1; i++) { const x = s.p[i * 2], y = s.p[i * 2 + 1]; g.quadraticCurveTo(x * k, y * k, ((x + s.p[i * 2 + 2]) / 2) * k, ((y + s.p[i * 2 + 3]) / 2) * k); }
    g.lineTo(s.p[n * 2 - 2] * k, s.p[n * 2 - 1] * k); g.stroke();
  }
}
