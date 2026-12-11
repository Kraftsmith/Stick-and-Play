// What the game says in each task: the parts of the request, of what follows the right answer and of the hint after a
// mistake. One place for the game (quiz.js, trace.js, lessons.js, puzzle.js and the games) and for the admin's section
// "Задания" (site/admin/tasks.js, Specs/features/admin.md 3а), so that the admin plays exactly what the game says.
// V holds the constructors of a part, given by the caller: V.ph(id) an instruction or a hint in the language of the
// instructions, V.cheer(id) praise (said even with the spoken hints off), V.en(text) English. The game passes those of
// audio.js; the admin its own, for the language it shows. No DOM and no state here: the admin loads this module as it is.
import { LETTERS, CHUNKS, SHAPES, letterSound, sndOf } from './data.js';

// the lesson tasks: { ask: the request, after: what follows the right answer } (praise comes after that, see done)
export const SAY = {
  // the intro cards (lessons.js): a word, a letter ("sss. sss, sun. sss, socks."; its sound, never its name, phonics.md
  // rule 1), a letter team ("shh. sh, as in ship, and shell.")
  wordIntro: (V, w) => ({ ask: [V.en(w)] }),
  letterIntro: (V, li) => { const s = letterSound(li); return { ask: [V.en(s), ...LETTERS[li][1].flatMap(([w]) => [V.en(s), V.en(w)])] }; },
  chunkIntro: (V, ci) => { const [, s, ws] = CHUNKS[ci]; return { ask: [V.en(s + '.'), V.en(`${s}, as in ${ws.map(w => w[0]).join(', and ')}.`)] }; },
  // questions (quiz.js)
  pick: (V, w) => ({ ask: [V.ph('find'), V.en(w)], after: [V.en(w)] }),
  pair: (V, w) => ({ ask: [V.ph('dragShadow')], after: [V.en(w)] }),
  odd: (V, w) => ({ ask: [V.ph('oddOne')], after: [V.en(w)] }),   // w: the one that does not belong
  find: (V, li) => ({ ask: [V.ph('findLetterSays'), V.en(letterSound(li))], after: [V.en(letterSound(li))] }),
  // the word first, then a whole question about it (phonics.md, rule 1); the sound comes with the answer
  first: (V, li, w) => ({ ask: [V.en(w + '.'), V.ph('firstLetter')], after: [V.en(letterSound(li)), V.en(w + '.')] }),
  chunk: (V, ci) => ({ ask: [V.ph('find'), V.en(sndOf(ci) + '.')], after: [V.en(`${sndOf(ci)}, as in ${CHUNKS[ci][2][0][0]}.`)] }),
  missing: (V, w) => ({ ask: [V.ph('missingLetters'), V.en(w)], after: [V.en(w + '.')] }),
  // tracing (trace.js): the first letter of a level 1 word (not named: the child hears the word only), a shape, a
  // letter (its sound, not its name), a letter team alone or in a word ("ch" in "chick": only the team is traced)
  traceWord: (V, w) => ({ ask: [V.ph('trace'), V.en(w)], after: [V.en(w)] }),
  traceShape: (V, si) => { const n = SHAPES[si][0]; return { ask: [V.ph('trace'), V.en(n)], after: [V.en(n)] }; },
  traceLetter: (V, li, small) => ({ ask: [V.ph(small ? 'traceSmall' : 'traceLetter'), V.en(letterSound(li))], after: [V.en(letterSound(li))] }),
  traceTeam: (V, ci) => ({ ask: [V.ph('traceLetters'), V.en(sndOf(ci) + '.')], after: [V.en(sndOf(ci) + '.')] }),
  traceInWord: (V, ci, w) => ({ ask: [V.ph('traceLetters'), V.en(sndOf(ci) + ','), V.ph('inWord'), V.en(w)], after: [V.en(w + '.')] }),
  // the puzzle (puzzle.js) has its own praise: "Super! sheep!"
  puzzle: (V, w) => ({ ask: [V.ph('puzzle')], after: [V.cheer('super'), V.en(w + '!')] }),
};
// after the right answer of a question or a tracing: what follows it, then praise (an id of PRAISE, phrases.js)
export const done = (V, after, praiseId) => [...after, V.cheer(praiseId)];
// after a mistake: the hint, then the request again (quiz.js answerQ); fast: two wrong taps within 1.5 s
export const retry = (V, ask, miss, fast) => [V.ph(fast ? 'slowDown' : miss >= 2 ? 'lookHere' : 'tryAgain'), ...ask];

// the games: what they say at the start, for a word, for a word found, as a hint and at the finish
export const GAME = {
  pairs: {   // pairs.js; every level shows every card first ("Запомни!")
    preview: V => [V.ph('remember')], ask: V => [V.ph('findPairs')], open: (V, w) => [V.en(w)], match: (V, w) => [V.en(w + '!')],
    hint: V => [V.ph('lookHere')] },
  lines: {   // lines.js; order: the letters of a word in their order (level 2)
    ask: (V, order) => [V.ph(order ? 'linesOrder' : 'linesGo')], word: (V, w) => [V.en(w)], made: (V, w) => [V.en(w + '!')],
    tap: V => [V.ph('tapBall')], where: V => [V.ph('whereTo')], hint: V => [V.ph('lookHere')] },
  race: {    // race.js
    ask: V => [V.ph('raceTap'), V.ph('raceCoins')], count: ['Three!', 'Two!', 'One!', 'Go!'], word: (V, w) => [V.en(w)],
    got: (V, w) => [V.en(w + '!')], finish: (V, won, praiseId) => [V.cheer('finish'), V.cheer(won ? 'firstPlace' : praiseId)] },
  rain: {    // rain.js: the voice names the word alone ("sheep"); the request at the start already says what to do
    ask: V => [V.ph('rainGo')], call: (V, w) => [V.en(w)], got: (V, w) => [V.en(w + '!')] },
  hats: {    // hats.js; w is what is said for a sticker: a word, a letter's sound, a team's sound. The stickers named as they are shown; «Следи за frog!» before the shuffle (levels 1–2) or «Смотри
             // внимательно!» (level 3); «Где frog?»; under a wrong hat the voice names what is there, then the hint
    show: (V, w) => [V.en(w)], follow: (V, w) => [V.ph('followIt'), V.en(w)], watch: V => [V.ph('watchClose')],
    ask: (V, w) => [V.ph('whereIs'), V.en(w)], got: (V, w, word) => [V.en(word ? w + '!' : w)], other: (V, w) => [V.en(w)],
    hint: V => [V.ph('tryAgain'), V.ph('lookHere')] },
};
// the end of a lesson (lessons.js): the level done or the lesson done (a lesson has no stars since 0.8.3, so no "Three
// stars!"); then, when the coins are enough
export const END = {
  lesson: (V, levelDone) => [V.cheer(levelDone ? 'levelDone' : 'lessonDone')],
  // a group done, the lesson not yet (the reward screen after every group, 2026-12-08): praise, an id of PRAISE
  group: (V, praiseId) => [V.cheer(praiseId)],
  canBuy: V => [V.cheer('canBuy')],
};
