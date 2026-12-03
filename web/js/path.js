// The lesson path: one line of lessons per level, scrolled sideways, centred on the current lesson.
import { $, scale, rectIn } from './stage.js';
import { U } from './session.js';
import { S, save, nextIdx, levelOpen, starsOf } from './state.js';
import { TRACKS, LEVELS, THEMES, iconOf, picOf } from './data.js';
import { I } from './icons.js';
import { starsHtml } from './ui.js';
import { sfx } from './audio.js';
import { go, onEnter } from './nav.js';
import { startLesson } from './lessons.js';
import { Premium, lessonLocked } from './premium.js';
import { openParent } from './parent.js';

// "Play" on the home screen opens the path, on the level the child played last
// It hops when the child has not finished a lesson or a game today (SPEC 4, task 8.3): on a new day, and on the very
// first start, it calls the child to the lessons; after one circle it rests, and Play and Stick are an equal choice.
// The calendar day of the device, not UTC: "today" is the child's day.
export const playNudge = () => { const t = S.stats.lastLessonAt; return !t || new Date(t).toDateString() !== new Date().toDateString(); };
onEnter('home', () => $('playBtn').classList.toggle('nudge', playNudge()));
$('playBtn').onclick = () => { sfx.pop(); U.pathTr = S.lastTrack && TRACKS[S.lastTrack] && levelOpen(S.lastTrack) ? S.lastTrack : 'main'; go('path'); };
/* ================= lesson path ================= */
// another level on the path: its tab, or the next-level button at the end of a finished level, which slides it in
function showLevel(tr, slide) {
  U.pathTr = tr; S.lastTrack = tr; save(); sfx.pop(); renderPath();
  if (slide) $('islands').querySelector('.pline').classList.add('slidein');
}
function renderPath() {
  const T = TRACKS[U.pathTr], cur = nextIdx(U.pathTr);
  // the level on screen shows its name, the others only their number, so that many levels fit between the corner buttons
  $('ptitle').innerHTML = LEVELS.map(([tr, name], n) => { const on = tr === U.pathTr, open = levelOpen(tr);
    return `<button class="lvtab ${on ? 'on' : 'num'} ${open ? '' : 'locked'}" data-tr="${tr}" aria-label="${name}">${on ? name : n + 1}${open ? '' : `<span class="lk">${I.lock}</span>`}</button>`; }).join('');
  $('ptitle').querySelectorAll('.lvtab').forEach(b => b.onclick = () => {
    if (!levelOpen(b.dataset.tr)) { sfx.no(); return; }
    if (b.dataset.tr !== U.pathTr) showLevel(b.dataset.tr);
  });
  fitTabs();
  // a single line of circles joined by connectors; a small theme tag sits above the first lesson of each theme.
  // The last circle of a theme is its finish: bigger, in a chequered ring, with a cup that lights up when it is done,
  // and a dotted gap leads from it to the next theme (feedback 2026-11-17: the end of a theme did not stand out)
  const firstOf = {}; T.islands.forEach(is => firstOf[is.idx[0]] = is);
  const finish = new Set(T.islands.map(is => is.idx[is.idx.length - 1]));
  // a finished level ends in a button to the next one (features/next-level.md, 2026-12-03: "when a level ends, a button
  // should appear to start a new level"): the next level's number in a hopping orange circle, its first theme's picture
  // and name on a tag above. Not past the last level with lessons: the placeholders have none
  const lv = LEVELS.findIndex(l => l[0] === U.pathTr), nx = LEVELS[lv + 1], nxTr = nx && nx[0];
  const toNext = cur >= T.lessons.length && nx && levelOpen(nxTr) ? TRACKS[nxTr].islands[0] : null;
  const nextBtn = toNext ? `<div class="conn gap done"></div><div class="lwrap nextlv">
      <div class="ttag">${toNext.set ? iconOf(toNext.set) : toNext.icon}<small>${nx[1]}</small></div>
      <button class="ln nextlv" id="nextlv" aria-label="${nx[1]}"><b>${lv + 2}</b></button></div>` : '';
  $('islands').innerHTML = '<div class="pline">' + T.lessons.map((ls, i) => {
    // the next lesson past the free twenty waits for a grown-up: a lock, not the orange circle (subscription.md 3)
    const st = S.prog[U.pathTr][i], pay = !st && i === cur && lessonLocked(U.pathTr, i);
    const cls = st ? 'done' : pay ? 'pay' : i === cur ? 'cur' : 'locked';
    const is = firstOf[i], fin = finish.has(i);
    return (i ? `<div class="conn ${finish.has(i - 1) ? 'gap' : ''} ${st ? 'done' : ''}"></div>` : '') +
      `<div class="lwrap ${fin ? 'fin ' + cls : ''}">${is ? `<div class="ttag">${is.set ? iconOf(is.set) : is.icon}<small>${is.label}</small></div>` : ''}
        ${fin ? `<div class="cup">${I.trophy}</div>` : ''}
        <button class="ln ${cls} ${fin ? 'fin' : ''}" data-i="${i}">${ls.kind === 'words' ? picOf(THEMES[ls.theme][ls.part ? 4 : 0][0], ls.icon) : ls.icon}${st ? starsHtml(starsOf(st), 'lnstars') : pay ? `<span class="mk">${I.lock}</span>` : ''}</button></div>`;
  }).join('') + nextBtn + '</div>';
  // centre the U.current lesson (on a finished level, the next-level button: the scroll stops with it at the right edge)
  const box = $('islands'), target = box.querySelector(toNext ? '#nextlv' : `.ln[data-i="${Math.min(cur, T.lessons.length - 1)}"]`);
  box.scrollLeft = target.parentElement.offsetLeft - box.clientWidth / 2 + target.offsetWidth / 2;
  if (toNext) $('nextlv').onclick = () => { if (!box._dragged) showLevel(nxTr, true); };
  box.querySelectorAll('.ln[data-i]').forEach(b => b.onclick = () => {
    if (box._dragged) return;
    const i = +b.dataset.i;
    if (b.classList.contains('locked')) { sfx.no(); return; }
    // no price and no "buy" on the child's side: the lock calls the grown-up and leads to the parent lock
    if (b.classList.contains('pay')) { sfx.pop(); openParent('premium'); return; }
    // a done lesson starts the new one: a child taps any circle just to play. Once the level is finished, it replays.
    // ...unless the new one is locked: then the finished lesson itself is played again
    sfx.pop(); startLesson(U.pathTr, cur < T.lessons.length && !lessonLocked(U.pathTr, cur) ? cur : i);
  });
}

// The level tabs sit between Back and the coin counter, centred in the room left there, and get smaller when it is
// short (2026-11-28: on a 16:10 tablet the tab "10" hid under the coins; the counter grows with the number, and the
// corner buttons follow the window's edges while the tabs are in the frame).
const TAB_GAP = 20, LOCK_OUT = 10;   // the room kept on each side; how far the lock badge of the last tab sticks out
function fitTabs() {
  const row = $('ptitle'), tabs = row.children;
  if (!tabs.length) return;
  row.style.left = row.style.right = row.style.scale = '';
  const b = rectIn($('back')), c = rectIn($('coins'));
  const lo = b.w ? b.x + b.w + TAB_GAP : TAB_GAP, hi = c.w ? c.x - TAB_GAP : 1280 - TAB_GAP;
  row.style.left = lo + 'px'; row.style.right = (1280 - hi) + 'px';
  const first = rectIn(tabs[0]), last = rectIn(tabs[tabs.length - 1]);
  const need = last.x + last.w + LOCK_OUT - first.x, room = hi - lo;
  if (need > room) row.style.scale = (room / need).toFixed(3);
}
addEventListener('resize', () => { if (U.current === 'path') fitTabs(); });

// swipe the path sideways with a finger or mouse
(() => {
  const box = $('islands'); let st = null;
  box.addEventListener('pointerdown', ev => { st = { x: ev.clientX, l: box.scrollLeft }; box._dragged = false; });
  box.addEventListener('pointermove', ev => {
    if (!st) return; const dx = (ev.clientX - st.x) / scale;
    if (Math.abs(dx) > 10) box._dragged = true;
    box.scrollLeft = st.l - dx;
  });
  const end = () => { st = null; setTimeout(() => box._dragged = false, 0); };
  box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end); box.addEventListener('pointerleave', end);
})();
onEnter('path', renderPath);
// premium came or went while the path is open: the lock appears or leaves without a sound
Premium.onChange(() => { if (U.current === 'path') renderPath(); });
