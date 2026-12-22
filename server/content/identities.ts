import type { LText } from "../../shared/types.ts";
const t = (ky: string, en: string): LText => ({ ky, en });
export const QUESTIONS = {
  alive: t("Тирүүбү?", "Is it alive?"),
  big: t("Унаадан чоңбу?", "Bigger than a car?"),
  home: t("Үйдөн табылабы?", "Found in a home?"),
  electric: t("Токко муктажбы?", "Needs electricity?"),
  flies: t("Асманда учабы?", "Can it fly?"),
  edible: t("Жесе болобу?", "Can you eat it?"),
  real: t("Чын жашоодо барбы?", "Does it really exist?"),
  touch: t("Кол менен кармаса болобу?", "Can you touch it?"),
  scary: t("Коркунучтуубу?", "Is it scary?"),
  legs: t("Буту барбы?", "Does it have legs?"),
  person: t("Адамбы?", "Is it a person?"),
  noise: t("Үн чыгарабы?", "Does it make noise?"),
} as const;
export type QKey = keyof typeof QUESTIONS;
export const Q_KEYS = Object.keys(QUESTIONS) as QKey[];
export interface Identity { id: string; n: LText; yes: QKey[]; clue: LText }
export const IDENTITIES: Identity[] = [
  { id: "dragon", n: t("Ажыдаар", "Dragon"), yes: ["alive", "big", "flies", "scary", "legs", "noise", "touch"], clue: t("Оозунан от чыгат, бирок тамеки тартпайт.", "Breathes fire but never smokes.") },
  { id: "kettle", n: t("Электр чайнек", "Electric kettle"), yes: ["home", "electric", "real", "touch", "noise"], clue: t("Жатакананын эң маанилүү мүчөсү.", "The most important member of any dorm.") },
  { id: "wifi", n: t("Wi-Fi", "Wi-Fi"), yes: ["home", "electric", "real"], clue: t("Көрүнбөйт. Жок болгондо баары жинденет.", "Invisible. Everyone panics when it's gone.") },
  { id: "exam", n: t("Экзамен", "Exam"), yes: ["real", "scary"], clue: t("Бир түндө даярдансаң болот деп ойлойсуң.", "You think one night is enough to prepare.") },
  { id: "grandma", n: t("Чоң эне", "Grandma"), yes: ["alive", "home", "real", "touch", "legs", "person", "noise"], clue: t("«Арыктап кетипсиң» деп дагы бир табак берет.", "Says you look thin and refills your plate.") },
  { id: "mosquito", n: t("Чиркей", "Mosquito"), yes: ["alive", "home", "flies", "real", "touch", "legs", "noise"], clue: t("Түнкү саат үчтө кулагыңа ырдайт.", "Sings into your ear at 3 a.m.") },
  { id: "plane", n: t("Учак", "Aeroplane"), yes: ["big", "electric", "flies", "real", "touch", "noise"], clue: t("Ичинде тамак кичинекей, терезе андан да кичине.", "Tiny meals, even tinier windows.") },
  { id: "watermelon", n: t("Дарбыз", "Watermelon"), yes: ["home", "edible", "real", "touch"], clue: t("Сатып алганда баары аны чапкылап көрөт.", "Everyone slaps it before buying.") },
  { id: "zombie", n: t("Зомби", "Zombie"), yes: ["scary", "legs", "person", "noise", "touch"], clue: t("Сабак саат 8де болгондогу студентке окшош.", "Looks like a student at an 8 a.m. lecture.") },
  { id: "elephant", n: t("Пил", "Elephant"), yes: ["alive", "big", "real", "touch", "legs", "noise"], clue: t("Мурду менен душка түшөт.", "Showers with its nose.") },
  { id: "chair", n: t("Отургуч", "Chair"), yes: ["home", "real", "touch", "legs"], clue: t("Төрт буту бар, бирок эч жакка барбайт.", "Four legs, goes nowhere.") },
  { id: "eagle", n: t("Бүркүт", "Eagle"), yes: ["alive", "flies", "real", "touch", "legs", "noise", "scary"], clue: t("Көзү сенин камераңдан жакшы.", "Better eyesight than your camera.") },
  { id: "santa", n: t("Аяз Ата", "Santa Claus"), yes: ["flies", "touch", "legs", "person", "noise"], clue: t("Жылына бир эле жолу иштейт.", "Works one night a year.") },
  { id: "teacher", n: t("Мугалим", "Teacher"), yes: ["alive", "real", "touch", "legs", "person", "noise", "scary"], clue: t("«Акыркы парта, силерге айтып жатам!»", "“Back row, I'm talking to you!”") },
  { id: "sock", n: t("Жоголгон байпак", "Lost sock"), yes: ["home", "real", "touch"], clue: t("Кир жуугуч машина аны жеп койгон.", "The washing machine ate it.") },
  { id: "volcano", n: t("Вулкан", "Volcano"), yes: ["big", "real", "scary", "noise"], clue: t("Ачуусу келсе бүт шаар качат.", "When it's angry, the whole town runs.") },
  { id: "ghost", n: t("Арбак", "Ghost"), yes: ["home", "flies", "scary", "noise"], clue: t("Дубалдан өтөт, бирок ижара төлөбөйт.", "Walks through walls, pays no rent.") },
  { id: "chicken", n: t("Тоок", "Chicken"), yes: ["alive", "edible", "real", "touch", "legs", "noise"], clue: t("Канаты бар, бирок учканы уят.", "Has wings, flies terribly.") },
];
