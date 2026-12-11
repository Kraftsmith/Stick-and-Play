// Every line the app says in the language of the instructions (SPEC 3.10, Specs/languages.md): tasks, hints, praise and
// the lines that send the child to a grown-up. English words, letters and sounds are not here: they are the same in
// every language and are said with en(...) (audio.js).
// One table for the game and for app/voice.js, which records a clip for every text below, so the list of clips never
// drifts from what the game says (TASKS 4.2, 4а.6). The Russian texts are the clip keys ("ru|Найди"): change a text and
// its clip is recorded anew.
// No imports: app/voice.js loads this module in Node.

// A new language: its texts next to the others (a missing text falls back, see chainOf), its forms of the grown-up in
// ADDRESS, then `node app/voice.js` for its clips once it has a voice there.
// English, Ukrainian and Spanish (2026-12-03): until then a child with any of them heard every line in Russian. To the
// child "ти" / "tú"; "стікер" and "sticker", as on the payment screens (paytext.js). English is said by the voice of
// the English words; "Hello!" and "Hello! This is a test." are the clips the parent zone already had.
export const PHRASES = {
  // lessons (quiz.js, trace.js, puzzle.js)
  find:           { en: 'Find', ru: 'Найди', uk: 'Знайди', de: 'Finde', fr: 'Trouve', es: 'Encuentra', it: 'Trova' },
  dragShadow:     { en: 'Drag the picture to its shadow!', ru: 'Перетащи картинку к её тени!', uk: 'Перетягни картинку до її тіні!', de: 'Zieh das Bild zu seinem Schatten!', fr: 'Fais glisser l’image vers son ombre !', es: '¡Arrastra el dibujo hasta su sombra!', it: 'Trascina l’immagine sulla sua ombra!' },
  oddOne:         { en: 'Which one doesn’t belong? Tap it!', ru: 'Что здесь лишнее? Нажми!', uk: 'Що тут зайве? Натисни!', de: 'Was passt nicht dazu? Tipp drauf!', fr: 'Touche l’intrus !', es: '¿Cuál sobra? ¡Tócalo!', it: 'Tocca quello che non c’entra!' },
  missingLetters: { en: 'Which letters are missing?', ru: 'Каких букв не хватает?', uk: 'Яких літер бракує?', de: 'Welche Buchstaben fehlen?', fr: 'Quelles lettres manquent ?', es: '¿Qué letras faltan?', it: 'Quali lettere mancano?' },
  findLetterSays: { en: 'Find the letter that says', ru: 'Найди букву, которая говорит', uk: 'Знайди літеру, яка звучить так:', de: 'Finde den Buchstaben, der so klingt:', fr: 'Trouve la lettre qui fait le son', es: 'Encuentra la letra que suena así:', it: 'Trova la lettera che fa il suono' },
  // said after the word ("Turtle. С какой буквы начинается это слово?"): the child picks a letter, so the question asks
  // for a letter; its sound comes with the answer ("/t/. turtle."), phonics.md rule 1 (2026-12-03)
  firstLetter:    { en: 'What letter does this word start with?', ru: 'С какой буквы начинается это слово?', uk: 'З якої літери починається це слово?', de: 'Mit welchem Buchstaben fängt dieses Wort an?', fr: 'Par quelle lettre commence ce mot ?', es: '¿Con qué letra empieza esta palabra?', it: 'Con quale lettera inizia questa parola?' },
  trace:          { en: 'Trace it!', ru: 'Обведи!', uk: 'Обведи!', de: 'Zeichne nach!', fr: 'Trace !', es: '¡Repasa!', it: 'Ripassa!' },
  traceLetter:    { en: 'Trace the letter', ru: 'Обведи букву', uk: 'Обведи літеру', de: 'Zeichne den Buchstaben', fr: 'Trace la lettre', es: 'Repasa la letra', it: 'Ripassa la lettera' },
  traceSmall:     { en: 'Trace the small letter', ru: 'Обведи маленькую букву', uk: 'Обведи маленьку літеру', de: 'Zeichne den kleinen Buchstaben', fr: 'Trace la petite lettre', es: 'Repasa la letra pequeña', it: 'Ripassa la lettera piccola' },
  traceLetters:   { en: 'Trace the letters', ru: 'Обведи буквы', uk: 'Обведи літери', de: 'Zeichne die Buchstaben', fr: 'Trace les lettres', es: 'Repasa las letras', it: 'Ripassa le lettere' },
  inWord:         { en: 'in the word', ru: 'в слове', uk: 'у слові', de: 'im Wort', fr: 'dans le mot', es: 'en la palabra', it: 'nella parola' },
  puzzle:         { en: 'Put the picture together!', ru: 'Собери картинку!', uk: 'Склади картинку!', de: 'Setz das Bild zusammen!', fr: 'Assemble l’image !', es: '¡Completa el puzle!', it: 'Componi l’immagine!' },
  // after an answer
  slowDown:       { en: 'Not so fast. Listen again.', ru: 'Не спеши. Послушай ещё раз.', uk: 'Не поспішай. Послухай ще раз.', de: 'Nicht so schnell. Hör noch mal zu.', fr: 'Pas si vite. Écoute encore une fois.', es: 'No tan rápido. Escucha otra vez.', it: 'Non avere fretta. Ascolta ancora.' },
  lookHere:       { en: 'Look, it’s here!', ru: 'Посмотри, вот здесь!', uk: 'Подивися, ось тут!', de: 'Schau mal, hier!', fr: 'Regarde, c’est ici !', es: '¡Mira, está aquí!', it: 'Guarda, è qui!' },
  tryAgain:       { en: 'Try again!', ru: 'Попробуй ещё!', uk: 'Спробуй ще раз!', de: 'Versuch es noch mal!', fr: 'Essaie encore !', es: '¡Inténtalo otra vez!', it: 'Riprova!' },
  stars3:         { en: 'Three stars! Amazing!', ru: 'Три звезды! Отлично!', uk: 'Три зірки! Чудово!', de: 'Drei Sterne! Super!', fr: 'Trois étoiles ! Bravo !', es: '¡Tres estrellas! ¡Fantástico!', it: 'Tre stelle! Ottimo lavoro!' },
  lessonDone:     { en: 'Lesson complete!', ru: 'Урок пройден!', uk: 'Урок пройдено!', de: 'Lektion geschafft!', fr: 'Leçon terminée !', es: '¡Lección terminada!', it: 'Lezione finita!' },
  levelDone:      { en: 'Level complete! Hooray!', ru: 'Уровень пройден! Ура!', uk: 'Рівень пройдено! Ура!', de: 'Level geschafft! Hurra!', fr: 'Niveau terminé ! Hourra !', es: '¡Nivel terminado! ¡Hurra!', it: 'Livello completato! Evviva!' },
  canBuy:        { en: 'You can choose a sticker!', ru: 'Можно выбрать стикер!', uk: 'Можна вибрати стікер!', de: 'Du kannst einen Sticker aussuchen!', fr: 'Tu peux choisir un sticker !', es: '¡Puedes elegir un sticker!', it: 'Puoi scegliere uno sticker!' },   // «фраза должна быть - можно выбрать стикер» (the owner, 2026-12-08; till 0.9.0 «…новый стикер»)
  // praise: PRAISE, one at random (state.js praise())
  bravo:          { en: 'Well done!', ru: 'Браво!', uk: 'Браво!', de: 'Bravo!', fr: 'Bravo !', es: '¡Bravo!', it: 'Fantastico!' },
  right:          { en: 'That’s right!', ru: 'Правильно!', uk: 'Правильно!', de: 'Richtig!', fr: 'C’est ça !', es: '¡Correcto!', it: 'Giusto!' },
  great:          { en: 'Great job!', ru: 'Отлично!', uk: 'Чудово!', de: 'Toll!', fr: 'Génial !', es: '¡Genial!', it: 'Ottimo!' },
  super:          { en: 'Super!', ru: 'Супер!', uk: 'Супер!', de: 'Super!', fr: 'Super !', es: '¡Súper!', it: 'Super!' },
  // games (pairs.js, race.js, lines.js, rain.js, hats.js)
  remember:       { en: 'Try to remember!', ru: 'Запомни!', uk: 'Запам’ятай!', de: 'Merk dir das!', fr: 'Retiens bien !', es: '¡Fíjate bien!', it: 'Guarda bene e ricorda!' },
  findPairs:      { en: 'Find the pairs!', ru: 'Найди парочки!', uk: 'Знайди пари!', de: 'Finde die Paare!', fr: 'Trouve les paires !', es: '¡Encuentra las parejas!', it: 'Trova le coppie!' },
  raceTap:        { en: 'Tap the button to go faster!', ru: 'Жми на кнопку, чтобы ехать быстрее!', uk: 'Тисни на кнопку, щоб їхати швидше!', de: 'Drück auf den Knopf, dann fährst du schneller!', fr: 'Appuie sur le bouton pour aller plus vite !', es: '¡Toca el botón para ir más rápido!', it: 'Premi il pulsante per andare più veloce!' },
  raceCoins:      { en: 'Collect the coins!', ru: 'Собирай монеты!', uk: 'Збирай монетки!', de: 'Sammle Münzen!', fr: 'Ramasse les pièces !', es: '¡Recoge monedas!', it: 'Raccogli le monete!' },
  finish:         { en: 'Finish!', ru: 'Финиш!', uk: 'Фініш!', de: 'Ziel!', fr: 'Arrivée !', es: '¡Meta!', it: 'Traguardo!' },
  firstPlace:     { en: 'First place!', ru: 'Первое место!', uk: 'Перше місце!', de: 'Erster Platz!', fr: 'Première place !', es: '¡Primer puesto!', it: 'Primo posto!' },
  linesGo:        { en: 'Put balls of the same colour in a row!', ru: 'Собери шарики одного цвета в ряд!', uk: 'Збери кульки одного кольору в ряд!', de: 'Leg Kugeln mit der gleichen Farbe in eine Reihe!', fr: 'Aligne les boules de la même couleur !', es: '¡Pon en fila bolas del mismo color!', it: 'Metti in fila le palline dello stesso colore!' },
  linesOrder:     { en: 'Put the balls in order to make a word!', ru: 'Поставь шарики по порядку, чтобы получилось слово!', uk: 'Розстав кульки в правильному порядку, щоб вийшло слово!', de: 'Leg die Kugeln der Reihe nach, dann wird daraus ein Wort!', fr: 'Mets les boules dans l’ordre pour former un mot !', es: '¡Pon las bolas en orden para formar una palabra!', it: 'Metti le palline in ordine per formare una parola!' },
  tapBall:        { en: 'Tap a ball!', ru: 'Нажми на шарик!', uk: 'Натисни на кульку!', de: 'Tipp auf eine Kugel!', fr: 'Touche une boule !', es: '¡Toca una bola!', it: 'Tocca una pallina!' },
  whereTo:        { en: 'Now, where does it go?', ru: 'А теперь — куда его поставить!', uk: 'А тепер — куди її поставити!', de: 'Und jetzt: Wohin damit?', fr: 'Et maintenant, où la mettre ?', es: 'Y ahora, ¿dónde la pones?', it: 'E adesso, dove la mettiamo?' },
  rainGo:         { en: 'Tap the picture I name!', ru: 'Нажимай на картинку, которую я назову!', uk: 'Натискай на картинку, яку я назву!', de: 'Tipp auf das Bild, das ich sage!', fr: 'Touche l’image que je vais nommer !', es: '¡Toca el dibujo que yo diga!', it: 'Tocca l’immagine che dico io!' },
  // the magic hats (hats.js, Specs/features/hats.md): the English word comes right after the last two, so they are said as if going on
  watchClose:     { en: 'Watch closely!', ru: 'Смотри внимательно!', uk: 'Дивись уважно!', de: 'Schau genau hin!', fr: 'Regarde bien !', es: '¡Mira con atención!', it: 'Guarda bene!' },
  followIt:       { en: 'Keep your eye on the', ru: 'Следи за', uk: 'Стеж за', de: 'Behalte im Auge:', fr: 'Ne quitte pas des yeux :', es: 'No pierdas de vista:', it: 'Non perdere di vista:' },
  whereIs:        { en: 'Where is the', ru: 'Где', uk: 'Де', de: 'Wo ist', fr: 'Où est', es: '¿Dónde está', it: 'Dov’è' },
  // album and stickers (album.js)
  moreCoins:      { en: 'Just a few more coins! Shall we play?', ru: 'Ещё немного монет! Пойдём играть?', uk: 'Ще трохи монеток! Ходімо грати?', de: 'Noch ein paar Münzen! Spielen wir?', fr: 'Encore quelques pièces ! On va jouer ?', es: '¡Unas monedas más! ¿Vamos a jugar?', it: 'Ancora qualche moneta! Andiamo a giocare?' },
  setDone:        { en: 'The whole set is complete!', ru: 'Весь набор собран!', uk: 'Увесь набір зібрано!', de: 'Das ganze Set ist komplett!', fr: 'Toute la collection est complète !', es: '¡La colección está completa!', it: 'La collezione è completa!' },
  cup:            { en: 'A trophy for you!', ru: 'Тебе кубок!', uk: 'Тобі кубок!', de: 'Ein Pokal für dich!', fr: 'Une coupe pour toi !', es: '¡Una copa para ti!', it: 'Una coppa per te!' },
  // start and the parent zone (startup.js, parent.js)
  hello:          { en: 'Hello!', ru: 'Привет!', uk: 'Привіт!', de: 'Hallo!', fr: 'Coucou !', es: '¡Hola!', it: 'Ciao!' },
  whoPlays:       { en: 'Who’s playing?', ru: 'Кто играет?', uk: 'Хто грає?', de: 'Wer spielt?', fr: 'Qui joue ?', es: '¿Quién juega?', it: 'Chi gioca?' },
  gift:           { en: 'Here’s a present for you: coins!', ru: 'Монетки тебе в подарок!', uk: 'Монетки тобі в подарунок!', de: 'Ein Geschenk für dich: Münzen!', fr: 'Des pièces en cadeau pour toi !', es: '¡Monedas de regalo para ti!', it: 'Ecco delle monete in regalo!' },   // no "пришёл": the child may be a girl (2026-11-14)
  test:           { en: 'Hello! This is a test.', ru: 'Привет! Это проверка.', uk: 'Привіт! Це перевірка.', de: 'Hallo! Das ist ein Test.', fr: 'Bonjour ! Ceci est un test.', es: '¡Hola! Esto es una prueba.', it: 'Ciao! Questa è una prova.' },
  // with the grown-up: a function of the forms of ADDRESS (f.call: whom to call, f.show: whom to show)
  showParent:     { en: f => `Show ${f.show}!`, ru: f => `Покажи ${f.show}!`, uk: f => `Покажи ${f.show}!`, de: f => `Zeig es ${f.show}!`, fr: f => `Montre-le ${f.show} !`, es: f => `¡Enséñaselo ${f.show}!`, it: f => `Fai vedere ${f.show}!` },
  sleep:          { en: f => `The stickers are asleep. Call ${f.call} to play some more.`, ru: f => `Стикеры спят. Позови ${f.call}, чтобы поиграть ещё.`, uk: f => `Стікери сплять. Поклич ${f.call}, щоб пограти ще.`, de: f => `Die Sticker schlafen. Ruf ${f.call}, dann kannst du weiterspielen.`, fr: f => `Les stickers dorment. Appelle ${f.call} pour jouer encore.`, es: f => `Los stickers están dormidos. Llama ${f.call} para jugar más.`, it: f => `Gli sticker dormono. Chiama ${f.call} per giocare ancora.` },
  forAdults:      { en: f => `This is for grown-ups. Call ${f.call}!`, ru: f => `Это для взрослых. Позови ${f.call}!`, uk: f => `Це для дорослих. Поклич ${f.call}!`, de: f => `Das ist für Erwachsene. Ruf ${f.call}!`, fr: f => `C’est pour les grands. Appelle ${f.call} !`, es: f => `Esto es para los mayores. ¡Llama ${f.call}!`, it: f => `Questo è per i grandi. Chiama ${f.call}!` },
  callShow:       { en: f => `Call ${f.call}! Show ${f.show}!`, ru: f => `Позови ${f.call}! Покажи ${f.show}!`, uk: f => `Поклич ${f.call}! Покажи ${f.show}!`, de: f => `Ruf ${f.call}! Zeig es ${f.show}!`, fr: f => `Appelle ${f.call} ! Montre-le ${f.show} !`, es: f => `¡Llama ${f.call}! ¡Enséñaselo ${f.show}!`, it: f => `Chiama ${f.call}! Fai vedere ${f.show}!` },
};
export const PRAISE = ['bravo', 'right', 'great', 'super'];

// Who the child is told to call (SPEC 3.10, "Имя родителя"): '' = "mom or dad", 'custom' = the forms the grown-up typed.
export const WHO = ['', 'mom', 'dad', 'grandma', 'grandpa'];
// The grown-up in the forms each language needs: `call` ("позови маму") and `show` ("покажи маме"). A language whose
// two forms are one word ("call Mom", "show Mom") lists only `call` in `fields`; `show` then is the same.
// fields: the boxes for 'custom' in the parent zone: [the line around the box, an example].
export const ADDRESS = {
  // English: one form for both lines ("Call Mum!", "Show Mum!"). "Mum", not "Mom": where British and American English
  // differ, an English line takes the British form (the owner's decision of 2026-12-03, British and American English)
  en: {
    fields: { call: ['Call …', 'Auntie Anna'] },
    who: {
      '':      { call: 'Mum or Dad', show: 'Mum or Dad' },
      mom:     { call: 'Mum',        show: 'Mum' },
      dad:     { call: 'Dad',        show: 'Dad' },
      grandma: { call: 'Grandma',    show: 'Grandma' },
      grandpa: { call: 'Grandpa',    show: 'Grandpa' },
    },
  },
  ru: {
    fields: { call: ['Позови …', 'тётю'], show: ['Покажи …', 'тёте'] },
    who: {
      '':      { call: 'маму или папу', show: 'маме или папе' },
      mom:     { call: 'маму',          show: 'маме' },
      dad:     { call: 'папу',          show: 'папе' },
      grandma: { call: 'бабушку',       show: 'бабушке' },
      grandpa: { call: 'дедушку',       show: 'дедушке' },
    },
  },
  // Ukrainian: "поклич маму", "покажи мамі" (TASKS 4.4), the same two cases as in Russian
  uk: {
    fields: { call: ['Поклич …', 'тітку'], show: ['Покажи …', 'тітці'] },
    who: {
      '':      { call: 'маму або тата', show: 'мамі або татові' },
      mom:     { call: 'маму',          show: 'мамі' },
      dad:     { call: 'тата',          show: 'татові' },
      grandma: { call: 'бабусю',        show: 'бабусі' },
      grandpa: { call: 'дідуся',        show: 'дідусеві' },
    },
  },
  // German: no article before Mama, Papa, Oma, Opa (standard German: "Ruf Mama!", "Zeig es Mama!"), so a typed name
  // ("Ruf Anna!") sounds the same and one form serves both lines (TASKS 4б.3). Southern German and Austrian "der Mama"
  // would need a second form; to be checked by a native speaker (4б.6).
  de: {
    fields: { call: ['Ruf …', 'Tante Anna'] },
    who: {
      '':      { call: 'Mama oder Papa', show: 'Mama oder Papa' },
      mom:     { call: 'Mama',           show: 'Mama' },
      dad:     { call: 'Papa',           show: 'Papa' },
      grandma: { call: 'Oma',            show: 'Oma' },
      grandpa: { call: 'Opa',            show: 'Opa' },
    },
  },
  // French: "appelle maman", "montre-le à maman" (TASKS 4в.3); the grown-up types the form with "à" for the second line
  fr: {
    fields: { call: ['Appelle …', 'tata'], show: ['Montre-le …', 'à tata'] },
    who: {
      '':      { call: 'maman ou papa', show: 'à maman ou à papa' },
      mom:     { call: 'maman',         show: 'à maman' },
      dad:     { call: 'papa',          show: 'à papa' },
      grandma: { call: 'mamie',         show: 'à mamie' },
      grandpa: { call: 'papi',          show: 'à papi' },
    },
  },
  // Spanish: both lines take "a" before a person ("llama a mamá", "enséñaselo a mamá"), so one form serves both, and the
  // grown-up types it with "a" (the example shows it); "la abuela", "el abuelo" with the article, as Spaniards say
  es: {
    fields: { call: ['Llama …', 'a la tía'] },
    who: {
      '':      { call: 'a mamá o a papá', show: 'a mamá o a papá' },
      mom:     { call: 'a mamá',          show: 'a mamá' },
      dad:     { call: 'a papá',          show: 'a papá' },
      grandma: { call: 'a la abuela',     show: 'a la abuela' },
      grandpa: { call: 'al abuelo',       show: 'al abuelo' },
    },
  },
  // Italian: with the article, as Italians say it: "chiama la mamma", "fai vedere alla mamma"; two boxes for "Altro",
  // like French: the grown-up types "la zia" and "alla zia"
  it: {
    fields: { call: ['Chiama …', 'la zia'], show: ['Fai vedere …', 'alla zia'] },
    who: {
      '':      { call: 'la mamma o il papà', show: 'alla mamma o al papà' },
      mom:     { call: 'la mamma',          show: 'alla mamma' },
      dad:     { call: 'il papà',           show: 'al papà' },
      grandma: { call: 'la nonna',          show: 'alla nonna' },
      grandpa: { call: 'il nonno',          show: 'al nonno' },
    },
  },
};

// The languages a line is looked for in: the child's, then English, then Russian (every line has both today).
export const chainOf = lang => [...new Set([lang, 'en', 'ru'])];
// the language whose forms of the grown-up are used, and asked for in the parent zone
export const addressLang = lang => chainOf(lang).find(l => ADDRESS[l]) || 'ru';
// the forms in a language; `parent`: { who, call, show } of the child's settings (custom forms count only in addressLang).
// A language with one form (no `show` box) takes `call` for both: a `show` typed for another language is left over
// in the settings ("¡Enséñaselo тітці Олі!" after Ukrainian → Spanish, 2026-12-03).
export function formsOf(lang, parent = {}) {
  const a = ADDRESS[lang]; if (!a) return null;
  if (parent.who === 'custom' && parent.call && lang === addressLang(parent.lang || lang))
    return { call: parent.call, show: a.fields.show && parent.show || parent.call };
  return a.who[parent.who] || a.who[''];
}
// [text, lang] of a line for a child; null when no language has it
export function phrase(id, lang, parent = {}) {
  const p = PHRASES[id];
  if (!p) throw new Error('no phrase ' + id);
  for (const l of chainOf(lang)) {
    const t = p[l];
    if (t == null) continue;
    if (typeof t !== 'function') return [t, l];
    const f = formsOf(l, { ...parent, lang });
    if (f) return [t(f), l];
  }
  return null;
}
// every text of every language, in all the forms of the grown-up the settings offer (app/voice.js records them;
// the custom forms are read by the device's voice)
export function allPhrases() {
  const out = [];
  Object.values(PHRASES).forEach(p => Object.entries(p).forEach(([l, t]) => {
    if (typeof t !== 'function') { out.push([l, t]); return; }
    const a = ADDRESS[l];
    if (a) Object.values(a.who).forEach(f => out.push([l, t(f)]));
  }));
  return out;
}
