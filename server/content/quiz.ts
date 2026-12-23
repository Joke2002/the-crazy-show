import type { LText } from "../../shared/types.ts";
const t = (ky: string, en: string): LText => ({ ky, en });
const same = (...x: string[]) => x.map((v) => t(v, v));
/** o[0] is always the correct option; the game shuffles. */
export interface ChoiceQ { q: LText; o: LText[] }
export const CHOICE: ChoiceQ[] = [
  { q: t("Күн системасындагы эң чоң планета?", "Biggest planet in the Solar System?"), o: [t("Юпитер", "Jupiter"), t("Сатурн", "Saturn"), t("Жер", "Earth"), t("Марс", "Mars")] },
  { q: t("Осьминогдун канча жүрөгү бар?", "How many hearts does an octopus have?"), o: [t("3", "3"), t("1", "1"), t("8", "8"), t("2", "2")] },
  { q: t("Кайсы жаныбар эң тез чуркайт?", "Fastest land animal?"), o: [t("Гепард", "Cheetah"), t("Арстан", "Lion"), t("Ат", "Horse"), t("Эртең мененки студент", "A late student")] },
  { q: t("Ысык-Көл кайсы өлкөдө?", "Which country is Lake Issyk-Kul in?"), o: [t("Кыргызстан", "Kyrgyzstan"), t("Казакстан", "Kazakhstan"), t("Монголия", "Mongolia"), t("Түркия", "Türkiye")] },
  { q: t("Адамдын эң чоң органы?", "The largest organ of the human body?"), o: [t("Тери", "Skin"), t("Боор", "Liver"), t("Жүрөк", "Heart"), t("Мээ", "Brain")] },
  { q: t("Суунун химиялык формуласы?", "Chemical formula of water?"), o: [t("H₂O", "H₂O"), t("CO₂", "CO₂"), t("O₂", "O₂"), t("NaCl", "NaCl")] },
  { q: t("Австралиянын борбору?", "Capital of Australia?"), o: [t("Канберра", "Canberra"), t("Сидней", "Sydney"), t("Мельбурн", "Melbourne"), t("Перт", "Perth")] },
  { q: t("Кайсы планетанын шакекчелери эң жакшы көрүнөт?", "Which planet is famous for its rings?"), o: [t("Сатурн", "Saturn"), t("Меркурий", "Mercury"), t("Венера", "Venus"), t("Марс", "Mars")] },
  { q: t("Манастын аты ким?", "What is the name of Manas's horse?"), o: [t("Аккула", "Akkula"), t("Тайбуурул", "Taiburyl"), t("Буцефал", "Bucephalus"), t("Гүлсары", "Gulsary")] },
  { q: t("«Мона Лизаны» ким тарткан?", "Who painted the Mona Lisa?"), o: [t("Леонардо да Винчи", "Leonardo da Vinci"), t("Пикассо", "Picasso"), t("Ван Гог", "Van Gogh"), t("Рембрандт", "Rembrandt")] },
  { q: t("Кайсы металл бөлмө температурасында суюк?", "Which metal is liquid at room temperature?"), o: [t("Сымап", "Mercury"), t("Темир", "Iron"), t("Алтын", "Gold"), t("Жез", "Copper")] },
  { q: t("Пингвиндер жапайы абалда кайда жашабайт?", "Where do penguins NOT live in the wild?"), o: [t("Арктика", "The Arctic"), t("Антарктида", "Antarctica"), t("Чили", "Chile"), t("Түштүк Африка", "South Africa")] },
  { q: t("«Жамийла» повестинин автору?", "Who wrote the story «Jamila»?"), o: [t("Чыңгыз Айтматов", "Chingiz Aitmatov"), t("Алыкул Осмонов", "Alykul Osmonov"), t("Токтогул", "Toktogul"), t("Лев Толстой", "Leo Tolstoy")] },
  { q: t("Бал аары канча канаттуу?", "How many wings does a honey bee have?"), o: [t("4", "4"), t("2", "2"), t("6", "6"), t("8", "8")] },
  { q: t("Дүйнөдөгү эң чоң океан?", "The largest ocean?"), o: [t("Тынч океан", "Pacific"), t("Атлантика", "Atlantic"), t("Инди океаны", "Indian"), t("Түндүк Муз", "Arctic")] },
  { q: t("Кайсы жаныбар тик туруп уктай алат?", "Which animal can sleep standing up?"), o: [t("Ат", "Horse"), t("Ит", "Dog"), t("Мышык", "Cat"), t("Арткы партадагы студент (уруксатсыз)", "Back-row student (unofficially)")] },
  { q: t("Адамдын канында кайсы металл бар?", "Which metal is in human blood?"), o: [t("Темир", "Iron"), t("Алтын", "Gold"), t("Күмүш", "Silver"), t("Алюминий", "Aluminium")] },
  { q: t("Манас эпосунда Манастын жубайы ким?", "Who is Manas's wife in the epic?"), o: [t("Каныкей", "Kanykei"), t("Айчүрөк", "Aichurok"), t("Чыйырды", "Chyiyrdy"), t("Жамийла", "Jamila")] },
  { q: t("Кайсы өлкөдө Мачу-Пикчу бар?", "Which country is Machu Picchu in?"), o: [t("Перу", "Peru"), t("Мексика", "Mexico"), t("Индия", "India"), t("Греция", "Greece")] },
  { q: t("Кайсы газ абада эң көп?", "Which gas is most common in air?"), o: [t("Азот", "Nitrogen"), t("Кычкылтек", "Oxygen"), t("Көмүр кычкыл газы", "Carbon dioxide"), t("Гелий", "Helium")] },
  { q: t("Кайсы планета Күнгө эң жакын?", "Which planet is closest to the Sun?"), o: [t("Меркурий", "Mercury"), t("Венера", "Venus"), t("Марс", "Mars"), t("Жер", "Earth")] },
  { q: t("Суши кайсы өлкөнүн тамагы?", "Sushi comes from which country?"), o: [t("Япония", "Japan"), t("Таиланд", "Thailand"), t("Италия", "Italy"), t("Вьетнам", "Vietnam")] },
  { q: t("Футболдо талаада бир командадан канча оюнчу болот?", "How many players does a football team field?"), o: same("11", "10", "12", "7") },
  { q: t("Комуздун канча кылы бар?", "How many strings does a komuz have?"), o: same("3", "2", "4", "6") },
  { q: t("Кыргызстандын желегинин ортосунда эмне бар?", "What is in the middle of Kyrgyzstan's flag?"), o: [t("Күн жана түндүк", "Sun and tunduk"), t("Бүркүт", "Eagle"), t("Ат", "Horse"), t("Комуз", "Komuz")] },
  { q: t("Шахматта кайсы фигура секирип өтө алат?", "Which chess piece can jump over others?"), o: [t("Ат", "Knight"), t("Пил", "Bishop"), t("Ладья", "Rook"), t("Ферзь", "Queen")] },
];
export const NUMBERS: { q: LText; a: number; min: number; max: number; unit: LText }[] = [
  { q: t("Чоң адамдын денесинде канча сөөк бар?", "How many bones are in an adult human body?"), a: 206, min: 50, max: 500, unit: t("сөөк", "bones") },
  { q: t("Эйфель мунарасынын бийиктиги канча метр (антеннасы менен)?", "How tall is the Eiffel Tower in metres (with antenna)?"), a: 330, min: 50, max: 900, unit: t("м", "m") },
  { q: t("Жеңиш чокусунун бийиктиги канча метр?", "How high is Jengish Chokusu (Victory Peak) in metres?"), a: 7439, min: 3000, max: 9000, unit: t("м", "m") },
  { q: t("Бир суткада канча мүнөт бар?", "How many minutes are in a day?"), a: 1440, min: 500, max: 3000, unit: t("мүнөт", "min") },
  { q: t("Стандарттуу пианинодо канча клавиш бар?", "How many keys does a standard piano have?"), a: 88, min: 20, max: 200, unit: t("клавиш", "keys") },
  { q: t("Ысык-Көлдүн эң терең жери болжол менен канча метр?", "Roughly how deep is Issyk-Kul at its deepest, in metres?"), a: 668, min: 50, max: 1500, unit: t("м", "m") },
  { q: t("Адам Айга биринчи жолу кайсы жылы конгон?", "In which year did humans first land on the Moon?"), a: 1969, min: 1900, max: 2020, unit: t("жыл", "") },
  { q: t("Шахмат тактасында канча чарчы бар (бардык 1×1)?", "How many 1×1 squares are on a chessboard?"), a: 64, min: 10, max: 200, unit: t("чарчы", "squares") },
];
export const ODD: { o: LText[]; why: LText }[] = [
  { o: [t("Кит", "Whale"), t("Акула", "Shark"), t("Тунец", "Tuna"), t("Форель", "Trout")], why: t("Кит — балык эмес, сүт эмүүчү.", "A whale is a mammal, not a fish.") },
  { o: [t("Python (тил)", "Python (language)"), t("Кобра", "Cobra"), t("Гадюка", "Viper"), t("Анаконда", "Anaconda")], why: t("Бул Python — программалоо тили.", "That Python is a programming language.") },
  { o: [t("Ай", "The Moon"), t("Марс", "Mars"), t("Венера", "Venus"), t("Нептун", "Neptune")], why: t("Ай — планета эмес, спутник.", "The Moon is a satellite, not a planet.") },
  { o: [t("9", "9"), t("7", "7"), t("11", "11"), t("13", "13")], why: t("9 = 3 × 3, калганы жөнөкөй сандар.", "9 = 3 × 3, the rest are primes.") },
  { o: [t("Барабан", "Drum"), t("Комуз", "Komuz"), t("Гитара", "Guitar"), t("Скрипка", "Violin")], why: t("Барабандын кылы жок.", "A drum has no strings.") },
  { o: [t("Помидор", "Tomato"), t("Сабиз", "Carrot"), t("Картошка", "Potato"), t("Пияз", "Onion")], why: t("Помидор жер астында өспөйт.", "Tomatoes don't grow underground.") },
  { o: [t("Жарганат", "Bat"), t("Бүркүт", "Eagle"), t("Үкү", "Owl"), t("Карга", "Crow")], why: t("Жарганат — канаттуу эмес, сүт эмүүчү.", "A bat is a mammal, not a bird.") },
  { o: [t("Каспий", "Caspian Sea"), t("Нил", "Nile"), t("Амазонка", "Amazon"), t("Нарын", "Naryn")], why: t("Каспий — дарыя эмес.", "The Caspian is not a river.") },
];
export const SEQ: { s: string; o: string[] }[] = [
  { s: "2, 4, 8, 16, ?", o: ["32", "24", "18", "20"] }, { s: "1, 1, 2, 3, 5, 8, ?", o: ["13", "11", "12", "16"] },
  { s: "1, 4, 9, 16, ?", o: ["25", "20", "24", "36"] }, { s: "100, 90, 81, 73, ?", o: ["66", "65", "64", "63"] },
  { s: "3, 6, 5, 10, 9, ?", o: ["18", "8", "12", "19"] }, { s: "1, 3, 6, 10, ?", o: ["15", "14", "13", "16"] },
  { s: "▲ ● ▲ ● ● ▲ ● ● ● ?", o: ["▲", "●", "■", "★"] }, { s: "5, 10, 20, 40, ?", o: ["80", "50", "60", "100"] },
];
