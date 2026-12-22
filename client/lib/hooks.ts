"use client";
import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Lang, LText } from "@/shared/types";
import { ls, roomNow, socket } from "./net";

export const LangCtx = createContext<Lang>("ky");
/** t("кыргызча", "English") or t(ltext) */
export function useT() {
  const l = useContext(LangCtx);
  return (a: string | LText, en?: string): string => (typeof a === "string" ? (l === "ky" ? a : en ?? a) : a[l]);
}
export const useLang = () => useContext(LangCtx);
export function useStoredLang(): [Lang, (l: Lang) => void] {
  const [l, set] = useState<Lang>("ky");
  useEffect(() => { if (ls.get("lang") === "en") set("en"); }, []);
  return [l, (x) => { ls.set("lang", x); set(x); }];
}
export function useOnline(): boolean {
  return useSyncExternalStore((f) => { const s = socket(); s.on("connect", f); s.on("disconnect", f); return () => { s.off("connect", f); s.off("disconnect", f); }; }, () => socket().connected, () => true);
}
/** Re-renders every `ms` with the current room time. */
export function useRoomTime(ms = 100): number {
  const [n, set] = useState(() => (typeof window === "undefined" ? 0 : roomNow()));
  useEffect(() => { const i = setInterval(() => set(roomNow()), ms); set(roomNow()); return () => clearInterval(i); }, [ms]);
  return n;
}
export function useEvent(ev: string, fn: (d: never) => void) {
  const r = useRef(fn); r.current = fn;
  useEffect(() => { const h = (d: never) => r.current(d); const s = socket(); s.on(ev, h as never); return () => { s.off(ev, h as never); }; }, [ev]);
}
export function useWakeLock() {
  useEffect(() => {
    let l: { release(): Promise<void> } | null = null, dead = false;
    const get = async () => { try { const x = await navigator.wakeLock?.request("screen"); if (dead) void x?.release(); else l = x; } catch { /* unsupported or low battery */ } };
    const vis = () => { if (!document.hidden) void get(); };
    void get(); document.addEventListener("visibilitychange", vis);
    return () => { dead = true; document.removeEventListener("visibilitychange", vis); void l?.release().catch(() => {}); };
  }, []);
}
export const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
