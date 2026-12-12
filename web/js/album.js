// The album: one page per set; its shelf holds the whole set. A sticker dragged from the shelf to the page is bought
// right there; on the page it is moved, scaled, rotated, flipped, or given back for half its price (features/stick.md).
import { Cloud } from './cloud.js';
import { $, frame, pt, rectIn, capture, bleed } from './stage.js';
import { U } from './session.js';
import { S, save, timeUp } from './state.js';
import { stickerLocked, albumOpen } from './premium.js';
import { openParent, labelSleep } from './parent.js';
import { SCENES, SETS, STICKERS, STICKER_FX, MAX_MOVING, CAROUSEL_ART, CAKE_ART, CAKE_FLAMES, pic, iconOf } from './data.js';
import { BG } from './gen/art.js';
import { I } from './icons.js';
import { say, ph, en, sfx, sayThenSound } from './audio.js';
import { overlay, closeOverlay, confetti, renderCoins } from './ui.js';
import { go, onEnter, onLeave } from './nav.js';

/* ================= buying (features/stick.md 5) ================= */
// Spends the coins and counts the sticker as bought. Where the new piece goes (the shelf or straight onto the page)
// is up to the caller. Returns null if the coins are short, else { first }: the child's first piece of this sticker.
export function buySticker(st) {
  if (S.coins < st.price) return null;
  const first = !S.bought[st.key];
  S.coins -= st.price;
  S.bought[st.key] = (S.bought[st.key] || 0) + 1;
  save(); renderCoins(true);
  Cloud.pushSoon();   // a purchase goes to the cloud copy at once (cloud-sync.md 4.4)
  return { first };
}
// Giving a sticker back (features/stick.md 5): half the price comes back, the piece is no longer the child's.
export const refundOf = st => Math.floor(st.price / 2);
function sellSticker(st) {
  const back = refundOf(st);
  if (S.bought[st.key] > 1) S.bought[st.key]--; else delete S.bought[st.key];
  S.coins += back;
  save(); renderCoins(true);
  Cloud.pushSoon();
  return back;
}
// the trophy for a complete set, once per set
export function checkSetComplete(setId) {
  const set = SETS.find(s => s.id === setId);
  if (S.rewarded.includes(setId) || !set.items.every(([, w]) => S.bought[setId + ':' + w])) return;
  S.rewarded.push(setId);
  save();
  setTimeout(() => {
    confetti(); say(ph('setDone'), en(set.name + '!'), ph('cup'), ph('showParent'));
    overlay(`<div class="bigpic">${iconOf(set)}${I.trophy}</div><div class="gain">${set.name}: ${set.items.length}/${set.items.length}</div>
      <div class="row"><button class="btn to-stick" id="tostick">${I.stick} Stick</button><button class="btn gray" id="cl">${I.close}</button></div>`);
    // already in this album: the button just closes the window
    $('tostick').onclick = () => { if (U.current === 'album' && U.sceneId === setId) { closeOverlay(); renderAlbum(); return; } U.sceneId = setId; go('album'); };
    $('cl').onclick = closeOverlay;
  }, 1800);
}

/* ================= album ================= */
// features/stick.md: every album page can be opened, and looks open, with stickers or without; only an album outside the
// free plan without a sticker of the child's is dimmed (premium.js albumOpen).
// Its shelf holds all the stickers of the set (12; the city's 17); a sticker not bought (or with every piece on the page) is bought by
// dragging it onto the page, if the coins are enough.
let selected = null;   // the tapped sticker (its toolbar is open)
function sceneData() { return S.scenes[U.sceneId] = S.scenes[U.sceneId] || []; }
const setOf = id => SETS.find(s => s.id === id);
const keysOf = id => setOf(id).items.map(([, w]) => id + ':' + w);   // the set's own order: 8 common, 3 rare, 1 special
function renderTabs() {
  $('scenetabs').innerHTML = SCENES.map(s => {
    const open = albumOpen(s.id);
    return `<button class="st ${s.id === U.sceneId ? 'on' : ''} ${open ? '' : 'locked'} ${S.rewarded.includes(s.id) ? 'cup' : ''}" data-s="${s.id}" style="background:${s.bg}">${iconOf(setOf(s.id) || s)}</button>`;   // no "5/12" on a tab: a number the child does not need (2026-11-14)
  }).join('');
  // a dimmed album opens too: the child sees what can be collected there
  $('scenetabs').querySelectorAll('.st').forEach(b => b.onclick = () => {
    if (b.dataset.s === U.sceneId) return;
    U.sceneId = b.dataset.s; sfx.pop(); renderAlbum();
  });
}
function renderAlbum() {
  cancelTrial(true);
  $('album').classList.toggle('sleep', timeUp());
  if (timeUp()) labelSleep();
  $('album').classList.toggle('closed', !albumOpen(U.sceneId));
  if (S.lastScene !== U.sceneId) { S.lastScene = U.sceneId; save(); }
  renderTabs();
  // the picture is on the scene, which runs out to the window's edges; the decoration and the stickers are on the page,
  // the part of it inside the frame (css/album.css)
  const sc = $('scene'); sc.className = 'scene ' + SCENES.find(s => s.id === U.sceneId).css; sc.innerHTML = '<div class="page" id="page"></div>';
  const page = $('page');
  // the page is a picture in the style of the stickers; a page without one keeps the drawn page and its decoration
  const art = BG.includes(U.sceneId);
  sc.classList.toggle('art', art); sc.style.backgroundImage = art ? `url("img/bg/${U.sceneId}.jpg")` : '';
  if (!art) SCENES.find(s => s.id === U.sceneId).deco.forEach(([e, x, y, f]) => page.innerHTML += `<div class="deco" style="left:${x}px;top:${y}px;font-size:${f}px">${e}</div>`);
  pullIn();
  sceneData().forEach(it => page.appendChild(placedEl(it)));
  limitMotion();
  hideTools();
  renderShelf();
  $('shelf').scrollLeft = 0;
  shelfArrows();
  if (timeUp()) { say(ph('sleep')); return; }
  hopAffordable();
  if (!S.stickHint) handHint();
}
// a cell's state (features/stick.md 4): 'new' not bought, 'have' pieces on the shelf, 'done' every piece is on a page
function cellState(k) { return S.inv[k] > 0 ? 'have' : S.bought[k] ? 'done' : 'new'; }
// a piece of this sticker can be bought right now: what a drop on the page does and how the cell looks follow this one rule
const canBuy = k => !timeUp() && !stickerLocked(STICKERS[k].set) && S.coins >= STICKERS[k].price;
function renderShelf() {
  const shelf = $('shelf');
  shelf.innerHTML = keysOf(U.sceneId).map(k => {
    const st = STICKERS[k], state = cellState(k);
    return `<div class="tk ${st.rarity} ${state} ${canBuy(k) ? 'can' : ''} ${trial && trial.k === k ? 'trying' : ''}" data-k="${k}">${pic(st)}`
      + (state === 'have' ? (S.inv[k] > 1 ? `<b>${S.inv[k]}</b>` : '') : `<span class="price">${I.coin}${st.price}</span>`)
      + (state === 'done' ? '<i class="got">✓</i>' : '') + '</div>';
  }).join('');
  shelf.querySelectorAll('.tk').forEach(t => dragFromShelf(t));
}
// the arrows at the shelf's ends (the owner, 2026-12-12: «надо добавить контроллы чтобы листать стикеры и это будет объяснять игроку что там еще есть стикеры»): each shows while there
// are more stickers its way; a tap pages the shelf by three quarters of what is in sight
function shelfArrows() {
  const sh = $('shelf'), max = sh.scrollWidth - sh.clientWidth;
  $('shelfL').classList.toggle('off', sh.scrollLeft <= 4);
  $('shelfR').classList.toggle('off', sh.scrollLeft >= max - 4);
}
$('shelf').addEventListener('scroll', shelfArrows, { passive: true });
addEventListener('resize', () => { if (U.current === 'album') shelfArrows(); });
[['shelfL', -1], ['shelfR', 1]].forEach(([id, d]) => $(id).onclick = () => {
  const sh = $('shelf'); sfx.pop(); sh.scrollBy({ left: d * sh.clientWidth * .75, behavior: 'smooth' });
});
// on entering: the stickers the coins are enough for hop once, one after another (features/stick.md 4)
function hopAffordable() {
  [...$('shelf').querySelectorAll('.tk.can:not(.have)')]
    .forEach((t, i) => setTimeout(() => { t.classList.remove('hop'); void t.offsetWidth; t.classList.add('hop'); }, 400 + i * 160));
}
// the very first album: a hand drags a sticker from the shelf to the page, once (features/stick.md 3)
function handHint() {
  const cells = [...$('shelf').querySelectorAll('.tk')];
  const t = cells.find(c => S.coins >= STICKERS[c.dataset.k].price) || cells[0];
  if (!t) return;
  S.stickHint = true; save();
  const r = rectIn(t), h = document.createElement('div');
  h.className = 'shand'; h.textContent = '👆';
  h.style.left = (r.x + r.w / 2) + 'px'; h.style.top = (r.y + r.h / 2) + 'px';
  h.style.setProperty('--dx', (640 - r.x - r.w / 2) + 'px'); h.style.setProperty('--dy', (330 - r.y - r.h / 2) + 'px');
  $('album').appendChild(h);
  const off = () => { h.remove(); document.removeEventListener('pointerdown', off, true); };
  document.addEventListener('pointerdown', off, true);
  setTimeout(off, 5200);
}
function placedEl(it) {
  const st = STICKERS[it.k], el = document.createElement('div');
  const fx = STICKER_FX[it.k];
  el.className = 'placed ' + st.rarity + (fx && fx.move ? ' mv-' + fx.move : '') + (fx && fx.flames ? ' flames' : '');
  el.innerHTML = pic(st) + (fx && fx.move === 'turn' ? carouselRig() : '') + (fx && fx.lights ? lightsOf(fx.lights) : '')
    + (fx && fx.flames ? cakeRig() : ''); el._it = it;
  applyT(el); dragPlaced(el); return el;
}
// lamps that blink on a sticker (the Christmas tree's balls), each at its own moment
const BLINK_AT = [0, .9, .4, 1.3, .2, 1.1, .6, 1.5, .8];
function lightsOf(list) {
  return `<div class="slights">${list.map(([x, y, c], i) =>
    `<i class="${c}" style="left:${x / 100}em;top:${y / 100}em;animation-delay:-${BLINK_AT[i % BLINK_AT.length]}s"></i>`).join('')}</div>`;
}
// The turning carousel: floor, column and roof, with five horses on poles riding round between them (css/album.css .crig;
// the pictures are cut by app/carousel-parts.py). The sticker's own picture stays underneath for when it stands still.
function carouselRig() {
  const img = (cls, f) => `<img class="${cls}" src="${CAROUSEL_ART[f]}" alt="" draggable="false">`;
  const horses = [0, 1, 2, 3, 4].map(i => `<i class="cr-r" style="--i:${i}">${img('cr-pole', 'pole')}<b>${img('', 'horse')}</b></i>`).join('');
  return `<div class="crig">${img('cr-base', 'base')}${img('cr-col', 'column')}${horses}${img('cr-top', 'canopy')}</div>`;
}
// The cake with burning candles: the cake, its five flames, and the wicks over them (css/album.css .ckrig; the pictures
// are cut by app/cake-parts.py). Each flame flickers at its own pace from its wick's tip. The sticker's own picture stays
// underneath for when it stands still.
const FLICKER = [[1.1, .3], [.9, .7], [1.25, .1], [.95, .5], [1.05, .9]];   // seconds a flicker takes, where it starts
function cakeRig() {
  const img = (f, style = '') => `<img src="${CAKE_ART[f]}" alt="" draggable="false"${style && ` style="${style}"`}>`;
  const em = u => (u / 100) + 'em';
  const flames = CAKE_FLAMES.map(([x, y, l, t, w, h], i) => `<i class="ck-f" style="left:${em(x)};top:${em(y)};--i:${i}">`
    + img('flame' + (i + 1), `left:${em(l)};top:${em(t)};width:${em(w)};height:${em(h)};transform-origin:${em(-l)} ${em(-t)};`
      + `animation-duration:${FLICKER[i][0]}s;animation-delay:-${FLICKER[i][1]}s`) + '</i>').join('');
  return `<div class="ckrig">${img('base')}${flames}${img('wicks')}</div>`;
}
// the cake's scene: the candles are blown out one after another, a wisp of smoke rises from each wick, and a few
// seconds later they light again by themselves, so the cake can be blown out once more
function blowOut(el) {
  const rig = el.querySelector('.ckrig');
  if (!rig) return;
  clearTimeout(el._relight); clearTimeout(el._lit);
  el.classList.remove('ck-lit', 'ck-out'); void el.offsetWidth; el.classList.add('ck-out');
  CAKE_FLAMES.forEach(([x, y], i) => {
    for (let k = 0; k < 3; k++) {
      const s = document.createElement('span'); s.className = 'ck-smoke';
      s.style.left = (x / 100) + 'em'; s.style.top = (y / 100) + 'em';
      s.style.setProperty('--dx', ((k % 2 ? 1 : -1) * (6 + Math.random() * 10) / 100) + 'em');
      const delay = 300 + i * 90 + k * 180;
      s.style.animationDelay = delay + 'ms';
      rig.appendChild(s); setTimeout(() => s.remove(), delay + 1600);
    }
  });
  el._relight = setTimeout(() => {
    el.classList.remove('ck-out'); el.classList.add('ck-lit');
    el._lit = setTimeout(() => el.classList.remove('ck-lit'), 1200);
  }, 3500);
}
// the carousel's scene: it speeds up to five times and slows down again. Only the speed of its animations changes, so
// the horses do not jump.
function whirl(el) {
  const rides = (el.getAnimations ? el.getAnimations({ subtree: true }) : []).filter(a => /^cr-(ride|face)$/.test(a.animationName));
  if (!rides.length) return;
  const t0 = performance.now();
  const step = now => {
    const t = Math.min(1, (now - t0) / 1300);
    rides.forEach(a => { a.playbackRate = 1 + 4 * Math.sin(Math.PI * t); });
    if (t < 1 && el.isConnected) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function applyT(el) {
  const it = el._it;
  el.style.left = it.x + 'px'; el.style.top = it.y + 'px';
  el.style.transform = `translate(-50%,-50%) rotate(${it.r}deg) scale(${it.f ? -it.s : it.s}, ${it.s})`;
  el.style.zIndex = it.z;
}
function showLabel(el) {
  document.querySelectorAll('.label').forEach(l => l.remove());
  const r = rectIn(el), l = document.createElement('div');
  l.className = 'label'; l.textContent = STICKERS[el._it.k].w.toUpperCase();   // in capitals, like the lessons' words
  l.style.left = (r.x + r.w / 2) + 'px'; l.style.top = Math.max(10, r.y - 70) + 'px';
  $('album').appendChild(l); setTimeout(() => l.remove(), 1500);
  // the toolbar opened by the same tap: the name goes above it, or under the sticker, never over its buttons
  const t = $('tools');
  if (t.classList.contains('on')) {
    const tr = rectIn(t), lr = rectIn(l);
    if (overlap(tr, lr)) l.style.top = (tr.y - lr.h - 8 >= 10 ? tr.y - lr.h - 8 : Math.max(r.y + r.h, tr.y + tr.h) + 8) + 'px';
  }
  // the name; a rare or special sticker then makes its own sound, a special one plays its little scene with it
  const k = el._it.k;
  if (STICKER_FX[k]) sayThenSound(k, [en(STICKERS[k].w)], () => act(el)); else say(en(STICKERS[k].w));
}
// the scene of a special sticker: a one-second move of its own and something flying out of it
function act(el) {
  const fx = STICKER_FX[el._it.k];
  if (!fx || !fx.act || !el.isConnected) return;
  const cls = 'act-' + fx.act;
  el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), 1300);
  if (fx.act === 'whirl') whirl(el);
  if (fx.act === 'blow') blowOut(el);
  if (!fx.burst) return;
  for (let i = 0; i < 6; i++) {
    const p = document.createElement('span'); p.className = 'fxp ' + fx.burst;
    p.style.setProperty('--dx', (Math.random() * 160 - 80 | 0) + 'px'); p.style.setProperty('--dy', (-60 - Math.random() * 90 | 0) + 'px');
    p.style.animationDelay = (i * 70) + 'ms';
    el.appendChild(p); setTimeout(() => p.remove(), 1500 + i * 70);
  }
}
// special stickers move all the time, but only MAX_MOVING at once: the ones on top (touched last) move, the rest stand still
function limitMotion() {
  const moving = [...$('scene').querySelectorAll('.placed[class*=" mv-"]')].sort((a, b) => b._it.z - a._it.z);
  moving.forEach((el, i) => el.classList.toggle('still', i >= MAX_MOVING));
}
// A shelf cell: a tap names the sticker; moving up drags it to the page; moving along the shelf scrolls it
// (scrolled here for touch and mouse alike: the browser would take a diagonal drag for a scroll).
function dragFromShelf(t) {
  let ghost = null, start = null, scrollX = null;
  const k = t.dataset.k;
  t.addEventListener('pointerdown', ev => {
    if (timeUp()) return;
    capture(t, ev); start = pt(ev); ghost = null; scrollX = null;
  });
  t.addEventListener('pointermove', ev => {
    if (!start) return;
    const q = pt(ev), dx = q.x - start.x, dy = q.y - start.y;
    if (!ghost) {
      // up by a little (even diagonally, even after scrolling a bit) is a drag to the page; sideways inside the shelf scrolls it
      if (dy > -24) {
        if (scrollX == null && Math.abs(dx) > 8) scrollX = $('shelf').scrollLeft;
        if (scrollX != null) $('shelf').scrollLeft = scrollX - dx;
        return;
      }
      scrollX = null;
      ghost = document.createElement('div'); ghost.className = 'dragghost'; ghost.innerHTML = pic(STICKERS[k]);
      frame.appendChild(ghost); sfx.pop(); hideTools();
    }
    ghost.style.left = q.x + 'px'; ghost.style.top = q.y + 'px';
  });
  const up = ev => {
    if (!start) return;
    const q = pt(ev), wasDrag = !!ghost, wasScroll = scrollX != null;
    start = null; scrollX = null;
    if (ghost) { ghost.remove(); ghost = null; }
    if (wasScroll) return;
    if (!wasDrag) { nameSticker(k); return; }
    if (!onPage(q)) return;
    if (S.inv[k] > 0) placeFromShelf(k, q);
    else if (canBuy(k)) buyDrop(k, q);
    else startTrial(k, q);
  };
  t.addEventListener('pointerup', up);
  t.addEventListener('pointercancel', () => { start = null; scrollX = null; if (ghost) { ghost.remove(); ghost = null; } });
}
// the name; a rare or special sticker then makes its own sound
function nameSticker(k) { if (STICKER_FX[k]) sayThenSound(k, [en(STICKERS[k].w)]); else say(en(STICKERS[k].w)); }
const topZ = () => sceneData().reduce((m, i) => Math.max(m, i.z), 0);
// a bought piece from the shelf: placed for free
function placeFromShelf(k, q) {
  cancelTrial(true);
  const it = { k, x: q.x, y: q.y, s: 1, r: 0, f: false, z: topZ() + 1 };
  sceneData().push(it); S.inv[k]--; save();
  const el = placedEl(it); $('page').appendChild(el);
  el.animate([{ scale: .3 }, { scale: 1.15 }, { scale: 1 }], { duration: 300 });
  // just placed: the child sees the sticker land and hears its name; the toolbar comes only on a tap
  sfx.snap(); renderShelf(); limitMotion(); showLabel(el);
}

/* ---- where a sticker may lie ---- */
// The picture runs out to the window's edges (stage.js: --bx / --by beyond the 1280×800 frame), so a sticker may lie
// anywhere on it, not only inside the frame: on a wide phone the strips at the sides are page too (bug of 2026-11-16).
// All in frame px; x may be negative or above 1280 on a wide window.
const L = () => -bleed.x, R = () => 1280 + bleed.x, T = () => -bleed.y;
const onPage = q => q.y < 600 && q.y > T() && q.x > L() && q.x < R();            // a drop from the shelf lands on the page
const inPage = (x, y, bottom) => [Math.max(L(), Math.min(R(), x)), Math.max(T(), Math.min(bottom, y))];   // a dragged sticker stays on it
// a sticker that lies beyond this window's edges (stuck there on a wider screen) is pulled to the edge, so it is never lost
function pullIn() {
  let moved = false;
  sceneData().forEach(it => { const [x, y] = inPage(it.x, it.y, 620); if (x !== it.x || y !== it.y) { it.x = x; it.y = y; moved = true; } });
  if (moved) save();
}

/* ---- buying by dragging (features/stick.md 5) ---- */
// a bought or tried-on sticker lands a little in from the edge
const clampX = x => Math.max(L() + 70, Math.min(R() - 70, x)), clampY = y => Math.max(T() + 70, Math.min(500, y));
// A sticker the coins are enough for, dropped on the page: the coins are spent at once and it is stuck where it fell.
// No button and no question; a sticker bought by mistake is given back for half the price (removePlaced).
function buyDrop(k, q) {
  cancelTrial(true);
  if (timeUp()) return;
  hideTools();
  const st = STICKERS[k];
  const got = buySticker(st);
  if (!got) return;
  const it = { k, x: clampX(q.x), y: clampY(q.y), s: 1, r: 0, f: false, z: topZ() + 1 };
  sceneData().push(it); save();
  const el = placedEl(it); $('page').appendChild(el);
  el.animate([{ scale: .3 }, { scale: 1.2 }, { scale: 1 }], { duration: 320 });
  flyCoins(el);
  sfx.snap(); limitMotion();
  // only the sticker's name is said: no "Ура! Новый стикер!" (2026-11-15), no "И новый альбом!" (2026-11-29)
  say(en(st.w));
  if (got.first) confetti();
  renderTabs(); renderShelf();
  checkSetComplete(st.set);
}

/* ---- trying a sticker on: only one that cannot be bought now (not enough coins, or an album outside the free plan) ---- */
// one at a time: { k, el, ui, timer }. Never in S.scenes and never saved.
let trial = null;
function startTrial(k, q) {
  cancelTrial(true);
  if (timeUp()) return;
  hideTools();
  // an album outside the free plan: the sticker can be tried on, with a lock under it (features/stick.md 7); it calls
  // the grown-up, with no price and no "buy" on the child's side
  const st = STICKERS[k], locked = stickerLocked(st.set);
  const el = document.createElement('div');
  el.className = 'placed trial ' + st.rarity; el.innerHTML = pic(st);
  el._it = { k, x: clampX(q.x), y: clampY(q.y), s: 1, r: 0, f: false, z: topZ() + 2 };
  applyT(el);
  const ui = document.createElement('div'); ui.className = 'trialui';
  ui.innerHTML = locked ? `<button class="buybtn paylock" id="paybtn">${I.lock}</button>`
    : `<div class="need"><i style="width:${Math.min(100, S.coins / st.price * 100)}%"></i></div>`;
  ui.style.zIndex = el._it.z + 1;
  $('page').append(el, ui);
  el.animate([{ scale: .3 }, { scale: 1.1 }, { scale: 1 }], { duration: 260 });
  trial = { k, el, ui, timer: null, locked };
  placeUi();
  renderShelf();
  dragTrial(el);
  ui.addEventListener('pointerdown', ev => ev.stopPropagation());
  if (locked) { $('paybtn').onclick = ev => { ev.stopPropagation(); sfx.pop(); openParent('premium'); }; nameSticker(k); }
  else {
    // not enough coins: it was fine to look; it slides back and Play comes in its place (no red, no "wrong" sound)
    say(en(st.w));
    trial.timer = setTimeout(notEnough, 3000);
  }
}
function placeUi() {
  if (!trial) return;
  const it = trial.el._it;
  trial.ui.style.left = it.x + 'px'; trial.ui.style.top = Math.min(560, it.y + 95) + 'px';
}
function dragTrial(el) {
  let off = null, moved = false, startQ = null;
  el.addEventListener('pointerdown', ev => {
    ev.stopPropagation(); capture(el, ev);
    const q = pt(ev); off = { x: q.x - el._it.x, y: q.y - el._it.y }; startQ = q; moved = false;
  });
  el.addEventListener('pointermove', ev => {
    if (!off) return;
    const q = pt(ev);
    if (Math.hypot(q.x - startQ.x, q.y - startQ.y) > 8) moved = true;
    if (!moved) return;
    [el._it.x, el._it.y] = inPage(q.x - off.x, q.y - off.y, 800);
    applyT(el); placeUi();
  });
  const up = () => {
    if (!off) return; off = null;
    if (!trial || trial.el !== el) return;
    // dragged back onto the shelf: no
    if (el._it.y > 620) { cancelTrial(); return; }
    el._it.x = clampX(el._it.x); el._it.y = clampY(el._it.y); applyT(el); placeUi();
    if (!moved) { if (!trial.locked && S.coins < STICKERS[trial.k].price) notEnough(); else nameSticker(trial.k); }
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}
// the sticker flies back to its shelf cell; nothing is spent. `now`: no animation (the page is redrawn anyway)
function cancelTrial(now) {
  if (!trial) return;
  const { el, ui, timer, k } = trial; trial = null;
  clearTimeout(timer); ui.remove();
  const cell = $('shelf').querySelector(`.tk[data-k="${CSS.escape(k)}"]`);
  if (cell) cell.classList.remove('trying');
  if (now || !cell || !el.isConnected) { el.remove(); return; }
  const r = rectIn(cell), from = el._it;
  el.animate([{ left: from.x + 'px', top: from.y + 'px', opacity: .55 }, { left: (r.x + r.w / 2) + 'px', top: (r.y + r.h / 2) + 'px', opacity: 0, scale: .5 }],
    { duration: 380, easing: 'ease-in', fill: 'forwards' });
  setTimeout(() => el.remove(), 400);
}
function notEnough() {
  if (!trial) return;
  const at = { ...trial.el._it };
  cancelTrial();
  say(ph('moreCoins'));
  const b = document.createElement('button');
  b.className = 'btn to-play playhint'; b.innerHTML = `${I.play} Play`;
  b.style.left = at.x + 'px'; b.style.top = at.y + 'px';
  b.addEventListener('pointerdown', ev => ev.stopPropagation());
  b.onclick = () => { $('playBtn').click(); };
  $('page').appendChild(b);
  setTimeout(() => { b.classList.add('gone'); setTimeout(() => b.remove(), 400); }, 4500);
}
// coins fly from the counter into the sticker being bought; `back`: out of a sticker given back, into the counter
function flyCoins(el, back) {
  const cr = rectIn($('coins')), sr = rectIn(el);
  const counter = () => ({ x: cr.x + 10, y: cr.y + 6 }), sticker = () => ({ x: sr.x + sr.w / 2 - 20 + (Math.random() * 40 - 20), y: sr.y + sr.h / 2 - 20 });
  for (let i = 0; i < (back ? 3 : 5); i++) {
    const c = document.createElement('div'); c.className = 'flycoin'; c.innerHTML = I.coin;
    const from = back ? sticker() : counter(), to = back ? counter() : sticker();
    c.style.left = from.x + 'px'; c.style.top = from.y + 'px';
    frame.appendChild(c);
    setTimeout(() => { c.style.left = to.x + 'px'; c.style.top = to.y + 'px'; }, 30 + i * 60);
    setTimeout(() => { c.remove(); sfx.coin(); }, 700 + i * 60);
  }
}
// a sticker dragged back onto the shelf is given back; there is no trash (2026-11-15)
const overShelf = q => q.y >= rectIn($('shelf')).y;
// Given back: the piece leaves the page and the child's stickers, half its price returns to the counter. The album
// stays open without stickers; a trophy already won stays.
function removePlaced(el) {
  const it = el._it, d = sceneData();
  d.splice(d.indexOf(it), 1);
  flyCoins(el, true);
  sellSticker(STICKERS[it.k]);
  hideTools();
  el.animate([{ opacity: 1 }, { opacity: 0, scale: .2 }], { duration: 200, fill: 'forwards' });
  setTimeout(() => { el.remove(); $('album').classList.toggle('closed', !albumOpen(U.sceneId)); renderTabs(); renderShelf(); limitMotion(); }, 200);
  sfx.pop();
}
function dragPlaced(el) {
  const ptrs = new Map();
  let off = null, moved = false, pinch = null, startQ = null;
  el.addEventListener('pointerdown', ev => {
    if (timeUp()) return;
    ev.stopPropagation(); capture(el, ev);
    const q = pt(ev); ptrs.set(ev.pointerId, q);
    hideTools(); cancelTrial();
    if (ptrs.size === 1) { off = { x: q.x - el._it.x, y: q.y - el._it.y }; moved = false; startQ = q; }
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      pinch = { d: Math.hypot(b.x - a.x, b.y - a.y), ang: Math.atan2(b.y - a.y, b.x - a.x), s: el._it.s, r: el._it.r };
      off = null; moved = true; $('shelf').classList.remove('hot'); raise(el);
    }
  });
  el.addEventListener('pointermove', ev => {
    if (!ptrs.has(ev.pointerId)) return;
    const q = pt(ev); ptrs.set(ev.pointerId, q);
    if (pinch && ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      const d = Math.hypot(b.x - a.x, b.y - a.y), ang = Math.atan2(b.y - a.y, b.x - a.x);
      el._it.s = Math.max(S_MIN, Math.min(S_MAX, pinch.s * d / pinch.d));
      el._it.r = pinch.r + (ang - pinch.ang) * 180 / Math.PI;
      applyT(el); return;
    }
    if (!off) return;
    if (!moved && Math.hypot(q.x - startQ.x, q.y - startQ.y) > 8) { moved = true; raise(el); }
    [el._it.x, el._it.y] = inPage(q.x - off.x, q.y - off.y, 620);
    $('shelf').classList.toggle('hot', moved && overShelf(q));   // the shelf lights up: let go and the sticker goes back
    applyT(el);
  });
  const up = ev => {
    if (!ptrs.has(ev.pointerId)) return;
    const q = ptrs.get(ev.pointerId); ptrs.delete(ev.pointerId);
    if (pinch) { if (ptrs.size === 0) { pinch = null; save(); select(el); } return; }
    if (!off) return; off = null;
    $('shelf').classList.remove('hot');
    if (moved && overShelf(q)) { removePlaced(el); return; }   // a tap on a sticker that hangs over the shelf is not a drag
    save(); select(el);
    if (!moved) showLabel(el);
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}
/* ---- layers (SPEC 3.7, task 8.1) ----
   A sticker that is dragged or pinched comes to the front, as before. A plain tap no longer does: it opens the toolbar,
   and the toolbar's "forward" and "behind" move the sticker one step past the sticker it overlaps above or below
   (a cow behind the fence, a pizza on the plate). Each change numbers the page 1..n again, so z stays small and
   never climbs over the toolbar (z-index 60), as it could after many touches when every touch added one. */
// the page's stickers bottom to top; equal z keep the page's order, which is how they are drawn
const stack = () => sceneData().map((it, n) => [it, n]).sort((a, b) => a[0].z - b[0].z || a[1] - b[1]).map(p => p[0]);
function restack(order) {
  order.forEach((it, n) => { it.z = n + 1; });
  $('page').querySelectorAll('.placed').forEach(e => { if (e._it && order.includes(e._it)) e.style.zIndex = e._it.z; });
  save(); limitMotion();
}
// the sticker being dragged or pinched goes on top of the others
function raise(el) {
  const order = stack(), it = el._it;
  if (order[order.length - 1] === it || !order.includes(it)) return;
  restack([...order.filter(o => o !== it), it]);
}
// dir -1: one step behind, +1: one step forward; past the nearest overlapping sticker that way. false: none there
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
function layer(el, dir) {
  const it = el._it, order = stack(), at = order.indexOf(it), r = rectIn(el);
  const near = [...$('page').querySelectorAll('.placed')].filter(e => e !== el && order.includes(e._it) && overlap(r, rectIn(e)))
    .map(e => order.indexOf(e._it)).filter(n => dir < 0 ? n < at : n > at);
  if (!near.length) return false;
  const target = order[dir < 0 ? Math.max(...near) : Math.min(...near)], rest = order.filter(o => o !== it);
  rest.splice(rest.indexOf(target) + (dir < 0 ? 0 : 1), 0, it);
  restack(rest);
  return true;
}
function select(el) {
  document.querySelectorAll('.placed.sel').forEach(e => e.classList.remove('sel'));
  selected = el; el.classList.add('sel');
  // a sticker mid-animation (the landing pop) reports a wrong size: place the toolbar when it settles
  const anim = el.getAnimations().find(a => a.playState === 'running' && a.effect && !(a.effect.getTiming().iterations === Infinity));
  if (anim) { anim.onfinish = () => { if (selected === el) select(el); }; return; }
  const t = $('tools'); t.classList.add('on');
  // never cover the sticker: above it, else below it, else beside it (scene area: y 110..620)
  const r = rectIn(el), W = t.offsetWidth, H = t.offsetHeight, GAP = 18, TOP = 110, BOTTOM = 620;
  let x = r.x + r.w / 2 - W / 2, y;
  if (r.y - GAP - H >= TOP) y = r.y - GAP - H;
  else if (r.y + r.h + GAP + H <= BOTTOM) y = r.y + r.h + GAP;
  else {
    y = r.y + r.h / 2 - H / 2;
    x = r.x + r.w + GAP + W <= R() - 10 ? r.x + r.w + GAP : r.x - GAP - W;
  }
  t.style.left = Math.max(L() + 10, Math.min(R() - 10 - W, x)) + 'px';
  t.style.top = Math.max(TOP, Math.min(BOTTOM - H, y)) + 'px';
}
// a sticker's size on the page: 1 when placed, the − / + buttons change it by a step, a pinch smoothly. One step more each
// way than before (0.4…3, feedback 2026-11-17: a big flower pot next to the biggest tree)
const S_MIN = .2, S_MAX = 3.2, S_STEP = .2;
function hideTools() { $('tools').classList.remove('on'); document.querySelectorAll('.placed.sel').forEach(e => e.classList.remove('sel')); selected = null; }
// a tap anywhere else on the page: the toolbar closes, a sticker being tried on goes back
$('scene').addEventListener('pointerdown', () => { hideTools(); cancelTrial(); });
$('tools').querySelectorAll('button').forEach(b => b.onclick = ev => {
  ev.stopPropagation(); if (!selected) return;
  const it = selected._it, zs = sceneData().map(i => i.z); sfx.pop();
  switch (b.dataset.t) {
    case 'up': it.s = Math.min(S_MAX, +(it.s + S_STEP).toFixed(2)); break;
    case 'down': it.s = Math.max(S_MIN, +(it.s - S_STEP).toFixed(2)); break;
    case 'rot': it.r = (it.r + 30) % 360; break;
    case 'flip': it.f = !it.f; break;
    // nothing to go past that way: the sticker gives a small shake, no "wrong" sound
    case 'fwd': case 'bwd':
      if (!layer(selected, b.dataset.t === 'fwd' ? 1 : -1)) selected.animate([{ translate: '0 0' }, { translate: '-6px 0' }, { translate: '6px 0' }, { translate: '0 0' }], { duration: 260 });
      break;
  }
  save(); applyT(selected); select(selected);
});
// "Stick" on the home screen opens the album the child opened last; the first time, the first one (Farm)
$('stickBtn').onclick = () => { sfx.pop(); U.sceneId = SCENES.some(s => s.id === S.lastScene) ? S.lastScene : SCENES[0].id; go('album'); };
onEnter('album', renderAlbum);
onLeave(() => { hideTools(); cancelTrial(true); });
