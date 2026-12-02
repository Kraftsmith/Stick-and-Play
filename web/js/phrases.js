// Every line the app says in the language of the instructions (SPEC 3.10, Specs/languages.md): tasks, hints, praise and
// the lines that send the child to a grown-up. English words, letters and sounds are not here: they are the same in
// every language and are said with en(...) (audio.js).
// One table for the game and for app/voice.js, which records a clip for every text below, so the list of clips never
// drifts from what the game says (TASKS 4.2, 4а.6). The Russian texts are the clip keys ("ru|Найди"): change a text and
// its clip is recorded anew.
// No imports: app/voice.js loads this module in Node.

// A new language: its texts next to the others (a missing text falls back, see chainOf), its forms of the grown-up in
// ADDRESS, then `node app/voice.js` for its clips once it has a voice there.
export const PHRASES = {
  // lessons (quiz.js, trace.js, puzzle.js)
  find:           { ru: 'Найди', de: 'Finde', fr: 'Trouve', it: 'Trova' },
  dragShadow:     { ru: 'Перетащи картинку к её тени!', de: 'Zieh das Bild zu seinem Schatten!', fr: 'Fais glisser l’image vers son ombre !', it: 'Trascina l’immagine sulla sua ombra!' },
  oddOne:         { ru: 'Что здесь лишнее? Нажми!', de: 'Was passt nicht dazu? Tipp drauf!', fr: 'Touche l’intrus !', it: 'Tocca quello che non c’entra!' },
  missingLetters: { ru: 'Каких букв не хватает?', de: 'Welche Buchstaben fehlen?', fr: 'Quelles lettres manquent ?', it: 'Quali lettere mancano?' },
  findLetterSays: { ru: 'Найди букву, которая говорит', de: 'Finde den Buchstaben, der so klingt:', fr: 'Trouve la lettre qui fait le son', it: 'Trova la lettera che fa il suono' },
  // said after the word ("Turtle. С какой буквы начинается это слово?"): the child picks a letter, so the question asks
  // for a letter; its sound comes with the answer ("/t/. turtle."), phonics.md rule 1 (2026-12-03)
  firstLetter:    { ru: 'С какой буквы начинается это слово?', de: 'Mit welchem Buchstaben fängt dieses Wort an?', fr: 'Par quelle lettre commence ce mot ?', it: 'Con quale lettera inizia questa parola?' },
  trace:          { ru: 'Обведи!', de: 'Zeichne nach!', fr: 'Trace !', it: 'Ripassa!' },
  traceLetter:    { ru: 'Обведи букву', de: 'Zeichne den Buchstaben', fr: 'Trace la lettre', it: 'Ripassa la lettera' },
  traceSmall:     { ru: 'Обведи маленькую букву', de: 'Zeichne den kleinen Buchstaben', fr: 'Trace la petite lettre', it: 'Ripassa la lettera piccola' },
  traceLetters:   { ru: 'Обведи буквы', de: 'Zeichne die Buchstaben', fr: 'Trace les lettres', it: 'Ripassa le lettere' },
  inWord:         { ru: 'в слове', de: 'im Wort', fr: 'dans le mot', it: 'nella parola' },
  puzzle:         { ru: 'Собери картинку!', de: 'Setz das Bild zusammen!', fr: 'Assemble l’image !', it: 'Componi l’immagine!' },
  // after an answer
  slowDown:       { ru: 'Не спеши. Послушай ещё раз.', de: 'Nicht so schnell. Hör noch mal zu.', fr: 'Pas si vite. Écoute encore une fois.', it: 'Non avere fretta. Ascolta ancora.' },
  lookHere:       { ru: 'Посмотри, вот здесь!', de: 'Schau mal, hier!', fr: 'Regarde, c’est ici !', it: 'Guarda, è qui!' },
  tryAgain:       { ru: 'Попробуй ещё!', de: 'Versuch es noch mal!', fr: 'Essaie encore !', it: 'Riprova!' },
  stars3:         { ru: 'Три звезды! Отлично!', de: 'Drei Sterne! Super!', fr: 'Trois étoiles ! Bravo !', it: 'Tre stelle! Ottimo lavoro!' },
  lessonDone:     { ru: 'Урок пройден!', de: 'Lektion geschafft!', fr: 'Leçon terminée !', it: 'Lezione finita!' },
  levelDone:      { ru: 'Уровень пройден! Ура!', de: 'Level geschafft! Hurra!', fr: 'Niveau terminé ! Hourra !', it: 'Livello completato! Evviva!' },
  canBuy:        { ru: 'Можно выбрать новый стикер!', de: 'Du kannst einen neuen Sticker aussuchen!', fr: 'Tu peux choisir un nouveau sticker !', it: 'Puoi scegliere un nuovo sticker!' },
  // praise: PRAISE, one at random (state.js praise())
  bravo:          { ru: 'Браво!', de: 'Bravo!', fr: 'Bravo !', it: 'Fantastico!' },
  right:          { ru: 'Правильно!', de: 'Richtig!', fr: 'C’est ça !', it: 'Giusto!' },
  great:          { ru: 'Отлично!', de: 'Toll!', fr: 'Génial !', it: 'Ottimo!' },
  super:          { ru: 'Супер!', de: 'Super!', fr: 'Super !', it: 'Super!' },
  // games (pairs.js, race.js, lines.js, rain.js)
  remember:       { ru: 'Запомни!', de: 'Merk dir das!', fr: 'Retiens bien !', it: 'Guarda bene e ricorda!' },
  findPairs:      { ru: 'Найди парочки!', de: 'Finde die Paare!', fr: 'Trouve les paires !', it: 'Trova le coppie!' },
  raceTap:        { ru: 'Жми на кнопку, чтобы ехать быстрее!', de: 'Drück auf den Knopf, dann fährst du schneller!', fr: 'Appuie sur le bouton pour aller plus vite !', it: 'Premi il pulsante per andare più veloce!' },
  raceCoins:      { ru: 'Собирай монеты!', de: 'Sammle Münzen!', fr: 'Ramasse les pièces !', it: 'Raccogli le monete!' },
  finish:         { ru: 'Финиш!', de: 'Ziel!', fr: 'Arrivée !', it: 'Traguardo!' },
  firstPlace:     { ru: 'Первое место!', de: 'Erster Platz!', fr: 'Première place !', it: 'Primo posto!' },
  linesGo:        { ru: 'Собери шарики одного цвета в ряд!', de: 'Leg Kugeln mit der gleichen Farbe in eine Reihe!', fr: 'Aligne les boules de la même couleur !', it: 'Metti in fila le palline dello stesso colore!' },
  linesOrder:     { ru: 'Поставь шарики по порядку, чтобы получилось слово!', de: 'Leg die Kugeln der Reihe nach, dann wird daraus ein Wort!', fr: 'Mets les boules dans l’ordre pour former un mot !', it: 'Metti le palline in ordine per formare una parola!' },
  tapBall:        { ru: 'Нажми на шарик!', de: 'Tipp auf eine Kugel!', fr: 'Touche une boule !', it: 'Tocca una pallina!' },
  whereTo:        { ru: 'А теперь — куда его поставить!', de: 'Und jetzt: Wohin damit?', fr: 'Et maintenant, où la mettre ?', it: 'E adesso, dove la mettiamo?' },
  rainGo:         { ru: 'Нажимай на картинку, которую я назову!', de: 'Tipp auf das Bild, das ich sage!', fr: 'Touche l’image que je vais nommer !', it: 'Tocca l’immagine che dico io!' },
  // album and stickers (album.js)
  moreCoins:      { ru: 'Ещё немного монет! Пойдём играть?', de: 'Noch ein paar Münzen! Spielen wir?', fr: 'Encore quelques pièces ! On va jouer ?', it: 'Ancora qualche moneta! Andiamo a giocare?' },
  setDone:        { ru: 'Весь набор собран!', de: 'Das ganze Set ist komplett!', fr: 'Toute la collection est complète !', it: 'La collezione è completa!' },
  cup:            { ru: 'Тебе кубок!', de: 'Ein Pokal für dich!', fr: 'Une coupe pour toi !', it: 'Una coppa per te!' },
  // start and the parent zone (startup.js, parent.js)
  hello:          { ru: 'Привет!', de: 'Hallo!', fr: 'Coucou !', it: 'Ciao!' },
  whoPlays:       { ru: 'Кто играет?', de: 'Wer spielt?', fr: 'Qui joue ?', it: 'Chi gioca?' },
  gift:           { ru: 'Монетки тебе в подарок!', de: 'Ein Geschenk für dich: Münzen!', fr: 'Des pièces en cadeau pour toi !', it: 'Ecco delle monete in regalo!' },   // no "пришёл": the child may be a girl (2026-11-14)
  test:           { ru: 'Привет! Это проверка.', de: 'Hallo! Das ist ein Test.', fr: 'Bonjour ! Ceci est un test.', it: 'Ciao! Questa è una prova.' },
  // with the grown-up: a function of the forms of ADDRESS (f.call: whom to call, f.show: whom to show)
  showParent:     { ru: f => `Покажи ${f.show}!`, de: f => `Zeig es ${f.show}!`, fr: f => `Montre-le ${f.show} !`, it: f => `Fai vedere ${f.show}!` },
  sleep:          { ru: f => `Стикеры спят. Позови ${f.call}, чтобы поиграть ещё.`, de: f => `Die Sticker schlafen. Ruf ${f.call}, dann kannst du weiterspielen.`, fr: f => `Les stickers dorment. Appelle ${f.call} pour jouer encore.`, it: f => `Gli sticker dormono. Chiama ${f.call} per giocare ancora.` },
  forAdults:      { ru: f => `Это для взрослых. Позови ${f.call}!`, de: f => `Das ist für Erwachsene. Ruf ${f.call}!`, fr: f => `C’est pour les grands. Appelle ${f.call} !`, it: f => `Questo è per i grandi. Chiama ${f.call}!` },
  callShow:       { ru: f => `Позови ${f.call}! Покажи ${f.show}!`, de: f => `Ruf ${f.call}! Zeig es ${f.show}!`, fr: f => `Appelle ${f.call} ! Montre-le ${f.show} !`, it: f => `Chiama ${f.call}! Fai vedere ${f.show}!` },
};
export const PRAISE = ['bravo', 'right', 'great', 'super'];

// Who the child is told to call (SPEC 3.10, "Имя родителя"): '' = "mom or dad", 'custom' = the forms the grown-up typed.
export const WHO = ['', 'mom', 'dad', 'grandma', 'grandpa'];
// The grown-up in the forms each language needs: `call` ("позови маму") and `show` ("покажи маме"). A language whose
// two forms are one word ("call Mom", "show Mom") lists only `call` in `fields`; `show` then is the same.
// fields: the boxes for 'custom' in the parent zone: [the line around the box, an example].
export const ADDRESS = {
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

// The languages a line is looked for in: the child's, then English, then Russian (the one every line has today).
export const chainOf = lang => [...new Set([lang, 'en', 'ru'])];
// the language whose forms of the grown-up are used, and asked for in the parent zone
export const addressLang = lang => chainOf(lang).find(l => ADDRESS[l]) || 'ru';
// the forms in a language; `parent`: { who, call, show } of the child's settings (custom forms count only in addressLang)
export function formsOf(lang, parent = {}) {
  const a = ADDRESS[lang]; if (!a) return null;
  if (parent.who === 'custom' && parent.call && lang === addressLang(parent.lang || lang))
    return { call: parent.call, show: parent.show || parent.call };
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
