/** Original icon set (48x48). Used by Reflex Panic, Memory Explosion and the picture questions. */
import type { LText } from "./types.ts";
const K = "#1A1030";
const S = `stroke="${K}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const I: Record<string, { n: LText; d: string }> = {
  star: { n: { ky: "Жылдыз", en: "Star" }, d: `<path d="M24 4l6 13 14 2-10 10 3 14-13-7-13 7 3-14L4 19l14-2z" fill="#FFC21A" ${S}/>` },
  bolt: { n: { ky: "Чагылган", en: "Lightning" }, d: `<path d="M28 3L9 27h12l-3 18 21-26H27z" fill="#FF9A1F" ${S}/>` },
  heart: { n: { ky: "Жүрөк", en: "Heart" }, d: `<path d="M24 43C4 28 4 16 8 10c5-7 13-4 16 3 3-7 11-10 16-3 4 6 4 18-16 33z" fill="#EE3A24" ${S}/>` },
  moon: { n: { ky: "Ай", en: "Moon" }, d: `<path d="M31 5C15 6 7 18 10 30s18 18 29 8C26 38 18 22 31 5z" fill="#FFE58A" ${S}/>` },
  fish: { n: { ky: "Балык", en: "Fish" }, d: `<path d="M5 24c7-14 21-14 29-2l10-8v20l-10-8C26 38 12 38 5 24z" fill="#3CA9FF" ${S}/><circle cx="14" cy="22" r="3" fill="${K}"/>` },
  cup: { n: { ky: "Чыны", en: "Cup" }, d: `<path d="M8 16h26v14c0 14-26 14-26 0z" fill="#fff" ${S}/><path d="M34 19c12-2 12 14 0 12M15 4c-3 4 3 4 0 8M25 4c-3 4 3 4 0 8" fill="none" ${S}/>` },
  key: { n: { ky: "Ачкыч", en: "Key" }, d: `<circle cx="14" cy="24" r="10" fill="#FFC21A" ${S}/><circle cx="14" cy="24" r="3" fill="${K}"/><path d="M24 24h20v9M36 24v7" fill="none" ${S}/>` },
  apple: { n: { ky: "Алма", en: "Apple" }, d: `<path d="M24 14C10 6 4 18 7 29c3 13 11 17 17 13 6 4 14 0 17-13 3-11-3-23-17-15z" fill="#EE3A24" ${S}/><path d="M24 14c0-5 2-9 6-10" fill="none" ${S}/>` },
  rocket: { n: { ky: "Ракета", en: "Rocket" }, d: `<path d="M15 34l-7 9 1-14M33 34l7 9-1-14" fill="#EE3A24" ${S}/><path d="M24 3c14 12 11 26 8 33H16C13 29 10 15 24 3z" fill="#fff" ${S}/><circle cx="24" cy="19" r="5" fill="#3CA9FF" ${S}/><path d="M20 38l4 7 4-7" fill="#FFC21A" ${S}/>` },
  cactus: { n: { ky: "Кактус", en: "Cactus" }, d: `<path d="M18 44V12c0-10 12-10 12 0v32z" fill="#7BD13B" ${S}/><path d="M18 30h-5c-4 0-5-3-5-10M30 26h5c4 0 5-3 5-9" fill="none" ${S}/>` },
  bell: { n: { ky: "Коңгуроо", en: "Bell" }, d: `<path d="M6 36c6-4 5-12 6-18 2-15 22-15 24 0 1 6 0 14 6 18z" fill="#FFC21A" ${S}/><path d="M19 37c0 8 10 8 10 0" fill="${K}" ${S}/>` },
  crown: { n: { ky: "Таажы", en: "Crown" }, d: `<path d="M6 40L4 14l11 9 9-17 9 17 11-9-2 26z" fill="#FFC21A" ${S}/><circle cx="24" cy="30" r="4" fill="#EE3A24" ${S}/>` },
  gem: { n: { ky: "Алмаз", en: "Diamond" }, d: `<path d="M13 7h22l9 12-20 24L4 19z" fill="#8FD8FF" ${S}/><path d="M4 19h40M17 19l7 24 7-24" fill="none" ${S}/>` },
  cloud: { n: { ky: "Булут", en: "Cloud" }, d: `<path d="M12 38C2 38 2 24 12 24 10 10 28 6 32 18c12-2 16 20 3 20z" fill="#fff" ${S}/>` },
  umbrella: { n: { ky: "Кол чатыр", en: "Umbrella" }, d: `<path d="M4 25C6 2 42 2 44 25c-5-5-9-5-13 0-4-5-10-5-14 0-4-5-8-5-13 0z" fill="#7A4DFF" ${S}/><path d="M24 24v15c0 7 9 7 9 0" fill="none" ${S}/>` },
  donut: { n: { ky: "Пончик", en: "Donut" }, d: `<circle cx="24" cy="24" r="20" fill="#FF7FC1" ${S}/><circle cx="24" cy="24" r="6" fill="#FFFAF2" ${S}/><path d="M12 16l3 3M33 12l-2 3M37 28h-4M14 32l3-2M26 39l1-3" ${S}/>` },
  anchor: { n: { ky: "Якорь", en: "Anchor" }, d: `<circle cx="24" cy="9" r="5" fill="#3CA9FF" ${S}/><path d="M24 14v29M14 21h20M6 29c2 18 34 18 36 0" fill="none" ${S}/>` },
  flower: { n: { ky: "Гүл", en: "Flower" }, d: `<g fill="#FF7FC1" ${S}><circle cx="24" cy="11" r="8"/><circle cx="37" cy="21" r="8"/><circle cx="32" cy="36" r="8"/><circle cx="16" cy="36" r="8"/><circle cx="11" cy="21" r="8"/></g><circle cx="24" cy="25" r="7" fill="#FFC21A" ${S}/>` },
  bomb: { n: { ky: "Бомба", en: "Bomb" }, d: `<circle cx="21" cy="29" r="16" fill="#4A3F6B" ${S}/><path d="M32 17c4-8 8-6 10-11" fill="none" ${S}/><path d="M42 2v8M38 6h8" stroke="#FF9A1F" stroke-width="3"/>` },
  egg: { n: { ky: "Жумуртка", en: "Egg" }, d: `<path d="M24 4c11 0 17 16 17 25 0 20-34 20-34 0C7 20 13 4 24 4z" fill="#FFFAF2" ${S}/><path d="M8 25l6 5 6-6 6 6 6-6 9 4" fill="none" ${S}/>` },
  pizza: { n: { ky: "Пицца", en: "Pizza" }, d: `<path d="M4 12C16 3 32 3 44 12L24 45z" fill="#FFC21A" ${S}/><path d="M4 12C16 3 32 3 44 12l-3 5C30 10 18 10 7 17z" fill="#FF9A1F" ${S}/><circle cx="20" cy="22" r="4" fill="#EE3A24"/><circle cx="29" cy="24" r="4" fill="#EE3A24"/>` },
  eye: { n: { ky: "Көз", en: "Eye" }, d: `<path d="M3 24C14 7 34 7 45 24 34 41 14 41 3 24z" fill="#fff" ${S}/><circle cx="24" cy="24" r="8" fill="#00C2A8" ${S}/><circle cx="24" cy="24" r="3" fill="${K}"/>` },
  sock: { n: { ky: "Байпак", en: "Sock" }, d: `<path d="M17 4h16v22c0 6-8 8-12 14-5 7-17 3-15-5 1-5 11-6 11-12z" fill="#7BD13B" ${S}/><path d="M17 11h16M7 33l9 7" fill="none" ${S}/>` },
  ufo: { n: { ky: "Учуучу табак", en: "UFO" }, d: `<path d="M14 24C12 6 36 6 34 24z" fill="#8FD8FF" ${S}/><ellipse cx="24" cy="26" rx="21" ry="8" fill="#7A4DFF" ${S}/><path d="M14 36l-4 8M24 37v8M34 36l4 8" ${S}/>` },
};
export const ICON_IDS = Object.keys(I);
export const iconName = (id: string): LText => I[id]?.n ?? { ky: id, en: id };
export const iconSvg = (id: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="48" height="48">${I[id]?.d ?? ""}</svg>`;
