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
//   restore()  at the start, before any module reads the device (main.js): when the copy is newer than localStorage,
//              localStorage gets the copy's keys back. Waits WAIT at most; a later answer is still applied.
//   changed()  something was written: a copy is made soon (QUIET after the last change, MAX at most)
//   flush()    a copy now: when the app is hidden, paused or closed
import { CAP, isNative } from './platform.js';

const KEY = 'sticker-vault', SEQ = 'sticker-seq';
const QUIET = 300, MAX = 3000, WAIT = 3000;
// what goes into the copy: the app's own keys, without the spare copies that are only kept for a while
const kept = k => k.startsWith('sticker-') && k !== SEQ && !k.startsWith('sticker-backup-') && !k.startsWith('sticker-broken-');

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
function snapshot() {
  const keys = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (kept(k)) keys[k] = localStorage.getItem(k); }
  const seq = (+localStorage.getItem(SEQ) || 0) + 1;
  localStorage.setItem(SEQ, String(seq));
  return { seq, at: Date.now(), keys };
}
// the old copy has been read (or cannot be): copies may be written from now on
let readDone;
const whenRead = new Promise(res => { readDone = res; });
function release() {
  held = false; readDone();
  if (pendingChange) { pendingChange = false; changed(); }
}
export function flush() {
  // before the old copy is read nothing is written; a caller that waits (a reload after "Reset everything") waits for that
  if (held) return whenRead.then(flush);
  clearTimeout(timer); timer = null; first = 0;
  if (!store) return busy;
  let copy;
  try { copy = snapshot(); } catch (e) { vaultLog.error = String(e); return busy; }
  // one write at a time, in order: a slow write must not land after a newer one
  busy = busy.then(() => store.put(copy)).then(() => { vaultLog.seq = copy.seq; vaultLog.copies++; vaultLog.error = ''; },
    e => { vaultLog.error = (e && e.message) || String(e); });
  return busy;
}
let pendingChange = false;
export function changed() {
  if (!store) return;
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
// The copy against localStorage. true: localStorage had lost what the copy has and got it back.
function compare(copy, when) {
  const mine = +localStorage.getItem(SEQ) || 0;
  if (!copy || !copy.keys || !(copy.seq > mine)) {
    vaultLog.seq = copy ? copy.seq : 0;
    vaultLog.start = when + (!copy ? 'no copy yet: one is made now' : copy.seq === mine ? `localStorage matches copy ${mine}`
      : `localStorage is newer (${mine}) than the copy (${copy.seq})`);
    if (!copy || copy.seq !== mine) pendingChange = true;
    return false;
  }
  // localStorage lost what the copy has: its keys give way to the copy's, keys the copy does not have were removed later
  const gone = [];
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (kept(k) && !(k in copy.keys)) gone.push(k); }
  gone.forEach(k => localStorage.removeItem(k));
  Object.entries(copy.keys).forEach(([k, v]) => localStorage.setItem(k, v));
  localStorage.setItem(SEQ, String(copy.seq));
  vaultLog.seq = copy.seq;
  vaultLog.start = when + `restored copy ${copy.seq} of ${new Date(copy.at).toLocaleString()} (localStorage had ${mine || 'nothing'})`;
  return true;
}
const LATE = {};
const failed = e => { vaultLog.start = 'the copy could not be read: ' + ((e && e.message) || e); release(); };
export async function restore() {
  if (!store) { vaultLog.start = 'no place for a copy on this device'; release(); return false; }
  const t0 = performance.now(), got = store.get();
  got.then(() => { vaultLog.readMs = Math.round(performance.now() - t0); }, () => {});
  let copy;
  try { copy = await Promise.race([got, new Promise(res => setTimeout(() => res(LATE), WAIT))]); }
  catch (e) { failed(e); return false; }
  if (copy !== LATE) { const back = compare(copy, ''); release(); return back; }
  // No answer yet (the first native call of a cold start can be slow): the app starts with what localStorage has and
  // writes no copy. When the answer comes and the copy is newer, localStorage gets it and the page starts again.
  vaultLog.start = `no answer in ${WAIT} ms: started without the copy, it is checked when it answers`;
  got.then(c => { if (compare(c, 'late answer: ')) location.reload(); else release(); }, failed);
  return false;
}

export const Vault = { restore, changed, flush };
