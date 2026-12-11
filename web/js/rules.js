// How lessons are put together (Specs/features/admin.md 3б): the tasks of a lesson of each kind in their order, with their
// words, letters and letter teams, what the lesson ends with, the cards a question deals, the stars for the mistakes.
// No DOM and no saved game: what the child knows comes in as K = { words, letters, chunks, err } (the learned level 1
// words, level 2 letters and level 3 letter teams, mistakes by word). The game passes the playing child's (state.js
// known); the admin's section «Механика» (site/admin/mechanics.js) builds every circle of every path with this same
// code, for a child who finished every circle before it. The admin also explains these rules in words: when a rule here
// changes, change its words there. A level 1 theme the spec has laid out task by task (level1.js: the farm, the forest) is not
// built by rules: its lessons are taken as the spec has them (planSpec).
import { TRACKS, LEVELS, THEMES, LETTERS, CHUNKS, CHUNK_WORD, WORD_INFO } from './data.js';
import { shuffle, one } from './util.js';

export const wordsOf = ls => THEMES[ls.theme].slice(ls.part * 4, ls.part * 4 + 4).map(x => x[0]);
export const letterWords = lis => lis.flatMap(li => LETTERS[li][1].map(x => x[0]));
export const teamWords = ci => CHUNKS[ci][2].map(x => x[0]);
const ALL_WORDS = Object.values(THEMES).flat().map(x => x[0]);   // every level 1 word: the last fallback

// what is learned when done(track, index) tells which circles are finished: a words lesson teaches its four words, a
// lesson of the spec the words of its «Знакомство со словами», a letter lesson its letter, a letter-team lesson its team
// (state.js asks with the saved progress)
const wordsTaught = ls => ls.kind === 'words' ? wordsOf(ls) : ls.kind === 'spec' ? ls.teaches : [];
export function learnedBy(done) {
  return {
    words: TRACKS.main.lessons.flatMap((ls, i) => done('main', i) ? wordsTaught(ls) : []),
    letters: TRACKS.abc.lessons.filter((ls, i) => done('abc', i) && ls.kind === 'letter').map(ls => ls.li),
    chunks: TRACKS.lvl2.lessons.filter((ls, i) => done('lvl2', i) && ls.kind === 'chunk').map(ls => ls.ci),
  };
}
// every word level 1 teaches, in the order of the path (the parent's report: "12 of 72 words")
export const LEVEL1_WORDS = [...new Set(TRACKS.main.lessons.flatMap(wordsTaught))];
// a child who finished every circle before circle idx of track tr, the levels in order, without mistakes (the admin)
export function knownBefore(tr, idx) {
  const at = t => LEVELS.findIndex(l => l[0] === t), lv = at(tr);
  return { ...learnedBy((t, i) => at(t) < lv || (t === tr && i < idx)), err: {} };
}

// the stars a group earns, shown at its end (SPEC 3.1; the owner, 2026-12-08: stars come at the end of a group, not
// after each task; a lesson has none of its own): the mistakes in the group's questions, 0–1 -> 3, 2–3 -> 2, more -> 1
// (the scale a lesson had before 0.8.3). A puzzle or a game has no mistakes. A lesson without groups is one group.
export const starsFor = misses => (misses <= 1 ? 3 : misses <= 3 ? 2 : 1);

// a learned level 1 word to review; words with mistakes come back more often
export function reviewWord(K, exclude) {
  const pool = K.words.filter(w => !exclude.includes(w));
  if (!pool.length) return null;
  const weak = pool.filter(w => K.err[w] > 0);
  return weak.length && Math.random() < .7 ? one(weak) : one(pool);
}
// the cards a question deals (quiz.js picks two besides the right one): the learned letters and this one; in the first
// lessons, while there are fewer than three, the next letters in order. Letter teams the same way.
export function letterPool(K, li) {
  const ids = [...new Set([...K.letters, li])];
  for (let i = 0; ids.length < 3 && i < LETTERS.length; i++) if (!ids.includes(i)) ids.push(i);
  return ids;
}
export function chunkPool(K, ci) {
  const ids = [...new Set([...K.chunks, ci])];
  for (let i = 0; ids.length < 3 && i < CHUNKS.length; i++) if (!ids.includes(i)) ids.push(i);
  return ids;
}
// extra words when a game's own are not enough: this theme's learned words, then any learned, then the whole theme
export const themeWordsFirst = (K, t) => [...K.words.filter(w => WORD_INFO[w].theme === t), ...K.words, ...THEMES[t].map(x => x[0])];
// level 3: words of the learned letter teams first, then every team's words
export const chunkWordsFirst = (K, cis) => [...K.chunks.filter(c => !cis.includes(c)), ...CHUNKS.map((_, i) => i)].flatMap(teamWords);

// A lesson of the spec (level1.js): its groups' tasks one after another, as they are. Each task knows its group (g);
// groups: [{ n: '1.1', title, from, to }] (tasks from..to-1). The wrong pictures of a question come from the words the
// group's rules name (from); which two of them, and where the cards stand, is the only thing left to the game.
// The games take exactly their words (exact): no fallback words, no words of other themes.
function planSpec(ls) {
  const tasks = [], groups = [];
  ls.spec.groups.forEach((G, g) => {
    const from = tasks.length;
    G.tasks.forEach((x, k) => {
      const wrong = G.then && k + 1 >= G.then.from ? G.then.wrong : G.wrong;
      if (x.t === 'pick' || x.t === 'pair') tasks.push({ t: x.t, w: x.w, from: wrong, g });
      else if (x.t === 'shape') tasks.push({ t: 'trace', shape: ls.ti, g });
      else if (x.t === 'puzzle') tasks.push({ t: 'puzzle', w: x.w, level: ls.level, g });
      else if (x.t === 'odd') tasks.push({ t: 'odd', w: x.w, with: x.with, g });
      else if (x.t === 'intro') tasks.push({ t: 'intro', words: x.words, g });
      else tasks.push({ t: x.t, words: x.words, more: [], far: [], theme: ls.theme, level: ls.level, exact: true, g });
      // the magic hats in every group, right before its last game, on the group's own words (the owner, 2026-12-11:
      // «добавляй шляпы в каждую группу на дорожке»; Specs/features/hats.md 2). Not in the spec's tables: the game adds them
      if (k === G.tasks.length - 2) tasks.push({ t: 'hats', words: G.wrong, more: [], level: ls.level, g });
    });
    groups.push({ n: G.n, title: G.title, from, to: tasks.length });
  });
  return { ls, intro: [], tasks, groups };
}

// A lesson: its intro cards ({ w } a word, { li } a letter, { ci } a letter team) and its tasks in order.
export function planLesson(tr, idx, K) {
  const ls = TRACKS[tr].lessons[idx];
  if (ls.kind === 'spec') return planSpec(ls);
  let intro = [], tasks = [];
  // every lesson mixes task types: pictures, tracing, drag-and-drop; a words lesson ends with a puzzle.
  // Pairs, lines and the race are circles of their own on the path, right after the lesson they belong to.
  if (ls.kind === 'game') {
    const of = ls.of, level = ls.level;
    if (of.kind === 'words') tasks = [{ t: 'pairs', words: shuffle(wordsOf(of)), more: themeWordsFirst(K, of.theme), level }];
    // balls that make words (Specs/features/Lines.md): the theme's words on level 1, the letter's example words on level 2
    else if (of.kind === 'shape') tasks = [{ t: 'lines', theme: of.theme, level }];
    else if (of.kind === 'letter') tasks = [{ t: 'lines', li: of.li, level }];
    else if (of.kind === 'letters') {
      // level 2 review: the race on the example words of the group's two letters, then of the letters learned before
      tasks = [{ t: 'race', words: shuffle(letterWords(of.lis)), more: [...letterWords(K.letters), ...K.words], far: [], level }];
    }
    else if (of.kind === 'review') {
      // wrong pictures on the easy level come from other themes
      const ws = shuffle(THEMES[of.theme].map(x => x[0]));
      tasks = [{ t: 'race', words: ws, more: [...K.words], far: K.words.filter(w => WORD_INFO[w].theme !== of.theme), level }];
    } else if (of.kind === 'chunk') { const a = of.ci - of.ci % 2; tasks = [{ t: 'lines', ci: of.ci, cis: [a, a + 1], level }]; }
    else {
      // level 3 review: pairs, then the race, on the four example words of the group
      const words = of.cis.flatMap(ci => shuffle(teamWords(ci)));
      tasks = [{ t: ls.game, words, more: chunkWordsFirst(K, of.cis), far: [], level }];
    }
  } else if (ls.kind === 'words') {
    const ws = shuffle(wordsOf(ls));
    intro = wordsOf(ls).map(w => ({ w }));
    // level 1 does not name letters, but lets the child trace one: the first letter of a new word, over its picture
    tasks = [{ t: 'pick', w: ws[0] }, { t: 'pick', w: ws[1] }, { t: 'trace', w: ws[1] }, { t: 'pair', w: ws[2] }, { t: 'pick', w: ws[3] },
             { t: 'puzzle', w: one(ws), level: ls.level }];
  } else if (ls.kind === 'shape') {
    // level 1, between the word lessons: the theme's shape to trace, then the words learned so far in this theme.
    // The second time the shape is smaller and comes twice.
    const ws = shuffle(ls.part ? THEMES[ls.theme].map(x => x[0]) : wordsOf(ls));
    tasks = [{ t: 'trace', shape: ls.ti, small: !!ls.part }, { t: 'pick', w: ws[0] }, { t: 'odd', theme: ls.theme }, { t: 'pair', w: ws[1] }, { t: 'pick', w: ws[2] }];
    if (ls.part) tasks.splice(3, 0, { t: 'trace', shape: ls.ti, small: true });
    // a lesson with no puzzle ends with the sticker rain (Specs/features/rain.md 2): puzzle and rain take turns
    tasks.push({ t: 'rain', words: ws, more: themeWordsFirst(K, ls.theme), level: ls.level });
  } else if (ls.kind === 'letter') {
    // level 2: one capital letter per lesson
    intro = [{ li: ls.li }];
    // each «Первая буква» names its word here, so that its stop on the path shows that word and the two differ
    const [f1, f2 = f1] = shuffle(LETTERS[ls.li][1]);
    tasks = [{ t: 'trace', li: ls.li }, { t: 'find', li: ls.li }, { t: 'first', li: ls.li, w: f1[0], e: f1[1] }, { t: 'first', li: ls.li, w: f2[0], e: f2[1] }];
    const r = reviewWord(K, [f1[0], f2[0]]); if (r) tasks.splice(3, 0, { t: 'pick', w: r });
    // ends with the sticker rain on pictures, not letters (rain.md 6): this letter's words, then those of the letters
    // learned before; the other cards are level 1 words
    const before = shuffle(letterWords(K.letters.filter(li => li !== ls.li)));
    tasks.push({ t: 'rain', words: [...letterWords([ls.li]), ...before], more: [...shuffle(K.words), ...shuffle(ALL_WORDS)], level: ls.level });
  } else if (ls.kind === 'letters') {
    // level 2 review: both letters of the group and one learned before
    const [a, b] = shuffle(ls.lis), old = K.letters.filter(li => !ls.lis.includes(li));
    const first = li => { const [w, e] = one(LETTERS[li][1]); return { t: 'first', li, w, e }; };
    tasks = [{ t: 'find', li: a }, first(b), { t: 'trace', li: a }, first(old.length ? one(old) : a)];
    const r = reviewWord(K, [tasks[3].w]); if (r) tasks.push({ t: 'pick', w: r });
    // the magic hats last (hats.md 2): the group's two letters under the hats, the voice says their sounds; the other
    // hats hide letters learned before
    tasks.push({ t: 'hats', lis: ls.lis, more: K.letters.filter(li => !ls.lis.includes(li)), level: ls.level });
  } else if (ls.kind === 'chunk') {
    // level 3: one letter team per lesson; tracing grows from two letters to a whole word
    const [w1, w2] = shuffle(teamWords(ls.ci));
    intro = [{ ci: ls.ci }];
    tasks = [{ t: 'trace', text: CHUNKS[ls.ci][0], ci: ls.ci }, { t: 'chunk', ci: ls.ci }, { t: 'missing', w: w1 },
             { t: 'trace', text: w1, ci: ls.ci }, { t: 'missing', w: w2 }, { t: 'puzzle', w: w2, e: CHUNK_WORD[w2].e, level: ls.level, low: true }];
  } else if (ls.kind === 'chunkreview') {
    const [a, b] = shuffle(ls.cis), wa = shuffle(teamWords(a)), wb = shuffle(teamWords(b));
    const old = K.chunks.filter(c => !ls.cis.includes(c));
    tasks = [{ t: 'chunk', ci: a }, { t: 'missing', w: wb[0] }, { t: 'trace', text: wa[0], ci: a },
             { t: 'chunk', ci: old.length ? one(old) : b }];
    // the magic hats last (hats.md 2): the group's two teams, the other hats teams learned before
    tasks.push({ t: 'hats', cis: ls.cis, more: old, level: ls.level });
  } else {
    // level 1 review: the theme's eight words and its shape
    const ws = shuffle(THEMES[ls.theme].map(x => x[0]));
    tasks = [{ t: 'pick', w: ws[0] }, { t: 'odd', theme: ls.theme }, { t: 'trace', shape: ls.ti }, { t: 'pair', w: ws[1] }, { t: 'pick', w: ws[2] },
             // the magic hats last, before the race circle (hats.md 2), on the theme's words
             { t: 'hats', words: ws, more: [], level: ls.level }];
  }
  return { ls, intro, tasks };
}
