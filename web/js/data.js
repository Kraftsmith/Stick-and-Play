// Content of the app: sticker sets, vocabulary, letters, letter teams, lesson tracks, album pages, the economy.
// No DOM here: app/voice.js imports this file in Node to know every line the voice must say.
import { ART, ICON_ART } from './gen/art.js';
import { I } from './icons.js';
import { SPEC_LESSONS, specTeaches } from './level1.js';

// Albums = sticker sets = vocabulary themes. Every sticker is an English word.
// The first 8 items of a set are the theme's lesson words; then 3 rare and 1 special sticker. The city has 5 more common
// stickers after its 8 (man, woman, boy, girl, car; the owner, 2026-12-12): album stickers, not taught in its lessons.
// group: odd-one-out never mixes two animal themes (a fox is not "odd" among farm animals).
export const SETS = [
  { id:'farm', name:'Farm', ru:'Ферма', icon:'🐄', group:'animals', items:[
    ['🐄','cow',20],['🐖','pig',20],['🐑','sheep',20],['🐔','hen',20],['🐎','horse',20],['🐇','rabbit',20],['🦆','duck',20],['🐐','goat',20],
    ['🐕','dog',50,'rare'],['🐈','cat',50,'rare'],['🚜','tractor',50,'rare'],['🦄','unicorn',100,'special'] ]},
  { id:'forest', name:'Forest', ru:'Лес', icon:'🦊', group:'animals', items:[
    ['🦊','fox',20],['🐻','bear',20],['🦉','owl',20],['🦌','deer',20],['🦔','hedgehog',20],['🐺','wolf',20],['🍄','mushroom',20],['🐸','frog',20],
    ['🦫','beaver',50,'rare'],['🦝','raccoon',50,'rare'],['🦋','butterfly',50,'rare'],['🐉','dragon',100,'special'] ]},
  { id:'sea', name:'Sea', ru:'Море', icon:'🐳', group:'animals', items:[
    ['🐟','fish',20],['🦀','crab',20],['🐙','octopus',20],['🐳','whale',20],['🐬','dolphin',20],['🦈','shark',20],['🐢','turtle',20],['🐚','shell',20],
    ['🪼','jellyfish',50,'rare'],['🦭','seal',50,'rare'],['🦞','lobster',50,'rare'],['🧜‍♀️','mermaid',100,'special'] ]},
  { id:'savanna', name:'Savanna', ru:'Саванна', icon:'🦁', group:'animals', items:[
    ['🦁','lion',20],['🐅','tiger',20],['🐘','elephant',20],['🦒','giraffe',20],['🦓','zebra',20],['🐒','monkey',20],['🦛','hippo',20],['🦏','rhino',20],
    ['🐊','crocodile',50,'rare'],['🦩','flamingo',50,'rare'],['🐆','leopard',50,'rare'],['🦕','dinosaur',100,'special'] ]},
  { id:'toys', name:'Toys', ru:'Детская', icon:'🧸', group:'things', items:[
    ['⚽','ball',20],['🧸','teddy bear',20],['🪁','kite',20],['🎈','balloon',20],['🥁','drum',20],['🧩','puzzle',20],['🤖','robot',20],['🛴','scooter',20],
    ['🪀','yo-yo',50,'rare'],['🚂','train',50,'rare'],['🪆','nesting dolls',50,'rare'],['🎠','carousel',100,'special'] ]},
  { id:'home', name:'Home', ru:'Дом', icon:'🛋️', group:'things', items:[
    ['🛏️','bed',20],['🪑','chair',20],['🛋️','sofa',20],['🚪','door',20],['🪟','window',20],['📺','TV',20],['🕰️','clock',20],['🛁','bath',20],
    ['🪞','mirror',50,'rare'],['💻','computer',50,'rare'],['☎️','phone',50,'rare'],['🎄','Christmas tree',100,'special'] ]},
  { id:'kitchen', name:'Kitchen', ru:'Кухня', icon:'🍳', group:'things', items:[
    ['🍎','apple',20],['🍌','banana',20],['🍓','strawberry',20],['🥕','carrot',20],['🧀','cheese',20],['🥚','egg',20],['🥛','milk',20],['🥄','spoon',20],
    ['🍕','pizza',50,'rare'],['🍦','ice cream',50,'rare'],['🍩','donut',50,'rare'],['🎂','cake',100,'special'] ]},
  { id:'space', name:'Space', ru:'Космос', icon:'🚀', group:'things', items:[
    ['☀️','sun',20],['🌙','moon',20],['⭐','star',20],['🪐','planet',20],['🌍','Earth',20],['🚀','rocket',20],['🧑‍🚀','astronaut',20],['👽','alien',20],
    ['☄️','comet',50,'rare'],['🛰️','satellite',50,'rare'],['🚙','rover',50,'rare'],['🛸','UFO',100,'special'] ]},
  // the city (Specs/features/city.md): four people at work, then four buildings, then (album only) five townspeople and an ordinary car; the rare ones are the three cars with a siren
  { id:'city', name:'City', ru:'Город', icon:'🏙️', group:'things', items:[
    ['🧑‍🚒','firefighter',20],['👮','police officer',20],['🧑‍⚕️','doctor',20],['👷','builder',20],['🏪','shop',20],['🏥','hospital',20],['🎬','cinema',20],['🏫','school',20],
    ['👨','man',20],['👩','woman',20],['👦','boy',20],['👧','girl',20],['🚗','car',20],
    ['🚒','fire truck',50,'rare'],['🚓','police car',50,'rare'],['🚑','ambulance',50,'rare'],['🚌','bus',100,'special'] ]},
];
export const slug = w => w.toLowerCase().replace(/[^a-z]+/g, "-");   // "teddy bear" -> teddy-bear.png
export const STICKERS = {};
SETS.forEach(s => s.items.forEach(([e,w,p,r]) => STICKERS[s.id+':'+w] = { key:s.id+':'+w, e, w, price:p, rarity:r||'common', set:s.id,
  img: (ART[s.id] || []).includes(slug(w)) ? `img/stickers/${s.id}/${slug(w)}.png` : null }));
// a set's icon is its own picture when it has one (img/icons/<set>.png: the city's houses, the owner, 2026-12-12: «надо заменить на иконку города. пожарная машина там выглядит странно»),
// else the sticker it is named after (cow for Farm, fox for Forest...)
SETS.forEach(s => { const it = s.items.find(([e]) => e === s.icon);
  s.img = (ICON_ART || []).includes(s.id) ? `img/icons/${s.id}.png` : it ? STICKERS[s.id + ':' + it[1]].img : null; });
export const pic = o => o && o.img ? `<img class="spic" src="${o.img}" alt="" draggable="false">` : (o ? o.e : '');
export const iconOf = s => s.img ? pic(s) : s.icon;
export const STICKER_N = Object.keys(STICKERS).length;

// Vocabulary: 9 themes × 8 words (the city came ninth on 2026-12-12), studied in this order (the same order as the albums). The lessons of the spec
// (level1.js) teach the theme's rare and special stickers too: the farm and the forest have 12 words each.
export const THEME_ORDER = SETS.map(s => s.id);
export const THEME_META = Object.fromEntries(SETS.map(s => [s.id, [s.icon, s.name]]));
export const THEMES = Object.fromEntries(SETS.map(s => [s.id, s.items.slice(0, 8).map(([e, w]) => [w, e])]));
export const WORDS = Object.values(THEMES).flat();
// every sticker's word, the rare and special ones too: the spec's lessons teach them (level1.js: the farm's dog … unicorn)
export const WORD_INFO = {};
SETS.forEach(s => s.items.forEach(([e, w]) => WORD_INFO[w] = { w, e, theme: s.id, img: STICKERS[s.id + ':' + w].img }));
// any word: a sticker's artwork, else a lesson-word picture from img/stickers/words/, else its emoji
export const picOf = (w, e) => WORD_INFO[w] ? pic(WORD_INFO[w]) : (ART.words || []).includes(slug(w)) ? pic({ img: `img/stickers/words/${slug(w)}.png` }) : e;

// Letters in phonics order, two per group of level 2 (Specs/levels/level-2.md). Level 1 has no letters.
export const LETTERS = [
  ['S',[['sun','☀️'],['socks','🧦']]], ['A',[['apple','🍎'],['ant','🐜']]], ['T',[['tiger','🐅'],['turtle','🐢']]],
  ['P',[['pig','🐖'],['pizza','🍕']]], ['I',[['insect','🪲']]], ['N',[['nose','👃'],['nest','🪺']]],
  ['M',[['moon','🌙'],['milk','🥛']]], ['D',[['dog','🐕'],['duck','🦆']]], ['G',[['goat','🐐'],['grapes','🍇']]],
  ['O',[['octopus','🐙'],['otter','🦦']]], ['C',[['cat','🐈'],['cake','🎂']]], ['E',[['egg','🥚'],['elephant','🐘']]],
  ['H',[['horse','🐎'],['hippo','🦛']]], ['R',[['rabbit','🐇'],['robot','🤖']]],
  ['B',[['ball','⚽'],['bed','🛏️']]], ['F',[['fox','🦊'],['fish','🐟']]],
];
// The sound of a letter as a voice line (Specs/features/phonics.md, rule 1): "/s/", "/a/". On the letters level the app
// says the sound and never the letter's name. C and K are one sound. The clips are made by app/voice.js; a sound
// without a clip is not spoken at all (audio.js): the device's voice would read the name.
const SOUND_OF = { C: 'k', X: 'ks' };
export const soundOf = ch => `/${SOUND_OF[ch] || ch.toLowerCase()}/`;
export const letterSound = li => soundOf(LETTERS[li][0]);
export const isSound = text => /^\/[a-z]+\/$/.test(text);
export const LETTER_WORD = {};   // example word of a letter -> its emoji
LETTERS.forEach(([, ws]) => ws.forEach(([w, e]) => { LETTER_WORD[w] = e; }));
// Shapes traced on level 1, one per theme, from easy to hard: the strokes letters are made of (levels/level-1.md).
// [English name, SVG path on the 600×600 trace card]
const starPath = (() => {
  const p = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 92 : 215; p.push(`${Math.round(300 + r * Math.cos(a))} ${Math.round(315 + r * Math.sin(a))}`); }
  return 'M' + p.join(' L') + ' Z';
})();
export const SHAPES = [
  ['line', 'M300 105 L300 495'],
  ['circle', 'M300 110 A190 190 0 1 1 300 490 A190 190 0 1 1 300 110 Z'],
  ['wave', 'M75 300 C150 110 225 110 300 300 S450 490 525 300'],
  ['cross', 'M300 105 L300 495 M105 300 L495 300'],
  ['square', 'M125 125 H475 V475 H125 Z'],
  ['triangle', 'M300 115 L495 470 L105 470 Z'],
  ['zigzag', 'M85 445 L192 160 L300 445 L408 160 L515 445'],
  ['star', starPath],
  ['rectangle', 'M150 175 H450 V425 H150 Z'],   // the city: a house, a window, a door
];
// the shape as the picture in a circle of the lesson path
export const shapeIcon = i => `<svg class="ic" viewBox="0 0 600 600" aria-hidden="true"><path d="${SHAPES[i][1]}" fill="none" stroke="#f28743" stroke-width="58" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
export const PZ_COLORS = ['#ffd36b','#b8f0a0','#b9c8ff','#9fe0ff','#d8f3c8','#ffd0b5','#ffe9a8','#ffc9ec'];
// puzzle levels: [cols, rows, ghost underlay]
export const PZ_LEVELS = [[2,2,false],[3,2,false],[3,3,true]];   // 4, 6, 9 pieces
// pairs (memory) levels, the same ladder as the puzzle: [cols, rows, preview ms]; pairs = cols*rows/2
// every level shows the cards first (owner, 2026-12-04); level 3 gets 0.25 s a card, like level 2
export const MEM_LEVELS = [[3,2,3000],[4,2,2000],[4,3,3000]];   // 3, 4, 6 pairs
// the race (Specs/features/racing.md): the track in stage pixels, the speed with no taps and with fast taps (px/s)
export const RACE = { len: 20000, rest: 260, top: 650 };
// race levels, the same ladder: [gates, seconds to choose a lane, the wrong picture comes from another theme, top speed ×]
export const RACE_LEVELS = [[4, 4, true, 1], [5, 3.5, false, 1], [6, 3, false, 1.15]];
// the sticker rain (Specs/features/rain.md), the same ladder: cards on the screen at most, different words in a game,
// seconds a card takes to fall through the screen, catches of one word before the voice names another
export const RAIN = { catches: 10, maxTime: 75, again: 4, hint: 7, gap: 2 };   // catches in a game; seconds: time cap, the word once more, the hint, longest without a right card
export const RAIN_LEVELS = [{ cards: 4, kinds: 3, fall: 8, hold: 3 }, { cards: 5, kinds: 4, fall: 6.5, hold: 3 }, { cards: 6, kinds: 5, fall: 5, hold: 2 }];
// the magic hats (Specs/features/hats.md), the same ladder: hats on the table, the question before the shuffle (the child
// follows one hat) or after it, swaps of the first shuffle [min, max] and of the next ones (after: the found sticker leaves
// the table), ms a swap takes, questions in a game
export const HATS = { again: 5 };   // seconds without a tap before the question is said again; as long again, the right hat wobbles
export const HATS_LEVELS = [
  { hats: 2, before: true, swaps: [2, 3], next: [2, 3], swapMs: 900, asks: 3 },
  { hats: 3, before: true, swaps: [4, 5], next: [4, 5], swapMs: 700, asks: 4 },
  { hats: 4, before: false, swaps: [5, 6], next: [3, 4], swapMs: 500, asks: 3 },
];
// lines (Specs/features/Lines.md), the same ladder: the board, words in a game and on the board at the start, the longest
// word, new balls after a move that made no word, moves before a hint, letters on the balls (none on level 1: colours only)
export const LINES_LEVELS = [
  { cols: 5, rows: 4, words: 2, start: 2, maxLen: 3, spawn: 0, hint: 4, letters: false },
  { cols: 6, rows: 5, words: 3, start: 2, maxLen: 4, spawn: 1, hint: 4, letters: true },
  { cols: 7, rows: 5, words: 4, start: 2, maxLen: 4, spawn: 2, hint: 5, letters: true },
];
// one colour per word, [ball, letter]; colour-blind safe (Okabe–Ito) and every two differ in lightness too
export const LINE_COLORS = [['#f2cf2e', '#5a4300'], ['#1f6fc0', '#fff'], ['#e2572b', '#fff'], ['#d77fb6', '#fff']];

/* ---- lesson paths (SPEC 3.1): one per learning section, grouped into "islands" ---- */
export function mkTrack(title, sayTxt, islands) {
  const lessons = [];
  islands.forEach(is => { is.idx = is.lessons.map(l => { lessons.push(l); return lessons.length - 1; }); });
  // saves made before the games had their own circles numbered the lessons without them: old number -> the lesson
  // and the game circles that follow it (the games were played inside that lesson)
  const before = [];
  lessons.forEach((l, i) => { if (l.kind === 'game') before[before.length - 1].push(i); else before.push([i]); });
  return { title, say: sayTxt, islands, lessons, before };
}
// a game on the path: its own circle right after the lesson it belongs to (SPEC 3.1)
const game = (g, of) => ({ kind: 'game', game: g, of, theme: of.theme, level: of.level, icon: I[g] });
// Level 1: words only (decided 2026-11-13: letters are too early here).
// A theme the spec has written (level1.js SPEC_LESSONS: the farm, the forest, the city) has the spec's lessons: groups of tasks with the games
// among them, no game circles of their own (Specs/features/level-1-lessons.md). The other themes, until their spec comes,
// are as in 0.8.2: 5 lessons and a game after each: words 1–4, pairs, the theme's shape, lines, words 5–8, pairs, the
// shape again, lines, review, race. Progress is stored by circle number: the farm's 10 circles became 3 in 0.8.3 and
// doc.js moveFarm moved the saved progress (document format 3, state.js progV 4); the forest's became 3 in 0.9.1,
// doc.js moveForest (document format 4, progV 5).
export const PZ_LEVEL_BY_THEME = [1, 1, 2, 2, 2, 3, 3, 3, 3];
// a lesson of the spec: its first new word is its picture on the path; a lesson with no new words is a review
function specLesson(t, ti, level, spec, n) {
  const teaches = specTeaches(spec);
  return { kind: 'spec', theme: t, ti, n, level, spec, teaches, icon: teaches.length ? WORD_INFO[teaches[0]].e : I.review };
}
export const TRACKS = {
  main: mkTrack('Learn', 'Поехали учиться!', THEME_ORDER.map((t, ti) => {
    const level = PZ_LEVEL_BY_THEME[ti];
    const lessons = SPEC_LESSONS[t] ? SPEC_LESSONS[t].map((spec, n) => specLesson(t, ti, level, spec, n)) : [
      { kind: 'words', theme: t, ti, part: 0, level, icon: THEMES[t][0][1] },
      { kind: 'shape', theme: t, ti, part: 0, level, icon: shapeIcon(ti) },
      { kind: 'words', theme: t, ti, part: 1, level, icon: THEMES[t][4][1] },
      { kind: 'shape', theme: t, ti, part: 1, level, icon: shapeIcon(ti) },
      { kind: 'review', theme: t, ti, level, icon: I.review },
    ].flatMap(l => [l, game({ words: 'pairs', shape: 'lines', review: 'race' }[l.kind], l)]);
    return { icon: THEME_META[t][0], set: SETS.find(s => s.id === t), label: THEME_META[t][1], lessons };
  })),
};
// Level 2: letters, two per group: letter A, lines, letter B, lines, review, race (Specs/levels/level-2.md).
// A letter's circles are at group * 6 + (0 | 2), its lines right after: state.js and doc.js move old progress there.
TRACKS.abc = mkTrack('Level 2', 'Буквы! Поехали!', Array.from({ length: LETTERS.length / 2 }, (_, g) => {
  const a = g * 2, b = a + 1, level = g < 4 ? 2 : 3;
  const A = { kind: 'letter', li: a, level, icon: LETTERS[a][0] }, B = { kind: 'letter', li: b, level, icon: LETTERS[b][0] };
  const R = { kind: 'letters', lis: [a, b], level, icon: I.review };
  return { icon: LETTERS[a][1][0][1], label: LETTERS[a][0] + ' · ' + LETTERS[b][0], lessons: [A, game('lines', A), B, game('lines', B), R, game('race', R)] };
}));

/* ---- Level 3: letter teams — two letters that make one sound ("oy" as in "boy") ----
   [team, how the voice says the sound, example words]. Words are drawn by emoji, so each must be unambiguous. */
export const CHUNKS = [
  ['sh', 'shh', [['ship','🚢'],['shell','🐚']]],
  ['ch', 'ch',  [['chick','🐤'],['cheese','🧀']]],
  ['ee', 'ee',  [['bee','🐝'],['tree','🌳']]],
  ['oo', 'oo',  [['moon','🌙'],['spoon','🥄']]],
  ['ar', 'ar',  [['car','🚗'],['star','⭐']]],
  ['or', 'or',  [['corn','🌽'],['horse','🐎']]],
  ['ai', 'ay',  [['rain','🌧️'],['snail','🐌']]],
  ['oa', 'oh',  [['boat','⛵'],['goat','🐐']]],
  ['oy', 'oy',  [['boy','👦'],['oyster','🦪']]],
  ['ow', 'ow',  [['cow','🐄'],['owl','🦉']]],
  ['ck', 'k',   [['duck','🦆'],['clock','🕰️']]],
  ['ng', 'ng',  [['ring','💍'],['king','🤴']]],
];
export const CHUNK_WORD = {};   // word -> { w, e, ci }
CHUNKS.forEach(([c, s, ws], ci) => ws.forEach(([w, e]) => CHUNK_WORD[w] = { w, e, ci }));
// the word with its team shown as a gap: "b _ _"
export const gapWord = (w, c) => w.replace(c, `<span class="gap">${'_'.repeat(c.length).split('').join(' ')}</span>`);
export const markWord = (w, c) => w.replace(c, `<b>${c}</b>`);
export const sndOf = ci => CHUNKS[ci][1];

// Level 3 path (the track is still called lvl2 in saved games): 6 groups × (team A, team B, lines, review, pairs, race).
// The lines circle is in every group but 5 (oy · ow). It was chosen on 2026-11-11, when a letter team was one ball, by
// whether two words of the group made 3–4 balls (boy, cow, owl made two). Since 2026-12-03 every ball carries one letter
// (Lines.md 5.1), and the circles stay where they were: saved games count the circles by number.
const LINES_IN_GROUP = [true, true, true, true, false, true];
TRACKS.lvl2 = mkTrack('Level 3', 'Второй уровень! Поехали!', [0, 1, 2, 3, 4, 5].map(g => {
  const a = g * 2, b = g * 2 + 1, level = g < 3 ? 2 : 3;
  const B = { kind: 'chunk', ci: b, level, icon: CHUNKS[b][0] }, R = { kind: 'chunkreview', cis: [a, b], level, icon: I.review };
  return { icon: CHUNKS[a][2][0][1], label: CHUNKS[a][0] + ' · ' + CHUNKS[b][0], lessons: [
    { kind: 'chunk', ci: a, level, icon: CHUNKS[a][0] },
    B, ...(LINES_IN_GROUP[g] ? [game('lines', B)] : []),
    R, game('pairs', R), game('race', R),
  ] };
}));
// the levels in order; each opens when the one before it is finished (state.js levelOpen)
// The levels on the path. A level without a track in TRACKS has no lessons yet: a placeholder, always locked, even with
// "Open all levels" (2026-11-15: the owner wants to see the path with many levels). Its id is only a name.
export const LEVEL_COUNT = 10;
export const LEVELS = [['main', 'Level 1'], ['abc', 'Level 2'], ['lvl2', 'Level 3'],
  ...Array.from({ length: LEVEL_COUNT - 3 }, (_, i) => ['soon' + (i + 4), 'Level ' + (i + 4)])];

// Album pages: one per sticker set. All of them are open from the start (premium.js albumOpen).
export const SCENES = [
  { id:'farm', css:'meadow', icon:'🐄', bg:'#9fdc7c', deco:[['🌳',60,250,150],['🌳',1090,230,170],['☁️',300,40,90],['☁️',820,70,80]] },
  { id:'forest', css:'forest', icon:'🦊', bg:'#5f9e6e', deco:[['🌲',20,170,230],['🌲',1060,150,250],['🌳',230,260,150],['🌲',880,280,150],['🍂',600,520,50]] },
  { id:'sea', css:'sea', icon:'🐳', bg:'#3aa4d8', deco:[['🪸',100,470,120],['🪸',1080,480,110],['🫧',600,350,50],['🫧',650,250,36]] },
  { id:'savanna', css:'savanna', icon:'🦁', bg:'#e8b85a', deco:[['🌳',80,200,190],['🌳',1050,240,140],['☀️',1060,40,110],['🌾',500,470,70]] },
  { id:'toys', css:'room', icon:'🧸', bg:'#ffd0e0', deco:[['🪟',540,60,160],['🖼️',140,90,110],['🧺',1000,330,130]] },
  { id:'home', css:'home', icon:'🛋️', bg:'#c9b3e6', deco:[['🖼️',180,80,110],['🪴',1080,300,150],['💡',620,10,70]] },
  { id:'kitchen', css:'kitchen', icon:'🍳', bg:'#ffe08a', deco:[['🪟',560,50,150],['🫖',150,250,90],['🍽️',980,260,90]] },
  { id:'space', css:'space', icon:'🚀', bg:'#5a5fb0', deco:[['🪐',120,70,120],['⭐',1040,60,60],['⭐',640,40,44],['🌑',980,430,140]] },
  { id:'city', css:'city', icon:'🏙️', bg:'#8fb8d8', deco:[['🌳',40,330,150],['🚦',1110,250,130],['☁️',380,130,90],['☁️',820,150,80]] },
];

/* ---- rare and special stickers (SPEC 3.6, 3.7) ----
   snd:   the sticker's own sound, played after its name; the text is the prompt app/sfx.js renders (ElevenLabs Sound Effects)
   move:  how a special sticker moves on the page all the time (CSS animation .mv-<move> in album.css)
   act:   the short scene when a special sticker is tapped (.act-<act>); burst: what flies out of it (smoke, bubbles, stars, confetti)
   lights: lamps that blink on the sticker while it is on the page: [x, y, colour] in its 360-unit picture (the
           Christmas tree's balls); colour r red, y yellow, b blue, p pink (.slights in album.css)
   flames: the cake's candles burn and flicker; its scene 'blow' blows them out (CAKE_FLAMES, .ckrig in album.css) */
export const STICKER_FX = {
  'farm:dog':            { snd: 'a small friendly dog barks twice' },
  'farm:cat':            { snd: 'a cute cat meows once' },
  'farm:tractor':        { snd: 'a tractor engine chugging, short' },
  'farm:unicorn':        { snd: 'a magical sparkling chime followed by a soft horse whinny', move: 'trot', act: 'rear', burst: 'stars' },
  'forest:beaver':       { snd: 'a beaver gnawing wood, quick crunching' },
  'forest:raccoon':      { snd: 'a playful raccoon chittering' },
  'forest:butterfly':    { snd: 'soft fluttering wings with a tiny twinkle' },
  'forest:dragon':       { snd: 'a small friendly cartoon dragon roar with a puff of fire', move: 'breathe', act: 'puff', burst: 'smoke' },
  'sea:jellyfish':       { snd: 'a soft underwater bubbly wobble, bloop' },
  'sea:seal':            { snd: 'a seal barks twice' },
  'sea:lobster':         { snd: 'two quick snappy claw clicks' },
  'sea:mermaid':         { snd: 'a magical underwater harp glissando with bubbles', move: 'swim', act: 'flip', burst: 'bubbles' },
  'savanna:crocodile':   { snd: 'a crocodile jaw snap with a short low growl, cartoon, not scary' },
  'savanna:flamingo':    { snd: 'a flamingo honks once, short' },
  'savanna:leopard':     { snd: 'a short leopard growl, cartoon, not scary' },
  'savanna:dinosaur':    { snd: 'a short friendly cartoon dinosaur roar', move: 'stomp', act: 'jump', burst: 'smoke' },
  'toys:yo-yo':          { snd: 'a yo-yo whirring down and zipping back up' },
  'toys:train':          { snd: 'a toy steam train whistle, choo choo' },
  'toys:nesting dolls':  { snd: 'three wooden toy pops rising in pitch' },
  'toys:carousel':       { snd: 'a short cheerful carousel music box phrase', move: 'turn', act: 'whirl', burst: 'stars' },
  'home:mirror':         { snd: 'a magical glassy shimmer sparkle' },
  'home:computer':       { snd: 'a cheerful computer beep boop' },
  'home:phone':          { snd: 'an old telephone rings once' },
  'home:Christmas tree': { snd: 'sleigh bells jingling, festive, short', move: 'twinkle', act: 'shake', burst: 'stars',
    lights: [[178, 111, 'r'], [136, 166, 'y'], [220, 168, 'b'], [163, 197, 'p'], [234, 222, 'r'], [116, 241, 'b'], [178, 266, 'y'], [98, 293, 'r'], [252, 288, 'p']] },
  'kitchen:pizza':       { snd: 'a short hot sizzle' },
  'kitchen:ice cream':   { snd: 'a cartoon slurp and a happy mmm' },
  'kitchen:donut':       { snd: 'a cartoon crunchy bite and a pop' },
  'kitchen:cake':        { snd: 'a party horn toot and a little cheer', move: 'jiggle', act: 'blow', burst: 'confetti', flames: true },
  'space:comet':         { snd: 'a short sparkling whoosh flying past' },
  'space:satellite':     { snd: 'three short friendly satellite beeps' },
  'space:rover':         { snd: 'a small robot rover motor whirring and a happy beep' },
  'space:UFO':           { snd: 'a friendly cartoon flying saucer hovering, a wobbly woo-woo sound, short', move: 'swim', act: 'spin', burst: 'stars' },
  'city:fire truck':     { snd: 'a fire truck siren, a short wail, cartoon, not loud' },
  'city:police car':     { snd: 'a police car siren, two short wee-woo, cartoon, not loud' },
  'city:ambulance':      { snd: 'an ambulance siren, a short hi-lo nee-naw, cartoon, not loud' },
  'city:bus':            { snd: 'a friendly cartoon bus horn honks twice, beep beep', move: 'trot', act: 'jump', burst: 'smoke' },
};
// the file app/sfx.js writes for a sticker: "toys:nesting dolls" -> audio/sfx/toys-nesting-dolls.mp3
export const sfxFile = key => 'audio/sfx/' + key.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.mp3';
// the turning carousel's layers (move 'turn', app/carousel-parts.py); the offline cache keeps them with the artwork
export const CAROUSEL_ART = Object.fromEntries(['base', 'column', 'pole', 'horse', 'canopy'].map(p => [p, `img/stickers/toys/carousel/${p}.png`]));
// the cake's layers (flames, app/cake-parts.py): the cake, its five flames, the wicks over them; cached like the carousel's
export const CAKE_ART = Object.fromEntries(['base', 'flame1', 'flame2', 'flame3', 'flame4', 'flame5', 'wicks'].map(p => [p, `img/stickers/kitchen/cake/${p}.png`]));
// where each flame stands, as app/cake-parts.py prints it: [wick tip x, y in the 360-unit picture; the flame picture's
// left, top from the tip; its width, height], from the left candle to the right one
export const CAKE_FLAMES = [[90.2, 94.4, -28.2, -51.4, 53, 63], [132.0, 82.4, -26.0, -50.4, 53, 61], [177.5, 65.2, -28.5, -56.2, 58, 67],
  [225.5, 82.4, -26.5, -51.4, 53, 62], [266.8, 95.6, -24.8, -50.6, 53, 62]];
// special stickers move on the page; more than this many at once and the page flickers, the rest stand still
export const MAX_MOVING = 4;

/* ---- economy (SPEC 3.5) ---- */
export const ECON = {
  start: 20,          // exactly one common sticker: the first purchase opens the first album
  task: 2,            // correct answer
  firstTry: 1,        // + if no mistakes in this task
  puzzle: [4, 4, 5],  // by puzzle level 1..3
  pairs: [4, 4, 5],   // memory game finished, by level 1..3
  race: { max: [17, 17, 21], min: 3 },   // one per coin picked up on the road (gates + the trails after them), by level 1..3; never fewer than min at the finish
  lines: [4, 4, 5],   // lines game finished, by level 1..3
  rain: { catch: 1, series: 5, bonus: 2, min: 3 },
  hats: { firstTry: 1, finish: 3 },   // the magic hats: one per sticker found with the first tap, and the finish (hats.md 7)   // the sticker rain: one per card caught, +bonus for `series` in a row with no stray tap; min when the time runs out
  lessonFirst: 5,     // + first time a lesson is finished
  daily: 5,           // first visit of the day
};

// the emoji of any lesson word (level 1 themes and level 2 letter teams)
export const emojiOf = w => WORD_INFO[w] ? WORD_INFO[w].e : CHUNK_WORD[w] ? CHUNK_WORD[w].e : LETTER_WORD[w] || '';
