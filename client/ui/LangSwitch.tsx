"use client";
import type { Lang } from "@/shared/types";
export const LangSwitch = ({ l, set }: { l: Lang; set: (l: Lang) => void }) => <div role="group" aria-label="Language" className="flex gap-1.5">{(["ky", "en"] as const).map((x) => <button key={x} className="opt !px-3 !py-1 text-sm" aria-pressed={l === x} style={{ color: l === x ? undefined : "#1A1030" }} onClick={() => set(x)}>{x === "ky" ? "KG" : "EN"}</button>)}</div>;
