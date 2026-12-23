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
  /** shyrdak colours: ground, ornament, deep ornament, text, accent */
  bg: string; bg2: string; bg3: string; fg: string; accent: string;
  /** what Duudu mutters on the rules screen */
  quips: LText[];
}

/** The show itself: crimson shyrdak. */
export const SHOW_THEME = { bg: "#B80F3C", bg2: "#D42B54", bg3: "#74062F", fg: "#FFFFFF", accent: "#FFC21A" };
export const NIGHT_THEME = { bg: "#231A78", bg2: "#3429A0", bg3: "#E5388C", fg: "#FFFFFF", accent: "#FFC21A" };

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
    bg: "#E2330B", bg2: "#FA5A1E", bg3: "#8A1020", fg: "#FFFFFF", accent: "#FFC21A",
    quips: [{ ky: "«Отурбагыла, жер ысык!»", en: "“Don't sit down, the floor is hot!”" }, { ky: "«Менин бут кийимим күйдү. Чын.»", en: "“I burned my sneakers. True story.”" }],
  },
  reflex: {
    id: "reflex", name: { ky: "Рефлекс паникасы", en: "Reflex Panic" }, genre: { ky: "Реакция", en: "Reaction" },
    how: { ky: "Туура белги чыкканда гана бас. Алдамчыларга ишенбе!", en: "Tap only on the right signal. Ignore the fakes!" },
    tips: [
      { ky: "Эреже ар бир толкунда өзгөрөт.", en: "The rule changes every wave." },
      { ky: "Эрте бассаң — ошол толкундан учасың.", en: "Too early? You lose that wave." },
    ],
    seconds: 55, controls: "tap", events: [...ALWAYS, "sudden", "chaos"],
    bg: "#FFC21A", bg2: "#FFD75E", bg3: "#E2330B", fg: "#1A1030", accent: "#C4123F",
    quips: [{ ky: "«Ойлонбо. Жөн эле бас. Жок, күт!»", en: "“Don't think. Just tap. No, wait!”" }, { ky: "«Манжаң мээңден тезби?»", en: "“Is your finger faster than your brain?”" }],
  },
  draw: {
    id: "draw", name: { ky: "Жинди сүрөтчү", en: "Crazy Draw" }, genre: { ky: "Чыгармачылык", en: "Creativity" },
    how: { ky: "Бирөө тартат, калгандары тапканын жазат.", en: "One player draws, everyone else types a guess." },
    tips: [
      { ky: "Канчалык тез тапсаң, ошончолук көп упай.", en: "Faster guesses score more." },
      { ky: "Аягында эң күлкүлүү сүрөткө добуш бер.", en: "Vote for the funniest drawing at the end." },
    ],
    seconds: 90, controls: "draw", events: [...ALWAYS, "speedup"],
    bg: "#0F9BD0", bg2: "#36B6E6", bg3: "#0A5F96", fg: "#FFFFFF", accent: "#FFE04A",
    quips: [{ ky: "«Пикассо да ушинтип баштаган.»", en: "“Picasso started like this.”" }, { ky: "«Бул атпы же диванбы?»", en: "“Is that a horse or a sofa?”" }],
  },
  memory: {
    id: "memory", name: { ky: "Эс жарылуусу", en: "Memory Explosion" }, genre: { ky: "Эс тутум", en: "Memory" },
    how: { ky: "Белгилердин катарын эсте. Анан ошол эле тартипте бас.", en: "Remember the row of icons, then tap it back in order." },
    tips: [
      { ky: "Чийилген белгилер — жасалма, аларды өткөрүп жибер.", en: "Crossed-out icons are fakes, skip them." },
      { ky: "Ар бир деңгээл кыйыныраак.", en: "Every level gets harder." },
    ],
    seconds: 80, controls: "choice", events: [...ALWAYS, "speedup", "mirror", "silent"],
    bg: "#5426D1", bg2: "#6F42EC", bg3: "#2C1085", fg: "#FFFFFF", accent: "#5CF0C8",
    quips: [{ ky: "«Ачкычымды кайда койгонумду да эстебейм.»", en: "“I can't even remember where my keys are.”" }, { ky: "«Эстедиңби? Эмнени?»", en: "“Remember? Remember what?”" }],
  },
  wobble: {
    id: "wobble", name: { ky: "Түрткүлөш", en: "Wobble Wars" }, genre: { ky: "Физика комедиясы", en: "Physics comedy" },
    how: { ky: "Башкаларды аренадан түртүп чыгар. Өзүң кулаба!", en: "Shove everyone off the arena. Don't fall!" },
    tips: [
      { ky: "Джойстик — жүрүү, баскыч — сүзүү.", en: "Joystick to run, button to ram." },
      { ky: "Көк муз тайгак. Кутучаларды ал!", en: "Blue ice is slippery. Grab the crates!" },
    ],
    seconds: 60, controls: "joystick", events: [...ALWAYS, "reverse", "sudden", "chaos", "everyone", "silent", "mirror"],
    bg: "#1159CC", bg2: "#2B74E8", bg3: "#0A2F86", fg: "#FFFFFF", accent: "#FFC21A",
    quips: [{ ky: "«Кечир, досум. Бул оюн.»", en: "“Sorry, friend. It's only a game.”" }, { ky: "«Чыканагыңды даярда.»", en: "“Get those elbows ready.”" }],
  },
  dontpress: {
    id: "dontpress", name: { ky: "Баспа дейм!", en: "Don't Press That!" }, genre: { ky: "Тобокел", en: "Risk" },
    how: { ky: "Чоң баскыч бар. Эрежени оку да, өзүң чеч.", en: "One big button. Read the rule, then decide." },
    tips: [
      { ky: "Эреже ар бир жолу башка.", en: "The rule is different every time." },
      { ky: "Кээде сабырдуулук жеңет, кээде ылдамдык.", en: "Sometimes patience wins, sometimes speed." },
    ],
    seconds: 70, controls: "hold", events: [...ALWAYS, "sudden", "chaos"],
    bg: "#00917D", bg2: "#12AD96", bg3: "#005A4B", fg: "#FFFFFF", accent: "#FFD23F",
    quips: [{ ky: "«Мен баспа дедим. Угуп жатасыңбы?»", en: "“I said don't press. Are you listening?”" }, { ky: "«Баскыч сага карап жатат.»", en: "“The button is looking at you.”" }],
  },
  sound: {
    id: "sound", name: { ky: "Үн мергенчиси", en: "Sound Hunter" }, genre: { ky: "Угуу", en: "Audio" },
    how: { ky: "Чоң экрандагы үндү ук. Эмне экенин тап.", en: "Listen to the big screen. Name that sound." },
    tips: [
      { ky: "Үн угулбаса, көз баскычын бас: сүрөттөмө чыгат.", en: "Can't hear it? Tap the eye for a visual clue." },
      { ky: "Кийинчерээк үндөр аралашып кетет.", en: "Later the sounds get mixed together." },
    ],
    seconds: 75, controls: "choice", events: [...ALWAYS, "speedup"],
    bg: "#F4509F", bg2: "#FF7DBB", bg3: "#B8146B", fg: "#1A1030", accent: "#2A0F5E",
    quips: [{ ky: "«Кулагыңды жууп алдыңбы?»", en: "“Did you wash your ears?”" }, { ky: "«Жок, бул менин ичим корулдаган жок.»", en: "“No, that wasn't my stomach.”" }],
  },
  race: {
    id: "race", name: { ky: "Хаос жарышы", en: "Chaos Race" }, genre: { ky: "Жарыш", en: "Racing" },
    how: { ky: "Каарман өзү чуркайт. Солго-оңго бур, секир, ылдамда!", en: "You run by yourself. Steer, jump and boost!" },
    tips: [
      { ky: "Тосмо менен чуңкурдан секир.", en: "Jump hurdles and gaps." },
      { ky: "Сары жебелер ылдамдатат.", en: "Yellow arrows make you faster." },
    ],
    seconds: 70, controls: "race", events: [...ALWAYS, "reverse", "chaos", "everyone", "silent"],
    bg: "#35891A", bg2: "#4CA62B", bg3: "#1C5A0A", fg: "#FFFFFF", accent: "#FFC21A",
    quips: [{ ky: "«Тормоз жок. Мен алып салдым.»", en: "“No brakes. I removed them.”" }, { ky: "«Акыркы келген идиш жууйт!»", en: "“Last one does the dishes!”" }],
  },
  whoami: {
    id: "whoami", name: { ky: "Мен киммин?", en: "Who Am I?" }, genre: { ky: "Социалдык табышмак", en: "Social guessing" },
    how: { ky: "Сен жашыруун бир нерсесиң. Суроо берип, ким экениңди тап.", en: "You are secretly something. Ask questions, work out what." },
    tips: [
      { ky: "Аз суроо менен тапсаң — көп упай.", en: "Fewer questions, more points." },
      { ky: "Ысык отургучта жооп берүүчү — бүт аудитория.", en: "In the hot seat the whole room answers." },
    ],
    seconds: 85, controls: "choice", events: [...ALWAYS, "speedup"],
    bg: "#1E1A5E", bg2: "#302A92", bg3: "#E5388C", fg: "#FFFFFF", accent: "#FF9CCB",
    quips: [{ ky: "«Мен да өзүмдүн ким экенимди билбейм.»", en: "“I don't know who I am either.”" }, { ky: "«Балким сен чайнексиң. Уялба.»", en: "“Maybe you're a kettle. No shame.”" }],
  },
  quiz: {
    id: "quiz", name: { ky: "Жинди викторина", en: "Crazy Quiz Show" }, genre: { ky: "Билим жана күлкү", en: "Knowledge comedy" },
    how: { ky: "Ар суроонун шарты башка. Кээде туура жооп — ката!", en: "Every question plays differently. Sometimes right is wrong!" },
    tips: [
      { ky: "Жогорудагы шартты оку.", en: "Read the twist at the top." },
      { ky: "Тез жооп — көбүрөөк упай.", en: "Quick answers score more." },
    ],
    seconds: 85, controls: "choice", events: [...ALWAYS, "speedup"],
    bg: "#FF7A00", bg2: "#FF9A40", bg3: "#C93C00", fg: "#1A1030", accent: "#3A1FB8",
    quips: [{ ky: "«Туура жооп ката. Же туурабы?»", en: "“The right answer is wrong. Or is it?”" }, { ky: "«Гугл жардам бербейт. Мен да.»", en: "“Google won't help. Neither will I.”" }],
  },
  freeze: {
    id: "freeze", name: { ky: "Кыймылдаба!", en: "Don't Move!" }, genre: { ky: "Сабыр", en: "Self-control" },
    how: { ky: "Кармасаң чуркайсың. Дууду бурулганда коё бер!", en: "Hold to run. Let go when Duudu turns around!" },
    tips: [{ ky: "Кармалып калсаң, артка сүйрөлөсүң.", en: "Get caught and you are dragged back." }, { ky: "Дууду кээде жөн эле коркутат.", en: "Sometimes Duudu only pretends to turn." }],
    seconds: 60, controls: "hold", events: [...ALWAYS, "sudden", "chaos", "everyone", "silent"],
    bg: "#6CC6EE", bg2: "#96DBF8", bg3: "#1D6FB8", fg: "#1A1030", accent: "#C4123F",
    quips: [{ ky: "«Мен баарын көрөм. Экинчи катардагыны да.»", en: "“I see everything. You in the second row too.”" }, { ky: "«Мурдуңду кашысаң да эсептелет.»", en: "“Scratching your nose counts.”" }],
  },
  paint: {
    id: "paint", name: { ky: "Боёк согушу", en: "Paint War" }, genre: { ky: "Аймак басып алуу", en: "Territory" },
    how: { ky: "Чуркап, жерди өз тобуңдун түсүнө боё!", en: "Run and cover the floor in your squad's colour!" },
    tips: [{ ky: "Баскыч — тегерете чачат.", en: "The button splashes all around you." }, { ky: "Бөтөн боёк жабышчаак: жай басасың.", en: "Rival paint is sticky and slows you down." }],
    seconds: 50, controls: "joystick", events: [...ALWAYS, "reverse", "chaos", "silent", "mirror"],
    bg: "#7A3FF2", bg2: "#9563FF", bg3: "#FF5BA8", fg: "#FFFFFF", accent: "#FFE04A",
    quips: [{ ky: "«Апам көрсө, баарыбызды өлтүрөт.»", en: "“If my mum sees this, we're all dead.”" }, { ky: "«Бул сүрөт эмес, бул согуш!»", en: "“This isn't art, this is war!”" }],
  },
  tug: {
    id: "tug", name: { ky: "Аркан тартыш", en: "Tug of War" }, genre: { ky: "Топтук күч", en: "Team power" },
    how: { ky: "Жашылда тез-тез бас. Кызылда ТИЙБЕ!", en: "Hammer on green. Hands OFF on red!" },
    tips: [{ ky: "Кызылда баскан адам өз тобун тайгалантат.", en: "A tap on red makes your own side slip." }, { ky: "Чогуу тартсаңар гана жеңесиңер.", en: "You only win together." }],
    seconds: 65, controls: "tap", events: [...ALWAYS, "chaos", "everyone"],
    bg: "#B70F3A", bg2: "#D62A52", bg3: "#6E0530", fg: "#FFFFFF", accent: "#FFC21A",
    quips: [{ ky: "«Беш бармак жегендер, көрсөткүлө!»", en: "“Show me what lunch did for you!”" }, { ky: "«Аркан үзүлсө, мен жокмун.»", en: "“If the rope snaps, I was never here.”" }],
  },
  tower: {
    id: "tower", name: { ky: "Кыйшык мунара", en: "Crooked Tower" }, genre: { ky: "Тактык", en: "Precision" },
    how: { ky: "Блок термелет. Так үстүнө келгенде бас!", en: "The block swings. Drop it right on top!" },
    tips: [{ ky: "Так койсоң, блок кайра кеңейет.", en: "A perfect drop makes the block wider again." }, { ky: "Тийбей калса — үч кабат кулайт.", en: "Miss it and three floors collapse." }],
    seconds: 48, controls: "tap", events: [...ALWAYS, "sudden", "chaos", "speedup", "silent"],
    bg: "#34106E", bg2: "#4E2196", bg3: "#FF7A00", fg: "#FFFFFF", accent: "#FFC21A",
    quips: [{ ky: "«Пизадагылар силерге суктанат.»", en: "“They envy you in Pisa.”" }, { ky: "«Инженер болом дегендер, келгиле.»", en: "“Future engineers, step forward.”" }],
  },
  bluff: {
    id: "bluff", name: { ky: "Калп детектору", en: "Lie Detector" }, genre: { ky: "Блеф жана коюм", en: "Bluff and bet" },
    how: { ky: "Үч сүйлөмдүн бири башкача. Аны таап, упай сай!", en: "One of three is different. Find it and place your bet!" },
    tips: [{ ky: "Ишенсең 3 сай. Жаңылсаң — жарымын жоготосуң.", en: "Sure? Bet 3. Wrong? You lose half the bet." }, { ky: "Кээде калпты, кээде чындыкты издейсиң. Окуп ал!", en: "Sometimes you hunt the lie, sometimes the truth. Read it!" }],
    seconds: 95, controls: "choice", events: [...ALWAYS, "sudden", "speedup"],
    bg: "#0B5B49", bg2: "#107A62", bg3: "#FFC21A", fg: "#FFFFFF", accent: "#FFC21A",
    quips: [{ ky: "«Мен эч качан калп айтпайм. Бул — калп.»", en: "“I never lie. That was a lie.”" }, { ky: "«Интернетте жазылган болсо, чын эмеспи?»", en: "“It was on the internet, so it's true, right?”" }],
  },
  herd: {
    id: "herd", name: { ky: "Бир ойдобузбу?", en: "Same Brain" }, genre: { ky: "Топтун ою", en: "Group mind" },
    how: { ky: "Туура жооп жок. Көпчүлүк эмнени тандаарын тап!", en: "No right answers. Guess what most people pick!" },
    tips: [{ ky: "Өзүңдү эмес, залды ойлон.", en: "Think of the room, not of yourself." }, { ky: "Жалгыз калсаң — экранда атың чыгат.", en: "Pick alone and your name goes on screen." }],
    seconds: 75, controls: "choice", events: [...ALWAYS, "speedup"],
    bg: "#C3DE1A", bg2: "#D8EF4F", bg3: "#5E7A00", fg: "#1A1030", accent: "#B8146B",
    quips: [{ ky: "«Мен да ошентип ойлогом! …Калп.»", en: "“I thought so too! …Lie.”" }, { ky: "«Коңшуңдун башына кир. Акырын.»", en: "“Get inside your neighbour's head. Gently.”" }],
  },
};

export const GAME_IDS = Object.keys(GAMES) as GameId[];

export interface EventMeta { id: EventId; name: LText; how: LText; color: string; weight: number }

export const EVENTS: Record<EventId, EventMeta> = {
  double: { id: "double", name: { ky: "Эки эсе упай", en: "Double Points" }, how: { ky: "Бул раунддун бардык упайы ×2.", en: "Everything this round counts twice." }, color: "#FFC21A", weight: 3 },
  reverse: { id: "reverse", name: { ky: "Тескери башкаруу", en: "Reverse Controls" }, how: { ky: "Раунддун ортосунда солго — оңго болуп калат!", en: "Mid-round, left becomes right!" }, color: "#7A4DFF", weight: 2 },
  sudden: { id: "sudden", name: { ky: "Бир гана мүмкүнчүлүк", en: "Sudden Death" }, how: { ky: "Бир ката кымбатка турат.", en: "One mistake costs a lot." }, color: "#EE3A24", weight: 2 },
  chaos: { id: "chaos", name: { ky: "Хаос режими", en: "Chaos Mode" }, how: { ky: "Баары тезирээк болот.", en: "Everything runs faster." }, color: "#FF7FC1", weight: 2 },
  lucky: { id: "lucky", name: { ky: "Бактылуу оюнчу", en: "Lucky Player" }, how: { ky: "Бир оюнчу бул раундда +25% алат.", en: "One player earns +25% this round." }, color: "#7BD13B", weight: 2 },
  everyone: { id: "everyone", name: { ky: "Баары жеңет", en: "Everyone Wins" }, how: { ky: "Аягына чейин калгандардын баары +150 алат.", en: "Everyone still standing gets +150." }, color: "#00C2A8", weight: 2 },
  silent: { id: "silent", name: { ky: "Унчукпас раунд", en: "Silent Round" }, how: { ky: "Сөз жок. Белгилерди гана кара.", en: "No words. Only signs." }, color: "#FFFAF2", weight: 1 },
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
  { name: { ky: "Кызыл калемпир", en: "Red Peppers" }, color: "#EE3A24" },
  { name: { ky: "Көк киттер", en: "Blue Whales" }, color: "#3CA9FF" },
  { name: { ky: "Сары аарылар", en: "Yellow Bees" }, color: "#FFC21A" },
  { name: { ky: "Жашыл бакалар", en: "Green Frogs" }, color: "#7BD13B" },
];

export const PLAYER_COLORS = [
  "#EE3A24", "#FFC21A", "#3CA9FF", "#7BD13B", "#FF7FC1", "#7A4DFF", "#00C2A8", "#FF9A1F", "#F4F0FF", "#B5E550", "#8FD8FF", "#D98CFF",
];
export const AVATAR_COUNT = 16;
