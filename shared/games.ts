import type { EventId, GameId, LText, Settings } from "./types.ts";

export interface GameMeta {
  id: GameId;
  name: LText;
  genre: LText;
  /** One line that must be enough to start playing. */
  how: LText;
  tips: LText[];
  seconds: number;
  controls: "joystick" | "tap" | "draw" | "choice" | "race" | "hold";
  events: EventId[];
  bg: string; bg2: string; fg: string; accent: string;
}

const ALWAYS: EventId[] = ["double", "lucky", "comeback"];

export const GAMES: Record<GameId, GameMeta> = {
  lava: {
    id: "lava", name: { ky: "Жер — лава!", en: "Floor Is Lava" }, genre: { ky: "Аман калуу", en: "Survival" },
    how: { ky: "Плиталарда тур. Титиреген плитадан секирип кач!", en: "Stay on the tiles. Jump off the shaking ones!" },
    tips: [
      { ky: "Джойстик — жүрүү, баскыч — секирүү.", en: "Joystick to run, button to jump." },
      { ky: "Күйүп кетсең да арбак болуп башкаларга тоскоол кыласың.", en: "Burned out? Come back as a ghost and shake tiles." },
    ],
    seconds: 60, controls: "joystick", events: [...ALWAYS, "reverse", "sudden", "chaos", "everyone", "silent", "mirror"],
    bg: "#F2461D", bg2: "#FF6A2B", fg: "#FFF4DC", accent: "#FFC814",
  },
  reflex: {
    id: "reflex", name: { ky: "Рефлекс паникасы", en: "Reflex Panic" }, genre: { ky: "Реакция", en: "Reaction" },
    how: { ky: "Туура белги чыкканда гана бас. Алдамчыларга ишенбе!", en: "Tap only on the right signal. Ignore the fakes!" },
    tips: [
      { ky: "Эреже ар бир толкунда өзгөрөт.", en: "The rule changes every wave." },
      { ky: "Эрте бассаң — ошол толкундан учасың.", en: "Too early? You lose that wave." },
    ],
    seconds: 55, controls: "tap", events: [...ALWAYS, "sudden", "chaos"],
    bg: "#FFC814", bg2: "#FFD84A", fg: "#1A1030", accent: "#FF4B2E",
  },
  draw: {
    id: "draw", name: { ky: "Жинди сүрөтчү", en: "Crazy Draw" }, genre: { ky: "Чыгармачылык", en: "Creativity" },
    how: { ky: "Бирөө тартат, калгандары тапканын жазат.", en: "One player draws, everyone else types a guess." },
    tips: [
      { ky: "Канчалык тез тапсаң, ошончолук көп упай.", en: "Faster guesses score more." },
      { ky: "Аягында эң күлкүлүү сүрөткө добуш бер.", en: "Vote for the funniest drawing at the end." },
    ],
    seconds: 90, controls: "draw", events: [...ALWAYS, "speedup"],
    bg: "#3CA9FF", bg2: "#5DB9FF", fg: "#1A1030", accent: "#FFC814",
  },
  memory: {
    id: "memory", name: { ky: "Эс жарылуусу", en: "Memory Explosion" }, genre: { ky: "Эс тутум", en: "Memory" },
    how: { ky: "Белгилердин катарын эсте. Анан ошол эле тартипте бас.", en: "Remember the row of icons, then tap it back in order." },
    tips: [
      { ky: "Чийилген белгилер — жасалма, аларды өткөрүп жибер.", en: "Crossed-out icons are fakes, skip them." },
      { ky: "Ар бир деңгээл кыйыныраак.", en: "Every level gets harder." },
    ],
    seconds: 80, controls: "choice", events: [...ALWAYS, "speedup", "mirror", "silent"],
    bg: "#7A4DFF", bg2: "#8E68FF", fg: "#FFF4DC", accent: "#7BE3C8",
  },
  wobble: {
    id: "wobble", name: { ky: "Түрткүлөш", en: "Wobble Wars" }, genre: { ky: "Физика комедиясы", en: "Physics comedy" },
    how: { ky: "Башкаларды аренадан түртүп чыгар. Өзүң кулаба!", en: "Shove everyone off the arena. Don't fall!" },
    tips: [
      { ky: "Джойстик — жүрүү, баскыч — сүзүү.", en: "Joystick to run, button to ram." },
      { ky: "Көк муз тайгак. Кутучаларды ал!", en: "Blue ice is slippery. Grab the crates!" },
    ],
    seconds: 60, controls: "joystick", events: [...ALWAYS, "reverse", "sudden", "chaos", "everyone", "silent", "mirror"],
    bg: "#1F8FE8", bg2: "#3AA3F5", fg: "#FFF4DC", accent: "#FFC814",
  },
  dontpress: {
    id: "dontpress", name: { ky: "Баспа дейм!", en: "Don't Press That!" }, genre: { ky: "Тобокел", en: "Risk" },
    how: { ky: "Чоң баскыч бар. Эрежени оку да, өзүң чеч.", en: "One big button. Read the rule, then decide." },
    tips: [
      { ky: "Эреже ар бир жолу башка.", en: "The rule is different every time." },
      { ky: "Кээде сабырдуулук жеңет, кээде ылдамдык.", en: "Sometimes patience wins, sometimes speed." },
    ],
    seconds: 70, controls: "hold", events: [...ALWAYS, "sudden", "chaos"],
    bg: "#00A891", bg2: "#14BDA5", fg: "#1A1030", accent: "#FF4B2E",
  },
  sound: {
    id: "sound", name: { ky: "Үн мергенчиси", en: "Sound Hunter" }, genre: { ky: "Угуу", en: "Audio" },
    how: { ky: "Чоң экрандагы үндү ук. Эмне экенин тап.", en: "Listen to the big screen. Name that sound." },
    tips: [
      { ky: "Үн угулбаса, көз баскычын бас: сүрөттөмө чыгат.", en: "Can't hear it? Tap the eye for a visual clue." },
      { ky: "Кийинчерээк үндөр аралашып кетет.", en: "Later the sounds get mixed together." },
    ],
    seconds: 75, controls: "choice", events: [...ALWAYS, "speedup"],
    bg: "#FF7FC1", bg2: "#FF97CD", fg: "#1A1030", accent: "#1A1030",
  },
  race: {
    id: "race", name: { ky: "Хаос жарышы", en: "Chaos Race" }, genre: { ky: "Жарыш", en: "Racing" },
    how: { ky: "Каарман өзү чуркайт. Солго-оңго бур, секир, ылдамда!", en: "You run by yourself. Steer, jump and boost!" },
    tips: [
      { ky: "Тосмо менен чуңкурдан секир.", en: "Jump hurdles and gaps." },
      { ky: "Сары жебелер ылдамдатат.", en: "Yellow arrows make you faster." },
    ],
    seconds: 70, controls: "race", events: [...ALWAYS, "reverse", "chaos", "everyone", "silent"],
    bg: "#5DBB2F", bg2: "#73CC46", fg: "#1A1030", accent: "#FFC814",
  },
  whoami: {
    id: "whoami", name: { ky: "Мен киммин?", en: "Who Am I?" }, genre: { ky: "Социалдык табышмак", en: "Social guessing" },
    how: { ky: "Сен жашыруун бир нерсесиң. Суроо берип, ким экениңди тап.", en: "You are secretly something. Ask questions, work out what." },
    tips: [
      { ky: "Аз суроо менен тапсаң — көп упай.", en: "Fewer questions, more points." },
      { ky: "Ысык отургучта жооп берүүчү — бүт аудитория.", en: "In the hot seat the whole room answers." },
    ],
    seconds: 85, controls: "choice", events: [...ALWAYS, "speedup"],
    bg: "#2F2B7A", bg2: "#3D3891", fg: "#FFF4DC", accent: "#FF7FC1",
  },
  quiz: {
    id: "quiz", name: { ky: "Жинди викторина", en: "Crazy Quiz Show" }, genre: { ky: "Билим жана күлкү", en: "Knowledge comedy" },
    how: { ky: "Ар суроонун шарты башка. Кээде туура жооп — ката!", en: "Every question plays differently. Sometimes right is wrong!" },
    tips: [
      { ky: "Жогорудагы шартты оку.", en: "Read the twist at the top." },
      { ky: "Тез жооп — көбүрөөк упай.", en: "Quick answers score more." },
    ],
    seconds: 85, controls: "choice", events: [...ALWAYS, "speedup"],
    bg: "#FF9A1F", bg2: "#FFAB45", fg: "#1A1030", accent: "#7A4DFF",
  },
};

export const GAME_IDS = Object.keys(GAMES) as GameId[];

export interface EventMeta { id: EventId; name: LText; how: LText; color: string; weight: number }

export const EVENTS: Record<EventId, EventMeta> = {
  double: { id: "double", name: { ky: "Эки эсе упай", en: "Double Points" }, how: { ky: "Бул раунддун бардык упайы ×2.", en: "Everything this round counts twice." }, color: "#FFC814", weight: 3 },
  reverse: { id: "reverse", name: { ky: "Тескери башкаруу", en: "Reverse Controls" }, how: { ky: "Раунддун ортосунда солго — оңго болуп калат!", en: "Mid-round, left becomes right!" }, color: "#7A4DFF", weight: 2 },
  sudden: { id: "sudden", name: { ky: "Бир гана мүмкүнчүлүк", en: "Sudden Death" }, how: { ky: "Бир ката кымбатка турат.", en: "One mistake costs a lot." }, color: "#FF4B2E", weight: 2 },
  chaos: { id: "chaos", name: { ky: "Хаос режими", en: "Chaos Mode" }, how: { ky: "Баары тезирээк болот.", en: "Everything runs faster." }, color: "#FF7FC1", weight: 2 },
  lucky: { id: "lucky", name: { ky: "Бактылуу оюнчу", en: "Lucky Player" }, how: { ky: "Бир оюнчу бул раундда +25% алат.", en: "One player earns +25% this round." }, color: "#7BD13B", weight: 2 },
  everyone: { id: "everyone", name: { ky: "Баары жеңет", en: "Everyone Wins" }, how: { ky: "Аягына чейин калгандардын баары +150 алат.", en: "Everyone still standing gets +150." }, color: "#00C2A8", weight: 2 },
  silent: { id: "silent", name: { ky: "Унчукпас раунд", en: "Silent Round" }, how: { ky: "Сөз жок. Белгилерди гана кара.", en: "No words. Only signs." }, color: "#FFF4DC", weight: 1 },
  mirror: { id: "mirror", name: { ky: "Күзгү режими", en: "Mirror Mode" }, how: { ky: "Экран тескери оодарылат.", en: "The screen is flipped." }, color: "#3CA9FF", weight: 2 },
  speedup: { id: "speedup", name: { ky: "Убакыт кысылды", en: "Speed Up" }, how: { ky: "Таймер 30% кыска.", en: "The timer is 30% shorter." }, color: "#FF9A1F", weight: 2 },
  comeback: { id: "comeback", name: { ky: "Артта калгандардын кеги", en: "Comeback Bonus" }, how: { ky: "Төмөнкү жарым ортодон жогору ойносо, +200 алат.", en: "Bottom half: beat the round's middle for +200." }, color: "#FF7FC1", weight: 3 },
};

export const PACE: Record<Settings["pace"], number> = { fast: 0.75, normal: 1, long: 1.25 };

export const DEFAULT_SETTINGS: Settings = {
  showName: "THE CRAZY SHOW", lang: "ky", rounds: 8, maxPlayers: 50, pace: "normal", difficulty: 2,
  order: "random", games: [...GAME_IDS], mode: "solo", teamCount: 2, music: true, sfx: true, events: true,
  scoring: "classic", anonGuess: false, edu: { on: false, subjects: [], packIds: [] },
};

export const TEAMS: { name: LText; color: string }[] = [
  { name: { ky: "Кызыл калемпир", en: "Red Peppers" }, color: "#FF4B2E" },
  { name: { ky: "Көк киттер", en: "Blue Whales" }, color: "#3CA9FF" },
  { name: { ky: "Сары аарылар", en: "Yellow Bees" }, color: "#FFC814" },
  { name: { ky: "Жашыл бакалар", en: "Green Frogs" }, color: "#7BD13B" },
];

export const PLAYER_COLORS = [
  "#FF4B2E", "#FFC814", "#3CA9FF", "#7BD13B", "#FF7FC1", "#7A4DFF", "#00C2A8", "#FF9A1F", "#F4F0FF", "#B5E550", "#8FD8FF", "#D98CFF",
];
export const AVATAR_COUNT = 16;
