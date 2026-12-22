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
сүйүү|love`, 3),
];
/** Small blocklist for names and the live guess feed (stems, lower-case). */
export const BLOCKED = ["хуй", "хуе", "хуё", "пизд", "ебат", "ебан", "ебал", "бляд", "блят", "сука", "мудак", "пидор", "котогу", "көтүң", "котун", "котак", "амыңды", "сигей", "fuck", "shit", "bitch", "cunt", "nigg", "faggot", "dick"];
