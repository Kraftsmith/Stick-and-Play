// A lesson: its intro cards and task list, running the tasks one after another, the reward at the end.
import { $ } from './stage.js';
import { U } from './session.js';
import { S, save, isDone, nextIdx, starsOf, known } from './state.js';
import { TRACKS, LEVELS, LETTERS, CHUNKS, WORD_INFO, SETS, STICKERS, ECON, pic, picOf, markWord } from './data.js';
import { planLesson, letterPool as poolOfLetters, starsFor } from './rules.js';
import { I } from './icons.js';
import { say, V, sfx } from './audio.js';
import { SAY, END } from './says.js';
import { overlay, closeOverlay, addCoins, confetti, firework, groupStars, GROUP_STARS_MS } from './ui.js';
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
// letters shown as options: learned ones + the focus; in the first lessons pad with the next letters in order (rules.js)
export const letterPool = li => poolOfLetters(known(), li);
// the word in capitals: levels 1–2 show only capital letters (decided 2026-12-03)
function wordIntro(w) {
  return { html: `<div class="pic">${pic(WORD_INFO[w])}</div><div class="word">${w.toUpperCase()}</div>`, speak: () => say(...SAY.wordIntro(V, w).ask) };
}
export function letterIntro(li) {
  const [ch, ws] = LETTERS[li], W = w => w.toUpperCase();
  return { html: `<div class="letterbig">${ch}</div>
      <div class="lpics">${ws.map(([w, e]) => `<div>${picOf(w, e)}<small><b>${W(w[0])}</b>${W(w.slice(1))}</small></div>`).join('')}</div>`,
    // the sound, never the name (phonics.md, rule 1): "sss. sss, sun. sss, socks."
    speak: () => say(...SAY.letterIntro(V, li).ask) };
}
export function chunkIntro(ci) {
  const [c, , ws] = CHUNKS[ci];
  return { html: `<div class="chunkbig">${c}</div>
      <div class="lpics">${ws.map(([w, e]) => `<div>${picOf(w, e)}<small>${markWord(w, c)}</small></div>`).join('')}</div>`,
    speak: () => say(...SAY.chunkIntro(V, ci).ask) };
}
// a lesson to play: the tasks rules.js lays out for what this child knows, the intro cards drawn
export function buildLesson(tr, idx) {
  const { ls, intro, tasks, groups } = planLesson(tr, idx, known());
  const cards = intro.map(c => c.w != null ? wordIntro(c.w) : c.li != null ? letterIntro(c.li) : chunkIntro(c.ci));
  return { tr, idx, ls, intro: cards, tasks, groups, i: 0, earned: 0, miss: 0 };
}
export let L = null;   // the running lesson: tasks, the U.current task index, coins earned, the group's mistakes so far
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
// the next task. After the last task of a group (the next one is of another group, or the lesson is over) the group's
// stars come first (the owner, 2026-12-08: stars at the end of a group). A lesson without groups is one group: its stars
// come after its last task, before the reward screen
export function nextTask() {
  const was = L.tasks[L.i]; L.i++;
  const now = L.tasks[L.i];
  if (now && now.g === was.g) { runTask(); return; }
  groupStars(starsFor(L.miss)); L.miss = 0;
  later(runTask, GROUP_STARS_MS);
}
// «Знакомство со словами» as a task of a lesson of the spec (level1.js), first in its group: the cards, then the next task
onTask('intro', task => showIntro(task.words.map(wordIntro), nextTask));
// testing: open a lesson at its first task of one type; extra changes that task (a variant not on any path yet)
export function startAt(tr, idx, t, extra) {
  closeOverlay(); U.pathTr = tr; L = buildLesson(tr, idx);
  L.i = Math.max(0, L.tasks.findIndex(x => x.t === t));
  if (extra) Object.assign(L.tasks[L.i], extra);
  runTask();
}
// continue only if the child is still in this lesson
export function later(fn, ms) { const me = L; setTimeout(() => { if (L === me && ['quiz', 'trace', 'puzzle', 'pairs', 'lines', 'race', 'rain'].includes(U.current)) fn(); }, ms); }
// a dot per task; in a lesson of the spec (its tasks know their group) a dot per task of the group the child is in
export function dotsHtml() {
  const g = L.tasks[L.i] ? L.tasks[L.i].g : null;
  return L.tasks.map((t, i) => g == null || t.g === g ? `<div class="dot ${i < L.i ? 'done' : ''}"></div>` : '').join('');
}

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
  // a lesson has no stars of its own (its groups have, at their ends: nextTask, ui.js groupStars): the circle is done.
  // A game circle has no first-time bonus (its coins are the game's own)
  const isGame = L.ls.kind === 'game', first = !isDone(L.tr, L.idx) && !isGame;
  // the lesson that finishes the whole level for the first time (feedback 2026-11-17: "no effect, I did not notice
  // that level 2 opened"): a cup with the level's number over the reward card, rays and fireworks, its own line
  const len = TRACKS[L.tr].lessons.length, wasDone = nextIdx(L.tr) >= len;
  S.prog[L.tr][L.idx] = starsOf(S.prog[L.tr][L.idx]) || 1;
  // when a circle was last finished: Play on the home screen hops until the first one of the day (path.js playNudge).
  // A number among the counters, so the cloud merge keeps the later one (doc.js mergeDoc takes the larger)
  S.stats.lastLessonAt = Date.now();
  save();
  const lvDone = !wasDone && nextIdx(L.tr) >= len, lvNo = LEVELS.findIndex(l => l[0] === L.tr) + 1;
  confetti(); sfx.ok();
  say(...END.lesson(V, lvDone));
  if (first) { L.earned += ECON.lessonFirst; addCoins(ECON.lessonFirst, { x: 620, y: 360 }); }   // first-time lesson bonus
  const me = L;
  setTimeout(() => {
    if (L !== me) return;
    const canBuy = S.coins >= CHEAPEST && SETS.some(s => affordableIn(s.id)), hasNext = L.idx + 1 < TRACKS[L.tr].lessons.length;
    // one number, the whole balance (the top-bar counter, which the overlay hides). The lesson's coins are shown as an
    // addition: "+N" drops into it and the number runs up to the new total, so the child sees them join what was saved.
    // Stick shows up after that, when the total is enough for a sticker: no text, the voice says it.
    const to = S.coins, from = Math.max(0, to - L.earned);
    overlay(`${lvDone ? `<div class="lvwin"><div class="rays"></div><div class="lvcup">${I.trophy}<b>${lvNo}</b></div>
      <div class="lvname">${LEVELS[lvNo - 1][1]}</div></div>` : ''}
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
    countUp($('totalN'), from, to, () => {
      if (L !== me || !ts || !ts.isConnected) return;
      // Play stays centred while the number runs; when Stick comes in, Play slides aside instead of jumping
      const play = $('nextl'), x0 = play.offsetLeft;
      ts.classList.remove('later'); ts.classList.add('appear');
      play.animate([{ transform: `translateX(${x0 - play.offsetLeft}px)` }, { transform: 'none' }], { duration: 300, easing: 'ease-out' });
      say(...END.canBuy(V));
    });
  }, 1700);
}
// the reward screen's timing, the same as in css (.total .plus): "+N" drops into the balance and the balance runs from
// the old total to the new one
const PLUS_DROP = 1350, RUN = 900;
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
