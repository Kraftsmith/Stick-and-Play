// The lesson path: one line of stops per level, a stop for every task of every lesson (the owner, 2026-12-08:
// «каждое задание - один кружок, остановка»), scrolled sideways, centred on the task the child plays next.
import { $, scale, rectIn } from './stage.js';
import { U } from './session.js';
import { S, save, nextIdx, stepOf, levelOpen } from './state.js';
import { TRACKS, LEVELS, LETTERS, CHUNKS, iconOf, picOf } from './data.js';
import { I } from './icons.js';
import { sfx } from './audio.js';
import { go, onEnter } from './nav.js';
import { startLesson, planOf } from './lessons.js';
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
// What a stop shows: the picture of its word, its letter or letter team, its shape, or the game it is.
// «Перетащи к тени» shows the picture as a shadow; «Знакомство» of words the first word's picture with a sparkle. Two stops in a
// row on one word must not look the same (the owner, 2026-12-08, of «Пропущенные буквы» king then «Пазл» king: «сечас
// это выглядит как 2 одинаковых задания»): «Первая буква» its letter on its word's picture
// «Пазл»: one icon for every puzzle, whatever its picture — coloured pieces, three in place and the last one not yet
// (the owner chose it of two, 2026-12-09, of «Каких букв не хватает?» shell and «Пазл» shell side by side: «давай изменим
// иконки тут, они сейчас одинаковые»; before, the word's picture with a puzzle piece on its corner). A piece is a square
// with knobs; each is drawn twice, outline then fill, so that the knobs join the square
const pc = (cls, x, y, knobs = []) => ['o', 'f'].map(k => `<g class="${k} ${cls}"><rect x="${x}" y="${y}" width="31" height="31" rx="4"/>`
  + knobs.map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="6.5"/>`).join('') + '</g>').join('');
const PUZZLE = '<svg class="pz" viewBox="0 0 100 100" aria-hidden="true">' + pc('y', 51, 18, [[66.5, 52]]) + pc('b', 18, 51)
  + '<rect class="gap" x="51" y="51" width="31" height="31" rx="4"/>' + pc('v', 18, 18, [[52, 33.5], [33.5, 52]])
  + '<g transform="rotate(16 74 74) translate(9 7)">' + pc('p', 51, 51, [[82, 66.5], [66.5, 82]]) + '</g></svg>';
const badge = (s, cls = '') => `<span class="bd ${cls}">${s}</span>`;
const RAIN = '<svg class="ic" viewBox="0 0 48 48" aria-hidden="true"><path d="M14 31a8 8 0 0 1 1-16 11 11 0 0 1 21 3 7 7 0 0 1-1 13z" fill="#8fb6dd"/><path d="M14 29a8 8 0 0 1 1-16 11 11 0 0 1 21 3 7 7 0 0 1-1 13z" fill="#dcefff"/><path d="M17 35l-2 6M25 35l-2 6M33 35l-2 6" stroke="#4f97dc" stroke-width="3.5" stroke-linecap="round"/></svg>';
const txt = (s, cls = '') => `<span class="tx${s.length > 2 ? ' sm' : ''} ${cls}">${s}</span>`;
// «Обведи»: one icon for every tracing task, whatever it traces — the stop shows the kind of task, not its letter (the
// owner, 2026-12-09: «неважно кака буква в задании, это просто тип упражнения. давай сделаем 1у иконку на все упражнения
// на обведение»): a wavy dotted line, its first half already drawn in orange, and a pencil at the end of the orange part
// («как будто это карандаш обводит линию»). Before: the letters half traced; before that hollow, and a thin I read as an empty box
const TRACE = '<svg class="trx" viewBox="0 0 100 100" aria-hidden="true">'
  + '<path class="d" d="M48 52C58 72 72 74 86 40"/><path class="o" d="M14 64C24 30 38 30 48 52"/>'
  + '<g transform="translate(48 52) rotate(-42) scale(1.25)"><path d="M0 0l11-4.6v9.2z" fill="#f3d2a2"/><path d="M0 0l4-1.7v3.4z" fill="#3a3a3a"/>'
  + '<rect x="11" y="-4.6" width="21" height="9.2" fill="#ffc83d"/><rect x="11" y="-4.6" width="21" height="3" fill="#ffdb73"/>'
  + '<rect x="11" y="1.8" width="21" height="2.8" fill="#e8a91f"/><rect x="32" y="-4.8" width="4" height="9.6" fill="#b9bcc2"/>'
  + '<rect x="36" y="-4.6" width="5.5" height="9.2" rx="2" fill="#f39aab"/></g></svg>';
// «Знакомство» with a letter or a letter team: the letter on a new white card in an orange frame, with sparkles (the owner
// chose it of two, 2026-12-09, after S with a sparkle and S with a speaker side by side: «сейчас давай сделаем разные
// иконки для этих заданий»)
const newCard = s => `<svg class="nc" viewBox="0 0 100 100" aria-hidden="true"><rect class="cdr" x="22" y="18" width="56" height="64" rx="11"/>`
  + `<text x="50" y="52" font-size="${s.length > 1 ? 34 : 48}">${s}</text>`
  + '<path class="sp" d="M80 10l3.4 7.6 7.6 3.4-7.6 3.4L80 32l-3.4-7.6-7.6-3.4 7.6-3.4z"/><path class="sp" d="M17 66l2.4 5.2 5.2 2.4-5.2 2.4L17 81.2l-2.4-5.2-5.2-2.4 5.2-2.4z"/></svg>';
// «Найди букву» / «Найди сочетание»: one icon for both, whatever is found — three cards with a question mark, the middle
// one framed in orange, and a speaker under them: listen and choose (the owner chose it of two, 2026-12-09)
const FIND = '<svg class="fd" viewBox="0 0 100 100" aria-hidden="true"><rect class="c" x="10" y="28" width="23" height="30" rx="6"/>'
  + '<rect class="c on" x="38" y="23" width="25" height="35" rx="6"/><rect class="c" x="67" y="28" width="23" height="30" rx="6"/>'
  + '<text class="q" x="21.5" y="43.5" font-size="18">?</text><text class="q on" x="50.5" y="41" font-size="21">?</text><text class="q" x="78.5" y="43.5" font-size="18">?</text>'
  + '<path class="spk" d="M38 70h6l8-7v20l-8-7h-6z"/><path class="wv" d="M57 67a8 8 0 0 1 0 12M62 63a14 14 0 0 1 0 20"/></svg>';
// «Волшебные шляпы» (Specs/features/hats.md): a magician's top hat with a question mark over it
const HATS = '<svg class="ic" viewBox="0 0 48 48" aria-hidden="true"><ellipse cx="24" cy="42" rx="20" ry="4" fill="#2c2440"/>'
  + '<path d="M10 41V20q0-3 3-3h22q3 0 3 3v21z" fill="#3b2f5c"/><path d="M10 41V20q0-3 3-3h8v24z" fill="#4d3f73"/>'
  + '<rect x="10" y="32" width="28" height="5" fill="#e0567f"/><ellipse cx="24" cy="41" rx="20" ry="3.5" fill="#4d3f73"/>'
  + '<text x="24" y="14" text-anchor="middle" font-family="Nunito,Arial,sans-serif" font-weight="900" font-size="15" fill="#f28743">?</text></svg>';
const GAMES = { pairs: I.pairs, lines: I.lines, race: I.race, rain: RAIN, odd: I.think, hats: HATS };
function stopIcon(tk) {
  if (GAMES[tk.t]) return GAMES[tk.t];
  if (tk.t === 'intro') return tk.words ? picOf(tk.words[0]) + badge(I.sparkle) : newCard(tk.li != null ? LETTERS[tk.li][0] : CHUNKS[tk.ci][0]);
  if (tk.t === 'pair') return `<span class="shd">${picOf(tk.w)}</span>`;
  if (tk.t === 'trace') return TRACE;
  if (tk.t === 'first' && tk.w) return picOf(tk.w, tk.e) + badge(LETTERS[tk.li][0], 'lt');
  if (tk.t === 'find' || tk.t === 'chunk') return FIND;
  if (tk.t === 'first') return txt(LETTERS[tk.li][0]);
  if (tk.t === 'puzzle') return PUZZLE;
  return picOf(tk.w, tk.e);   // pick, missing
}
function renderPath() {
  const T = TRACKS[U.pathTr], cur = nextIdx(U.pathTr), step = stepOf(U.pathTr), plans = T.lessons.map((_, l) => planOf(U.pathTr, l));
  // the level on screen shows its name, the others only their number, so that many levels fit between the corner buttons
  $('ptitle').innerHTML = LEVELS.map(([tr, name], n) => { const on = tr === U.pathTr, open = levelOpen(tr);
    return `<button class="lvtab ${on ? 'on' : 'num'} ${open ? '' : 'locked'}" data-tr="${tr}" aria-label="${name}">${on ? name : n + 1}${open ? '' : `<span class="lk">${I.lock}</span>`}</button>`; }).join('');
  $('ptitle').querySelectorAll('.lvtab').forEach(b => b.onclick = () => {
    if (!levelOpen(b.dataset.tr)) { sfx.no(); return; }
    if (b.dataset.tr !== U.pathTr) showLevel(b.dataset.tr);
  });
  fitTabs();
  // a single line of stops joined by connectors, short inside a group, longer between groups; a small theme tag sits
  // above the first stop of each theme. The group's number (L.N) is not shown: the owner, 2026-12-09, of 65.1 and 66.1 under
  // the stops: «зачем эти номера? это для отладки? этого не должно быть в релизной версии» (shown since 0.8.8). A lesson without
  // groups is one group. The last stop of a theme is its finish: bigger, in a chequered ring, with a cup that lights up
  // when its lesson is done, and a dotted gap leads from it to the next theme (feedback 2026-11-17)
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
  let html = '';
  plans.forEach(({ tasks }, l) => {
    const st = S.prog[U.pathTr][l], last = tasks.length - 1, is = firstOf[l], fin = finish.has(l);
    // the stop the path waits for, past the free plan, waits for a grown-up: a lock, not the orange circle (subscription.md 3)
    const pay = !st && l === cur && lessonLocked(U.pathTr, l);
    tasks.forEach((tk, k) => {
      const done = st || (l === cur && k < step.i), here = !st && l === cur && k === step.i;
      const cls = done ? 'done' : here ? (pay ? 'pay' : 'cur') : 'locked', end = fin && k === last;
      const G = k === 0 || tk.g !== tasks[k - 1].g;   // the first stop of a group
      if (l || k) html += `<div class="conn ${!k && finish.has(l - 1) ? 'gap' : G ? '' : 'in'} ${done ? 'done' : ''}"></div>`;
      html += `<div class="lwrap ${end ? 'fin ' + cls : ''}">${is && !k ? `<div class="ttag">${is.set ? iconOf(is.set) : is.icon}<small>${is.label}</small></div>` : ''}
        ${end ? `<div class="cup">${I.trophy}</div>` : ''}
        <button class="ln ${cls} ${end ? 'fin' : ''}${tk.t === 'pair' ? ' shadow' : ''}" data-l="${l}" data-k="${k}">${stopIcon(tk).replace('<img ', '<img loading="lazy" ')}${here && pay ? `<span class="mk">${I.lock}</span>` : ''}</button></div>`;
    });
  });
  $('islands').innerHTML = '<div class="pline">' + html + nextBtn + '</div>';
  // centre the stop the child plays next (on a finished level, the next-level button: the scroll stops with it at the
  // right edge; on a finished level with no next one, its last stop)
  const box = $('islands'), endL = T.lessons.length - 1;
  const target = box.querySelector(toNext ? '#nextlv' : cur <= endL ? `.ln[data-l="${cur}"][data-k="${step.i}"]` : `.ln[data-l="${endL}"][data-k="${plans[endL].tasks.length - 1}"]`);
  box.scrollLeft = target.parentElement.offsetLeft - box.clientWidth / 2 + target.offsetWidth / 2;
  if (toNext) $('nextlv').onclick = () => { if (!box._dragged) showLevel(nxTr, true); };
  box.querySelectorAll('.ln[data-l]').forEach(b => b.onclick = () => {
    if (box._dragged) return;
    if (b.classList.contains('locked')) { sfx.no(); return; }
    // no price and no "buy" on the child's side: the lock calls the grown-up and leads to the parent lock
    if (b.classList.contains('pay')) { sfx.pop(); openParent('premium'); return; }
    // a done stop goes on from the stop the path waits for: a child taps any circle just to play. Once the level is
    // finished, the stop tapped is played again, on to the end of its group; so it is too while the next one is locked
    sfx.pop();
    if (cur <= endL && !lessonLocked(U.pathTr, cur)) startLesson(U.pathTr, cur, step.i);
    else startLesson(U.pathTr, +b.dataset.l, +b.dataset.k);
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
