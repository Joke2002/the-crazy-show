"use client";
import type { CSSProperties, ReactNode } from "react";
/* eslint-disable @typescript-eslint/no-explicit-any */
export const u = (n: number) => `calc(var(--u) * ${n})`;
export const COL: Record<string, string> = { green: "#3FB82F", red: "#F03A1F", blue: "#1F8FE8", yellow: "#FFC21A", pink: "#FF7FC1", violet: "#7A4DFF" };
export const OPT = ["#EE3A24", "#53B4FF", "#FFC21A", "#7BD13B"];
export const SHAPES = ["▲", "◆", "●", "■"];
export const Center = ({ children, className = "", style }: { children: ReactNode; className?: string; style?: CSSProperties }) => <div className={`absolute inset-0 flex flex-col items-center justify-center text-center ${className}`} style={{ padding: `${u(9.5)} ${u(6)} ${u(5)}`, ...style }}>{children}</div>;
export const Code = ({ children, size }: { children: string; size: string }) => <pre className="m-0 rounded-2xl bg-[var(--ink)] px-[1.2em] py-[0.8em] text-left font-mono text-[#7BE3C8]" style={{ fontSize: size, lineHeight: 1.35, whiteSpace: "pre-wrap" }}>{children}</pre>;
/** Word to guess: one slot per letter. */
export const Mask = ({ w, size }: { w: string; size: string }) => <div className="display flex flex-wrap justify-center" style={{ fontSize: size, gap: ".12em" }} aria-label={w}>{[...w].map((c, i) => <span key={i} className="grid place-items-center" style={{ width: c === " " ? ".35em" : ".55em", height: "1.05em", borderBottom: c === " " ? undefined : ".09em solid currentColor" }}>{c === "_" ? "" : c}</span>)}</div>;
/** Four answers on the big screen. Colour + shape, so colour-blind players are fine. */
export function HostOptions({ opts, ans, counts, wrongMode, best }: { opts: string[]; ans: number | null; counts: number[] | null; wrongMode?: boolean; best?: number }) {
  return (
    <div className="grid w-full grid-cols-2" style={{ gap: u(1.1), maxWidth: u(82) }}>
      {opts.map((o, i) => {
        const hit = best !== undefined ? counts?.[i] === best : ans === null || (wrongMode ? i !== ans : i === ans);
        return <div key={i} className="panel flex items-center text-left transition-all duration-300" style={{ background: OPT[i], color: i === 0 ? "#fff" : "#1A1030", fontSize: u(3), padding: `${u(1.1)} ${u(2)}`, gap: u(1.4), opacity: hit ? 1 : 0.28, transform: (ans !== null || best !== undefined) && hit ? "scale(1.03)" : undefined }}>
          <span aria-hidden style={{ fontSize: u(2.6) }}>{SHAPES[i]}</span><span className="flex-1 font-bold leading-tight">{o}</span>{counts && <span className="display tab" style={{ fontSize: u(4) }}>{counts[i]}</span>}
        </div>;
      })}
    </div>
  );
}
export const Progress = ({ a, b, label }: { a: number; b: number; label: string }) => <div className="pill absolute" style={{ right: u(14), top: u(5.4), fontSize: u(1.8) }}><span className="tab">{a}/{b}</span> {label}</div>;
export type V = any;
