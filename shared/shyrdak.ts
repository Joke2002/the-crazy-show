/**
 * Shyrdak ornament, drawn from the kochkor muyuz (ram's horn) motif of Kyrgyz felt carpets.
 * Rings are separate drawings so the big screen can turn them against each other like a kaleidoscope.
 */
const horn = (k = 1) => `M0 0V${-86 * k}C0 ${-150 * k} ${-92 * k} ${-168 * k} ${-104 * k} ${-104 * k}C${-112 * k} ${-58 * k} ${-52 * k} ${-46 * k} ${-46 * k} ${-88 * k}M0 ${-86 * k}C0 ${-150 * k} ${92 * k} ${-168 * k} ${104 * k} ${-104 * k}C${112 * k} ${-58 * k} ${52 * k} ${-46 * k} ${46 * k} ${-88 * k}`;
const around = (n: number, f: (i: number) => string, off = 0) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${(360 / n) * i + off})">${f(i)}</g>`).join("");
const teeth = (n: number, r: number, h: number, c: string) => { let d = ""; for (let i = 0; i < n; i++) { const a = (i / n) * 6.28318, b = ((i + 1) / n) * 6.28318, m = (a + b) / 2; d += `M${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}L${((r + h) * Math.cos(m)).toFixed(1)} ${((r + h) * Math.sin(m)).toFixed(1)}L${(r * Math.cos(b)).toFixed(1)} ${(r * Math.sin(b)).toFixed(1)}Z`; } return `<path d="${d}" fill="${c}"/>`; };
const st = (c: string, w: number) => `fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
const wrap = (s: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1000 -1000 2000 2000" width="100%" height="100%">${s}</svg>`;

/** a: ornament colour close to the ground, b: deep contrasting colour */
export const RINGS = {
  outer: (a: string, b: string) => wrap(
    `<circle r="880" fill="none" stroke="${b}" stroke-width="10" opacity=".55"/>` + teeth(72, 892, 60, a) +
    around(12, () => `<g transform="translate(0 -640)"><path d="${horn(1.45)}" ${st(a, 50)}/><path d="M0 34L30 74L0 114L-30 74Z" fill="${a}"/></g>`) +
    around(12, () => `<path d="M0 -850L44 -790L0 -730L-44 -790Z" fill="${b}" opacity=".7"/>`, 15)),
  inner: (a: string, b: string) => wrap(
    `<circle r="570" fill="${b}" opacity=".5"/>` + teeth(48, 570, 44, b) +
    around(8, () => `<g transform="translate(0 -330)"><path d="${horn(1.25)}" ${st(a, 44)}/></g>`) +
    around(8, () => `<path d="M0 -540L34 -486L0 -432L-34 -486Z" fill="${a}"/>`, 22.5) +
    `<circle r="306" fill="none" stroke="${a}" stroke-width="16"/>` + teeth(24, 236, 44, a) + around(4, () => `<path d="${horn(0.98)}" ${st(a, 34)}/>`)),
  /** round plate that holds the QR code, a face or a number */
  plate: (a: string, b: string, c: string) => wrap(teeth(40, 852, 130, b) + `<circle r="866" fill="${b}"/>` + around(20, () => `<g transform="translate(0 -748)"><path d="${horn(0.62)}" ${st(a, 24)}/></g>`) + `<circle r="700" fill="${c}"/><circle r="668" fill="none" stroke="${b}" stroke-width="7" stroke-dasharray="26 20" opacity=".6"/>`),
};
/** A single pair of horns, viewBox -140 -190 280 210. */
export const hornSvg = (c: string, w = 34) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-140 -178 280 200" width="100%" height="100%"><path d="${horn(1)}" ${st(c, w)}/></svg>`;
export const hornPath = horn;
