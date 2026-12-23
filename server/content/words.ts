import type { LText } from "../../shared/types.ts";
const w = (s: string, level: 1 | 2 | 3) => s.trim().split("\n").map((l) => { const [ky, en] = l.split("|"); return { w: { ky: ky.trim(), en: en.trim() } as LText, level }; });
export const DRAW_WORDS = [
  ...w(`мышык|cat
үй|house
күн|sun
гүл|flower
жылан|snake
пицца|pizza
велосипед|bicycle
жөргөмүш|spider
балмуздак|ice cream
көз айнек|glasses
кеме|ship
балык|fish
шар|balloon
кар киши|snowman
бакай|frog
саат|clock
автобус|bus
китеп|book
алма|apple
шляпа|cap
кактус|cactus
робот|robot`, 1),
  ...w(`ажыдаар|dragon
боз үй|yurt
комуз|komuz
студент|student
арбак|ghost
көпүрө|bridge
вулкан|volcano
пингвин|penguin
лифт|elevator
тамак ашкана|canteen
калпак|hat
уктап калуу|sleeping
селфи|selfie
каратэ|karate
көк бөрү|kok-boru
бүркүт|eagle
самокат|scooter
көбүк|bubble
динозавр|dinosaur
тиш доктор|dentist
космонавт|astronaut
наушник|headphones
бассейн|swimming pool
тойчу|wedding singer
маймыл|monkey
коркулдоо|snoring
баскетбол|basketball
пират|pirate
төө|camel
ракета|rocket
осьминог|octopus`, 2),
  ...w(`сессия|exam
интернет жок|no internet
чоң апа|grandma
кечигүү|being late
тойдогу бий|wedding dance
көчкү|avalanche
стипендия|scholarship
зомби|zombie
кыжырдануу|anger
жатакана|dormitory
вай-фай|wifi
сүйүү|love
тыгын|traffic jam
көрүнбөс адам|invisible man
уйкусуз түн|sleepless night
карыз|debt
эшек миңген декан|dean on a donkey
дедлайн|deadline
студент кышында|student in winter
арткы парта|back row
физрук|PE teacher
селфи алган мышык|cat taking a selfie
жалкоолук|laziness`, 3),
];
/** Small blocklist for names and the live guess feed (stems, lower-case). */
export const BLOCKED = ["хуй", "хуе", "хуё", "пизд", "ебат", "ебан", "ебал", "бляд", "блят", "сука", "мудак", "пидор", "котогу", "көтүң", "котун", "котак", "амыңды", "сигей", "fuck", "shit", "bitch", "cunt", "nigg", "faggot", "dick"];
