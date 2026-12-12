// Level 1 lessons as the spec lays them out, task by task (Google Doc «Stick and Play Spec», tab «Уровень 1»;
// Specs/features/level-1-lessons.md). A lesson is groups, a group is its tasks in the order of play, each with its words.
// The game takes them as they are: which tasks, in which order, with which words is the spec's, not the game's choice.
// What the spec leaves to the game: which two of the words a group's rules allow are the wrong pictures of a question,
// and where the cards stand. Only themes the spec has written are here (Ферма, lessons 1–3; Лес, lessons 4–6; Город, 2026-12-12); the other
// themes keep the lessons of rules.js. No imports: plain data, read by data.js (the path) and rules.js (the tasks).

// the words of the farm in the groups that bring them in: 1.1, 1.2, 2.1
const G11 = ['cow', 'pig', 'sheep', 'hen'], G12 = ['horse', 'rabbit', 'duck', 'goat'], G21 = ['dog', 'cat', 'tractor', 'unicorn'];
const F8 = [...G11, ...G12], F12 = [...F8, ...G21];
// the words of the forest in the groups that bring them in: 4.1, 4.2, 5.1
const L41 = ['fox', 'bear', 'owl', 'deer'], L42 = ['hedgehog', 'wolf', 'mushroom', 'frog'], L51 = ['beaver', 'raccoon', 'butterfly', 'dragon'];
const L8 = [...L41, ...L42], L12 = [...L8, ...L51];
// the words of the city in the groups that bring them in: Г1.1 the people, Г1.2 the buildings, Г2.1 the cars
const C1 = ['firefighter', 'police officer', 'doctor', 'builder'], C2 = ['shop', 'pharmacy', 'cinema', 'school'];
const C3 = ['fire truck', 'police car', 'ambulance', 'bus'];
const C8 = [...C1, ...C2], C12 = [...C8, ...C3];

// a task of a group. 'shape' is the theme's shape to trace; the mini-games take exactly the words given
const intro = (...w) => ({ t: 'intro', words: w });   // «Знакомство со словами»: no answer, always first in its group
const pick = w => ({ t: 'pick', w });                 // «Найди картинку»
const pair = w => ({ t: 'pair', w });                 // «Перетащи к тени»
const puzzle = w => ({ t: 'puzzle', w });             // «Пазл»
const odd = (w, ...others) => ({ t: 'odd', w, with: others });   // «Найди лишнее»: w is the odd one among the others
const shape = { t: 'shape' };                         // «Обведи фигуру»: the theme's shape (the farm's is the line, the forest's the circle)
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
  // Лес, lessons 4–6: the spec's lessons as suggested in the Google Doc on 2026-12-09 (not yet accepted there), built
  // on the owner's ask of that day: «разбивай тему леса на уроки как ферму». The same build as the farm's: lesson 4 is
  // like lesson 1, lesson 5 like lesson 2, lesson 6 like lesson 3; the theme's shape is the circle.
  forest: [
    { title: 'восемь слов леса', groups: [
      { n: '4.1', title: 'fox, bear, owl, deer', wrong: L41, tasks: [
        intro(...L41), pick('fox'), pair('bear'), pick('owl'), pair('deer'), puzzle('bear'), pick('deer'), pair('fox'),
        pick('bear'), pair('owl'), pick('fox'), puzzle('deer'), pick('owl'), pairs(...L41), lines('fox', 'owl'), rain(...L41)] },
      // the second round, after the puzzle, brings back the words of group 4.1 among the wrong pictures
      { n: '4.2', title: 'hedgehog, wolf, mushroom, frog', wrong: L42, then: { from: 7, wrong: [...L42, ...L41] }, tasks: [
        intro(...L42), pick('wolf'), pair('hedgehog'), pick('frog'), pair('mushroom'), puzzle('hedgehog'), pick('mushroom'),
        pair('wolf'), pick('hedgehog'), pair('frog'), pick('wolf'), puzzle('mushroom'), pick('frog'),
        pairs('mushroom', 'frog', 'fox', 'bear'), lines('wolf', 'frog'), race(...L42)] },
      { n: '4.3', title: 'фигура темы и все восемь слов леса', wrong: L8, tasks: [
        shape, pick('fox'), pair('hedgehog'), pick('bear'), pair('wolf'), pick('owl'), puzzle('mushroom'), pair('deer'),
        pick('frog'), shape, pair('fox'), pick('hedgehog'), puzzle('bear'), pick('wolf'), pair('owl'), pick('deer'), pair('frog'),
        pick('mushroom'), pairs('fox', 'owl', 'wolf', 'mushroom'), lines('bear', 'frog'), rain(...L8)] },
      { n: '4.4', title: 'все восемь слов леса и гонки', wrong: L8, tasks: [
        pick('bear'), pair('owl'), pick('hedgehog'), pair('fox'), pick('frog'), pair('deer'), puzzle('wolf'), pick('owl'),
        odd('mushroom', 'fox', 'bear', 'deer'), pair('hedgehog'), pick('fox'), pair('frog'), pick('deer'), puzzle('mushroom'),
        pair('bear'), pick('wolf'), pairs('bear', 'deer', 'hedgehog', 'wolf'), lines('fox', 'deer'), race(...L8)] },
    ] },
    { title: 'ещё четыре слова леса', groups: [
      { n: '5.1', title: 'beaver, raccoon, butterfly, dragon', wrong: L51, tasks: [
        intro(...L51), pick('beaver'), pair('raccoon'), pick('butterfly'), pair('dragon'), puzzle('raccoon'), pick('dragon'),
        pair('beaver'), pick('raccoon'), pair('butterfly'), pick('beaver'), puzzle('dragon'), pick('butterfly'), pairs(...L51),
        lines('beaver', 'dragon'), rain(...L51)] },
      { n: '5.2', title: 'beaver, raccoon, butterfly, dragon и fox, bear, owl, deer', wrong: [...L51, ...L41], tasks: [
        pick('beaver'), pair('fox'), pick('butterfly'), pair('bear'), pick('owl'), pair('raccoon'), pick('deer'), puzzle('dragon'),
        pair('beaver'), pick('fox'), pair('butterfly'), pick('bear'), puzzle('owl'), pick('raccoon'), pair('deer'), pick('dragon'),
        pairs('raccoon', 'dragon', 'fox', 'owl'), lines('bear', 'deer'), race(...L51, ...L41)] },
      { n: '5.3', title: 'фигура темы, beaver, raccoon, butterfly, dragon и hedgehog, wolf, mushroom, frog', wrong: [...L51, ...L42], tasks: [
        shape, pick('raccoon'), pair('hedgehog'), pick('dragon'), pair('wolf'), pick('mushroom'), pair('beaver'), pick('frog'),
        puzzle('butterfly'), pair('raccoon'), pick('hedgehog'), pair('dragon'), pick('wolf'), puzzle('mushroom'), pick('beaver'),
        pair('frog'), pick('butterfly'), pairs('hedgehog', 'mushroom', 'beaver', 'butterfly'), lines('wolf', 'frog'), rain(...L51, ...L42)] },
      { n: '5.4', title: 'все двенадцать слов леса и гонки', wrong: L12, tasks: [
        pick('fox'), pair('raccoon'), pick('hedgehog'), pair('owl'), pick('dragon'), pair('wolf'), pick('bear'), pair('butterfly'),
        puzzle('deer'), pick('frog'), pair('beaver'), pick('raccoon'), odd('mushroom', 'owl', 'wolf', 'beaver'), pair('fox'),
        pick('butterfly'), pair('hedgehog'), pick('wolf'), puzzle('dragon'), pick('owl'), pair('deer'), pick('beaver'), pair('frog'),
        pick('mushroom'), pair('bear'), pairs('bear', 'frog', 'raccoon', 'dragon'), lines('owl', 'wolf'), race(...L12)] },
    ] },
    { title: 'повторение леса', groups: [
      { n: '6.1', title: 'fox, bear, owl, deer', wrong: L12, tasks: [
        pick('fox'), pair('bear'), pick('owl'), puzzle('deer'), pick('bear'), pair('owl'), pick('deer'), puzzle('fox'),
        pairs(...L41), lines('bear', 'owl'), rain(...L41)] },
      { n: '6.2', title: 'hedgehog, wolf, mushroom, frog', wrong: L12, tasks: [
        pick('wolf'), pair('hedgehog'), pick('frog'), puzzle('mushroom'), pick('hedgehog'), puzzle('wolf'), pick('mushroom'),
        pair('frog'), pairs(...L42), lines('wolf', 'frog'), race(...L42)] },
      { n: '6.3', title: 'фигура темы и beaver, raccoon, butterfly, dragon', wrong: L12, tasks: [
        shape, pick('beaver'), puzzle('dragon'), pick('raccoon'), pair('butterfly'), pick('dragon'), pair('beaver'), pick('butterfly'),
        puzzle('raccoon'), pairs(...L51), lines('beaver', 'dragon'), rain(...L51)] },
      { n: '6.4', title: 'все двенадцать слов леса и гонки', wrong: L12, tasks: [
        pick('owl'), pair('dragon'), pick('wolf'), pair('fox'), pick('butterfly'), pair('deer'), pick('hedgehog'), pair('raccoon'),
        pick('bear'), pair('frog'), odd('mushroom', 'bear', 'deer', 'raccoon'), puzzle('beaver'), pick('fox'), pair('wolf'),
        pick('raccoon'), pair('butterfly'), pick('frog'), pair('owl'), pick('deer'), puzzle('mushroom'), pick('dragon'),
        pair('hedgehog'), pick('beaver'), pair('bear'), pairs('fox', 'hedgehog', 'butterfly', 'dragon'), lines('owl', 'deer'),
        race(...L12)] },
    ] },
  ],
  // Город (city.md), the forest's build word for word with the city's words (the owner, 2026-12-12: «да, три урока как в
  // лесу, нет, типы заданий остаются старыми»): lesson 1 the people and the buildings, lesson 2 the cars, lesson 3 the
  // review; the theme's shape is the rectangle. «Найди лишнее» by kind: a building among people, a car among buildings,
  // a person among cars. «Шарики» only on the short words of the group (bus, shop, doctor, school, builder, cinema;
  // ambulance the longest): firefighter is 11 letters, and a space would be a ball.
  city: [
    { title: 'люди и здания города', groups: [
      { n: 'Г1.1', title: 'firefighter, police officer, doctor, builder', wrong: C1, tasks: [
        intro(...C1), pick('firefighter'), pair('police officer'), pick('doctor'), pair('builder'), puzzle('police officer'), pick('builder'), pair('firefighter'),
        pick('police officer'), pair('doctor'), pick('firefighter'), puzzle('builder'), pick('doctor'), pairs(...C1), lines('doctor', 'builder'), rain(...C1)] },
      // the second round, after the puzzle, brings back the people (Г1.1) among the wrong pictures
      { n: 'Г1.2', title: 'shop, pharmacy, cinema, school', wrong: C2, then: { from: 7, wrong: [...C2, ...C1] }, tasks: [
        intro(...C2), pick('pharmacy'), pair('shop'), pick('school'), pair('cinema'), puzzle('shop'), pick('cinema'),
        pair('pharmacy'), pick('shop'), pair('school'), pick('pharmacy'), puzzle('cinema'), pick('school'),
        pairs('cinema', 'school', 'firefighter', 'police officer'), lines('shop', 'school'), race(...C2)] },
      { n: 'Г1.3', title: 'фигура темы, люди и здания', wrong: C8, tasks: [
        shape, pick('firefighter'), pair('shop'), pick('police officer'), pair('pharmacy'), pick('doctor'), puzzle('cinema'), pair('builder'),
        pick('school'), shape, pair('firefighter'), pick('shop'), puzzle('police officer'), pick('pharmacy'), pair('doctor'), pick('builder'), pair('school'),
        pick('cinema'), pairs('firefighter', 'doctor', 'pharmacy', 'cinema'), lines('shop', 'doctor'), rain(...C8)] },
      { n: 'Г1.4', title: 'люди и здания и гонки', wrong: C8, tasks: [
        pick('police officer'), pair('doctor'), pick('shop'), pair('firefighter'), pick('school'), pair('builder'), puzzle('pharmacy'), pick('doctor'),
        odd('cinema', 'firefighter', 'police officer', 'builder'), pair('shop'), pick('firefighter'), pair('school'), pick('builder'), puzzle('cinema'),
        pair('police officer'), pick('pharmacy'), pairs('police officer', 'builder', 'shop', 'pharmacy'), lines('cinema', 'doctor'), race(...C8)] },
    ] },
    { title: 'машины города', groups: [
      { n: 'Г2.1', title: 'fire truck, police car, ambulance, bus', wrong: C3, tasks: [
        intro(...C3), pick('fire truck'), pair('police car'), pick('ambulance'), pair('bus'), puzzle('police car'), pick('bus'),
        pair('fire truck'), pick('police car'), pair('ambulance'), pick('fire truck'), puzzle('bus'), pick('ambulance'), pairs(...C3),
        lines('bus', 'ambulance'), rain(...C3)] },
      { n: 'Г2.2', title: 'fire truck, police car, ambulance, bus и firefighter, police officer, doctor, builder', wrong: [...C3, ...C1], tasks: [
        pick('fire truck'), pair('firefighter'), pick('ambulance'), pair('police officer'), pick('doctor'), pair('police car'), pick('builder'), puzzle('bus'),
        pair('fire truck'), pick('firefighter'), pair('ambulance'), pick('police officer'), puzzle('doctor'), pick('police car'), pair('builder'), pick('bus'),
        pairs('police car', 'bus', 'firefighter', 'doctor'), lines('bus', 'doctor'), race(...C3, ...C1)] },
      { n: 'Г2.3', title: 'фигура темы, fire truck, police car, ambulance, bus и shop, pharmacy, cinema, school', wrong: [...C3, ...C2], tasks: [
        shape, pick('police car'), pair('shop'), pick('bus'), pair('pharmacy'), pick('cinema'), pair('fire truck'), pick('school'),
        puzzle('ambulance'), pair('police car'), pick('shop'), pair('bus'), pick('pharmacy'), puzzle('cinema'), pick('fire truck'),
        pair('school'), pick('ambulance'), pairs('shop', 'cinema', 'fire truck', 'ambulance'), lines('bus', 'shop'), rain(...C3, ...C2)] },
      { n: 'Г2.4', title: 'все двенадцать слов города и гонки', wrong: C12, tasks: [
        pick('firefighter'), pair('police car'), pick('shop'), pair('doctor'), pick('bus'), pair('pharmacy'), pick('police officer'), pair('ambulance'),
        puzzle('builder'), pick('school'), pair('fire truck'), pick('police car'), odd('ambulance', 'shop', 'pharmacy', 'school'), pair('firefighter'),
        pick('ambulance'), pair('shop'), pick('pharmacy'), puzzle('bus'), pick('doctor'), pair('builder'), pick('fire truck'), pair('school'),
        pick('cinema'), pair('police officer'), pairs('police officer', 'school', 'police car', 'bus'), lines('school', 'builder'), race(...C12)] },
    ] },
    { title: 'повторение города', groups: [
      { n: 'Г3.1', title: 'firefighter, police officer, doctor, builder', wrong: C12, tasks: [
        pick('firefighter'), pair('police officer'), pick('doctor'), puzzle('builder'), pick('police officer'), pair('doctor'), pick('builder'), puzzle('firefighter'),
        pairs(...C1), lines('doctor', 'builder'), rain(...C1)] },
      { n: 'Г3.2', title: 'shop, pharmacy, cinema, school', wrong: C12, tasks: [
        pick('pharmacy'), pair('shop'), pick('school'), puzzle('cinema'), pick('shop'), puzzle('pharmacy'), pick('cinema'),
        pair('school'), pairs(...C2), lines('shop', 'cinema'), race(...C2)] },
      { n: 'Г3.3', title: 'фигура темы и fire truck, police car, ambulance, bus', wrong: C12, tasks: [
        shape, pick('fire truck'), puzzle('bus'), pick('police car'), pair('ambulance'), pick('bus'), pair('fire truck'), pick('ambulance'),
        puzzle('police car'), pairs(...C3), lines('bus', 'ambulance'), rain(...C3)] },
      { n: 'Г3.4', title: 'все двенадцать слов города и гонки', wrong: C12, tasks: [
        pick('doctor'), pair('bus'), pick('pharmacy'), pair('firefighter'), pick('ambulance'), pair('builder'), pick('shop'), pair('police car'),
        pick('police officer'), pair('school'), odd('doctor', 'fire truck', 'police car', 'bus'), puzzle('fire truck'), pick('firefighter'), pair('pharmacy'),
        pick('police car'), pair('ambulance'), pick('school'), pair('doctor'), pick('builder'), puzzle('cinema'), pick('bus'),
        pair('shop'), pick('fire truck'), pair('police officer'), pairs('firefighter', 'shop', 'ambulance', 'bus'), lines('bus', 'school'),
        race(...C12)] },
    ] },
  ],
};

// the words a lesson brings in: those of its «Знакомство со словами» (rules.js learnedBy)
export const specTeaches = lesson => lesson.groups.flatMap(g => g.tasks.filter(x => x.t === 'intro').flatMap(x => x.words));
