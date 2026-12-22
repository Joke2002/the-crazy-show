import type { LText, SubjectId } from "../../shared/types.ts";
const t = (ky: string, en: string): LText => ({ ky, en });
export type EduQ =
  | { k: "choice"; q: LText; o: LText[]; code?: string }
  | { k: "tf"; q: LText; a: boolean; code?: string }
  | { k: "word"; w: LText };
const same = (...xs: string[]) => xs.map((x) => t(x, x));
/** o[0] is correct. Statements ("tf") feed Don't Press That!, words feed Crazy Draw, choices feed the quiz. */
export const EDU: Record<SubjectId, EduQ[]> = {
  programming: [
    { k: "choice", q: t("Бул код эмнени чыгарат?", "What does this print?"), code: "x = [1, 2, 3]\nprint(x[-1])", o: [t("3", "3"), t("1", "1"), t("Ката", "Error"), t("-1", "-1")] },
    { k: "choice", q: t("Ката кайда?", "Where is the bug?"), code: "for i in range(5)\n    print(i)", o: [t("Кош чекит жок", "Missing colon"), t("range ката", "range is wrong"), t("print ката", "print is wrong"), t("Ката жок", "No bug")] },
    { k: "choice", q: t("Жыйынтыгы кандай?", "What is the result?"), code: "print('2' + '2')", o: [t("22", "22"), t("4", "4"), t("Ката", "Error"), t("2", "2")] },
    { k: "choice", q: t("Бул цикл канча жолу иштейт?", "How many times does this loop run?"), code: "i = 0\nwhile i < 3:\n    i += 1", o: [t("3", "3"), t("2", "2"), t("4", "4"), t("Чексиз", "Forever")] },
    { k: "tf", q: t("Python'до тизменин индекси 0дөн башталат", "Python lists start at index 0"), a: true },
    { k: "tf", q: t("HTML — программалоо тили, анда цикл бар", "HTML is a language with loops"), a: false },
    { k: "tf", q: t("== белгиси маанилерди салыштырат", "== compares two values"), a: true },
    { k: "word", w: t("цикл", "loop") }, { k: "word", w: t("баг", "bug") }, { k: "word", w: t("массив", "array") },
  ],
  math: [
    { k: "choice", q: t("15% × 200 = ?", "15% of 200 = ?"), o: same("30", "15", "35", "300") },
    { k: "choice", q: t("Үч бурчтуктун бурчтарынын суммасы?", "Sum of a triangle's angles?"), o: same("180°", "360°", "90°", "270°") },
    { k: "choice", q: t("2⁵ = ?", "2⁵ = ?"), o: same("32", "10", "25", "64") },
    { k: "choice", q: t("x² = 49 болсо, оң x?", "If x² = 49, positive x is?"), o: same("7", "24", "9", "14") },
    { k: "tf", q: t("0 — жуп сан", "0 is an even number"), a: true },
    { k: "tf", q: t("π так 3,14кө барабар", "π is exactly 3.14"), a: false },
    { k: "tf", q: t("1 — жөнөкөй сан", "1 is a prime number"), a: false },
    { k: "word", w: t("үч бурчтук", "triangle") }, { k: "word", w: t("график", "graph") }, { k: "word", w: t("пирамида", "pyramid") },
  ],
  physics: [
    { k: "choice", q: t("Вакуумда канат менен балка бирге түшсө, кайсынысы биринчи жетет?", "A feather and a hammer fall in a vacuum. Which lands first?"), o: [t("Бирге жетет", "Same time"), t("Балка", "Hammer"), t("Канат", "Feather"), t("Экөө тең учат", "Both float")] },
    { k: "choice", q: t("Күчтүн бирдиги?", "Unit of force?"), o: [t("Ньютон", "Newton"), t("Джоуль", "Joule"), t("Ватт", "Watt"), t("Паскаль", "Pascal")] },
    { k: "choice", q: t("Топ тик өйдө ыргытылды. Эң бийик чекитте ылдамдыгы?", "A ball is thrown straight up. Its speed at the top?"), o: [t("0", "0"), t("Эң чоң", "Maximum"), t("9,8 м/с", "9.8 m/s"), t("Өзгөрбөйт", "Unchanged")] },
    { k: "tf", q: t("Жарык үндөн тез", "Light is faster than sound"), a: true },
    { k: "tf", q: t("Айда тартылуу күчү жок", "There is no gravity on the Moon"), a: false },
    { k: "tf", q: t("Үн вакуумда тарабайт", "Sound cannot travel through a vacuum"), a: true },
    { k: "word", w: t("магнит", "magnet") }, { k: "word", w: t("маятник", "pendulum") }, { k: "word", w: t("атом", "atom") },
  ],
  history: [
    { k: "choice", q: t("Кыргызстан көз карандысыздыкты кайсы жылы жарыялаган?", "When did Kyrgyzstan declare independence?"), o: same("1991", "1989", "1993", "2005") },
    { k: "choice", q: t("Экинчи дүйнөлүк согуш кайсы жылы бүткөн?", "When did World War II end?"), o: same("1945", "1939", "1941", "1950") },
    { k: "choice", q: t("Алай ханышасы атанган ким?", "Who was known as the Queen of the Alai?"), o: [t("Курманжан датка", "Kurmanjan Datka"), t("Клеопатра", "Cleopatra"), t("Каныкей", "Kanykei"), t("Екатерина II", "Catherine II")] },
    { k: "choice", q: t("Гиза пирамидалары кайда?", "Where are the pyramids of Giza?"), o: [t("Египет", "Egypt"), t("Мексика", "Mexico"), t("Ирак", "Iraq"), t("Греция", "Greece")] },
    { k: "tf", q: t("Улуу Жибек жолу Ош аркылуу өткөн", "The Silk Road passed through Osh"), a: true },
    { k: "tf", q: t("Наполеон Америка Кошмо Штаттарынын президенти болгон", "Napoleon was a US president"), a: false },
    { k: "word", w: t("рыцарь", "knight") }, { k: "word", w: t("пирамида", "pyramid") }, { k: "word", w: t("кербен", "caravan") },
  ],
  languages: [
    { k: "choice", q: t("«Library» деген эмне?", "What is a «library»?"), o: [t("Китепкана", "Place with books"), t("Эркиндик", "Freedom"), t("Дүкөн", "Bookshop"), t("Мектеп", "School")] },
    { k: "choice", q: t("Туура жазылганын тап", "Pick the correct spelling"), o: same("beautiful", "beautifull", "beatiful", "beutiful") },
    { k: "choice", q: t("«Go» этишинин өткөн чагы?", "Past tense of «go»?"), o: same("went", "goed", "gone", "going") },
    { k: "choice", q: t("«Always» деген сөздүн карама-каршысы?", "Opposite of «always»?"), o: same("never", "often", "sometimes", "every") },
    { k: "tf", q: t("«Children» — «child» сөзүнүн көптүк түрү", "«Children» is the plural of «child»"), a: true },
    { k: "tf", q: t("«Actually» — «азыркы учурда» дегенди билдирет", "«Actually» means «at the moment»"), a: false },
    { k: "word", w: t("сөздүк", "dictionary") }, { k: "word", w: t("котормочу", "translator") },
  ],
  cs: [
    { k: "choice", q: t("1 байтта канча бит бар?", "How many bits in a byte?"), o: same("8", "2", "16", "1024") },
    { k: "choice", q: t("LIFO принциби менен иштейт:", "Which one is LIFO?"), o: [t("Стек", "Stack"), t("Кезек", "Queue"), t("Дарак", "Tree"), t("Граф", "Graph")] },
    { k: "choice", q: t("Экилик 101 = ондук ?", "Binary 101 = decimal ?"), o: same("5", "3", "6", "101") },
    { k: "choice", q: t("Веб-сайттын IP дарегин ким табат?", "What turns a site name into an IP?"), o: same("DNS", "HTML", "USB", "GPU") },
    { k: "tf", q: t("RAM өчүргөндө маалыматты сактап калат", "RAM keeps its data after power-off"), a: false },
    { k: "tf", q: t("Бинардык издөө үчүн тизме иреттелген болушу керек", "Binary search needs sorted data"), a: true },
    { k: "word", w: t("сервер", "server") }, { k: "word", w: t("вирус", "virus") }, { k: "word", w: t("дарак", "tree") },
  ],
};
