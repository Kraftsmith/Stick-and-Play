// The account on the site (Specs/features/account.md 3.7-3.10, 4.3): the same requests as the game's (web/js/cloud.js),
// without a game: everything is read from and written to the account. The session is a cookie shared with the game; what
// the site does to it is told to the game through the record of websession.js.
import { readMark, writeMark } from '/play/js/websession.js';
import { SCHEMA, toDoc, mergeDoc, migrateDoc } from '/play/js/doc.js';
import { fresh } from '/play/js/newgame.js';
import { AVATARS, toCard, fromCard } from '/play/js/avatars.js';

export const MAX_PLAYERS = 2;   // as web/js/profiles.js; a family that has more keeps them
const fail = kind => Object.assign(new Error(kind), { kind });
export const toLogin = () => { location.replace('/login/'); return new Promise(() => {}); };

async function request(method, path, body) {
  const mark = readMark(), headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  // what is on this page belongs to this account: if another one has signed in meanwhile, the server refuses
  if (mark && mark.id && !path.startsWith('/api/auth')) headers['X-Account'] = mark.id;
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 20000);
  let res;
  try { res = await fetch(path, { method, headers, body: body ? JSON.stringify(body) : undefined, credentials: 'include', signal: stop.signal }); }
  catch (e) { throw fail('network'); } finally { clearTimeout(timer); }
  let data = null; try { data = await res.json(); } catch (e) {}
  if (res.status === 409 && data && data.error === 'other_account') { await refreshMark(); location.reload(); await new Promise(() => {}); }
  return { status: res.status, data };
}
// a request that makes sense only with a session: without one the page gives way to the sign-in
async function signed(method, path, body) {
  const r = await request(method, path, body);
  if (r.status === 401) { writeMark(null); return toLogin(); }
  if (r.status >= 500 || !r.data) throw fail('server');
  return r;
}
// who the cookie really belongs to
async function refreshMark() {
  const r = await request('GET', '/api/auth/get-session');
  const user = r.status === 200 && r.data && r.data.user;
  if (r.status === 200) writeMark(user || null);
  return user || null;
}
const authFail = r => r.status === 429 ? fail('often') : r.status >= 500 ? fail('server') : null;

/* ---- the sign-in form (web/js/signin.js) calls these ---- */
let ways = null;
export async function providers() {
  if (ways) return ways;
  try { const r = await request('GET', '/api/config'); ways = r.data && r.data.providers || ['email']; } catch (e) { return ['email']; }
  return ways;
}
export async function signIn(email, password) {
  const r = await request('POST', '/api/auth/sign-in/email', { email, password });
  if (r.status === 200 && r.data && r.data.user) { writeMark(r.data.user); return r.data.user; }
  throw authFail(r) || fail(r.status === 400 ? 'email' : 'password');
}
export async function signUp(email, password) {
  const r = await request('POST', '/api/auth/sign-up/email', { email, password, name: '' });
  if (r.status === 200 && r.data && r.data.user) { writeMark(r.data.user); return r.data.user; }
  const code = r.data && r.data.code || '';
  throw authFail(r) || fail(/EXISTS/.test(code) ? 'exists' : /SHORT/.test(code) ? 'short' : /EMAIL/.test(code) ? 'email' : 'server');
}
export async function sendResetCode(email) {
  const r = await request('POST', '/api/auth/email-otp/send-verification-otp', { email, type: 'forget-password' });
  if (r.status !== 200) throw authFail(r) || fail('email');
}
export async function resetPassword(email, otp, password) {
  const r = await request('POST', '/api/auth/email-otp/reset-password', { email, otp, password });
  if (r.status !== 200) throw authFail(r) || fail(/SHORT/.test(r.data && r.data.code || '') ? 'short' : 'code');
  return signIn(email, password);
}
// the session of this browser, if there is one (the cookie may have outlived the record, or the other way round)
export const session = refreshMark;

/* ---- the family ---- */
// { account: { id, email, verified }, players: [ { id, name, avatar, lang, state, version, schema, at } ] }
export async function family() {
  const r = await signed('GET', '/api/profiles');
  const mark = readMark();
  if (!mark || mark.id !== r.data.account.id) writeMark(r.data.account);
  return { account: r.data.account, players: r.data.profiles.map(p => {
    const set = (p.state || {}).settings || {};
    return { id: p.id, name: p.name || '', avatar: (p.avatar && fromCard(p.avatar)) || (AVATARS.includes(set.avatar) ? set.avatar : AVATARS[0]),
      lang: set.lang || '', state: p.state, version: p.version, schema: p.schema, at: Date.parse(p.updated_at) || 0 };
  }) };
}
export async function setCard(id, { name, avatar }) {
  const r = await signed('PATCH', '/api/profiles/' + id, { ...(name !== undefined ? { name } : {}), ...(avatar ? { avatar: toCard(avatar) } : {}) });
  if (r.status !== 200) throw fail('server');
}
// The language is in the document: read it, change the one field, write it with the version; a conflict is read again
// (account.md 4.5). A document of a newer game is not written by an older site.
export async function setLang(id, lang) {
  for (let i = 0; i < 3; i++) {
    const p = (await family()).players.find(x => x.id === id);
    if (!p || p.schema > SCHEMA) throw fail('server');
    const state = { ...p.state, settings: { ...(p.state.settings || {}), lang } };
    const r = await signed('PUT', '/api/profiles/' + id, { base: p.version, state, schema: p.schema, device: 'site' });
    if (r.data.ok) return;
  }
  throw fail('server');
}
export async function addPlayer({ name, avatar, lang }) {
  const id = crypto.randomUUID();
  // versions up to 0.6.9 know only the first eight pictures: the document gets one of those
  const state = toDoc({ ...fresh(), lang, avatar: AVATARS.indexOf(avatar) < 8 ? avatar : AVATARS[0] });
  const r = await signed('PUT', '/api/profiles/' + id, { base: 0, state, schema: SCHEMA, device: 'site' });
  if (!r.data.ok) throw fail(r.data.error === 'too_many' ? 'full' : 'server');
  await setCard(id, { name, avatar });
  return id;
}
export async function removePlayer(id) {
  const r = await signed('DELETE', '/api/profiles/' + id);
  if (r.status !== 200) throw fail('server');
}

/* ---- premium ---- */
export const premium = async () => (await signed('GET', '/api/premium')).data;
export async function redeem(code) {
  const r = await signed('POST', '/api/redeem', { code });
  return r.status === 200 && r.data.ok ? r.data : { error: r.data.error || 'network' };
}

/* ---- the account itself ---- */
export async function sendVerifyCode(email) {
  const r = await request('POST', '/api/auth/email-otp/send-verification-otp', { email, type: 'email-verification' });
  if (r.status !== 200) throw authFail(r) || fail('email');
}
export async function verifyEmail(email, otp) {
  const r = await request('POST', '/api/auth/email-otp/verify-email', { email, otp });
  if (r.status !== 200) throw authFail(r) || fail('code');
}
export async function changePassword(currentPassword, newPassword) {
  const r = await request('POST', '/api/auth/change-password', { currentPassword, newPassword, revokeOtherSessions: true });
  if (r.status === 401) { writeMark(null); return toLogin(); }
  if (r.status !== 200) throw authFail(r) || fail(/SHORT/.test(r.data && r.data.code || '') ? 'short' : 'password');
}
export const sessions = async () => (await signed('GET', '/api/account/sessions')).data.sessions;
export const signOutOthers = () => signed('DELETE', '/api/account/sessions');
// Signed out here is signed out in the game (it reads the record at its next start). `remove`: a shared computer; the
// game's children, their names and progress leave this browser too, unless something has not reached the account yet.
export async function signOut({ remove = false } = {}) {
  if (remove) await flushGame();
  const r = await request('POST', '/api/auth/sign-out', {});
  if (r.status >= 500) throw fail('server');
  if (remove) await clearGame();
  writeMark(null);
}
export async function deleteAccount(password) {
  const r = await signed('POST', '/api/account/delete', { password });
  if (r.status !== 200) throw fail(r.data.error === 'password' ? 'password' : 'server');
  writeMark(null);
}

/* ---- the game of this browser ---- */
const json = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
// What the game has not sent yet goes to the account now, by the game's own rules (cloud-sync.md 4.5). It is an everyday
// case: the game counts the minutes of the daily limit every 5 seconds, so a closed game nearly always has something.
// 'unsaved' when it cannot: no network, a child the account has never seen, a game of another account.
async function flushGame() {
  const list = json('sticker-profiles'), left = (Array.isArray(list) ? list : []).map(p => ({ id: p.id, local: json('sticker-local-' + p.id) || {} }))
    .filter(p => p.local.dirty || p.local.cardDirty || !p.local.baseVersion);
  if (!left.length) return;
  const acct = json('sticker-account'), mark = readMark();
  if (!acct || !mark || acct.id !== mark.id || acct.pending || acct.other || left.some(p => !p.local.baseVersion)) throw fail('unsaved');
  try {
    const { players } = await family(), device = json('sticker-device') || {};
    for (const { id, local } of left) {
      const c = players.find(p => p.id === id), state = json('sticker-profile-' + id);
      if (!c || !state) continue;   // deleted on another device
      if (local.dirty) {
        const cloud = migrateDoc({ ...c.state, schema: c.schema }), mine = toDoc(state);
        if (!cloud) throw fail('unsaved');   // a newer game wrote it
        const doc = c.version === local.baseVersion ? mine : mergeDoc({ doc: mine, at: local.changedAt || 0 }, { doc: cloud, at: c.at });
        const r = await signed('PUT', '/api/profiles/' + id, { base: c.version, state: doc, schema: SCHEMA, device: device.deviceId || 'site' });
        if (!r.data.ok) throw fail('unsaved');
      }
      // a name only with the parent's consent (account.md 4.2)
      if (local.cardDirty) await setCard(id, { ...(device.names === 'cloud' ? { name: local.kidName || '' } : {}), ...(AVATARS.includes(state.avatar) ? { avatar: state.avatar } : {}) });
    }
  } catch (e) { throw fail('unsaved'); }
}
async function clearGame() {
  Object.keys(localStorage).filter(k => k.startsWith('sticker-')).forEach(k => localStorage.removeItem(k));
  // the second copy of the progress (web/js/vault.js) would bring everything back
  await new Promise(done => {
    let r; try { r = indexedDB.open('stick-and-play', 1); } catch (e) { return done(); }
    r.onupgradeneeded = () => r.result.createObjectStore('vault');
    r.onerror = r.onblocked = () => done();
    r.onsuccess = () => { try { const t = r.result.transaction('vault', 'readwrite'); t.objectStore('vault').delete('copy'); t.oncomplete = t.onerror = () => { r.result.close(); done(); }; } catch (e) { done(); } };
  });
}
