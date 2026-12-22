import { clamp, isNum, isObj } from "../engine/base.ts";
/** Joystick + button state for arcade games. Values are clamped, so a hacked client cannot run faster. */
export class Inputs {
  /** phones that touched the controls: idle ones score nothing */
  readonly used = new Set<string>();
  private m = new Map<string, { x: number; y: number }>();
  private pressed = new Set<string>();
  private pinged = new Map<string, number>();
  apply(id: string, a: unknown, now: number): "ping" | null {
    if (!isObj(a)) return null;
    if (a.m || a.j) this.used.add(id);
    if (Array.isArray(a.m) && isNum(a.m[0]) && isNum(a.m[1])) {
      let x = clamp(a.m[0], -100, 100) / 100, y = clamp(a.m[1], -100, 100) / 100;
      const l = Math.hypot(x, y);
      if (l > 1) { x /= l; y /= l; }
      this.m.set(id, { x, y });
    }
    if (a.j === 1) this.pressed.add(id);
    if (a.p === 1 && now - (this.pinged.get(id) ?? -1e9) > 1500) { this.pinged.set(id, now); return "ping"; }
    return null;
  }
  move(id: string, reverse: boolean) {
    const v = this.m.get(id);
    if (!v) return { x: 0, y: 0 };
    return reverse ? { x: -v.x, y: -v.y } : v;
  }
  take(id: string): boolean { return this.pressed.delete(id); }
  stop(id: string) { this.m.delete(id); }
}
/** REVERSE CONTROLS is active only in the middle third of the round. */
export const reversedNow = (on: boolean, t: number, total: number) => on && t > total * 0.33 && t < total * 0.67;
