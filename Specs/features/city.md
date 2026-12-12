# Альбом «Город» (City)

> Добавлен 2026-12-12 (версия 0.9.6). Девятый набор стикеров, девятая тема словаря и девятый альбом. Идея владельца: «Слова будут про профессии в городе: пожарный, полиция, скорая. И про главные здания в городе: магазин, аптека, кинотеатр».

## 1. Что это

Новый набор из 17 стикеров про город (было 12; 5 горожан и машина добавлены 2026-12-12). Как и остальные наборы (SPEC 3.6), он одновременно:

- **альбом** со своим фоном: улица с домами и дорогой;
- **тема словаря**: 8 слов, 5 уроков в конце дорожки уровня 1;
- **набор в коллекции** с кубком за все 17 стикеров.

## 2. Стикеры

Тема делится пополам: сначала люди, потом здания. Так оба урока новых слов получаются про одно: урок 1 — кто работает в городе, урок 3 — куда в городе ходят. Редкие стикеры — три машины с сиреной: у каждой свой звук, и их легко различить на слух.

| Стикер | Слово | Цена | Редкость | Звук или движение |
|---|---|---|---|---|
| 🧑‍🚒 | firefighter | 20 | обычный | — |
| 👮 | police officer | 20 | обычный | — |
| 🧑‍⚕️ | doctor | 20 | обычный | — |
| 👷 | builder | 20 | обычный | — |
| 🏪 | shop | 20 | обычный | — |
| 🏥 | hospital | 20 | обычный | — |
| 🎬 | cinema | 20 | обычный | — |
| 🏫 | school | 20 | обычный | — |
| 🚒 | fire truck | 50 | редкий | короткая сирена пожарной машины |
| 🚓 | police car | 50 | редкий | «уи-у» полицейской сирены |
| 🚑 | ambulance | 50 | редкий | «ни-на» скорой |
| 👨 | man | 20 | обычный | — |
| 👩 | woman | 20 | обычный | — |
| 👦 | boy | 20 | обычный | — |
| 👧 | girl | 20 | обычный | — |
| 🚗 | car | 20 | обычный | — |
| 🚌 | bus | 100 | особый | подпрыгивает на странице (`trot`), по нажатию прыгает (`jump`), из-под него пыхает дымок, гудит «бип-бип» |

Первые 8 — слова уроков. За ними ещё 5 обычных: горожане man, woman, boy, girl и обычная машина car (владелец 2026-12-12: «добавь еще обычных людей(горожан) / добавь ещё обычную машину»). Это стикеры только для альбома: в уроках Города их нет, на полке они стоят после 8 слов уроков и перед редкими. `boy` и `car` уже были словами заданий на буквосочетания («oy», «ar», уровень 3): там теперь показываются эти стикеры вместо картинок из набора `words`. Значок набора — свой рисунок: несколько домов города (`Art/icons/city.png`, владелец 2026-12-12: «надо заменить на иконку города. пожарная машина там выглядит странно»; до этого — пожарная машина). Пока рисунка нет, на его месте эмодзи 🏙️. Группа — «вещи» (для задания «Что лишнее?» лишняя картинка берётся из тем-животных).

Особый стикер использует готовые движения других наборов, новых анимаций нет.

## 3. Место в уроках

Тема идёт последней на дорожке уровня 1, после «Космоса». **Три урока по спеке, как Лес** (владелец 2026-12-12: «да, три урока как в лесу, нет, типы заданий остаются старыми»; [level-1-lessons.md](level-1-lessons.md)). Устройство Леса перенесено слово в слово: fox → firefighter, bear → police officer, owl → doctor, deer → builder, hedgehog → shop, wolf → pharmacy, mushroom → cinema, frog → school, beaver → fire truck, raccoon → police car, butterfly → ambulance, dragon → bus. Новых типов заданий нет.

| Урок | Группы | Заданий | Новые слова |
|---|---|---|---|
| люди и здания города | Г1.1–Г1.4 | 76 | firefighter, police officer, doctor, builder; shop, hospital, cinema, school |
| машины города | Г2.1–Г2.4 | 86 | fire truck, police car, ambulance, bus |
| повторение города | Г3.1–Г3.4 | 65 | — |

Всего 227 заданий; шляпы (hats.md) в каждой группе, как в Лесу. Группы названы «Г1.1»…: номера уроков документа у Города пока нет.

Отличия от Леса:
- **«Найди лишнее» по видам:** здание среди людей (cinema среди firefighter, police officer, builder, Г1.4), машина среди зданий (ambulance среди shop, pharmacy, school, Г2.4), человек среди машин (doctor среди fire truck, police car, bus, Г3.4). В Лесу лишним всегда был гриб.
- **«Шарики» только на коротких словах группы:** doctor, builder, shop, school, cinema, bus, ambulance. Firefighter — 11 букв, а пробел в police officer, fire truck и police car стал бы шариком. Самое длинное — ambulance, 9 шариков: поле шире (10 столбцов), а шарики-подсказки под длинным словом мельче, чтобы ряд помещался в карточку (`.lbar` в `web/css/lesson.css`, для любого слова длиннее 6 букв).

Сложность пазла, парочек и шариков — 3, как у тем 6–8 (у Фермы и Леса — 1).

**Фигура темы** — прямоугольник (`rectangle`): дом, окно, дверь. Девятая фигура в `SHAPES`.

Итого на уровне 1: 9 тем, 72 слова (уроки по спеке учат и редкие стикеры: всего 84 слова), 113 стикеров; на дорожке уровня 1 — 69 кружков.

Тема добавлена в конец дорожки, поэтому сохранённый прогресс не сдвигается: у тех, кто прошёл уровень 1, в его конце появляются новые уроки. Чтобы при этом не закрылся уровень 2, правило открытия уровня дополнено: уровень, в котором ребёнок уже прошёл хотя бы один кружок, остаётся открытым (`levelEarned` в `web/js/state.js`). Побочное следствие: уровень, открытый родителем раньше времени, после первого пройденного в нём кружка закрыть уже нельзя.

## 4. Британский и американский английский

Слова различаются: shop / store, cinema / movie theater, fire truck / fire engine. Сейчас в наборе стоят shop, cinema и fire truck. Hospital одинаков в обоих вариантах. Голос — Matilda (американский). Владелец хочет переключатель британского и американского английского в приложении (решено 2026-12-12, задача TASKS 8и.3); до него слова остаются как в таблице.

## 5. Озвучка

- Английские слова, название набора и фигура `rectangle` записаны (`node app/voice.js`, 39 клипов, 2026-12-12).
- Звуки трёх редких и особого стикера записаны (`node app/sfx.js`, 4 клипа).
- Новых русских реплик нет.
- Клипы не прослушаны: проверить на слух, особенно `police officer` и сирены.

## 6. Графика

- 12 стикеров: `Art/stickers/city/<слово>.png`, шаблон и эталон стиля как у остальных (SPEC 6). Люди — целиком, в форме своей профессии, дружелюбные; здания — фасадом, с понятным признаком (крест и буква H у больницы, касса у кинотеатра).
- Фон: `Art/backgrounds/city.png`. В середине пусто, чтобы было куда клеить.
- **Промпты для Codex CLI** (2026-12-12). Общая часть, как у остальных наборов, с эталоном `Art/style-ref-horse.png`: «A single cute children's sticker of {что}. Flat vector cartoon illustration for kids aged 4–6, soft gentle shading, rounded shapes, warm pastel colors, big friendly eyes, rosy cheeks, clean dark-brown outlines, thick white die-cut sticker border, transparent background, centered, fills about 85% of the square, no text.» Здания и машины — с лицом, как часы и паровоз в других наборах. {что}:
  - firefighter — a smiling young firefighter in a red helmet and a tan suit with yellow reflective stripes, full body, waving
  - police officer — a smiling young police officer in a dark blue uniform and cap with a gold badge, full body, waving
  - doctor — a smiling young woman doctor, a girl with a brown ponytail, in a white coat with a stethoscope, full body, waving (владелец 2026-12-12: «сделай врача девочкой»)
  - builder — a smiling young builder in a yellow hard hat and an orange safety vest, holding a hammer, full body
  - shop — a small friendly shop building with a striped awning, a big shop window with fruit and toys, a happy face on the front
  - hospital — a small friendly hospital building with a big red cross sign on the roof and an H sign over the door, a happy face on the front
  - cinema — a small friendly cinema building with a marquee of light bulbs, a film reel and a popcorn box by the door, a happy face
  - school — a small friendly school building with a clock and a bell on the roof, a happy face on the front
  - fire truck — a cheerful red fire truck with a ladder and a siren light, side view, a happy face
  - police car — a cheerful blue and white police car with a red and blue siren light, side view, a happy face
  - ambulance — a cheerful white ambulance with a red cross and a siren light, side view, a happy face
  - bus — a cheerful yellow city bus, side view, a happy face
  - man — a smiling young man, an ordinary city dweller in a casual sweater, jeans and sneakers, carrying a shopping bag, full body, waving
  - woman — a smiling young woman, an ordinary city dweller in a casual coat and a scarf, holding a handbag, full body, waving
  - boy — a smiling little boy, an ordinary city kid in a t-shirt, shorts and sneakers, wearing a small school backpack, full body, waving
  - girl — a smiling little girl, an ordinary city kid with two pigtails, in a dress and sneakers, holding a balloon, full body, waving
  - car — a cheerful ordinary family car, small and rounded, green, side view, a happy face
  - фон `city` — the same style as the other album backgrounds: a sunny city street, houses and shops at the sides and far away, a road at the bottom, an empty open middle for stickers, no people, no cars, no text; 3:2
- **Нарисовано 2026-12-12** через Codex CLI (`gpt-6-astra`, эталон `Art/style-ref-horse.png`, фон — по образцу `Art/backgrounds/forest.png`): 12 стикеров в `Art/stickers/city/` (файлы слов из двух слов — через дефис: `police-officer.png`, `fire-truck.png`, `police-car.png`) и фон `Art/backgrounds/city.png`. `node app/art.js` сделал из них `web/img/stickers/city/` и `web/img/bg/city.jpg`. Нарисованная в CSS улица (`.scene.city`) осталась запасным фоном.
- На сайте «City» добавлен в ленту альбомов и во вкладки мини-альбомов; цифры — 113 стикеров (было 108, до горожан и машины), 9 альбомов, 72 слова, девять тем.

## 7. Открытые вопросы

1. **Слова.** `police officer` и `firefighter` длиннее и труднее остальных слов уровня 1. Запасные варианты: `police`, `cook`, `bank`, `park`. Проверить с ребёнком. Аптеку (`pharmacy`) заменили на больницу (`hospital`), владелец 2026-12-12: «заменяем pharmacy на hospital».
2. ~~**Эмодзи вместо картинки.**~~ Снято 2026-12-12: у всех 12 стикеров есть картинки.
3. **Подписка.** «Город» попадает в платные альбомы (features/stick.md, раздел 7) — подтвердить.
4. **Уроки в документе.** Уроки Города собраны по образцу Леса и в Google Doc «Stick and Play Spec» их нет; занести туда или сверить, если документ распишет Город иначе.
5. **Британский / американский** — раздел 4.

## 8. Заметки по реализации

- `web/js/level1.js`: уроки Города (`SPEC_LESSONS.city`, слова групп `C1`, `C2`, `C3`).
- `web/js/data.js`: набор в `SETS`, страница в `SCENES`, звуки и движение в `STICKER_FX`, фигура в `SHAPES`, девятое значение в `PZ_LEVEL_BY_THEME`. Уроки, коллекция, вкладки альбома и список реплик строятся из этих данных.
- `web/js/state.js`: `levelEarned` — уровень с пройденными кружками остаётся открытым (раздел 3).
- `web/css/album.css`: `.scene.city` — запасной фон.
