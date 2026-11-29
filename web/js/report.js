// A child's progress in numbers, from the document (doc.js): the Progress tab of the parent zone and the family page of
// the site (features/account.md 3.10) show the same ones. No DOM.
import { TRACKS, THEMES, LETTERS, WORDS, STICKER_N } from './data.js';
import { today } from './util.js';

const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
export function report(doc) {
  const d = obj(doc), prog = obj(d.prog), st = obj(d.stats), time = obj(d.time), done = (tr, i) => !!obj(prog[tr])[i];
  const level = tr => {
    const lessons = TRACKS[tr].lessons, i = lessons.findIndex((_, n) => !done(tr, n));
    const at = i < 0 ? null : TRACKS[tr].islands.find(is => is.idx.includes(i));
    return { done: Object.keys(obj(prog[tr])).length, of: lessons.length, now: at ? at.label : null };
  };
  const words = TRACKS.main.lessons.flatMap((ls, i) => done('main', i) && ls.kind === 'words' ? THEMES[ls.theme].slice(ls.part * 4, ls.part * 4 + 4).map(x => x[0]) : []);
  const letters = TRACKS.abc.lessons.flatMap((ls, i) => done('abc', i) && ls.kind === 'letter' ? [LETTERS[ls.li][0]] : []);
  const answers = (st.correct || 0) + (st.wrong || 0);
  return {
    levels: { main: level('main'), abc: level('abc'), lvl2: level('lvl2') },
    correct: answers ? Math.round((st.correct || 0) / answers * 100) : 0,
    words, wordsOf: WORDS.length, letters, lettersOf: LETTERS.length,
    mistakes: Object.entries(obj(st.err)).sort((a, b) => b[1] - a[1]).slice(0, 8),
    puzzles: st.puzzles || 0, pairs: st.pairs || 0, lines: st.lines || 0, linesWords: st.linesWords || 0, races: st.races || 0, raceWins: st.raceWins || 0,
    stickers: Object.values(obj(d.bought)).filter(n => n > 0).length, stickersOf: STICKER_N,
    minutes: time.day === today() ? Math.round((time.usedMs || 0) / 60000) : 0,
  };
}
