import type { LText } from "@/shared/types";
const E: Record<string, LText> = {
  noRoom: { ky: "Мындай бөлмө жок. Кодду текшер.", en: "No such room. Check the code." }, full: { ky: "Бөлмө толуп калды.", en: "The room is full." }, locked: { ky: "Алып баруучу бөлмөнү кулпулап койду.", en: "The host has locked the room." },
  nick: { ky: "Атыңды жаз.", en: "Type a nickname." }, rude: { ky: "Башка ат танда.", en: "Pick another name." }, rate: { ky: "Өтө көп аракет. Бир аз күтө тур.", en: "Too many tries. Wait a moment." }, timeout: { ky: "Сервер жооп берген жок. Интернетти текшер.", en: "No answer from the server. Check the connection." },
  noPlayers: { ky: "Азырынча эч ким кирген жок.", en: "Nobody has joined yet." }, busy: { ky: "Азыр болбойт, шоу жүрүп жатат.", en: "Not now, the show is running." }, badLogin: { ky: "Логин же сырсөз туура эмес.", en: "Wrong login or password." }, taken: { ky: "Бул логин бош эмес.", en: "That login is taken." }, badForm: { ky: "Талааларды текшер: бир жери туура эмес толтурулган.", en: "Check the fields: something is not filled in correctly." }, gone: { ky: "Сен бул бөлмөдө жоксуң. Кайра кир.", en: "You are no longer in this room. Join again." },
};
export const errText = (e: unknown): LText => E[(e as Error)?.message] ?? { ky: "Бир нерсе бузулду. Кайра аракет кыл.", en: "Something broke. Try again." };
