// A lesson: its intro cards and task list, running the tasks one after another, the reward at the end.
import { $ } from './stage.js';
import { U } from './session.js';
import { S, save, isDone, nextIdx, starsOf, starsFor, wordsOf, learnedWords, learnedLetters, learnedChunks } from './state.js';
import { TRACKS, LEVELS, THEMES, LETTERS, letterSound, CHUNKS, CHUNK_WORD, WORD_INFO, SETS, STICKERS, ECON, pic, picOf, markWord, sndOf } from './data.js';
const letterWords = lis => lis.flatMap(li => LETTERS[li][1].map(x => x[0]));
const ALL_WORDS = Object.values(THEMES).flat().map(x => x[0]);   // every level 1 word: the last fallback
import { I } from './icons.js';
import { one, shuffle } from './util.js';
import { say, en, cheer, sfx } from './audio.js';
import { overlay, closeOverlay, addCoins, confetti, firework, starsHtml } from './ui.js';
import { go } from './nav.js';
import { lessonLocked, stickerLocked } from './premium.js';

/* ================= intro cards ================= */
export function showIntro(cards, done) {
  go('intro'); if (U.current !== 'intro') return;
  let i = 0;
  const show = () => {
    const c = cards[i];
    $('icard').innerHTML = `<div class="icard">${c.html}</div>`;
    $('idots').innerHTML = cards.map((_, j) => `<div class="dot ${j <= i ? 'done' : ''}"></div>`).join('');
    $('icard').firstChild.onclick = () => c.speak();
    setTimeout(c.speak, 200);
  };
  $('inext').onclick = () => { sfx.pop(); i++; if (i < cards.length) show(); else done(); };
  show();
}

/* ================= lessons ================= */
export function reviewWord(exclude) {
  const pool = learnedWords().filter(w => !exclude.includes(w));
  if (!pool.length) return null;
  const weak = pool.filter(w => S.stats.err[w] > 0);   // words with mistakes come back more often
  return weak.length && Math.random() < .7 ? one(weak) : one(pool);
}
// letters shown as options: learned ones + the focus; in the first lessons pad with the next letters in order
export function letterPool(li) {
  const ids = [...new Set([...learnedLetters(), li])];
  for (let i = 0; ids.length < 3 && i < LETTERS.length; i++) if (!ids.includes(i)) ids.push(i);
  return ids;
}
export function letterIntro(li) {
  const [ch, ws] = LETTERS[li], W = w => w.toUpperCase();
  return { html: `<div class="letterbig">${ch}</div>
      <div class="lpics">${ws.map(([w, e]) => `<div>${picOf(w, e)}<small><b>${W(w[0])}</b>${W(w.slice(1))}</small></div>`).join('')}</div>`,
    // the sound, never the name (phonics.md, rule 1): "sss. sss, sun. sss, socks."
    speak: () => say(en(letterSound(li)), ...ws.flatMap(w => [en(letterSound(li)), en(w[0])])) };
}
export function chunkIntro(ci) {
  const [c, s, ws] = CHUNKS[ci];
  return { html: `<div class="chunkbig">${c}</div>
      <div class="lpics">${ws.map(([w, e]) => `<div>${picOf(w, e)}<small>${markWord(w, c)}</small></div>`).join('')}</div>`,
    speak: () => say(en(s + '.'), en(`${s}, as in ${ws.map(w => w[0]).join(', and ')}.`)) };
}
// extra words when the lesson's own are not enough: this theme's learned words, then any learned, then the whole theme
export const themeWordsFirst = t => [...learnedWords().filter(w => WORD_INFO[w].theme === t), ...learnedWords(), ...THEMES[t].map(x => x[0])];
// level 2: words of the learned letter teams first, then every level-2 word
export const chunkWordsFirst = cis => [...learnedChunks().filter(c => !cis.includes(c)), ...CHUNKS.map((_, i) => i)].flatMap(ci => CHUNKS[ci][2].map(x => x[0]));

export function buildLesson(tr, idx) {
  const ls = TRACKS[tr].lessons[idx];
  let intro = [], tasks = [];
  // every lesson mixes task types: pictures, tracing, drag-and-drop; a words lesson ends with a puzzle.
  // Pairs, lines and the race are circles of their own on the path, right after the lesson they belong to.
  if (ls.kind === 'game') {
    const of = ls.of, level = ls.level;
    if (of.kind === 'words') tasks = [{ t: 'pairs', words: shuffle(wordsOf(of)), more: themeWordsFirst(of.theme), level }];
    // balls that make words (Specs/features/Lines.md): the theme's words on level 1, the letter's example words on level 2
    else if (of.kind === 'shape') tasks = [{ t: 'lines', theme: of.theme, level }];
    else if (of.kind === 'letter') tasks = [{ t: 'lines', li: of.li, level }];
    else if (of.kind === 'letters') {
      // level 2 review: the race on the example words of the group's two letters, then of the letters learned before
      tasks = [{ t: 'race', words: shuffle(letterWords(of.lis)), more: [...letterWords(learnedLetters()), ...learnedWords()], far: [], level }];
    }
    else if (of.kind === 'review') {
      // wrong pictures on the easy level come from other themes
      const ws = shuffle(THEMES[of.theme].map(x => x[0]));
      tasks = [{ t: 'race', words: ws, more: learnedWords(), far: learnedWords().filter(w => WORD_INFO[w].theme !== of.theme), level }];
    } else if (of.kind === 'chunk') { const a = of.ci - of.ci % 2; tasks = [{ t: 'lines', ci: of.ci, cis: [a, a + 1], level }]; }
    else {
      // level 2 review: pairs, then the race, on the four example words of the group
      const words = of.cis.flatMap(ci => shuffle(CHUNKS[ci][2].map(x => x[0])));
      tasks = [{ t: ls.game, words, more: chunkWordsFirst(of.cis), far: [], level }];
    }
  } else if (ls.kind === 'words') {
    const ws = shuffle(wordsOf(ls));
    // the word in capitals: levels 1–2 show only capital letters (decided 2026-12-03)
    intro = wordsOf(ls).map(w => ({ html: `<div class="pic">${pic(WORD_INFO[w])}</div><div class="word">${w.toUpperCase()}</div>`, speak: () => say(en(w)) }));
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
    tasks.push({ t: 'rain', words: ws, more: themeWordsFirst(ls.theme), level: ls.level });
  } else if (ls.kind === 'letter') {
    // level 2: one capital letter per lesson
    intro = [letterIntro(ls.li)];
    tasks = [{ t: 'trace', li: ls.li }, { t: 'find', li: ls.li }, { t: 'first', li: ls.li }, { t: 'first', li: ls.li }];
    const r = reviewWord([]); if (r) tasks.splice(3, 0, { t: 'pick', w: r });
    // ends with the sticker rain on pictures, not letters (rain.md 6): this letter's words, then those of the letters
    // learned before; the other cards are level 1 words
    const before = shuffle(letterWords(learnedLetters().filter(li => li !== ls.li)));
    tasks.push({ t: 'rain', words: [...letterWords([ls.li]), ...before], more: [...shuffle(learnedWords()), ...shuffle(ALL_WORDS)], level: ls.level });
  } else if (ls.kind === 'letters') {
    // level 2 review: both letters of the group and one learned before
    const [a, b] = shuffle(ls.lis), old = learnedLetters().filter(li => !ls.lis.includes(li));
    tasks = [{ t: 'find', li: a }, { t: 'first', li: b }, { t: 'trace', li: a }, { t: 'first', li: old.length ? one(old) : a }];
    const r = reviewWord([]); if (r) tasks.push({ t: 'pick', w: r });
  } else if (ls.kind === 'chunk') {
    // level 2: one letter team per lesson; tracing grows from two letters to a whole word
    const [w1, w2] = shuffle(CHUNKS[ls.ci][2].map(x => x[0]));
    intro = [chunkIntro(ls.ci)];
    tasks = [{ t: 'trace', text: CHUNKS[ls.ci][0], ci: ls.ci }, { t: 'chunk', ci: ls.ci }, { t: 'missing', w: w1 },
             { t: 'trace', text: w1, ci: ls.ci }, { t: 'missing', w: w2 }, { t: 'puzzle', w: w2, e: CHUNK_WORD[w2].e, level: ls.level, low: true }];
  } else if (ls.kind === 'chunkreview') {
    const [a, b] = shuffle(ls.cis), wa = shuffle(CHUNKS[a][2].map(x => x[0])), wb = shuffle(CHUNKS[b][2].map(x => x[0]));
    const old = learnedChunks().filter(c => !ls.cis.includes(c));
    tasks = [{ t: 'chunk', ci: a }, { t: 'missing', w: wb[0] }, { t: 'trace', text: wa[0], ci: a },
             { t: 'chunk', ci: old.length ? one(old) : b }];
  } else {
    // level 1 review: the theme's eight words and its shape
    const ws = shuffle(THEMES[ls.theme].map(x => x[0]));
    tasks = [{ t: 'pick', w: ws[0] }, { t: 'odd', theme: ls.theme }, { t: 'trace', shape: ls.ti }, { t: 'pair', w: ws[1] }, { t: 'pick', w: ws[2] }];
  }
  return { tr, idx, ls, intro, tasks, i: 0, earned: 0, misses: 0 };
}
export let L = null;   // the running lesson: tasks, the U.current task index, coins earned, mistakes
export function startLesson(tr, idx) {
  // past the last lesson, or past the free plan (subscription.md 3): the path, where the lock is
  if (idx >= TRACKS[tr].lessons.length || lessonLocked(tr, idx)) { U.pathTr = tr; go('path'); return; }
  U.pathTr = tr; S.lastTrack = tr; save();
  L = buildLesson(tr, idx);
  if (L.intro.length) showIntro(L.intro, runTask); else runTask();
}
// the quiz, trace, puzzle, pairs, lines, race and rain modules register how each task type starts
const starters = {};
export function onTask(t, fn) { starters[t] = fn; }
export function runTask() {
  if (L.i >= L.tasks.length) return endLesson();
  const task = L.tasks[L.i];
  starters[task.t](task);
}
export function nextTask() { L.i++; runTask(); }
// testing: open a lesson at its first task of one type; extra changes that task (a variant not on any path yet)
export function startAt(tr, idx, t, extra) {
  closeOverlay(); U.pathTr = tr; L = buildLesson(tr, idx);
  L.i = Math.max(0, L.tasks.findIndex(x => x.t === t));
  if (extra) Object.assign(L.tasks[L.i], extra);
  runTask();
}
// continue only if the child is still in this lesson
export function later(fn, ms) { const me = L; setTimeout(() => { if (L === me && ['quiz', 'trace', 'puzzle', 'pairs', 'lines', 'race', 'rain'].includes(U.current)) fn(); }, ms); }
export const dotsHtml = () => L.tasks.map((_, i) => `<div class="dot ${i < L.i ? 'done' : ''}"></div>`).join('');

/* ---- end of lesson ---- */
// the album Stick leads to after a lesson (features/stick.md 3): the album of the lesson's theme, else (a level 2 lesson,
// or nothing there the coins are enough for) the album opened last, else any album with a sticker the coins can buy
const STICKERS_OF = id => SETS.find(s => s.id === id).items.map(([, w]) => STICKERS[id + ':' + w]);
const affordableIn = id => !stickerLocked(id) && STICKERS_OF(id).some(st => st.price <= S.coins);
function rewardAlbum(theme) {
  const tries = [theme, S.lastScene, ...SETS.map(s => s.id)].filter(id => SETS.some(s => s.id === id));
  return tries.find(affordableIn) || tries[0] || SETS[0].id;
}
// the cheapest sticker there is: the coins needed for Stick on the reward screen
const CHEAPEST = Math.min(...Object.values(STICKERS).map(st => st.price));
export function endLesson() {
  // stars by the mistakes (starsFor); the circle keeps the best result. A game circle has no wrong answers: three stars,
  // and no first-time bonus (its coins are the game's own)
  const isGame = L.ls.kind === 'game', first = !isDone(L.tr, L.idx) && !isGame, stars = starsFor(L.misses);
  // the lesson that finishes the whole level for the first time (feedback 2026-11-17: "no effect, I did not notice
  // that level 2 opened"): a cup with the level's number over the reward card, rays and fireworks, its own line
  const len = TRACKS[L.tr].lessons.length, wasDone = nextIdx(L.tr) >= len;
  S.prog[L.tr][L.idx] = Math.max(stars, starsOf(S.prog[L.tr][L.idx]));
  // when a circle was last finished: Play on the home screen hops until the first one of the day (path.js playNudge).
  // A number among the counters, so the cloud merge keeps the later one (doc.js mergeDoc takes the larger)
  S.stats.lastLessonAt = Date.now();
  save();
  const lvDone = !wasDone && nextIdx(L.tr) >= len, lvNo = LEVELS.findIndex(l => l[0] === L.tr) + 1;
  confetti(); sfx.ok();
  say(cheer(lvDone ? 'levelDone' : stars === 3 ? 'stars3' : 'lessonDone'));
  if (first) { L.earned += ECON.lessonFirst; addCoins(ECON.lessonFirst, { x: 620, y: 360 }); }   // first-time lesson bonus
  const me = L;
  setTimeout(() => {
    if (L !== me) return;
    const canBuy = S.coins >= CHEAPEST && SETS.some(s => affordableIn(s.id)), hasNext = L.idx + 1 < TRACKS[L.tr].lessons.length;
    // one number, the whole balance (the top-bar counter, which the overlay hides). The lesson's coins are shown as an
    // addition: "+N" drops into it and the number runs up to the new total, so the child sees them join what was saved.
    // Stick shows up after that, when the total is enough for a sticker: no text, the voice says it.
    const to = S.coins, from = Math.max(0, to - L.earned);
    // the stars of this time (not the best one): they light up one by one, the dim ones are what a cleaner run gives
    overlay(`${lvDone ? `<div class="lvwin"><div class="rays"></div><div class="lvcup">${I.trophy}<b>${lvNo}</b></div>
      <div class="lvname">${LEVELS[lvNo - 1][1]}</div></div>` : ''}${starsHtml(stars, 'endstars')}
      <div class="total" id="total" title="Coins"><span class="c">${I.coin}</span><span id="totalN">${from}</span>
        ${to > from ? `<span class="plus">+${to - from}</span>` : ''}</div>
      <div class="row endrow">
        ${canBuy ? `<button class="btn to-stick later" id="tostick">${I.stick} Stick</button>` : ''}
        <button class="btn to-play" id="nextl">${I.play} Play</button>
      </div>`);
    // only two choices: a sticker in the album, or the next lesson (the path, after the last one)
    $('nextl').onclick = () => { closeOverlay(); if (hasNext) startLesson(L.tr, L.idx + 1); else go('path'); };
    const ts = $('tostick'); if (ts) ts.onclick = () => { U.sceneId = rewardAlbum(L.ls.theme); go('album'); };
    // fireworks on both sides of the card, where the backdrop is empty
    if (lvDone) [[180, 220], [1100, 200], [230, 560], [1050, 540], [140, 390], [1140, 380], [300, 90], [980, 80]].forEach(([x, y], k) =>
      setTimeout(() => { if (L === me && $('overlay').classList.contains('on')) firework(x, y, $('overlay')); }, 300 + k * 330));
    for (let n = 0; n < stars; n++) setTimeout(() => { if (L === me) sfx.pop(); }, STAR_POP0 + n * STAR_STEP);
    countUp($('totalN'), from, to, () => {
      if (L !== me || !ts || !ts.isConnected) return;
      // Play stays centred while the number runs; when Stick comes in, Play slides aside instead of jumping
      const play = $('nextl'), x0 = play.offsetLeft;
      ts.classList.remove('later'); ts.classList.add('appear');
      play.animate([{ transform: `translateX(${x0 - play.offsetLeft}px)` }, { transform: 'none' }], { duration: 300, easing: 'ease-out' });
      say(cheer('canBuy'));
    });
  }, 1700);
}
// the reward screen's timing, the same as in css (.endstars .s.on, .total .plus): the stars light up one by one, then
// "+N" drops into the balance and the balance runs from the old total to the new one
const STAR_POP0 = 150, STAR_STEP = 220, PLUS_DROP = 1350, RUN = 900;
function countUp(el, from, to, done) {
  const box = el.closest('.total');
  if (to <= from) { done(); return; }
  setTimeout(() => {
    if (!el.isConnected) return;
    const t0 = performance.now(), ticks = Math.min(to - from, 8);
    let shown = from, tick = 0;
    const step = now => {
      if (!el.isConnected) return;
      const k = Math.min(1, (now - t0) / RUN), n = Math.round(from + (to - from) * (1 - (1 - k) ** 2));
      if (n !== shown) { shown = n; el.textContent = n; }
      if (tick < ticks && k >= tick / ticks) { tick++; sfx.coin(); }
      if (k < 1) requestAnimationFrame(step);
      else { box.classList.add('bump'); setTimeout(done, 350); }
    };
    requestAnimationFrame(step);
  }, PLUS_DROP);
}
