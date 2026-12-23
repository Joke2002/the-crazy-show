/** Original cast of 16 creatures, drawn as SVG strings so React and the canvas renderer share them. */
import { PLAYER_COLORS } from "./games.ts";
const INK = "#1A1030";
const S = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
const eye = (x: number, y: number, r = 11, dx = 2, dy = 1) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${S}/><circle cx="${x + dx}" cy="${y + dy}" r="${r * 0.45}" fill="${INK}"/>`;
const grin = (x: number, y: number, w = 16) =>
  `<path d="M${x - w} ${y} Q${x} ${y + w * 1.4} ${x + w} ${y} Z" fill="${INK}" ${S}/><path d="M${x - w * 0.6} ${y + 1} h${w * 1.2} v5 h${-w * 1.2}z" fill="#fff"/>`;
const smile = (x: number, y: number, w = 12) => `<path d="M${x - w} ${y} Q${x} ${y + w} ${x + w} ${y}" fill="none" ${S}/>`;
const oh = (x: number, y: number, r = 7) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.3}" fill="${INK}"/>`;
const feet = `<ellipse cx="38" cy="103" rx="12" ry="7" fill="${INK}"/><ellipse cx="72" cy="103" rx="12" ry="7" fill="${INK}"/>`;

const CAST: ((c: string) => string)[] = [
  // blob with antennae
  (c) => `<path d="M40 24 L32 6 M70 24 L80 6" fill="none" ${S}/><circle cx="32" cy="7" r="6" fill="#FFC21A" ${S}/><circle cx="80" cy="7" r="6" fill="#FFC21A" ${S}/><path d="M55 18 C92 18 98 52 96 78 C94 104 78 104 55 104 C32 104 16 104 14 78 C12 52 18 18 55 18Z" fill="${c}" ${S}/>${eye(40, 52)}${eye(70, 52)}${grin(55, 74)}`,
  // wearing a kalpak
  (c) => `<rect x="18" y="38" width="74" height="66" rx="24" fill="${c}" ${S}/>${eye(42, 62)}${eye(70, 62)}${smile(56, 80)}<path d="M20 44 L36 8 Q55 -4 74 8 L90 44 Q55 32 20 44Z" fill="#fff" ${S}/><path d="M55 4 V34 M20 44 Q55 32 90 44" fill="none" ${S}/>`,
  // cyclops
  (c) => `<path d="M55 12 L100 100 H10 Z" fill="${c}" ${S}/>${eye(55, 58, 18, 3, 2)}${smile(55, 86, 14)}`,
  // ghost
  (c) => `<path d="M16 102 V54 C16 6 94 6 94 54 V102 L80 90 L68 102 L55 90 L42 102 L30 90 Z" fill="${c}" ${S}/>${eye(42, 50)}${eye(70, 50)}${oh(56, 74)}`,
  // horned box
  (c) => `<path d="M22 32 L12 6 L40 24 M88 32 L98 6 L70 24" fill="#fff" ${S}/><rect x="16" y="24" width="78" height="78" rx="14" fill="${c}" ${S}/>${eye(40, 54)}${eye(72, 54, 8)}${grin(56, 76, 18)}`,
  // cactus
  (c) => `<path d="M24 74 H16 Q8 74 8 64 V50 M86 66 H94 Q102 66 102 56 V44" fill="none" stroke="${INK}" stroke-width="18" stroke-linecap="round"/><path d="M24 74 H16 Q8 74 8 64 V50 M86 66 H94 Q102 66 102 56 V44" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="round"/><rect x="26" y="10" width="58" height="94" rx="29" fill="${c}" ${S}/><path d="M46 10 Q55 -8 64 10" fill="#FF7FC1" ${S}/>${eye(44, 46)}${eye(68, 46)}${smile(56, 66)}`,
  // three eyes
  (c) => `<ellipse cx="55" cy="62" rx="44" ry="42" fill="${c}" ${S}/>${eye(28, 44, 10)}${eye(55, 34, 12)}${eye(82, 44, 10)}${grin(55, 68, 20)}`,
  // egg with bow
  (c) => `<path d="M55 10 C84 10 96 52 94 72 C92 96 76 104 55 104 C34 104 18 96 16 72 C14 52 26 10 55 10Z" fill="${c}" ${S}/><path d="M55 20 L34 8 V32 Z M55 20 L76 8 V32 Z" fill="#EE3A24" ${S}/>${eye(42, 56)}${eye(70, 56)}${oh(56, 78, 5)}`,
  // headphones
  (c) => `<circle cx="55" cy="60" r="42" fill="${c}" ${S}/><path d="M14 58 C10 4 100 4 96 58" fill="none" ${S}/><rect x="4" y="48" width="18" height="30" rx="8" fill="#EE3A24" ${S}/><rect x="88" y="48" width="18" height="30" rx="8" fill="#EE3A24" ${S}/>${eye(42, 54)}${eye(70, 54)}${smile(56, 74, 14)}`,
  // glasses bean
  (c) => `<rect x="20" y="8" width="70" height="96" rx="34" fill="${c}" ${S}/><circle cx="40" cy="46" r="15" fill="#fff" ${S}/><circle cx="72" cy="46" r="15" fill="#fff" ${S}/><path d="M55 46 h2" ${S}/><circle cx="43" cy="48" r="5" fill="${INK}"/><circle cx="69" cy="48" r="5" fill="${INK}"/>${grin(56, 74, 14)}`,
  // spiky star
  (c) => `<path d="M55 4 L68 28 L96 22 L88 50 L108 68 L82 78 L80 104 L55 92 L30 104 L28 78 L2 68 L22 50 L14 22 L42 28 Z" fill="${c}" ${S}/>${eye(43, 54)}${eye(67, 54)}${grin(55, 70, 12)}`,
  // cat-ish
  (c) => `<path d="M18 44 L16 8 L44 24 H66 L94 8 L92 44 C104 104 80 104 55 104 C30 104 6 104 18 44Z" fill="${c}" ${S}/>${eye(38, 56)}${eye(72, 56)}<path d="M49 72 h12 l-6 7z" fill="${INK}"/>${smile(55, 82, 10)}`,
  // robot
  (c) => `<path d="M55 22 V6" ${S}/><circle cx="55" cy="6" r="6" fill="#EE3A24" ${S}/><rect x="14" y="22" width="82" height="60" rx="10" fill="${c}" ${S}/><rect x="28" y="82" width="54" height="20" rx="6" fill="#fff" ${S}/><rect x="26" y="38" width="22" height="18" rx="4" fill="#fff" ${S}/><rect x="62" y="38" width="22" height="18" rx="4" fill="#fff" ${S}/><circle cx="39" cy="48" r="5" fill="${INK}"/><circle cx="75" cy="48" r="5" fill="${INK}"/><path d="M38 68 h34" ${S}/>`,
  // melting ice cream
  (c) => `<path d="M26 60 L55 108 L84 60Z" fill="#FFC27A" ${S}/><path d="M14 56 C8 6 102 6 96 56 C96 72 82 70 80 60 C76 78 62 76 60 62 C54 78 42 74 40 62 C34 74 14 72 14 56Z" fill="${c}" ${S}/>${eye(40, 40)}${eye(70, 40)}${oh(55, 56, 5)}`,
  // mushroom
  (c) => `<rect x="32" y="50" width="46" height="54" rx="18" fill="#FFFAF2" ${S}/><path d="M8 56 C8 0 102 0 102 56 Q55 70 8 56Z" fill="${c}" ${S}/><circle cx="34" cy="30" r="8" fill="#fff"/><circle cx="66" cy="22" r="10" fill="#fff"/><circle cx="84" cy="42" r="6" fill="#fff"/>${eye(45, 74, 8)}${eye(66, 74, 8)}${smile(55, 88, 7)}`,
  // sleepy cloud with moustache
  (c) => `<path d="M26 96 C2 96 4 62 24 60 C18 26 58 18 66 38 C88 26 108 50 92 66 C108 78 100 96 84 96Z" fill="${c}" ${S}/><path d="M32 58 q8 8 16 0 M60 58 q8 8 16 0" fill="none" ${S}/><path d="M54 74 C44 62 32 72 28 80 C40 84 50 82 54 76 C58 82 68 84 80 80 C76 72 64 62 54 74Z" fill="${INK}"/>`,
];

export function avatarSvg(i: number, color: number, withFeet = true): string {
  const c = PLAYER_COLORS[color % PLAYER_COLORS.length];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -10 118 124" width="118" height="124">${withFeet ? feet : ""}${CAST[i % CAST.length](c)}</svg>`;
}
