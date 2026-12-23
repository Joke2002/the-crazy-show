/** Horizontal offset of the hanging block. Phone and server evaluate the same function at the same room time. */
export const swingX = (p: { t0: number; om: number; ph: number }, t: number): number => 118 * Math.sin(p.ph + (p.om * Math.max(0, t - p.t0)) / 1000);
