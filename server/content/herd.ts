import type { LText } from "../../shared/types.ts";
const L = (s: string): { q: LText; o: LText[] }[] => s.trim().split("\n").map((l) => { const [ky, en] = l.split(" || ").map((x) => x.split(" | ")); return { q: { ky: ky[0].trim(), en: en[0].trim() }, o: [1, 2, 3, 4].map((i) => ({ ky: ky[i].trim(), en: en[i].trim() })) }; });
/** There is no correct answer: players try to match the majority. */
export const HERD = L(`
Студенттин негизги тамагы эмне? | Лапша | Самсы | Аба | Чай менен нан || What do students live on? | Instant noodles | Samsa | Air | Tea and bread
Сабакка кечиккенде эң көп айтылган шылтоо? | Тыгын болду | Ойготкуч чалган жок | Автобус өтүп кетти | Лифт бузулду || Most common excuse for being late? | Traffic | The alarm didn't ring | I missed the bus | The lift broke
Зачет алдындагы түндө эмне кыласың? | Окуйм | Сериал көрөм | Ыйлайм | Уктайм || The night before an exam you… | Study | Watch a series | Cry | Sleep
Ээн аралга бир нерсе алсаң? | Телефон | Казан | Чоң энем | Подушка || One thing for a desert island? | Phone | A big pot | My grandma | A pillow
Кайсы супер күч керек? | Учуу | Көрүнбөй калуу | Убакытты токтотуу | Ой окуу || Which superpower? | Flying | Invisibility | Stopping time | Mind reading
Мугалим «суроо барбы?» десе? | Жерди карайм | Баш ийкейм | Телефонго карайм | Суроо берем || The teacher says “Any questions?” | I look at the floor | I nod wisely | I check my phone | I ask one
Эң коркунучтуу сөз кайсы? | Дедлайн | «Сүйлөшүшүбүз керек» | Экзамен | Wi-Fi өчтү || Scariest words? | Deadline | “We need to talk” | Exam | No Wi-Fi
Саат эртең мененки алтыда сен кимсиң? | Зомби | Таш | Чымчык | Жок адаммын || Who are you at 6 a.m.? | A zombie | A rock | A bird | I don't exist
Тойдо биринчи эмнеге жүгүрөсүң? | Этке | Салатка | Бийге | Эшикке || First thing you run to at a wedding? | The meat | The salads | The dance floor | The exit
Стипендия түштү. Биринчи иш? | Тамак | Карызды төлөө | Кийим | Бир күндө бүтүрүү || Scholarship arrived. First move? | Food | Pay my debts | Clothes | Spend it all in a day
Кайсы жаныбар сабакка келсе жакшы окуйт? | Үкү | Мышык | Эшек | Маймыл || Which animal would ace your class? | Owl | Cat | Donkey | Monkey
Чоң апанын эң күчтүү куралы? | Чокой | Тамак | Батасы | «Арыктап кетипсиң» || Grandma's strongest weapon? | The slipper | Food | Her blessing | “You look thin”
Телефонуңда 1% калды. Эмне кыласың? | Заряддагыч издейм | Досума жазам | Тынч кош айтышам | Селфи тартам || 1% battery left. You… | Hunt for a charger | Text a friend | Say goodbye | Take a selfie
Ким сырды сактай албайт? | Жакын дос | Кошуна апа | Өзүм | Топтун чаты || Who can't keep a secret? | Best friend | The neighbour | Me | The group chat
Кышында эң кыйын иш? | Төшөктөн туруу | Чач жууп чыгуу | Аялдамада күтүү | Балмуздакка каршы туруу || Hardest thing in winter? | Leaving the bed | Washing hair | The bus stop | Resisting ice cream
Топтук иште сен кимсиң? | Баарын кылган | Аты эле жазылган | Слайд түсүн тандаган | Жок болуп кеткен || In group work you are the one who… | Does everything | Is only on the list | Picks slide colours | Vanishes
Дууду маскоту чындап ким? | Микрофон | Бакалавр | Жүндүү декан | Попкорн || What is Duudu really? | A microphone | A graduate | A furry dean | Popcorn
Экзаменде эң көп кайда карайсың? | Терезеге | Досумдун барагына | Саатка | Шыпка || Where do you look during an exam? | The window | My friend's paper | The clock | The ceiling
Интернет жок бир күн. Эмне болот? | Мен чоңоём | Китеп окуйм | Жиндилик | Уктайм || A day without internet. What happens? | I grow up | I read a book | Madness | I sleep
Идиш жуугандын эң жаман жери? | Казан | Айрылар | Кайра кир болгону | Баары || Worst part of washing up? | The big pot | Forks | It gets dirty again | All of it
Кинодо биринчи ким өлөт? | «Мен текшерип келем» деген | Эң күлкүлүү бала | Полиция | Ит — жок, итке тийбегиле! || Who dies first in a film? | “I'll go check” | The funny one | The policeman | Not the dog, never the dog
Кайсы үн эң жагымдуу? | Коңгуроо: сабак бүттү | Акча түшкөн билдирме | Жамгыр | «Бүгүн сабак жок» || The sweetest sound? | The bell: class is over | Money received | Rain | “No class today”
Лекциянын акыркы он мүнөтү… | Бир саатка барабар | Уйку | Философия | Сумка жыйнап бүттүм || The last ten minutes of a lecture are… | An hour long | Nap time | Philosophy | I have already packed
Бул оюнда ким жеңет? | Мен | Мен эмес | Телефону жакшы бала | Кокустук || Who will win this show? | Me | Not me | The one with the good phone | Pure luck
`);
