// The frame and the stage. The frame is the 1280×800 picture every screen is drawn in; it is scaled to fit the window
// and centred. The stage is the whole window around it: the screen's background runs out to the window's edges and
// the controls at the edges (Back, coins, sound) sit at the window's edges, so there are no bars at the sides.
// All geometry is in frame pixels: pt() and rectIn() are relative to the frame.
export const $ = id => document.getElementById(id);
export const stage = $('stage'), frame = $('frame');
export let scale = 1;
// how far the window reaches beyond the frame on each side, in frame px (the same as --bx / --by below)
export const bleed = { x: 0, y: 0 };

const px = v => parseFloat(v) || 0;
// The window's safe area (a notch, a camera hole, the home indicator) in CSS px: env() where the browser knows it
// (iOS, newer Android WebViews), else the values Capacitor injects on Android (--safe-area-inset-*).
function safeArea() {
  const cs = getComputedStyle(document.documentElement);
  const g = side => Math.max(px(cs.getPropertyValue('--env-' + side)), px(cs.getPropertyValue('--safe-area-inset-' + side)));
  return { left: g('left'), right: g('right'), top: g('top'), bottom: g('bottom') };
}

// The on-screen keyboard (2026-11-28). On Android the app's window gets lower by the keyboard's height; a browser
// may only make the visible part lower. Either way the game is not scaled down for it: the screen keeps the size it
// had, the keyboard covers its bottom, and --kb says how much (the parent zone and the first run fit above it).
// The size is held when a text field is focused on a touch screen and the window got lower but not narrower, in
// whatever steps (Android first brings back its navigation bar, then the keyboard); it is held while that lasts, so
// a field drawn anew (the sign-in redraws itself) does not end it. What is taken is the keyboard from KB_MIN on.
const wrap = $('wrap'), full = { w: 0, h: 0 };   // the window as it was without the keyboard
const KB_MIN = 80;
let held = false, shown = 0, revealT = 0;   // shown: the keyboard's height the field was last looked for at
const touch = matchMedia('(any-pointer: coarse)');
// a field something is typed into
export const isField = a => !!a && !a.readOnly && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && !/^(range|checkbox|radio|file|button|submit)$/.test(a.type)));
const typing = () => isField(document.activeElement);
// the height that can be seen: a pinch zoom is not the keyboard, and 0 is not a height (a new Android WebView takes
// the keyboard off twice for a moment, from the window and from the visible part)
const seen = () => { const v = window.visualViewport; return v && Math.abs(v.scale - 1) < .01 && v.height > 0 ? Math.min(innerHeight, v.height) : innerHeight; };
// the CSS px taken from the window's bottom; full is the window as if they were there
function taken() {
  const h = seen();
  // turned with the keyboard up (a step with a field opens and the field is ready at once): the sides change places
  if (innerWidth !== full.w && typing() && touch.matches && Math.abs(innerWidth - full.h) < 60 && h < full.w - KB_MIN) { [full.w, full.h] = [innerWidth, full.w]; held = true; }
  held = innerWidth === full.w && h < full.h - 1 && (held || (typing() && touch.matches));
  if (!held) { full.w = innerWidth; full.h = innerHeight; }
  return held ? full.h - h : 0;
}

// The grown-up's screens (the parent zone, the first run) carry text, fields and buttons sized for a tablet. In a
// small window (a phone: the frame is about half size there) they are drawn larger, so their text is never less
// than READ of its frame size in CSS px: 24–26 px is 17–19 px on the screen, a note of 20 px is 14 px.
const READ = .72;

// Stage variables, in frame px, for the style sheets:
//   --bx, --by   how far the window reaches beyond the frame on each side (the "bleed"); one of them is 0
//   --sl, --sr, --st, --sb   the safe-area insets, for what sits on the stage itself
//   --el, --er   the window's safe left / right edge relative to the frame's edge (0 or negative), for what sits
//                inside a screen but is pinned to the window's edge
//   --kb         how much of the window's bottom the on-screen keyboard covers (0 without it)
//   --pz, --pw   the grown-up's panel: how much larger it is drawn (1, or more in a small window; no unit) and its
//                width in its own px; on the stage the classes small (--pz above 1), wide (room for two fields in a
//                row), tall (the window is higher than wide) and kb (the keyboard is up)
export function fit() {
  const kb = taken(), h = full.h;
  scale = Math.min(innerWidth / 1280, h / 800);
  const W = innerWidth / scale, H = h / scale, bx = (W - 1280) / 2, by = (H - 800) / 2, s = safeArea();
  // with the keyboard up the stage keeps the window's full height and runs on under the keyboard
  wrap.style.height = held ? h + 'px' : '';
  stage.style.width = W + 'px'; stage.style.height = H + 'px'; stage.style.transform = `scale(${scale})`;
  bleed.x = bx; bleed.y = by;
  const v = { bx, by, sl: s.left / scale, sr: s.right / scale, st: s.top / scale, sb: s.bottom / scale, kb: kb / scale };
  v.el = Math.min(0, v.sl - bx); v.er = Math.min(0, v.sr - bx);
  const pz = Math.max(1, READ / scale);
  // the panel is centred on the frame and keeps 28 px off the window's (safe) sides; 960 px as on a tablet, wider
  // in a small window, where the text is larger
  const pw = pz > 1 ? Math.min(1100, (1280 + 2 * Math.min(-v.el, -v.er) - 56) / pz) : 960;
  for (const k in v) stage.style.setProperty('--' + k, v[k].toFixed(2) + 'px');
  stage.style.setProperty('--pz', pz.toFixed(3)); stage.style.setProperty('--pw', pw.toFixed(1) + 'px');
  stage.classList.toggle('small', pz > 1); stage.classList.toggle('wide', pw >= 800); stage.classList.toggle('tall', H > W);
  const on = kb >= KB_MIN;
  stage.classList.toggle('kb', on);
  // a browser that only pans the visible part over the page to show the field: the page stays put, the panel moves
  if (on && (scrollX || scrollY)) scrollTo(0, 0);
  // the window may reach its height with the keyboard in several steps: the field is looked for after each of them
  if (on && kb !== shown) revealSoon();
  shown = on ? kb : 0;
}
addEventListener('resize', fit);
if (window.visualViewport) visualViewport.addEventListener('resize', fit);
fit();
// the safe-area values may arrive after the page is up (Capacitor on Android sets them on <html>)
new MutationObserver(fit).observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
// the keyboard goes away a moment after the field loses focus; if the window does not say so, look again then
addEventListener('focusout', () => setTimeout(() => { if (held && !typing()) { held = false; fit(); } }, 700));
// the next field with the keyboard already up
addEventListener('focusin', () => { if (held) revealSoon(); });

// The field being typed in stays in sight above the keyboard: its scrolling panel scrolls so that the block of the
// form it belongs to (the sign-in, a child's row) starts at the panel's top, with as much below the field (the
// buttons, the error) as there is room for; if the field would not be seen then, the field itself is in the middle.
// Once at the next frame and once more when the browser has done its own scrolling to the field.
function revealSoon() { requestAnimationFrame(reveal); clearTimeout(revealT); revealT = setTimeout(reveal, 200); }
function reveal() {
  const a = document.activeElement;
  if (!stage.classList.contains('kb') || !typing()) return;
  let box = a.parentElement; while (box && !/(auto|scroll)/.test(getComputedStyle(box).overflowY)) box = box.parentElement;
  if (!box) return;
  const block = a.closest('.signin, .pkid, .accbtns, .ptime, .ppromo .pkrow, .kidrow, .frrow') || a;
  const p = box.getBoundingClientRect(), b = block.getBoundingClientRect(), f = a.getBoundingClientRect();
  const k = box.offsetHeight ? p.height / box.offsetHeight : 1;   // the panel may be drawn larger (--pz)
  const top = f.bottom - b.top <= p.height - 16 ? b.top - p.top - 8 : f.top - p.top - (p.height - f.height) / 2;
  box.scrollTop += top / k;
}

export function pt(ev) { const r = frame.getBoundingClientRect(); return { x: (ev.clientX - r.left) / scale, y: (ev.clientY - r.top) / scale }; }
export function rectIn(el) { const r = el.getBoundingClientRect(), s = frame.getBoundingClientRect();
  return { x:(r.left-s.left)/scale, y:(r.top-s.top)/scale, w:r.width/scale, h:r.height/scale }; }
export const capture = (el, ev) => { try { el.setPointerCapture(ev.pointerId); } catch (e) {} };
