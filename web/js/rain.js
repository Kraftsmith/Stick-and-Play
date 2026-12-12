// The sticker rain: word cards fall from the top, the voice names one, the child catches its cards (Specs/features/rain.md).
import { $, pt, bleed } from './stage.js';
import { U } from './session.js';
import { S, save, praise } from './state.js';
import { RAIN, RAIN_LEVELS, ECON, picOf, emojiOf } from './data.js';
import { I } from './icons.js';
import { shuffle, one } from './util.js';
import { say, V, sfx } from './audio.js';
import { done, GAME } from './says.js';
import { confetti, addCoins } from './ui.js';
import { go, onLeave } from './nav.js';
import { L, later, nextTask, dotsHtml, onTask } from './lessons.js';

/* ---- the picture, in stage pixels ---- */
const W = 176, H = 164, PAD = 20;         // a card, and how far around it a tap still counts
// the middle of the screen is cut into columns, one card at a time at the top of each: 4 of 190 from x 260 to 1020, clear of the
// speaker on the left and the coins on the right (owner 2026-12-12: «картинки должны падать ближе к центру»)
const COLS = 4, COL_W = 190, COL_X = 640 - COLS * COL_W / 2;
const SHELF = 640;                        // the shelf with the row of catches: the cards go behind it and are not caught there
// the row of catches, centred: as many slots as the game has catches (G.catches)
const SLOT = 60, SLOT_GAP = 10, SLOT_Y = 662;
const slotX = n => 640 - (n * SLOT + (n - 1) * SLOT_GAP) / 2;
const slotAt = k => ({ x: slotX(G.catches) + k * (SLOT + SLOT_GAP) + SLOT / 2, y: SLOT_Y + SLOT / 2 });
const SWAY = 4;                           // a falling card rocks this many degrees either way, like paper
// the voice names the word alone: the instruction at the start already says what to do (decided 2026-12-03)
const callWord = w => GAME.rain.call(V, w)[0];

let G = null, raf = 0;
// only while this game is still the one on the screen
const soon = (fn, ms) => { const me = G; later(() => { if (G === me) fn(); }, ms); };

function stopRain() {
  cancelAnimationFrame(raf); raf = 0; G = null; delete $('rain').dataset.word;
  $('rncards').innerHTML = '';
}
onLeave(stopRain);

// 10 catches as words: hold 3 → 3, 3, 2, 2; hold 2 → 2 × 5
function holdsFor(hold) {
  const n = Math.ceil(RAIN.catches / hold);
  return spread(RAIN.catches, n);
}
// `catches` over n words, the first ones one more: 10 over 4 → 3, 3, 2, 2; 10 over 8 → 2, 2, 1, 1, 1, 1, 1, 1
const spread = (catches, n) => Array.from({ length: n }, (_, i) => Math.floor(catches / n) + (i < catches % n ? 1 : 0));

/* ================= building a game ================= */
function startRain(task) {
  if (U.current !== 'rain') go('rain');
  if (U.current !== 'rain') return;
  stopRain();
  const lv = RAIN_LEVELS[Math.min(Math.max(task.level, 1), RAIN_LEVELS.length) - 1];
  // the words that fall: the lesson's own first (those with mistakes before the rest), then the fallback list; no repeats
  const own = [...new Set(task.words)], weak = own.filter(w => (S.stats.err || {})[w] > 0);
  // a lesson of the spec (task.exact): all its words fall and the voice names each of them, in the spec's order; there
  // are 10 catches, or one per word when the words are more
  const kinds = task.exact ? own : [...new Set([...weak, ...own, ...task.more])].slice(0, lv.kinds);
  // the voice names only the lesson's words, in this order, round and round, never the same twice in a row
  const named = task.exact ? own : [...new Set([...weak, ...own])].filter(w => kinds.includes(w));
  const callable = named.length ? named : kinds;
  const catches = task.exact ? Math.max(RAIN.catches, own.length) : RAIN.catches;
  const holds = task.exact ? spread(catches, own.length) : holdsFor(lv.hold), seq = holds.map((_, i) => callable[i % callable.length]);
  const travel = SHELF + H;                 // from just above the frame to behind the shelf
  G = { lv, kinds, seq, holds, catches, maxTime: RAIN.maxTime * catches / RAIN.catches, wi: 0, left: holds[0], cur: null, pending: seq[0], v: travel / lv.fall,
    cards: [], slots: [], got: 0, coins: 0, run: 0, sid: 0, lit: new Set([0]),
    t: 0, last: performance.now(), spawnIn: 0, noTarget: 0, sinceCall: 0, sinceCatch: 0,
    hint: !S.stats.rains, first: !S.stats.rains, lastCol: -1, lastWord: null, phase: 'run' };

  $('rnspk').innerHTML = I.speaker;
  $('rndots').innerHTML = dotsHtml();
  $('rncards').innerHTML = '';
  $('rnslots').innerHTML = '';
  for (let k = 0; k < catches; k++) {
    const el = document.createElement('div'); el.className = 'rnslot';
    el.style.left = (slotX(catches) + k * (SLOT + SLOT_GAP)) + 'px'; el.style.top = SLOT_Y + 'px';
    $('rnslots').appendChild(el); G.slots.push({ el, sid: -1 });
  }
  const intro = GAME.rain.ask(V);
  $('rnspk').onclick = () => { if (G && G.cur) say(callWord(G.cur)); else say(...intro); };
  // the cards start falling at once; the first word comes when the instruction has been said, a second at the earliest.
  // A device voice does not always say when it has finished: the first word comes after a fixed time at the latest.
  const t0 = performance.now(), me = G, first = () => { if (G === me && !G.cur && G.wi === 0) announce(G.seq[0]); };
  Promise.resolve(say(...intro)).then(() => soon(first, Math.max(250, 1000 - (performance.now() - t0))));
  soon(first, S.hints && !S.mute && S.voiceVol ? 4000 : 1000);
  raf = requestAnimationFrame(frame);
}

/* ================= the voice: which word to catch ================= */
function announce(w) {
  if (!G || G.phase !== 'run') return;
  G.cur = w; G.pending = null; G.sinceCall = 0; G.sinceCatch = 0;
  $('rain').dataset.word = w;   // the word being looked for, for a check in the browser
  say(callWord(w));
}
// the word has been caught enough: a short pause (taps then count for nothing), its next card falls, then its name
function nextWord() {
  G.cur = null; G.wi++; delete $('rain').dataset.word;
  const w = G.seq[G.wi]; G.left = G.holds[G.wi]; G.pending = w;
  spawn(w);
  soon(() => announce(w), 1000);
}

/* ================= the cards ================= */
const target = () => G.cur || G.pending;
const freeCols = () => {
  const top = -(H + bleed.y) + H + 50;   // the last card of a column has come this far down
  return Array.from({ length: COLS }, (_, i) => i).filter(i => !G.cards.some(c => c.col === i && c.state === 'fall' && c.y < top));
};
function spawn(w) {
  let cols = freeCols();
  if (!cols.length) return false;
  if (cols.length > 1) cols = cols.filter(i => i !== G.lastCol);   // not straight after another one in the same column
  const col = one(cols); G.lastCol = col;
  if (!w) {
    // about a third of the cards are the word being looked for; the others are the other words, not twice running
    const t = target(), others = G.kinds.filter(x => x !== t && x !== G.lastWord);
    w = t && (Math.random() < 1 / 3 || !others.length) ? t : one(others.length ? others : G.kinds.filter(x => x !== t));
  }
  G.lastWord = w;
  const el = document.createElement('div'); el.className = 'rncard';
  // the word in capitals, like everywhere on levels 1–2 (decided 2026-12-03)
  const fs = w.length > 9 ? 25 : w.length > 7 ? 30 : 36;
  el.innerHTML = `<div class="in"><i class="tape"></i><div class="pic">${picOf(w, emojiOf(w))}</div><b style="font-size:${fs}px">${w.toUpperCase()}</b></div>`;
  $('rncards').appendChild(el);
  // capitals are wider: a word longer than the card leaves room for shrinks to fit (ASTRONAUT, MUSHROOM)
  const b = el.querySelector('b'); if (b.offsetWidth > W - 26) b.style.fontSize = Math.floor(fs * (W - 26) / b.offsetWidth) + 'px';
  const c = { w, el, col, x: COL_X + col * COL_W + (COL_W - W) / 2, y: -(H + bleed.y) - 4, ph: Math.random() * 6.3, state: 'fall' };
  G.cards.push(c);
  if (G.hint && w === target()) markHint(c);
  place(c);
  return true;
}
function markHint(c) { c.el.classList.add('hint'); if (G.first) c.el.classList.add('hand'); }
function clearHint() {
  G.hint = false; G.first = false;
  G.cards.forEach(c => c.el.classList.remove('hint', 'hand'));
}
const place = c => { c.el.style.transform = `translate(${c.x}px, ${c.y}px) rotate(${SWAY * Math.sin(G.t * 1.7 + c.ph)}deg)`; };
const falling = () => G.cards.filter(c => c.state === 'fall');
const catchable = c => c.state === 'fall' && c.y + H / 2 < SHELF;

/* ================= one frame ================= */
function frame(now) {
  if (!G) return;
  raf = requestAnimationFrame(frame);
  const dt = Math.min(.1, Math.max(0, (now - G.last) / 1000)); G.last = now;
  if (G.phase !== 'run') return;
  G.t += dt; G.sinceCall += dt; G.sinceCatch += dt;
  // fall; a card that went behind the shelf is gone
  G.cards.forEach(c => {
    if (c.state !== 'fall') return;
    c.y += G.v * dt;
    if (c.y > SHELF + 24) { c.state = 'gone'; c.el.remove(); }
    else place(c);
  });
  G.cards = G.cards.filter(c => c.state !== 'gone');
  // the word being looked for is on the screen almost always: missing for RAIN.gap seconds, its card falls next
  // (at once while its name is about to be said)
  const t = target(), there = t && G.cards.some(c => c.w === t && catchable(c));
  G.noTarget = there || !t ? 0 : G.noTarget + dt;
  G.spawnIn -= dt;
  if (t && !there && G.noTarget >= (G.cur ? RAIN.gap : .3)) { if (spawn(t)) G.noTarget = 0; }
  else if (G.spawnIn <= 0 && falling().length < G.lv.cards) { spawn(); G.spawnIn = G.lv.fall / G.lv.cards * (.8 + Math.random() * .4); }
  // nothing caught for a while: the word once more, then the right cards rock and shine
  if (G.cur && G.sinceCall >= RAIN.again) { G.sinceCall = -2; say(callWord(G.cur)); }
  if (G.cur && !G.hint && G.sinceCatch >= RAIN.hint) { G.hint = true; G.cards.forEach(c => { if (c.w === G.cur && c.state === 'fall') markHint(c); }); }
  if (G.t >= G.maxTime) finish(true);   // the time cap grows with the catches
}

/* ================= taps ================= */
// One listener for the whole screen: a tap counts a little around a card, and on the card being looked for first.
// Each finger on its own (pointerdown), at the moment it touches.
$('rain').addEventListener('pointerdown', ev => {
  if (!G || G.phase !== 'run' || ev.target.closest('button')) return;
  ev.preventDefault();
  const p = pt(ev);
  let best = null, bestD = Infinity;
  G.cards.forEach(c => {
    if (!catchable(c) || p.x < c.x - PAD || p.x > c.x + W + PAD || p.y < c.y - PAD || p.y > c.y + H + PAD) return;
    const d = Math.hypot(p.x - c.x - W / 2, p.y - c.y - H / 2) - (c.w === G.cur ? 1e4 : 0);
    if (d < bestD) { bestD = d; best = c; }
  });
  if (!best || !G.cur) return;   // the empty sky, or the pause between two words: nothing
  if (best.w === G.cur) caught(best); else stray();
});
// Another card: nothing happens (decided 2026-12-02), only the run of catches starts again
function stray() {
  if (!G.run) return;
  G.run = 0; G.lit.delete(G.sid); G.sid++; G.lit.add(G.sid);
  G.slots.forEach(s => { if (!G.lit.has(s.sid)) s.el.classList.remove('lit'); });
}
function caught(c) {
  c.state = 'got'; c.el.classList.remove('hint', 'hand'); c.el.classList.add('got');
  const k = G.got++, sid = G.sid, w = c.w; G.left--; G.run++;
  G.sinceCatch = 0; G.sinceCall = 0;
  if (G.hint) clearHint();
  sfx.pop(); say(...GAME.rain.got(V, w));
  G.coins += ECON.rain.catch; L.earned += ECON.rain.catch;
  addCoins(ECON.rain.catch, { x: c.x + W / 2 - 27, y: c.y + H / 2 - 27 });
  // the card hops, then flies down into the next place of the row
  G.slots[k].sid = sid;
  soon(() => {
    const s = slotAt(k);
    c.el.style.transition = 'transform .5s cubic-bezier(.45,-0.25,.6,1)';
    c.el.style.transform = `translate(${s.x - W / 2}px, ${s.y - H / 2}px) scale(${(SLOT + 6) / W})`;
  }, 330);
  soon(() => {
    c.el.remove(); G.cards = G.cards.filter(x => x !== c);
    const s = G.slots[k];
    s.el.innerHTML = picOf(w, emojiOf(w)); s.el.classList.add('full');
    if (G.lit.has(s.sid)) s.el.classList.add('lit');
  }, 860);
  // five in a row with no stray tap: the five shine, two coins fly out of them
  if (G.run >= ECON.rain.series) {
    G.run = 0; G.sid++; G.lit.add(G.sid);
    soon(() => bonus(sid), 950);
  }
  if (G.got >= G.catches) finish(false);
  else if (G.left <= 0) nextWord();
}
function bonus(sid) {
  const mine = G.slots.filter(s => s.sid === sid);
  mine.forEach(s => { s.el.classList.remove('burst'); void s.el.offsetWidth; s.el.classList.add('burst'); });
  const mid = slotAt(G.slots.indexOf(mine[Math.floor(mine.length / 2)]));
  sfx.burst();
  G.coins += ECON.rain.bonus; L.earned += ECON.rain.bonus;
  addCoins(ECON.rain.bonus, { x: mid.x - 27, y: mid.y - 90 });
  soon(() => { G.lit.delete(sid); mine.forEach(s => s.el.classList.remove('lit', 'burst')); }, 900);
}

/* ================= the end ================= */
// ten catches, or the time cap for a child who did not tap: the other cards fly away, praise, never fewer than min coins
function finish(byTime) {
  G.phase = 'done'; G.cur = null; delete $('rain').dataset.word;
  falling().forEach(c => {
    c.state = 'away';
    const dx = (c.x + W / 2 < 640 ? -1 : 1) * (260 + Math.random() * 200);
    c.el.style.transition = 'transform .7s ease-in, opacity .7s ease-in';
    c.el.style.transform = `translate(${c.x + dx}px, ${c.y - 220}px) rotate(${dx > 0 ? 40 : -40}deg) scale(.6)`;
    c.el.style.opacity = '0';
    soon(() => c.el.remove(), 750);
  });
  S.stats.rains = (S.stats.rains || 0) + 1; S.stats.tasks++; save();
  const more = Math.max(0, ECON.rain.min - G.coins);
  soon(() => {
    confetti(); sfx.ok(); say(...done(V, [], praise()));
    if (more) { G.coins += more; L.earned += more; addCoins(more, { x: 640, y: 330 }); }
  }, byTime ? 100 : 750);
  soon(nextTask, byTime ? 2400 : 3000);
}
onTask('rain', startRain);
