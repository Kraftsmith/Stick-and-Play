// Level 1 lessons as the spec lays them out, task by task (Google Doc «Stick and Play Spec», tab «Уровень 1»;
// Specs/features/level-1-lessons.md). A lesson is groups, a group is its tasks in the order of play, each with its words.
// The game takes them as they are: which tasks, in which order, with which words is the spec's, not the game's choice.
// What the spec leaves to the game: which two of the words a group's rules allow are the wrong pictures of a question,
// and where the cards stand. Only themes the spec has written are here (Ферма, lessons 1–3); the other themes keep the
// lessons of rules.js. No imports: plain data, read by data.js (the path) and rules.js (the tasks).

// the words of the farm in the groups that bring them in: 1.1, 1.2, 2.1
const G11 = ['cow', 'pig', 'sheep', 'hen'], G12 = ['horse', 'rabbit', 'duck', 'goat'], G21 = ['dog', 'cat', 'tractor', 'unicorn'];
const F8 = [...G11, ...G12], F12 = [...F8, ...G21];

// a task of a group. 'shape' is the theme's shape to trace; the mini-games take exactly the words given
const intro = (...w) => ({ t: 'intro', words: w });   // «Знакомство со словами»: no answer, always first in its group
const pick = w => ({ t: 'pick', w });                 // «Найди картинку»
const pair = w => ({ t: 'pair', w });                 // «Перетащи к тени»
const puzzle = w => ({ t: 'puzzle', w });             // «Пазл»
const odd = (w, ...others) => ({ t: 'odd', w, with: others });   // «Найди лишнее»: w is the odd one among the others
const shape = { t: 'shape' };                         // «Обведи фигуру»: the theme's shape (the farm's is the line)
const pairs = (...w) => ({ t: 'pairs', words: w });   // «Парочки»: a pair of cards for every word
const lines = (...w) => ({ t: 'lines', words: w });   // «Шарики»
const rain = (...w) => ({ t: 'rain', words: w });     // «Дождь»: the voice names every word
const race = (...w) => ({ t: 'race', words: w });     // «Гонки»: a gate for every word

// A group: n its number «<lesson>.<group>», title, wrong: the words the wrong pictures of its questions come from;
// then: from task number `from` on (its place in the group, counted from 1) the wrong pictures come from then.wrong.
export const SPEC_LESSONS = {
  farm: [
    { title: 'восемь слов фермы', groups: [
      { n: '1.1', title: 'cow, pig, sheep, hen', wrong: G11, tasks: [
        intro(...G11), pick('cow'), pick('pig'), pair('sheep'), pick('hen'), puzzle('pig'), pair('hen'), pick('sheep'),
        pair('cow'), pick('pig'), pairs(...G11), lines('sheep', 'hen'), rain(...G11)] },
      // the second round brings back the words of group 1.1 among the wrong pictures
      { n: '1.2', title: 'horse, rabbit, duck, goat', wrong: G12, then: { from: 7, wrong: [...G12, ...G11] }, tasks: [
        intro(...G12), pick('horse'), pick('duck'), pair('goat'), pick('rabbit'), puzzle('duck'), pair('rabbit'), pick('goat'),
        pair('horse'), pick('duck'), pairs('rabbit', 'goat', 'cow', 'pig'), lines('horse', 'duck'), race(...G12)] },
      { n: '1.3', title: 'фигура темы и все восемь слов', wrong: F8, tasks: [
        shape, pick('horse'), pick('cow'), pair('rabbit'), pair('pig'), pick('duck'), pick('sheep'), puzzle('goat'), shape,
        pair('hen'), pick('rabbit'), pairs('horse', 'cow', 'sheep', 'hen'), lines('duck', 'goat'), rain(...F8)] },
      { n: '1.4', title: 'все восемь слов и гонки', wrong: F8, tasks: [
        pick('cow'), pair('horse'), pick('sheep'), pair('duck'), puzzle('hen'), pick('rabbit'), pair('pig'), pick('goat'),
        pair('rabbit'), pick('pig'), pair('goat'), puzzle('sheep'), pick('horse'), pair('cow'), pick('duck'), pair('hen'),
        pairs(...G12), lines('cow', 'pig'), race(...F8)] },
    ] },
    { title: 'ещё четыре слова фермы', groups: [
      { n: '2.1', title: 'dog, cat, tractor, unicorn', wrong: G21, tasks: [
        intro(...G21), pick('dog'), pair('cat'), pick('tractor'), pair('unicorn'), puzzle('tractor'), pick('cat'), pair('tractor'),
        pick('unicorn'), pair('dog'), pick('unicorn'), pairs(...G21), lines('dog', 'cat'), rain(...G21)] },
      { n: '2.2', title: 'dog, cat, tractor, unicorn и cow, pig, sheep, hen', wrong: [...G21, ...G11], tasks: [
        pick('dog'), pair('cow'), pick('tractor'), pair('pig'), pick('hen'), pair('cat'), pick('pig'), puzzle('unicorn'),
        pair('dog'), pick('sheep'), pair('tractor'), pick('cow'), puzzle('sheep'), pick('cat'), pair('hen'), pick('unicorn'),
        pairs('tractor', 'unicorn', 'cow', 'sheep'), lines('pig', 'hen'), race(...G21, ...G11)] },
      { n: '2.3', title: 'фигура темы, dog, cat, tractor, unicorn и horse, rabbit, duck, goat', wrong: [...G21, ...G12], tasks: [
        shape, pick('cat'), pair('horse'), pick('unicorn'), pair('rabbit'), pick('horse'), pair('dog'), pick('rabbit'),
        puzzle('cat'), pair('tractor'), pick('duck'), pair('unicorn'), pick('goat'), puzzle('duck'), pick('dog'), pair('goat'),
        pick('tractor'), pairs('horse', 'rabbit', 'dog', 'cat'), lines('duck', 'goat'), rain(...G21, ...G12)] },
      { n: '2.4', title: 'все двенадцать слов фермы и гонки', wrong: F12, tasks: [
        pick('cow'), pair('rabbit'), pick('cat'), pair('dog'), pick('horse'), pair('hen'), pick('duck'), pair('sheep'),
        puzzle('unicorn'), pick('rabbit'), pair('cow'), pick('goat'), pair('cat'), odd('tractor', 'cow', 'horse', 'dog'),
        pair('pig'), pick('sheep'), pair('duck'), pick('pig'), puzzle('tractor'), pick('unicorn'), pair('goat'), pick('hen'),
        pair('horse'), pick('dog'), pairs('sheep', 'rabbit', 'goat', 'dog'), lines('cat', 'hen'), race(...F12)] },
    ] },
    { title: 'повторение фермы', groups: [
      { n: '3.1', title: 'cow, pig, sheep, hen', wrong: F12, tasks: [
        pick('cow'), pair('pig'), pick('sheep'), puzzle('hen'), pick('pig'), pair('sheep'), pick('hen'), puzzle('cow'),
        pairs(...G11), lines('cow', 'pig'), rain(...G11)] },
      { n: '3.2', title: 'horse, rabbit, duck, goat', wrong: F12, tasks: [
        pick('rabbit'), pair('horse'), pick('duck'), puzzle('goat'), pick('horse'), puzzle('rabbit'), pick('goat'), pair('duck'),
        pairs(...G12), lines('duck', 'goat'), race(...G12)] },
      { n: '3.3', title: 'фигура темы и dog, cat, tractor, unicorn', wrong: F12, tasks: [
        shape, pick('dog'), puzzle('unicorn'), pick('tractor'), pair('cat'), pick('unicorn'), pair('dog'), pick('cat'),
        puzzle('tractor'), pairs(...G21), lines('dog', 'cat'), rain(...G21)] },
      { n: '3.4', title: 'все двенадцать слов фермы и гонки', wrong: F12, tasks: [
        pick('goat'), pair('dog'), pick('hen'), pair('rabbit'), pick('cat'), pair('pig'), pick('horse'), pair('unicorn'),
        pick('cow'), pair('goat'), odd('tractor', 'pig', 'sheep', 'goat'), puzzle('sheep'), pick('duck'), pair('cat'),
        pick('pig'), pair('horse'), pick('unicorn'), pair('hen'), pick('rabbit'), puzzle('tractor'), pick('sheep'),
        puzzle('duck'), pick('dog'), pair('cow'), pairs('pig', 'duck', 'dog', 'unicorn'), lines('cow', 'duck'), race(...F12)] },
    ] },
  ],
};

// the words a lesson brings in: those of its «Знакомство со словами» (rules.js learnedBy)
export const specTeaches = lesson => lesson.groups.flatMap(g => g.tasks.filter(x => x.t === 'intro').flatMap(x => x.words));
