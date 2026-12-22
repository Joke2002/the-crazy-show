"use client";
/** ДУУДУ: a furry microphone who hosts the show. "Дуу" is Kyrgyz for uproar. */
export type Mood = "happy" | "yell" | "shock" | "sad" | "evil" | "sleep" | "wink";
export const MASCOT_NAME = { ky: "Дууду", en: "Duudu" };
const K = "#1A1030";
export function Mascot({ mood = "happy", size, className = "", bounce = true }: { mood?: Mood; size: number | string; className?: string; bounce?: boolean }) {
  const up = mood === "yell" || mood === "shock";
  const s = { stroke: K, strokeWidth: 6, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  return (
    <span className={`inline-block shrink-0 ${bounce ? (up ? "a-hop" : "a-bob") : ""} ${className}`} style={{ width: size, aspectRatio: "220 / 300" }} role="img" aria-label="Duudu">
      <svg viewBox="0 0 220 300" width="100%" height="100%" style={{ overflow: "visible" }}>
        {/* legs and sneakers */}
        <path d="M92 232 L86 272 M128 232 L136 272" fill="none" {...s} strokeWidth={12} />
        <path d="M60 288 q0-20 24-20 h14 v20z M160 288 q0-20-24-20 h-14 v20z" fill="#FF4B2E" {...s} /><path d="M58 290 h42 M120 290 h42" {...s} stroke="#fff" strokeWidth={5} />
        {/* arms */}
        <g style={{ transformOrigin: "110px 180px" }} className={up ? "a-wob" : ""}>
          <path d={up ? "M78 178 Q36 160 26 116" : mood === "sad" ? "M78 182 Q56 212 60 234" : "M78 180 Q44 196 34 168"} fill="none" {...s} strokeWidth={12} />
          <path d={up ? "M142 178 Q184 160 194 116" : mood === "sad" ? "M142 182 Q164 212 160 234" : mood === "evil" ? "M142 180 Q166 206 128 210" : "M142 180 Q186 180 190 138"} fill="none" {...s} strokeWidth={12} />
          <circle cx={up ? 25 : mood === "sad" ? 60 : 33} cy={up ? 110 : mood === "sad" ? 238 : 162} r="11" fill="#fff" {...s} /><circle cx={up ? 195 : mood === "sad" ? 160 : mood === "evil" ? 124 : 190} cy={up ? 110 : mood === "sad" ? 238 : mood === "evil" ? 211 : 132} r="11" fill="#fff" {...s} />
        </g>
        {/* mic handle = body, striped like a circus tent */}
        <path d="M74 150 H146 L134 240 H86 Z" fill="#FFF4DC" {...s} /><path d="M96 152 L100 238 M124 152 L120 238" stroke="#FF4B2E" strokeWidth="13" /><path d="M74 150 H146 L134 240 H86 Z" fill="none" {...s} />
        {/* furry head */}
        <path d="M110 14 l10 14 16-10 5 17 19-3 -2 18 19 5 -8 16 17 11 -14 12 11 16 -18 6 4 18 -19 0 -3 18 -17-6 -10 15 -13-13 -14 12 -8-16 -18 7 -1-19 -19-1 6-18 -18-7 12-15 -14-13 17-10 -7-17 19-4 -1-19 19 4 6-17 15 10z" fill="#7A4DFF" {...s} />
        <path d="M70 58 l80 58 M60 84 l66 48 M92 40 l66 48 M152 58 l-80 58 M162 84 l-66 48 M130 40 l-66 48" stroke="#5B32D9" strokeWidth="4" opacity=".55" />
        {/* eyes: one is always bigger */}
        {mood === "sleep" ? <path d="M66 74 q14 12 28 0 M118 72 q18 14 36 0" fill="none" {...s} /> : <>
          <circle cx="80" cy="70" r={mood === "shock" ? 21 : 17} fill="#fff" {...s} />
          {mood === "wink" ? <path d="M118 70 q18-14 36 0" fill="none" {...s} /> : <circle cx="136" cy="68" r={mood === "shock" ? 28 : 24} fill="#fff" {...s} />}
          <circle cx={mood === "evil" ? 84 : 82} cy={mood === "sad" ? 77 : 71} r={mood === "shock" ? 4 : 7} fill={K} />{mood !== "wink" && <circle cx={mood === "evil" ? 129 : 138} cy={mood === "sad" ? 78 : 70} r={mood === "shock" ? 5 : 10} fill={K} />}
        </>}
        {mood === "evil" && <path d="M58 48 L98 62 M116 56 L164 38" {...s} strokeWidth={8} />}
        {mood === "sad" && <path d="M60 56 L92 44 M124 40 L160 50" {...s} />}
        {/* mouth */}
        {mood === "yell" ? <><path d="M72 104 Q110 92 148 104 Q150 154 110 156 Q70 154 72 104Z" fill={K} {...s} /><path d="M88 142 Q110 124 132 142 Q124 154 110 154 Q96 154 88 142Z" fill="#FF7FC1" /><path d="M80 106 Q110 98 140 106 v8 Q110 106 80 114z" fill="#fff" /></>
          : mood === "shock" ? <ellipse cx="110" cy="124" rx="13" ry="18" fill={K} />
          : mood === "sad" ? <path d="M84 132 Q110 108 136 132" fill="none" {...s} />
          : mood === "sleep" ? <ellipse cx="112" cy="116" rx="8" ry="10" fill={K} />
          : <><path d="M74 106 Q110 120 148 104 Q142 144 110 144 Q80 144 74 106Z" fill={K} {...s} /><path d="M82 111 Q110 122 140 109 l-3 11 Q110 130 86 121z" fill="#fff" /></>}
      </svg>
    </span>
  );
}
export function Logo({ size = 60, className = "" }: { size?: number | string; className?: string }) {
  const cols = ["#FF4B2E", "#FFC814", "#3CA9FF", "#7BD13B", "#FF7FC1"], rot = [-7, 4, -3, 6, -5], dy = [4, -5, 3, -2, 6];
  return (
    <span role="img" aria-label="THE CRAZY SHOW" className={`inline-block ${className}`} style={{ width: size, aspectRatio: "500 / 262" }}>
      <svg viewBox="0 0 500 262" width="100%" height="100%" fontFamily="var(--body)" fontWeight="900" textAnchor="middle" style={{ overflow: "visible" }}>
        <g transform="rotate(-6 84 34)"><rect x="24" y="10" width="124" height="48" rx="24" fill="#FFF4DC" stroke={K} strokeWidth="7" /><text x="86" y="46" fontSize="33" fill={K}>THE</text></g>
        {[..."CRAZY"].map((ch, i) => (
          <g key={i} transform={`translate(${56 + i * 97} ${112 + dy[i]}) rotate(${rot[i]})`}>
            <rect x="-48" y="-52" width="96" height="112" rx="20" fill={K} /><rect x="-48" y="-60" width="96" height="108" rx="20" fill={cols[i]} stroke={K} strokeWidth="7" />
            <text y="29" fontSize="94" fill={i === 1 ? K : "#fff"} stroke={i === 1 ? "none" : K} strokeWidth="9" paintOrder="stroke">{ch}</text>
          </g>
        ))}
        <g transform="rotate(-2 310 220)"><rect x="140" y="182" width="340" height="70" rx="35" fill={K} /><rect x="140" y="175" width="340" height="68" rx="34" fill="#7A4DFF" stroke={K} strokeWidth="7" /><text x="310" y="228" fontSize="55" fill="#fff" letterSpacing="22" dx="10">SHOW</text></g>
        {[166, 454].map((x) => <circle key={x} cx={x} cy="209" r="8" fill="#FFC814" stroke={K} strokeWidth="4" />)}
      </svg>
    </span>
  );
}
