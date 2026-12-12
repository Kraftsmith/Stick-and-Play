// A lesson: its tasks, one stop each on the path, run one after another from the stop the child tapped; the reward
// screen after every group (a lesson without groups is one group).
import { $ } from './stage.js';
import { U } from './session.js';
import { S, save, isDone, nextIdx, stepOf, starsOf, known, praise, profileId } from './state.js';
import { TRACKS, LEVELS, LETTERS, CHUNKS, WORD_INFO, SETS, STICKERS, ECON, pic, picOf, markWord } from './data.js';
import { planLesson, letterPool as poolOfLetters, starsFor } from './rules.js';
import { I } from './icons.js';
import { say, V, sfx } from './audio.js';
import { SAY, END } from './says.js';
import { overlay, closeOverlay, addCoins, confetti, firework, starsHtml, popStars } from './ui.js';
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
// The plan of a lesson: the tasks rules.js lays out for what this child knows. Every task is a stop on the path, shown
// with its word's picture (the owner, 2026-12-08: «каждое задание - один кружок, остановка»), so the task played at a
// stop must be the one it shows: the words rules.js picks by chance are picked with the lesson's own seed, and a plan
// is kept while what the child has learned stays the same. The intro cards come first, as a task of their own (as in
// a lesson of the spec), so they are a stop too.
const plans = new Map();
function seeded(seed, fn) {   // fn with Math.random giving a fixed sequence (mulberry32): rules.js and util.js draw from it
  const r = Math.random; let a = seed >>> 0;
  Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  try { return fn(); } finally { Math.random = r; }
}
const seedOf = s => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);
const introTask = c => c[0].w != null ? { t: 'intro', words: c.map(x => x.w) } : c[0].li != null ? { t: 'intro', li: c[0].li } : { t: 'intro', ci: c[0].ci };
export function planOf(tr, idx) {
  const K = known(), key = [profileId(), tr, idx, K.words.length, K.letters.length, K.chunks.length].join(':');
  if (!plans.has(key)) {
    const p = seeded(seedOf(tr + ':' + idx), () => planLesson(tr, idx, K));
    plans.set(key, { ls: p.ls, groups: p.groups || null, tasks: [...(p.intro.length ? [introTask(p.intro)] : []), ...p.tasks] });
  }
  return plans.get(key);
}
// a lesson to play from its task `at`; the tasks are copies (Testing may change one)
export function buildLesson(tr, idx, at = 0) {
  const { ls, tasks, groups } = planOf(tr, idx);
  return { tr, idx, ls, tasks: tasks.map(t => ({ ...t })), groups, i: at, earned: 0, miss: 0 };
}
export let L = null;   // the running lesson: tasks, the U.current task index, coins earned since the last reward screen, the group's mistakes so far
// the lesson from the stop the child tapped (its task `at`)
export function startLesson(tr, idx, at = 0) {
  // past the last lesson, or past the free plan (subscription.md 3): the path, where the lock is
  if (idx >= TRACKS[tr].lessons.length || lessonLocked(tr, idx)) { U.pathTr = tr; go('path'); return; }
  U.pathTr = tr; S.lastTrack = tr; save();
  L = buildLesson(tr, idx, Math.max(0, Math.min(at, planOf(tr, idx).tasks.length - 1)));
  runTask();
}
// the quiz, trace, puzzle, pairs, lines, race, rain and hats modules register how each task type starts
const starters = {};
export function onTask(t, fn) { starters[t] = fn; }
export function runTask() {
  if (L.i >= L.tasks.length) return endGroup();
  const task = L.tasks[L.i];
  L.missAt = L.miss;   // the group's mistakes before this task: the task's own are the rest (nextTask, the screen of every 3rd task)
  starters[task.t](task);
}
// the next task. The one just finished becomes a done stop (passTask). After the last task of a group comes the reward
// screen («после каждой группы»), with the group's stars on it (the owner, 2026-12-08: stars at the end of a group, on
// that screen), and Play there goes on with the next group. A lesson without groups is one group.
// Inside a group, after every 3rd task of it (3rd, 6th, … counted from the group's first), the same screen comes when
// the coins are enough for a sticker (the owner, 2026-12-08: «скрин должен показываться после каждого 3его задания,
// если есть монеты на стикеры»), with the stars of the task just played, on the same scale (the owner: «Звёзды за
// последнее задание. тут ничего не меняется»); the group's stars at its end still count the whole group
const EVERY = 3;
export function nextTask() {
  const was = L.tasks[L.i]; passTask(); L.i++;
  const now = L.tasks[L.i];
  if (now && now.g === was.g) {
    const k = L.i - L.tasks.findIndex(t => t.g === was.g);
    if (k % EVERY === 0 && canBuyNow()) midReward(starsFor(L.miss - L.missAt)); else runTask();
    return;
  }
  L.stars = starsFor(L.miss); L.miss = 0;
  endGroup();
}
// the task just finished is done on the path if it is the one the path waits for, the next task of the lesson being
// played; a child who leaves comes back to the task after it. A task played again, or one Testing opened, moves nothing
function passTask() {
  const s = stepOf(L.tr);
  if (L.idx !== s.l || L.i !== s.i) return;
  S.step[L.tr] = { l: L.idx, i: L.i + 1 }; save();
}
// «Знакомство со словами» (or the card of a letter, of a letter team): a task of its own, first in its group or lesson
onTask('intro', task => showIntro(task.words ? task.words.map(wordIntro) : task.li != null ? [letterIntro(task.li)] : [chunkIntro(task.ci)], nextTask));
// testing: open a lesson at its first task of one type; extra changes that task (a variant not on any path yet)
export function startAt(tr, idx, t, extra) {
  closeOverlay(); U.pathTr = tr; L = buildLesson(tr, idx);
  L.i = Math.max(0, L.tasks.findIndex(x => x.t === t));
  if (extra) Object.assign(L.tasks[L.i], extra);
  runTask();
}
// continue only if the child is still in this lesson
export function later(fn, ms) { const me = L; setTimeout(() => { if (L === me && ['quiz', 'trace', 'puzzle', 'pairs', 'lines', 'race', 'rain', 'hats'].includes(U.current)) fn(); }, ms); }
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
// the reward screen, after every group (the owner, 2026-12-08). After the last group it is the lesson's end too: the
// lesson is done (it has no stars of its own; its groups have, on their reward screens), and a first time gives the lesson's bonus (a game
// circle has none: its coins are the game's own)
export function endGroup() {
  const lessonEnd = L.i >= L.tasks.length;
  const isGame = L.ls.kind === 'game', first = lessonEnd && !isDone(L.tr, L.idx) && !isGame;
  // the lesson that finishes the whole level for the first time (feedback 2026-11-17: "no effect, I did not notice
  // that level 2 opened"): a cup with the level's number over the reward card, rays and fireworks, its own line
  const len = TRACKS[L.tr].lessons.length, wasDone = nextIdx(L.tr) >= len;
  if (lessonEnd) {
    S.prog[L.tr][L.idx] = starsOf(S.prog[L.tr][L.idx]) || 1;
    if (S.step[L.tr] && S.step[L.tr].l === L.idx) delete S.step[L.tr];
  }
  // when a group was last finished: Play on the home screen hops until the first one of the day (path.js playNudge).
  // A number among the counters, so the cloud merge keeps the later one (doc.js mergeDoc takes the larger)
  S.stats.lastLessonAt = Date.now();
  save();
  const lvDone = lessonEnd && !wasDone && nextIdx(L.tr) >= len, lvNo = LEVELS.findIndex(l => l[0] === L.tr) + 1;
  confetti(); sfx.ok();
  say(...(lessonEnd ? END.lesson(V, lvDone) : END.group(V, praise())));
  if (first) { L.earned += ECON.lessonFirst; addCoins(ECON.lessonFirst, { x: 620, y: 360 }); }   // first-time lesson bonus
  // the group's stars above the coins (nextTask counted them); none when the screen comes without a group just played
  const stars = L.stars, hasNext = L.idx + 1 < TRACKS[L.tr].lessons.length; L.stars = null;
  // only two choices: a sticker in the album, or on: the next group, the next lesson (the path, after the last one)
  rewardCard({ stars, lvDone, lvNo, delay: 1700,
    play: () => { if (!lessonEnd) runTask(); else if (hasNext) startLesson(L.tr, L.idx + 1, stepOf(L.tr).l === L.idx + 1 ? stepOf(L.tr).i : 0); else go('path'); } });
}
// coins enough for a sticker, in an album the child may buy in: Stick on the reward screen, the screen of every 3rd task
const canBuyNow = () => S.coins >= CHEAPEST && SETS.some(s => affordableIn(s.id));
// the screen of every 3rd task of a group (nextTask), shown only when a sticker can be bought: the same card as at the
// end of a group, with the stars of the task just played, the coins since the last card, Stick and Play; no confetti
// and no praise (the task's own came with its answer), only «Можно выбрать стикер!» when Stick comes in. Play goes on
// with the next task; Stick leaves for the album, and the path comes back to that task (passTask moved the stop)
function midReward(stars) {
  sfx.ok();
  rewardCard({ stars, delay: 400, play: runTask });
}
// the reward card (the overlay): the stars, the balance with the coins since the last card dropping into it, Play, and
// Stick when the coins are enough for a sticker
function rewardCard({ stars, lvDone = false, lvNo = 0, delay, play }) {
  const me = L;
  setTimeout(() => {
    if (L !== me) return;
    const canBuy = canBuyNow();
    // one number, the whole balance (the top-bar counter, which the overlay hides). The lesson's coins are shown as an
    // addition: "+N" drops into it and the number runs up to the new total, so the child sees them join what was saved.
    // Stick shows up after that, when the total is enough for a sticker: no text, the voice says it.
    const to = S.coins, from = Math.max(0, to - L.earned); L.earned = 0;
    overlay(`${lvDone ? `<div class="lvwin"><div class="rays"></div><div class="lvcup">${I.trophy}<b>${lvNo}</b></div>
      <div class="lvname">${LEVELS[lvNo - 1][1]}</div></div>` : ''}
      ${stars ? `<div class="endstars" id="endstars">${starsHtml(stars)}</div>` : ''}
      <div class="total" id="total" title="Coins"><span class="c">${I.coin}</span><span id="totalN">${from}</span>
        ${to > from ? `<span class="plus">+${to - from}</span>` : ''}</div>
      <div class="row endrow">
        ${canBuy ? `<button class="btn to-stick later" id="tostick">${I.stick} Stick</button>` : ''}
        <button class="btn to-play" id="nextl">${I.play} Play</button>
      </div>`);
    $('nextl').onclick = () => { closeOverlay(); play(); };
    const ts = $('tostick'); if (ts) ts.onclick = () => { U.sceneId = rewardAlbum(L.ls.theme); go('album'); };
    if (stars) popStars($('endstars'), stars);
    // fireworks on both sides of the card, where the backdrop is empty
    if (lvDone) [[180, 220], [1100, 200], [230, 560], [1050, 540], [140, 390], [1140, 380], [300, 90], [980, 80]].forEach(([x, y], k) =>
      setTimeout(() => { if (L === me && $('overlay').classList.contains('on')) firework(x, y, $('overlay')); }, 300 + k * 330));
    countUp($('totalN'), from, to, () => {
      // the card may be closed by now: a child who tapped Play while the number ran is already in the next task, and
      // «Можно выбрать стикер!» said there cut its instruction short («Перетащи картинку к её тени!»; 0.9.5)
      if (L !== me || !ts || !ts.isConnected || !$('overlay').classList.contains('on')) return;
      // Play stays centred while the number runs; when Stick comes in, Play slides aside instead of jumping
      const playBtn = $('nextl'), x0 = playBtn.offsetLeft;
      ts.classList.remove('later'); ts.classList.add('appear');
      playBtn.animate([{ transform: `translateX(${x0 - playBtn.offsetLeft}px)` }, { transform: 'none' }], { duration: 300, easing: 'ease-out' });
      say(...END.canBuy(V));
    });
  }, delay);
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
