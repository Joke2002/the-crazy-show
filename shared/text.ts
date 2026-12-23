import type { AchievementId, AwardId, HighlightType, LText, SubjectId } from "./types.ts";
export const AWARDS: Record<AwardId, LText> = {
  legend: { ky: "Легенда", en: "The Legend" },
  comeback: { ky: "Кайра жаралуу падышасы", en: "The Comeback King" },
  speed: { ky: "Ылдамдык жини", en: "The Speed Demon" },
  lucky: { ky: "Жолу болгон", en: "The Lucky One" },
  chaos: { ky: "Хаос чебери", en: "The Chaos Master" },
  funny: { ky: "Эң күлкүлүү оюнчу", en: "The Funniest Player" },
  unpredictable: { ky: "Эң күтүүсүз", en: "The Most Unpredictable" },
  survivor: { ky: "Акыркы аман калган", en: "The Last Survivor" },
};
export const ACHIEVEMENTS: Record<AchievementId, { n: LText; d: LText; icon: string }> = {
  firstWin: { n: { ky: "Биринчи жеңиш", en: "First Victory" }, d: { ky: "Шоуну биринчи орун менен бүтүр", en: "Finish a show in first place" }, icon: "crown" },
  tenGames: { n: { ky: "Он шоу", en: "Ten Games Played" }, d: { ky: "10 шоуга катыш", en: "Take part in 10 shows" }, icon: "pizza" },
  impossibleComeback: { n: { ky: "Мүмкүн эмес кайтуу", en: "Impossible Comeback" }, d: { ky: "Төмөнкү чейректен үчтүккө кир", en: "Go from the bottom quarter to the top three" }, icon: "rocket" },
  perfectReflex: { n: { ky: "Кемчиликсиз рефлекс", en: "Perfect Reflex" }, d: { ky: "Рефлекс паникасында баарын катасыз бас", en: "A flawless Reflex Panic" }, icon: "bolt" },
  unluckyLegend: { n: { ky: "Жолу жок легенда", en: "Unlucky Legend" }, d: { ky: "Акыркы орунда бүтүр, бирок баарында ойно", en: "Finish last without skipping a round" }, icon: "sock" },
  chaosSurvivor: { n: { ky: "Хаостон аман калган", en: "Chaos Survivor" }, d: { ky: "Лава же аренада бир да жолу кулаба", en: "Finish an arena game without falling" }, icon: "umbrella" },
  artist: { n: { ky: "Сүрөтчү", en: "The Artist" }, d: { ky: "Сүрөтүң эң көп добуш алсын", en: "Win the drawing vote" }, icon: "flower" },
  goldenEar: { n: { ky: "Алтын кулак", en: "Golden Ear" }, d: { ky: "Үн мергенчисинде баарын тап", en: "Name every sound" }, icon: "bell" },
  elephantMemory: { n: { ky: "Пилдин эси", en: "Elephant Memory" }, d: { ky: "Эс жарылуусун катасыз өт", en: "A flawless Memory Explosion" }, icon: "gem" },
  koMachine: { n: { ky: "Түртмө машина", en: "KO Machine" }, d: { ky: "Бир раундда 3 адамды кулат", en: "Knock out 3 players in one round" }, icon: "bomb" },
};
export const SUBJECTS: Record<SubjectId, LText> = {
  programming: { ky: "Программалоо", en: "Programming" }, math: { ky: "Математика", en: "Mathematics" },
  physics: { ky: "Физика", en: "Physics" }, history: { ky: "Тарых", en: "History" },
  languages: { ky: "Англис тили", en: "English" }, cs: { ky: "Информатика", en: "Computer science" },
};
const f = (ky: string, en: string): LText => ({ ky, en });
/** {0}, {1} are player names; {key} comes from the event data. */
export const HIGHLIGHTS: Record<HighlightType, LText> = {
  lastSecondFall: f("{0} бүтөөргө {s} секунд калганда кулап түштү", "{0} fell with {s} seconds to go"),
  comeback: f("{0} бир раундда {n} орун жогору секирди", "{0} jumped {n} places in one round"),
  missedObvious: f("{0} эң жөнөкөй белгини көрбөй калды", "{0} missed the most obvious signal"),
  closeCall: f("{0} бүтөөргө {s} секунд калганда үлгүрдү", "{0} made it with {s} seconds left"),
  helpedEnemy: f("{0} кулап баратып {1} үчүн упай алып берди", "{0} fell and handed the points to {1}"),
  tripleKo: f("{0} бир раундда {n} адамды аренадан учурду", "{0} threw {n} players off the arena"),
  photoFinish: f("{0} {1} дегенди {ms} мс менен артка калтырды", "{0} beat {1} by {ms} ms"),
  lightning: f("{0} {ms} мсте басты. Бул адамбы?", "{0} reacted in {ms} ms. Human?"),
  nobody: f("Эч ким туура баскан жок. Бир да адам!", "Not one person got it right. Nobody!"),
  funnyGuess: f("{0}: «{text}». Туура жооп «{word}» болчу", "{0} guessed “{text}”. It was “{word}”"),
  soloWin: f("Жалгыз {0} гана туура жооп берди", "Only {0} got it right"),
  ghostRevenge: f("Арбак {0} {1} дегенди лавага түшүрдү", "Ghost {0} dropped {1} into the lava"),
  perfect: f("{0} бир да ката кетирген жок", "{0} did not make a single mistake"),
};
export function fillHighlight(h: { type: HighlightType; players: { nick: string }[]; data: Record<string, string | number> }, lang: "ky" | "en"): string {
  return HIGHLIGHTS[h.type][lang].replace(/\{(\w+)\}/g, (_, k: string) => (/^\d$/.test(k) ? h.players[+k]?.nick ?? "?" : String(h.data[k] ?? "")));
}
export const JOKES: LText[] = [
  f("Реклама жок. Биз бай эмеспиз.", "No ads. We are not that rich."),
  f("Утулгандар эртең сабакка келбей койсо болот. Тамаша, келгиле.", "Losers may skip class tomorrow. Kidding. Show up."),
  f("Телефонуңду ыргытпа. Ал сеникиби? Анда өзүң бил.", "Don't throw the phone. Is it yours? Then fine."),
  f("Жеңүүчүнү ата-энесине айтып коёбуз.", "We will tell the winner's parents."),
  f("Мен бул оюнду ойлоп таптым. Мен да түшүнбөйм.", "I invented this game. I don't get it either."),
  f("Терең дем ал. Дагы. Болду, кеттик!", "Breathe in. Again. Enough, go!"),
  f("Кимдир бирөө азыр кыйкырды. Мага жакты.", "Somebody just screamed. I liked it."),
  f("Кийинки оюн оңой. (Калп.)", "The next game is easy. (Lie.)"),
  f("Акыркы орун дагы орун.", "Last place is still a place."),
  f("Батарея 5%? Баатырлар ошентип ойнойт.", "5% battery? That's how heroes play."),
  f("Ким «мен утулсам да болот» десе, ал калп айтат.", "Whoever says “I don't mind losing” is lying."),
  f("Мен силердин жоопторуңарды окудум. Врачка көрүнөм.", "I read your answers. I am seeing a doctor."),
  f("Телефонуң ысып кеттиби? Демек, ал да тырышып жатат.", "Phone getting hot? It is trying too."),
  f("Декан келе жатат! …Жок, көлөкө экен. Улантабыз.", "The dean is coming! …No, a shadow. Carry on."),
  f("Биринчи орун — убактылуу. Акыркы орун — чын достук.", "First place is temporary. Last place is a lifestyle."),
  f("Сен күлдүң. Мен көрдүм.", "You laughed. I saw it."),
  f("Эгер эч нерсе түшүнбөсөң — баары пландагыдай.", "If you understand nothing, all is going to plan."),
  f("Жаныңдагыга кара. Ал сенин атаандашың. Жылмай.", "Look at your neighbour. That's your rival. Smile."),
  f("Бул шоуну үч мышык жана бир инженер жасаган.", "This show was built by three cats and one engineer."),
  f("Кийинки раундда бирөө кыйкырат. Мен билем, ким.", "Someone will scream next round. I know who."),
  f("Илимий факт: Дууду дайыма туура айтат. Булак: Дууду.", "Scientific fact: Duudu is always right. Source: Duudu."),
  f("Суу ичтиңби? Ич. Мен күтөм. Болду, күттүм.", "Had some water? Drink. I'll wait. Done waiting."),
  f("Утуп жаткандар, жалынуу башталсын.", "Leaders, you may start bragging."),
  f("Калгандарга: план Б бар. Биз аны билбейбиз.", "Everyone else: there is a plan B. We don't know it."),
  f("Ушул раунддан кийин баары өзгөрөт. Же өзгөрбөйт.", "After this round everything changes. Or not."),
  f("Мугалим да ойноп жатабы? Оой, эсепке ал!", "Is the teacher playing too? Mark that down!"),
];
export const LOSE_LINES: LText[] = [
  f("Бул жеңилүү эмес, бул — жаңы стратегия.", "That's not losing, that's a new strategy."), f("Экран күнөөлүү. Мен күбөмүн.", "Blame the screen. I'm your witness."),
  f("Легендалар да ушинтип баштаган.", "Legends started like this."), f("Сен бизди күлдүрдүң. Бул да өнөр.", "You made us laugh. That's a talent."),
  f("Кийинкисинде баарын таң калтырасың.", "You'll shock them next round."), f("Манжаң чарчадыбы? Экинчисин ал.", "Finger tired? Use the other one."),
  f("Нөл да сан. Болгондо да жуп.", "Zero is a number too. An even one."), f("Мен сенде бир нерсе бар дегем. Издеп жатам.", "I said you've got something. Still looking."),
];
export const WIN_LINES: LText[] = [
  f("Оттой жанып турасың!", "You're on fire!"), f("Калгандар азыр сага ачууланып жатат.", "The others are mad at you now."), f("Бул кокустукпу же таланты?", "Luck or talent?"),
  f("Дууду сага кол чаап жатат.", "Duudu is clapping for you."), f("Ушинтип кете берсең, автограф даярда.", "Keep it up and prepare autographs."), f("Чемпиондун жыты келип жатат.", "I smell a champion."),
];
export const WAIT_LINES: LText[] = [
  f("Барабан айланып жатат…", "The wheel is spinning…"), f("Жакшы көргөн оюнуң чыксын деп тиле!", "Wish for your favourite!"), f("Дем ал. Бири чыгат азыр…", "Breathe. Here it comes…"), f("Кокустук тандап жатат. Ага ишенбе.", "Chance is choosing. Don't trust it."),
];
