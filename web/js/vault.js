// A second copy of everything the app keeps on the device, outside localStorage (Specs/features/startup.md 5.2).
//
// Why: localStorage holds the last writes in memory for a few seconds before they reach the disk, and an app that is
// closed or killed in that time loses them. Measured on Android on 2026-11-28: a write made right before the app was
// killed was gone 3 times of 3, the same write to IndexedDB was kept 3 times of 3. On phones the system may also clear
// a WebView's storage; Capacitor itself says not to keep data that matters only there. The owner: "the progress must
// stay on the phone even without an account".
//
// The copy is one record: every sticker-* key of localStorage (but the old backups and broken saves, kept there for
// 30 days), a number that grows with every copy (seq) and its time.
//   in the native apps  Capacitor Preferences (Android SharedPreferences, iOS UserDefaults), key "sticker-vault"
//   in a browser        IndexedDB "stick-and-play", store "vault", key "copy"; also in a native app without the plugin
// localStorage keeps the number of the copy it matches under "sticker-seq".
//
// A slow answer. The first native call of a cold start can take seconds (up to 23 s on an emulator). Then the app starts
// with what localStorage has, "sticker-base" remembers that state, and no copy is written until the old one has been
// read. Whenever the answer comes, in this run or in a later one, a newer copy is joined with what was played meanwhile
// (vaultjoin.js) and never simply replaces it; it is taken in only at a safe moment, because the page starts again.
//
//   restore()   at the start, before any module reads the device (main.js): when the copy is newer than localStorage,
//               localStorage gets the copy's keys back
//   changed()   something was written: a copy is made soon (QUIET after the last change, MAX at most)
//   flush()     a copy now: when the app is hidden, paused or closed
//   seal()      the last copy before the caller reloads the page ("Reset everything", a backup file): it overrules a copy
//               that has not answered yet, and nothing is written after it
//   frozen()    true once the page is about to start again: the running game must not be written over what it will find
//   whenSafe(f) the app tells when a restart disturbs nobody
import { CAP, isNative } from './platform.js';
import { joinKeys, kidsOf } from './vaultjoin.js';
import { today } from './util.js';

const KEY = 'sticker-vault', SEQ = 'sticker-seq', BASE = 'sticker-base';
const QUIET = 300, MAX = 3000, WAIT = 3000;   // WAIT: how long the start waits for the copy
const CALM = 3, TICK = 500, LONGEST = 4000;   // a safe moment is CALM looks in a row, TICK ms apart; a reload waits LONGEST for its copy
// what goes into the copy: the app's own keys, without the spare copies that are only kept for a while
const kept = k => k.startsWith('sticker-') && k !== SEQ && k !== BASE && !k.startsWith('sticker-backup-') && !k.startsWith('sticker-broken-');

/* ---- where the copy lives ---- */
const prefs = isNative && CAP && CAP.nativePromise && (!CAP.isPluginAvailable || CAP.isPluginAvailable('Preferences')) ? {
  name: 'native Preferences',
  get: () => CAP.nativePromise('Preferences', 'get', { key: KEY }).then(r => (r && r.value ? JSON.parse(r.value) : null)),
  put: copy => CAP.nativePromise('Preferences', 'set', { key: KEY, value: JSON.stringify(copy) }),
} : null;
const idb = (() => {
  let db = null;
  const open = () => db || (db = new Promise((res, rej) => {
    const r = indexedDB.open('stick-and-play', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('vault');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('blocked'));
  }));
  const tx = (mode, fn) => open().then(d => new Promise((res, rej) => {
    const t = d.transaction('vault', mode), q = fn(t.objectStore('vault'));
    t.oncomplete = () => res(q && q.result); t.onerror = t.onabort = () => rej(t.error);
  }));
  return { name: 'IndexedDB', get: () => tx('readonly', s => s.get('copy')).then(v => v || null), put: copy => tx('readwrite', s => s.put(copy, 'copy')) };
})();
const store = prefs || (typeof indexedDB !== 'undefined' ? idb : null);

/* ---- what the Boot log shows (parent zone, Testing) ---- */
export const vaultLog = { where: store ? store.name : 'none', start: '', readMs: 0, seq: 0, copies: 0, error: '' };

/* ---- making the copy ---- */
// No copy is written before the old one has been read: a device whose localStorage lost everything and whose copy
// answered late would otherwise write its empty state over the good copy (seen on a cold emulator on 2026-11-28: the
// first native call took longer than 1.5 s). `held` is true until restore() has its answer.
let timer = null, first = 0, busy = Promise.resolve(), held = true;
const keysNow = () => {
  const keys = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (kept(k)) keys[k] = localStorage.getItem(k); }
  return keys;
};
function snapshot() {
  const seq = (+localStorage.getItem(SEQ) || 0) + 1;
  localStorage.setItem(SEQ, String(seq));
  return { seq, at: Date.now(), keys: keysNow() };
}
// the old copy has been read (or cannot be): copies may be written from now on
function release() {
  held = false;
  try { localStorage.removeItem(BASE); } catch (e) {}
  if (pendingChange) { pendingChange = false; changed(); }
}
let ice = false;
export const frozen = () => ice;
export function flush() {
  // before the old copy is read nothing is written: sticker-base keeps the changes safe until then
  if (held || ice) return busy;
  clearTimeout(timer); timer = null; first = 0;
  if (!store) return busy;
  let copy;
  try { copy = snapshot(); } catch (e) { vaultLog.error = String(e); return busy; }
  // one write at a time, in order: a slow write must not land after a newer one
  busy = busy.then(() => store.put(copy)).then(() => { vaultLog.seq = copy.seq; vaultLog.copies++; vaultLog.error = ''; },
    e => { vaultLog.error = (e && e.message) || String(e); });
  return busy;
}
// the last copy before a reload: resolves when it is written, after LONGEST at most (a native write goes on without the page)
let overruled = false;
export function seal() {
  overruled = true; pendingChange = false; release();
  const written = flush();
  ice = true; clearTimeout(timer); timer = null;
  return Promise.race([written, new Promise(res => setTimeout(res, LONGEST))]);
}
let pendingChange = false;
export function changed() {
  if (!store || ice) return;
  if (held) { pendingChange = true; return; }
  const now = Date.now();
  if (!first) first = now;
  clearTimeout(timer);
  timer = setTimeout(flush, Math.max(0, Math.min(QUIET, first + MAX - now)));
}
// the app goes to the background, is paused (Capacitor fires "pause" on the document) or closed
document.addEventListener('visibilitychange', () => { if (document.hidden && timer) flush(); });
document.addEventListener('pause', () => { if (timer) flush(); });
addEventListener('pagehide', () => { if (timer) flush(); });

/* ---- at the start ---- */
const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } };
// true: localStorage lacks something the copy has. A copy without a child is a damaged one: it never replaces a device
// that has children (the empty copy of "Reset everything" meets an equally empty localStorage).
function isNewer(copy) {
  return !!copy && !!copy.keys && copy.seq > (+localStorage.getItem(SEQ) || 0) && (kidsOf(copy.keys).length > 0 || !kidsOf(keysNow()).length);
}
// games that found no place in the join are put aside for 30 days, like the ones the cloud replaces (profiles.js backup)
function putAside(games) {
  if (!games.length) return;
  const key = 'sticker-backup-' + today(), rec = read(key) || { profiles: [] };
  games.forEach(g => rec.profiles.push({ id: g.id, at: Date.now(), state: g.state, local: g.local }));
  try { localStorage.setItem(key, JSON.stringify(rec)); } catch (e) { vaultLog.error = String(e); }
}
// The copy against localStorage. true: localStorage had lost what the copy has and got it back.
function compare(copy, when) {
  const mine = +localStorage.getItem(SEQ) || 0, base = read(BASE);
  if (!isNewer(copy)) {
    vaultLog.seq = copy ? copy.seq : 0;
    vaultLog.start = when + (!copy ? 'no copy yet: one is made now' : copy.seq === mine ? `localStorage matches copy ${mine}`
      : copy.seq < mine ? `localStorage is newer (${mine}) than the copy (${copy.seq})` : `copy ${copy.seq} has no child in it: localStorage (${mine}) stays`);
    // played while an earlier start had no answer: the copy does not have it, although the numbers are the same
    if (!copy || copy.seq !== mine || base) pendingChange = true;
    return false;
  }
  // with a base something was done since localStorage lost its writes: both are joined. Without one localStorage is
  // only older: its keys give way to the copy's, keys the copy does not have were removed later.
  const now = keysNow(), joined = base ? joinKeys(base, now, copy.keys) : { keys: copy.keys, aside: [] };
  putAside(joined.aside);
  Object.keys(now).filter(k => !(k in joined.keys)).forEach(k => localStorage.removeItem(k));
  Object.entries(joined.keys).forEach(([k, v]) => localStorage.setItem(k, v));
  // the joined state is in no copy yet: one number ahead of the copy it came from, so that the next start copies it
  localStorage.setItem(SEQ, String(copy.seq + (base ? 1 : 0)));
  localStorage.removeItem(BASE);
  if (base) pendingChange = true;
  vaultLog.seq = copy.seq;
  vaultLog.start = when + (base ? 'joined' : 'restored') + ` copy ${copy.seq} of ${new Date(copy.at).toLocaleString()} (localStorage had ${mine || 'nothing'})`;
  return true;
}
// what the app says about disturbing the child with a restart; until it has said anything there is nobody to disturb
let safe = () => false;
export const whenSafe = fn => { safe = fn; };
const SEQ_LAST = 'sticker-vault-restart';
const LATE = {};
const failed = e => { vaultLog.start = 'the copy could not be read: ' + ((e && e.message) || e); release(); };
export async function restore() {
  if (!store) { vaultLog.start = 'no place for a copy on this device'; release(); return false; }
  const t0 = performance.now(), got = store.get();
  got.then(() => { vaultLog.readMs = Math.round(performance.now() - t0); }, () => {});
  let copy;
  try { copy = await Promise.race([got, new Promise(res => setTimeout(() => res(LATE), WAIT))]); }
  catch (e) { failed(e); return false; }
  if (copy !== LATE) { const back = compare(copy, restarted()); release(); return back; }
  // No answer yet: the app starts with what localStorage has. Written before the app runs, so that no change can be
  // older than the base; a base an earlier start left stays, the changes since then are not in any copy.
  if (!read(BASE)) try { localStorage.setItem(BASE, JSON.stringify(keysNow())); } catch (e) { vaultLog.error = String(e); }
  vaultLog.start = `no answer in ${WAIT} ms: started without the copy, it is checked when it answers`;
  got.then(c => {
    if (overruled) return;
    if (!isNewer(c)) { compare(c, 'late answer: '); release(); return; }
    vaultLog.start = `late answer: copy ${c.seq} is newer, it waits for a safe moment`;
    let calm = 0;
    const look = () => {
      if (overruled) return;
      calm = safe() ? calm + 1 : 0;
      if (calm < CALM) { setTimeout(look, TICK); return; }
      ice = true;   // from here on nothing of the running game is written: localStorage is what the next page starts with
      compare(c, '');
      try { sessionStorage.setItem(SEQ_LAST, vaultLog.start); } catch (e) {}
      location.reload();
    };
    look();
  }, e => { if (!overruled) failed(e); });
  return false;
}
// after such a restart the Boot log still tells what happened
function restarted() {
  try { const t = sessionStorage.getItem(SEQ_LAST); sessionStorage.removeItem(SEQ_LAST); return t ? `late answer, ${t}, started again: ` : ''; } catch (e) { return ''; }
}

export const Vault = { restore, changed, flush, seal, frozen, whenSafe };
