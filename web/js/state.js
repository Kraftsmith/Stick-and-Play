// The running game of the playing profile and everything derived from it: progress, what is open, the daily limit.
import { STICKERS, SETS, TRACKS, LEVELS, THEME_ORDER, LETTERS, pic } from './data.js';
import { learnedBy, chunkPool as poolOfTeams } from './rules.js';
import { PRAISE } from './phrases.js';
import { one } from './util.js';
import { Profiles } from './profiles.js';
import { LANGS, deviceLang } from './langs.js';
import { AVATARS, avatarOf } from './avatars.js';
import { fresh } from './newgame.js';
import { starsOf, moveFarm, moveForest, moveStep } from './doc.js';
import { seal } from './vault.js';

/* ================= state ================= */
// The running game of the profile that is playing. It is always this one object: useProfile() refills it in place,
// so modules may keep the import. Until the start-up has chosen a profile (startup.js) it is a new game that is not
// stored. Stored per profile by profiles.js (the child's name and mute stay on the device).
export const S = fresh();
let PID = null;   // id of the profile S belongs to; null until one is chosen
export const profileId = () => PID;
// whoever needs to know that the game changed (the cloud copy, cloud.js) registers here; a save that only repairs a
// loaded game is not a change
let onSaved = null, quiet = false;
export const watchSave = fn => { onSaved = fn; };
export const save = () => { if (!PID) return; Profiles.save(PID, S); if (onSaved && !quiet) onSaved(PID); };
// the stored game of the playing profile was replaced (by the cloud copy): S is filled again from it
export const reloadProfile = () => !!PID && useProfile(PID, false);
// the stored games were replaced as a whole (a backup file, backup.js): the running game belongs to none of them
// and must not be written over them before the page reloads
export const detach = () => { PID = null; };
// the stored profile got another id (cloud.js): the running game follows it
export const renameProfile = (from, to) => { if (PID === from) PID = to; };
// makes the profile the playing one and loads its saved game into S, repairing what old saves got wrong
// `played` false: only look at the profile ("Who's playing?" shows the settings of the child who played last)
export function useProfile(id, played = true) {
  if (!(played ? Profiles.switch(id) : Profiles.has(id))) return false;
  const { state, local } = Profiles.load(id);
  PID = id;
  Object.keys(S).forEach(k => delete S[k]);
  Object.assign(S, fresh(), state, { kidName: local.kidName || '', mute: !!local.mute });
  S.prog = Object.assign({ main: {}, abc: {}, lvl2: {} }, S.prog);
  S.step = Object.assign({}, S.step);   // saves before 0.8.8 have none: a lesson begun then starts from its first task
  // saves made before pairs, lines and the race became circles of their own (progV 2): the lessons were numbered
  // without them. A lesson done then is done now together with its games, which were played inside it. Level 1 is
  // moved to its circles of then (8 themes × 5 lessons, a game after each); progV 4 moves it on to today's.
  if (!(S.progV >= 2)) {
    const before = tr => tr === 'main' ? Array.from({ length: 40 }, (_, k) => [2 * k, 2 * k + 1]) : TRACKS[tr].before;
    Object.keys(TRACKS).forEach(tr => {
      const old = S.prog[tr]; S.prog[tr] = {};
      Object.keys(old).forEach(k => (before(tr)[k] || []).forEach((i, n) => { S.prog[tr][i] = n ? 'ok' : old[k]; }));
    });
    S.progV = 2;
  }
  // progV 3: the letters left level 1 for a level of their own (2026-11-13). A letter lesson done on level 1 (the 2nd
  // and 4th lesson of a theme, now a shape lesson) is done on the letters path too, with its game; a child who was
  // already on the letter teams keeps that level open.
  if (S.progV < 3) {
    TRACKS.abc.lessons.forEach((ls, i) => {
      if (ls.kind !== 'letter') return;
      const was = S.prog.main[Math.floor(ls.li / 2) * 10 + (ls.li % 2 ? 6 : 2)];
      if (was) { S.prog.abc[i] = S.prog.abc[i] || was; S.prog.abc[i + 1] = S.prog.abc[i + 1] || 'ok'; }
    });
    if (Object.keys(S.prog.lvl2).length) S.lvl2open = true;
    S.progV = 3;
  }
  // progV 4: the farm of the spec (0.8.3, 2026-12-06): its 10 circles became 3 lessons, the later ones moved 7 back
  // (doc.js moveFarm, the same move as the document's format 3)
  if (S.progV < 4) { S.prog.main = moveFarm(S.prog.main); S.progV = 4; }
  // progV 5: the forest of the spec (0.9.1, 2026-12-09): its 10 circles, 3 to 12, became lessons 4–6, the later ones
  // moved 7 back; the place inside a lesson moves with them (doc.js moveForest, moveStep, the document's format 4)
  if (S.progV < 5) { S.prog.main = moveForest(S.prog.main); S.step = moveStep(S.step); S.progV = 5; }
  S.stats.err = S.stats.err || {};   // word / letter -> mistakes
  // drop stickers that no longer exist (renamed words), so old saves keep working
  ['inv', 'bought'].forEach(b => Object.keys(S[b]).forEach(k => { if (!STICKERS[k]) delete S[b][k]; }));
  // old album pages: meadow -> farm, room -> toys; stickers on removed pages go back to the shelf
  [['meadow', 'farm'], ['room', 'toys']].forEach(([a, b]) => { if (S.scenes[a]) { S.scenes[b] = (S.scenes[b] || []).concat(S.scenes[a]); delete S.scenes[a]; } });
  Object.keys(S.scenes).forEach(id => {
    const keep = !!SETS.find(s => s.id === id);
    S.scenes[id] = S.scenes[id].filter(it => {
      if (!STICKERS[it.k]) return false;
      if (!keep) { S.inv[it.k] = (S.inv[it.k] || 0) + 1; return false; }
      return true;
    });
    if (!keep) delete S.scenes[id];
  });
  Object.keys(S.scenes).forEach(id => S.scenes[id] = S.scenes[id].filter(it => {
    if (STICKERS[it.k].set === id) return true;
    S.inv[it.k] = (S.inv[it.k] || 0) + 1; return false;
  }));
  // old saves had a 20-minute limit on by default; switch it off unless a parent chose it
  if (!S.limitSet) { S.limit = 0; S.limitSet = true; }
  // settings (3.10): music volume 0..100 (50 = the designed level), who the child calls for help
  if (S.musicVol == null) S.musicVol = S.music === false ? 0 : 50;
  S.parentWho = S.parentWho || '';
  if (S.voiceVol == null) S.voiceVol = 100;      // voice volume 0..100
  if (S.sfxVol == null) S.sfxVol = 100;          // sound effects volume 0..100 (task 7.5): beeps, coins, the motor, sticker sounds
  if (!LANGS.some(l => l[0] === S.lang)) S.lang = deviceLang();   // language of the instructions (3.10)
  if (!AVATARS.includes(S.avatar)) S.avatar = freeAvatar(id);    // the picture on "Who's playing?"
  if (S.hints == null) S.hints = true;           // spoken task instructions in lessons; praise and English words always play
  quiet = true; save(); quiet = false;
  return true;
}
/* ================= children ================= */
export { LANGS, deviceLang, AVATARS };
// a child's picture on "Who's playing?" (account.md 4.8)
export const avatarPic = key => pic(avatarOf(key));
// the first picture no other child on this device has
export function freeAvatar(exceptId) {
  const taken = Profiles.list().filter(p => p.id !== exceptId).map(p => Profiles.load(p.id).state.avatar);
  return AVATARS.find(a => !taken.includes(a)) || AVATARS[0];
}
// a new child: starts an empty game with a name, settings and a free picture; null at the limit
export function newProfile({ kidName = '', lang = deviceLang(), parentWho = '', avatar } = {}) {
  return Profiles.create({ kidName, state: { lang, parentWho, avatar: AVATARS.includes(avatar) ? avatar : freeAvatar() } });
}
// every child on the device, in the order of creation: what the lists show without loading the game
export function profileCards() {
  return Profiles.list().map(p => {
    const { state, local } = Profiles.load(p.id), words = (state.stats || {}).words || {};
    return { id: p.id, name: local.kidName || '', avatar: AVATARS.includes(state.avatar) ? state.avatar : AVATARS[0],
             words: Object.values(words).filter(n => n > 0).length, playing: p.id === PID, lastPlayedAt: p.lastPlayedAt || 0,
             lang: (p.id === PID ? S.lang : state.lang) || deviceLang() };
  });
}

// who the child is told to call (S.parentWho, one of WHO in phrases.js); with 'custom', S.parentAcc and S.parentDat are
// the two forms the grown-up typed, `call` and `show` of phrases.js ADDRESS (the names are kept from the Russian cases)
// praise: the id of a line of phrases.js
export const praise = () => one(PRAISE);   // the name is never spoken: it is shown on screen only

// derived from the saved game
export const uniqueOwned = () => Object.keys(S.bought).filter(k => S.bought[k] > 0).length;
// the child has a sticker of this set
export const sceneOpen = id => Object.keys(S.bought).some(k => S.bought[k] > 0 && STICKERS[k].set === id);
// the daily limit set by a parent (0 = none)
export function timeUp() { return S.limit > 0 && S.usedMs >= S.limit * 60000; }
// a parent's "Reset everything"
// (the second copy is made empty first: the old one would bring everything back at the next start, vault.js)
export function resetAll() { Profiles.wipe(); seal().then(() => location.reload()); }

/* ================= progress ================= */
export const isDone = (tr, i) => !!S.prog[tr][i];
export { starsOf };
// the stars a group earns and the words of a lesson: rules.js, shared with the admin's «Механика»
export { starsFor, wordsOf } from './rules.js';
export function nextIdx(tr) { const n = TRACKS[tr].lessons.length; for (let i = 0; i < n; i++) if (!isDone(tr, i)) return i; return n; }
// where the child is on a track (the owner, 2026-12-08: «каждое задание - один кружок, остановка»): the lesson to play
// (nextIdx) and the first task in it not done. S.step keeps the tasks done in that lesson; a step saved for another
// lesson (it got finished meanwhile, on this device or another) counts for nothing
export function stepOf(tr) { const l = nextIdx(tr), s = S.step[tr]; return { l, i: s && s.l === l ? Math.max(0, s.i | 0) : 0 }; }
export const doneCount = tr => Object.keys(S.prog[tr]).length;
// what the playing child has learned (rules.js learnedBy): level 1 words, level 2 letters, level 3 letter teams
export const learnedWords = () => learnedBy(isDone).words;
export const learnedLetters = () => learnedBy(isDone).letters;
export const learnedChunks = () => learnedBy(isDone).chunks;
// what the playing child knows, as the rules of lessons take it (rules.js): learned words, letters, teams, mistakes
export const known = () => ({ ...learnedBy(isDone), err: S.stats.err || {} });
// a level opens when the one before it is finished (levelEarned), or when a grown-up opened it early in the parent
// zone: S.openTo is the number of the highest level opened that way, the ones before it open with it (task 7.3);
// S.lvl2open is Testing's "Open all levels"
export function levelEarned(tr) {
  if (!TRACKS[tr]) return false;   // a placeholder level, no lessons yet (data.js LEVELS)
  const n = LEVELS.findIndex(l => l[0] === tr), before = n > 0 ? LEVELS[n - 1][0] : null;
  // a level the child has played in stays open when its level before gets new lessons at the end (a new theme on
  // level 1, the city, 2026-12-12): a level reached by the child is never closed again (levels/README.md)
  return !before || nextIdx(before) >= TRACKS[before].lessons.length || Object.keys(S.prog[tr] || {}).length > 0;
}
export function levelOpen(tr) {
  if (!TRACKS[tr]) return false;
  return !!S.lvl2open || LEVELS.findIndex(l => l[0] === tr) < (S.openTo || 0) || levelEarned(tr);
}
// the letter teams a question deals: learned ones + the focus, padded with the next ones in order (rules.js)
export const chunkPool = ci => poolOfTeams(known(), ci);
export const themeStarted = t => isDone('main', TRACKS.main.islands[THEME_ORDER.indexOf(t)].idx[0]);
