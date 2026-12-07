// Things every screen uses: the coin counter and flying coins, confetti, the overlay card, the greeting.
import { $, frame, rectIn } from './stage.js';
import { S, save, uniqueOwned, avatarPic } from './state.js';
import { STICKER_N } from './data.js';
import { ART, BG } from './gen/art.js';
import { I } from './icons.js';
import { sfx } from './audio.js';

// preload the artwork so the album and the puzzle canvas never wait for it
export const IMGS = {};
Object.entries(ART).forEach(([s, ws]) => ws.forEach(w => { const p = `img/stickers/${s}/${w}.png`, i = new Image(); i.src = p; IMGS[p] = i; }));

export function renderCoins(bump) {
  $('coinN').textContent = S.coins;
  if (bump) { const c = $('coins'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
}
export function addCoins(n, from) {
  S.coins += n; save();
  const target = rectIn($('coins'));
  const count = Math.min(n, 8);
  for (let i = 0; i < count; i++) {
    const c = document.createElement('div');
    c.className = 'flycoin'; c.innerHTML = I.coin;
    c.style.left = (from.x + (Math.random() * 80 - 40)) + 'px';
    c.style.top = (from.y + (Math.random() * 80 - 40)) + 'px';
    frame.appendChild(c);
    setTimeout(() => { c.style.left = (target.x + 10) + 'px'; c.style.top = (target.y + 6) + 'px'; }, 30 + i * 70);
    setTimeout(() => { c.remove(); sfx.coin(); renderCoins(true); }, 760 + i * 70);
  }
}
export function confetti() {
  const colors = ['#ff8fb3', '#ffd34d', '#6cc4ff', '#7fd08a', '#c9a6ff'];
  for (let i = 0; i < 26; i++) {
    const c = document.createElement('div'); c.className = 'confetti' + (i % 2 ? ' round' : '');
    c.style.background = colors[i % colors.length];
    c.style.left = Math.random() * 1240 + 'px'; c.style.top = (-60 - Math.random() * 120) + 'px';
    c.style.animationDelay = Math.random() * .4 + 's';
    frame.appendChild(c); setTimeout(() => c.remove(), 2000);
  }
}
// three stars (SPEC 3.1): the earned ones lit, the rest dim
export const starsHtml = n =>
  `<span class="stars" aria-label="${n} of 3 stars">${[0, 1, 2].map(i => `<span class="s ${i < n ? 'on' : 'off'}" style="--n:${i}">${I.star}</span>`).join('')}</span>`;
// a task's stars, right after the right answer (the owner, 2026-12-07: stars only for a task, a lesson has none): on the
// top edge of the answered card (`at`, stage pixels: where their bottom goes; a puzzle or a game, which ends with three,
// rules.js starsFor: the middle of the screen), lit one by one with a pop each, the dim ones are what an answer with fewer
// mistakes gives; gone before the next task. The timing is the css one (.taskstars)
const STAR_POP0 = 150, STAR_STEP = 220, STARS_MS = 1700;
export function taskStars(n, at = { x: 640, y: 340 }) {
  const el = document.createElement('div'); el.className = 'taskstars'; el.innerHTML = starsHtml(n);
  el.style.left = at.x + 'px'; el.style.top = at.y + 'px';
  frame.appendChild(el);
  for (let k = 0; k < n; k++) setTimeout(() => { if (el.isConnected) sfx.pop(); }, STAR_POP0 + k * STAR_STEP);
  setTimeout(() => el.remove(), STARS_MS);
}
// a firework burst at (x, y) of `parent` (stage pixels): the race's first place, a finished level
const FW_COLORS = ['#ffd34d', '#ff8a3d', '#f0694c', '#5b9be0', '#7fd08a', '#d77fb6'];
const pick = a => a[Math.floor(Math.random() * a.length)];
export function firework(x, y, parent) {
  const fw = document.createElement('div'); fw.className = 'fw';
  fw.style.left = x + 'px'; fw.style.top = y + 'px';
  const c = pick(FW_COLORS);
  fw.innerHTML = '<b></b>' + Array.from({ length: 22 }, (_, i) =>
    `<i style="--a:${i * 360 / 22}deg;--c:${i % 2 ? c : pick(FW_COLORS)};--r:${120 + Math.random() * 90}px"></i>`).join('');
  parent.appendChild(fw); sfx.burst();
  setTimeout(() => fw.remove(), 1500);
}
export function overlay(html) { $('card').innerHTML = html; $('overlay').classList.add('on'); }
export function closeOverlay() { $('overlay').classList.remove('on'); }

// the sticker count on the home screen
export function renderCollN() { $('collN').textContent = uniqueOwned() + '/' + STICKER_N; }
// the greeting on the home screen; the voice never says the name
export function renderHello() { $('hello').textContent = S.kidName ? 'Hi, ' + S.kidName + '!' : ''; }
// the child's picture in the corner of the home screen: it opens "Who's playing?" (account.md 3.2)
export function renderMe() { $('mePic').innerHTML = avatarPic(S.avatar); $('me').setAttribute('aria-label', S.kidName || 'Who’s playing?'); }
// the home screen and the two screens before it share one landscape; with artwork it is a picture
if (BG.includes('homescreen')) ['home', 'who', 'firstrun'].forEach(id => $(id).classList.add('art'));
