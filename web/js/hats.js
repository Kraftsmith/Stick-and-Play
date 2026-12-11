// The magic hats: stickers hide under hats, the hats change places, the voice asks where one is (Specs/features/hats.md).
import { $, rectIn } from './stage.js';
import { U } from './session.js';
import { S, save, praise } from './state.js';
import { HATS, HATS_LEVELS, ECON, LETTERS, CHUNKS, picOf, emojiOf, letterSound, sndOf } from './data.js';
import { I } from './icons.js';
import { shuffle } from './util.js';
import { say, V, sfx } from './audio.js';
import { done, GAME } from './says.js';
import { confetti, addCoins } from './ui.js';
import { go, onLeave } from './nav.js';
import { L, later, nextTask, dotsHtml, onTask } from './lessons.js';

/* ---- the picture, in stage pixels ---- */
const CUP_W = 230, CUP_H = 360, TABLE_Y = 610;   // a cup: the sticker on the table and its hat over it; the table's top edge
const LIFT = 210;                                // how high a lifted hat floats over its sticker
const xOf = (pos, n) => 640 + (pos - (n - 1) / 2) * Math.min(290, 1040 / n) - CUP_W / 2;
const HAT = `<svg viewBox="0 0 230 230" aria-hidden="true">
  <ellipse cx="115" cy="214" rx="112" ry="16" fill="#2c2440"/>
  <ellipse cx="115" cy="208" rx="112" ry="16" fill="#4d3f73"/>
  <path d="M22 206V42q0-16 16-16h154q16 0 16 16v164z" fill="#3b2f5c"/>
  <path d="M22 206V42q0-16 16-16h46v180z" fill="#4d3f73"/>
  <rect x="22" y="150" width="186" height="30" fill="#e0567f"/><rect x="22" y="150" width="186" height="8" fill="#ff8fb3"/>
  <path d="M115 66l9 18 20 3-14 14 3 20-18-9-18 9 3-20-14-14 20-3z" fill="#ffd34d" stroke="#e9a832" stroke-width="3" stroke-linejoin="round"/>
  <ellipse cx="115" cy="30" rx="93" ry="10" fill="#4d3f73"/></svg>`;

let G = null;
// only while this game is still the one on the screen
const soon = (fn, ms) => { const me = G; later(() => { if (G === me) fn(); }, ms); };
const wait = ms => new Promise(r => { const me = G; later(() => { if (G === me) r(); }, ms); });
// the voice, then go on: when it has finished, but not before `min` ms and not after `max` (a device voice does not
// always say when it has finished; spoken hints off or the sound muted: say returns nothing)
function speak(parts, min = 400, max = 3000) {
  const me = G, t0 = performance.now();
  return new Promise(r => {
    let over = false;
    const next = () => { if (over) return; over = true; const left = min - (performance.now() - t0); if (left > 0) later(() => { if (G === me) r(); }, left); else r(); };
    Promise.resolve(say(...parts)).then(next);
    later(() => { if (G === me) next(); }, max);
  });
}
const between = ([a, b]) => a + Math.floor(Math.random() * (b - a + 1));

function stopHats() { if (G) clearTimeout(G.idle); G = null; delete $('hats').dataset.word; }
onLeave(stopHats);

/* ================= building a game ================= */
function startHats(task) {
  if (U.current !== 'hats') go('hats');
  if (U.current !== 'hats') return;
  stopHats();
  const lv = HATS_LEVELS[Math.min(Math.max(task.level, 1), HATS_LEVELS.length) - 1];
  // what lies under the hats (hats.md 6): words (level 1), letters (level 2: task.lis, the voice says the sound) or letter
  // teams (level 3: task.cis). A sticker is known by its id, the key of the statistics: the word, the letter, the team.
  const kind = task.lis ? 'letter' : task.cis ? 'chunk' : 'word';
  const ids = kind === 'letter' ? x => x.map(li => LETTERS[li][0]) : kind === 'chunk' ? x => x.map(ci => CHUNKS[ci][0]) : x => x;
  const src = kind === 'letter' ? task.lis : kind === 'chunk' ? task.cis : task.words, more = task.more || [];
  const index = Object.fromEntries((kind === 'word' ? [] : [...src, ...more]).map(i => [ids([i])[0], i]));
  // the stickers: the lesson's own with mistakes first, then the rest of its own, then the fallback list; no repeats
  const err = S.stats.err || {}, own = shuffle([...new Set(ids(src))]), weak = own.filter(w => err[w] > 0);
  const words = [...new Set([...weak, ...own, ...shuffle(ids(more))])].slice(0, lv.hats);
  // what is asked: those with mistakes first; never the same word twice in a row; on level 3 each sticker once, since a
  // found one leaves the table
  const order = [...words.filter(w => err[w] > 0), ...shuffle(words.filter(w => !(err[w] > 0)))];
  const asks = [], n = lv.before ? lv.asks : Math.max(1, Math.min(lv.asks, words.length - 1));
  for (let k = 0; asks.length < n; k++) {
    const w = order[k % order.length];
    if (asks[asks.length - 1] !== w || order.length < 2) asks.push(w);
  }
  G = { lv, asks, qi: 0, target: null, miss: 0, phase: 'show', idle: 0, coins: 0, first: !S.stats.hats, kind,
    // what the voice says for a sticker: the word; the sound of a letter, never its name (phonics.md, rule 1); a team's sound
    sound: id => kind === 'letter' ? letterSound(index[id]) : kind === 'chunk' ? sndOf(index[id]) + '.' : id };
  $('hspk').innerHTML = I.speaker;
  $('hdots').innerHTML = dotsHtml();
  $('hqdots').innerHTML = asks.map(() => '<div class="hq"></div>').join('');
  const table = $('hcups'); table.innerHTML = '';
  G.cups = words.map((w, pos) => {
    const el = document.createElement('div');
    el.className = 'hcup';
    el.dataset.id = w;
    el.innerHTML = `<div class="hst">${kind === 'word' ? `<div class="pic">${picOf(w, emojiOf(w))}</div><b>${w.toUpperCase()}</b>`
      : `<div class="hlt">${w}</div>`}</div><div class="hhat">${HAT}</div>`;
    const cup = { w, el, pos, hat: el.querySelector('.hhat'), st: el.querySelector('.hst') };
    el.addEventListener('pointerdown', ev => { ev.preventDefault(); tap(cup); });
    table.appendChild(el);
    return cup;
  });
  place();
  // the first game of the child: the hats stand on the table and lift, so that the child sees a sticker under each
  // (hats.md 4.5); later games start with the hats up
  G.cups.forEach(c => lift(c, !G.first));
  $('hspk').onclick = () => { if (G && G.phase === 'ask') say(...GAME.hats.ask(V, G.sound(G.target))); };
  run(G.first ? 500 : 0);
}
// every cup at its place on the table, without animation
function place() {
  const n = G.cups.filter(c => !c.gone).length;
  G.cups.filter(c => !c.gone).forEach(c => { c.el.style.transform = `translate(${xOf(c.pos, n)}px, ${TABLE_Y - CUP_H}px)`; });
}
function lift(c, up) { c.hat.classList.toggle('up', up); }
const live = () => G.cups.filter(c => !c.gone);

/* ================= a question ================= */
async function run(delay) {
  const me = G;
  if (delay) await wait(delay);
  if (G !== me) return;
  if (G.first) { G.first = false; live().forEach(c => lift(c, true)); sfx.pop(); await wait(600); if (G !== me) return; }
  // the show: the stickers lie open, each hops in turn and the voice names it
  await showAll();
  if (G !== me) return;
  // the hats come down
  live().forEach(c => lift(c, false)); sfx.plop();
  await wait(550); if (G !== me) return;
  if (G.lv.before) await follow(); else await speak(GAME.hats.watch(V), 500, 2200);
  if (G !== me) return;
  await shuffleHats(between(G.lv.swaps));
  if (G !== me) return;
  ask();
}
async function showAll() {
  const me = G;
  for (const c of [...live()].sort((a, b) => a.pos - b.pos)) {
    hop(c.st);
    await speak(GAME.hats.show(V, G.sound(c.w)), 650, 1800);
    if (G !== me) return;
  }
}
// levels 1–2: the question's word before the shuffle («Следи за frog!»); its hat lifts for a moment and the sticker hops
async function follow() {
  const me = G, c = live().find(x => x.w === G.asks[G.qi]);
  await speak(GAME.hats.follow(V, G.sound(c.w)), 500, 2600);
  if (G !== me) return;
  lift(c, true); hop(c.st); await wait(700); if (G !== me) return;
  lift(c, false); sfx.plop(); await wait(500);
}
function hop(el) { el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop'); }

/* ---- the shuffle (hats.md 4.4): two hats change places along arcs, one in front, one behind ---- */
async function shuffleHats(swaps) {
  const me = G, cups = live(), n = cups.length;
  if (n < 2) return;
  G.phase = 'shuffle';
  await wait(500); if (G !== me) return;
  let last = '';
  for (let k = 0; k < swaps; k++) {
    let a, b, key;
    do { a = Math.floor(Math.random() * n); b = Math.floor(Math.random() * n); key = [a, b].sort().join(); } while (a === b || (key === last && n > 2));
    last = key;
    const ca = cups.find(c => c.pos === a), cb = cups.find(c => c.pos === b);
    swap(ca, cb, n);
    sfx.hop();
    await wait(G.lv.swapMs + 120); if (G !== me) return;
  }
  sfx.plop();
}
function swap(ca, cb, n) {
  const y = TABLE_Y - CUP_H, xa = xOf(ca.pos, n), xb = xOf(cb.pos, n), ms = G.lv.swapMs;
  const arc = (el, from, to, front) => {
    const dy = front ? 34 : -34, s = front ? 1.08 : 0.92;
    el.style.zIndex = front ? 3 : 1;
    el.animate([
      { transform: `translate(${from}px, ${y}px)` },
      { transform: `translate(${(from + to) / 2}px, ${y + dy}px) scale(${s})` },
      { transform: `translate(${to}px, ${y}px)` },
    ], { duration: ms, easing: 'ease-in-out' });
    el.style.transform = `translate(${to}px, ${y}px)`;
  };
  arc(ca.el, xa, xb, true); arc(cb.el, xb, xa, false);
  [ca.pos, cb.pos] = [cb.pos, ca.pos];
}

/* ---- the question and the taps (hats.md 4.3) ---- */
function ask() {
  G.target = G.asks[G.qi]; G.miss = 0; G.phase = 'ask';
  $('hats').dataset.word = G.target;   // the word asked: a check in the browser finds the right hat by it (as the rain does)
  say(...GAME.hats.ask(V, G.sound(G.target)));
  idle(0);
}
// no tap for HATS.again seconds: the question once more; as long again: the right hat wobbles (not a mistake)
function idle(step) {
  clearTimeout(G.idle);
  const me = G;
  G.idle = setTimeout(() => {
    if (G !== me || G.phase !== 'ask' || U.current !== 'hats') return;
    if (step === 0) { say(...GAME.hats.ask(V, G.sound(G.target))); idle(1); } else wobble(true);
  }, HATS.again * 1000);
}
function wobble(on) { const c = live().find(x => x.w === G.target); if (c) c.hat.classList.toggle('wob', on); }

async function tap(c) {
  if (!G || G.phase !== 'ask' || c.gone || c.hat.classList.contains('up')) return;
  const me = G;
  clearTimeout(G.idle);
  if (c.w === G.target) return found(c);
  // a wrong hat: it lifts, the voice names what is under it, it comes down on the same place; then «Попробуй ещё!
  // Посмотри, вот здесь!» and the right hat wobbles until it is tapped (the owner, 2026-12-11: the hint after one mistake)
  G.phase = 'peek'; G.miss++;
  S.stats.wrong++; S.stats.err[G.target] = (S.stats.err[G.target] || 0) + 1; save();
  sfx.no(); lift(c, true); hop(c.st);
  await speak(GAME.hats.other(V, G.sound(c.w)), 1200, 2200);
  if (G !== me) return;
  lift(c, false); sfx.plop();
  await wait(350); if (G !== me) return;
  G.phase = 'ask'; wobble(true);
  say(...GAME.hats.hint(V));
}
async function found(c) {
  const me = G, firstTry = G.miss === 0;
  G.phase = 'found'; wobble(false); delete $('hats').dataset.word;
  lift(c, true); c.st.classList.add('ok'); hop(c.st); sfx.ok();
  if (firstTry) {
    const bucket = G.kind === 'word' ? S.stats.words : S.stats.letters;   // letters and teams count as letters, as in quiz.js
    bucket[c.w] = (bucket[c.w] || 0) + 1;
    G.coins += ECON.hats.firstTry; L.earned += ECON.hats.firstTry;
    const r = rectIn(c.el); addCoins(ECON.hats.firstTry, { x: r.x + r.w / 2 - 25, y: TABLE_Y - 260 });
  }
  save();
  await speak(GAME.hats.got(V, G.sound(c.w), G.kind === 'word'), 700, 1800);
  if (G !== me) return;
  flyToDot(c, G.qi);
  G.qi++;
  const last = G.qi >= G.asks.length;
  if (G.lv.before) {
    // levels 1–2: the sticker stays; the next question starts with the hats up and the stickers named again (4.1)
    c.st.classList.remove('ok');
    if (last) return finish();
    live().forEach(x => lift(x, true));
    run(700);
    return;
  }
  // level 3: the found sticker leaves the table, the rest are shuffled again and the next question comes (4.2)
  c.gone = true; c.el.classList.add('gone');
  await wait(500); if (G !== me) return;
  c.el.remove();
  const rest = live().sort((a, b) => a.pos - b.pos);
  rest.forEach((x, i) => { x.pos = i; });
  rest.forEach(x => { x.el.style.transition = 'transform .4s'; });
  place();
  await wait(450); if (G !== me) return;
  rest.forEach(x => { x.el.style.transition = ''; });
  if (last) {
    // the last hat lifts by itself and its sticker is named: every word of the game is heard
    for (const x of rest) { lift(x, true); hop(x.st); await speak(GAME.hats.show(V, G.sound(x.w)), 600, 1600); if (G !== me) return; }
    return finish();
  }
  await shuffleHats(between(G.lv.next));
  if (G !== me) return;
  ask();
}
// a copy of the found sticker shrinks into its dot over the lesson's dots
function flyToDot(c, k) {
  const dot = $('hqdots').children[k];
  if (!dot) return;
  dot.classList.add('on');
  const a = rectIn(c.st), b = rectIn(dot), ghost = c.st.cloneNode(true);
  ghost.classList.add('hghost'); ghost.classList.remove('hop', 'ok');
  ghost.style.left = a.x + 'px'; ghost.style.top = a.y + 'px';
  $('hats').appendChild(ghost);
  const dx = b.x + b.w / 2 - a.x - a.w / 2, dy = b.y + b.h / 2 - a.y - a.h / 2;
  ghost.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) scale(.15)`, opacity: .4 }],
    { duration: 600, easing: 'ease-in' }).onfinish = () => ghost.remove();
}

function finish() {
  if (U.current !== 'hats' || !G) return;
  G.phase = 'end';
  live().forEach(c => c.el.classList.add('bye'));
  const gain = ECON.hats.finish;
  S.stats.hats = (S.stats.hats || 0) + 1; S.stats.tasks++; save();
  L.earned += gain;
  confetti(); sfx.ok(); say(...done(V, [], praise()));
  addCoins(gain, { x: 615, y: 380 });
  soon(nextTask, 2200);
}
onTask('hats', startHats);
