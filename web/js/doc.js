// The profile document: the form in which a child's progress travels to the cloud and back
// (Specs/features/cloud-sync.md 4.2, 4.5, 5.4). No DOM, no storage, no imports: plain data in, plain data out.
//   toDoc(game)            the saved game of a profile (the flat form of state.js) -> the document
//   fromDoc(doc, local)    the document -> a saved game; `local` is what never leaves the device (the name, mute)
//   mergeDoc(a, b)         two documents that grew apart on two devices -> one, field by field
//   migrateDoc(doc)        a document of an older format -> the format this app writes
//   moveFarm(main)         level 1 progress numbered as in 0.8.2 -> as in 0.8.3 (the farm of the spec)
//   moveForest(main)       level 1 progress numbered as in 0.9.0 -> as in 0.9.1 (the forest of the spec); moveStep the same for the place in a lesson
// The name of the child is not in the document: in the account it is beside it (account.md 4.2).

export const SCHEMA = 4;   // the format this app reads and writes. 2: prog.abc, the letters path (2026-11-13); 3: the farm of the spec (2026-12-06); 4: the forest of the spec (2026-12-09)

// a lesson's mark in prog: anything set means done, 0: not done. A lesson has no stars of its own since 0.8.3 (stars were
// a task's, since 0.8.7 they are a group's, shown at its end) and a new mark is 1; from 2026-11-18 the mark was the lesson's stars, 1..3, and
// older saves and documents have 'gold' and 'ok'. starsOf reads any of them as a number (the merge keeps the larger).
export const starsOf = v => (typeof v === 'number' ? (v > 0 ? Math.min(3, Math.ceil(v)) : 0) : v === 'gold' ? 3 : v ? 2 : 0);

const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const arr = v => (Array.isArray(v) ? v : []);
const num = (v, d = 0) => (typeof v === 'number' && isFinite(v) ? v : d);
const copy = v => JSON.parse(JSON.stringify(v));
// where the child is inside the lesson being played, per level (state.js stepOf): { l: lesson, i: tasks done in it }
const steps = v => { const out = {}; Object.entries(obj(v)).forEach(([tr, s]) => { s = obj(s); if (['main', 'abc', 'lvl2'].includes(tr) && num(s.l, -1) >= 0) out[tr] = { l: num(s.l), i: Math.max(0, num(s.i)) }; }); return out; };

// the farm's 10 circles of 0.8.2 became the 3 lessons of the spec in 0.8.3 (web/js/level1.js), so every later circle of
// level 1 is 7 places nearer. The old circles: 0 words 1–4, 1 pairs, 2 shape, 3 lines, 4 words 5–8, 5 pairs, 6 shape,
// 7 lines, 8 review, 9 race. Lesson 1 (all eight words) is done if the old lesson of words 5–8 or any circle after it
// was; lessons 2 (dog, cat, tractor, unicorn: new) and 3 (the review) if the old review or race was, so that a child who
// finished the farm, or level 1, keeps it finished. The mark is the first such circle's. A child in the middle of the
// old farm plays lesson 1 from its start.
export const moveFarm = main => moveTheme(main, 0);
// The same for the forest in 0.9.1 (the owner, 2026-12-09: «разбивай тему леса на уроки как ферму»): its 10 circles of
// 0.9.0, 3 to 12, became the 3 lessons 4–6 of the spec, and every later circle of level 1 is 7 places nearer. Lesson 4
// (the eight words) is done if the old words 5–8 or any circle after it in the forest was; lessons 5 (beaver, raccoon,
// butterfly, dragon: new) and 6 (the review) if the old review or race was. A child in the middle of the old forest
// plays lesson 4 from its start.
export const moveForest = main => moveTheme(main, 3);
// a theme of 10 circles from circle `at` on (words 1–4, pairs, shape, lines, words 5–8, pairs, shape, lines, review,
// race) -> the 3 lessons of the spec; the circles before it stay, the ones after it come 7 nearer
function moveTheme(main, at) {
  const m = obj(main), out = {}, first = ks => { const k = ks.map(x => at + x).find(x => m[x]); return k == null ? null : m[k]; };
  Object.keys(m).forEach(k => { if (/^\d+$/.test(k) && +k < at) out[+k] = m[k]; });
  const l1 = first([4, 5, 6, 7, 8, 9]), l23 = first([8, 9]);
  if (l1) out[at] = l1;
  if (l23) { out[at + 1] = l23; out[at + 2] = l23; }
  Object.keys(m).forEach(k => { if (/^\d+$/.test(k) && +k >= at + 10) out[+k - 7] = m[k]; });
  return out;
}
// the place inside a lesson (step, see steps) after the forest's move: a lesson after the forest is 7 nearer; a lesson
// begun in the old forest is gone, and the new lesson starts from its first task
export function moveStep(step) {
  const out = steps(step), s = out.main;
  if (s && s.l >= 13) s.l -= 7; else if (s && s.l >= 3) delete out.main;
  return out;
}

export function toDoc(g) {
  g = obj(g);
  // a saved game is numbered as in 0.9.1 once state.js has loaded it (progV 5); one that has not been loaded since (a
  // child who has not played on this device) is still numbered an old way, and goes out moved
  const v = num(g.progV), prog = obj(g.prog), main = v >= 5 ? obj(prog.main) : moveForest(v >= 4 ? prog.main : moveFarm(prog.main)), stats = Object.assign({ tasks: 0, correct: 0, wrong: 0, puzzles: 0, pairs: 0, words: {}, letters: {}, err: {} }, obj(g.stats));
  return copy({
    schema: SCHEMA,
    coins: num(g.coins),
    bought: obj(g.bought),
    scenes: obj(g.scenes),
    rewarded: arr(g.rewarded),
    prog: { main, abc: obj(prog.abc), lvl2: obj(prog.lvl2) },
    step: v >= 5 ? steps(g.step) : v >= 4 ? moveStep(g.step) : {},
    lvl2open: !!g.lvl2open,
    lastTrack: g.lastTrack || 'main',
    stats,
    time: { day: g.day || '', usedMs: num(g.usedMs) },
    settings: { lang: g.lang || '', musicVol: num(g.musicVol, 50), voiceVol: num(g.voiceVol, 100), sfxVol: num(g.sfxVol, 100), hints: g.hints !== false,
                limit: num(g.limit), parentWho: g.parentWho || '', parentAcc: g.parentAcc || '', parentDat: g.parentDat || '', avatar: g.avatar || '',
                openTo: num(g.openTo) },   // levels a grown-up opened early (state.js levelOpen)
    // where the child is with the album: the hand on the shelf was shown, the album opened last (features/stick.md 3)
    album: { hint: !!g.stickHint, last: g.lastScene || null },
  });
}

// stickers on the shelf: bought and not on a page. Never stored in the document, it would drift apart in a merge.
export function shelf(bought, scenes) {
  const placed = {};
  Object.values(obj(scenes)).forEach(list => arr(list).forEach(it => { placed[it.k] = (placed[it.k] || 0) + 1; }));
  const inv = {};
  Object.entries(obj(bought)).forEach(([k, n]) => { const left = n - (placed[k] || 0); if (left > 0) inv[k] = left; });
  return inv;
}

export function fromDoc(doc, local) {
  const d = copy(obj(doc)), s = obj(d.settings), t = obj(d.time), a = obj(d.album), l = obj(local);
  return {
    coins: num(d.coins), bought: obj(d.bought), scenes: obj(d.scenes), inv: shelf(d.bought, d.scenes),
    unlocked: [], rewarded: arr(d.rewarded),
    stats: obj(d.stats),
    limit: num(s.limit), limitSet: true, day: t.day || '', usedMs: num(t.usedMs),
    prog: { main: obj(obj(d.prog).main), abc: obj(obj(d.prog).abc), lvl2: obj(obj(d.prog).lvl2) }, progV: 5, step: steps(d.step),
    lvl2open: !!d.lvl2open, lastTrack: d.lastTrack || 'main',
    stickHint: !!a.hint, lastScene: a.last || null,
    lang: s.lang || '', musicVol: num(s.musicVol, 50), music: num(s.musicVol, 50) > 0, voiceVol: num(s.voiceVol, 100), sfxVol: num(s.sfxVol, 100),
    hints: s.hints !== false, parentWho: s.parentWho || '', parentAcc: s.parentAcc || '', parentDat: s.parentDat || '', avatar: s.avatar || '',
    openTo: num(s.openTo),
    kidName: l.kidName || '', mute: !!l.mute,
  };
}

/* ================= formats ================= */
// MIGRATIONS[n] turns a document of format n + 1 into format n + 2.
const MIGRATIONS = [
  // 1 -> 2: the letters left level 1 for a path of their own, prog.abc. The 16 letters were the 2nd and 4th lesson of
  // the 8 themes (circles theme * 10 + 2 and + 6); on the new path a letter is at group * 6 + 0 or + 2 and its game
  // right after. A child who was already on the letter teams keeps every level open. The same rule as in state.js.
  d => {
    const p = obj(d.prog), main = obj(p.main), abc = Object.assign({}, obj(p.abc));
    for (let li = 0; li < 16; li++) {
      const g = li >> 1, was = main[g * 10 + (li % 2 ? 6 : 2)], i = g * 6 + (li % 2 ? 2 : 0);
      if (was) { abc[i] = abc[i] || was; abc[i + 1] = abc[i + 1] || 'ok'; }
    }
    d.prog = { main, abc, lvl2: obj(p.lvl2) };
    if (Object.keys(d.prog.lvl2).length) d.lvl2open = true;
    return d;
  },
  // 2 -> 3: the farm of the spec, 3 lessons instead of 10 circles (moveFarm). The same move as state.js progV 4.
  d => {
    const p = obj(d.prog);
    d.prog = { main: moveFarm(p.main), abc: obj(p.abc), lvl2: obj(p.lvl2) };
    return d;
  },
  // 3 -> 4: the forest of the spec, 3 lessons instead of 10 circles (moveForest, moveStep). The same move as state.js progV 5.
  d => {
    const p = obj(d.prog);
    d.prog = { main: moveForest(p.main), abc: obj(p.abc), lvl2: obj(p.lvl2) };
    d.step = moveStep(d.step);
    return d;
  },
];
// null: the document is newer than this app understands; it is neither read nor written (5.4)
export function migrateDoc(doc) {
  let d = copy(obj(doc)), v = num(d.schema, 1);
  if (v > SCHEMA) return null;
  for (; v < SCHEMA; v++) { d = MIGRATIONS[v - 1](d); d.schema = v + 1; }
  return d;
}

/* ================= what the lists show ================= */
// nothing bought, no lesson done, no task answered; the starting coins do not count (4.3)
export function isEmptyDoc(doc) {
  const d = obj(doc), p = obj(d.prog);
  return !Object.values(obj(d.bought)).some(n => n > 0) && !Object.keys(obj(p.main)).length && !Object.keys(obj(p.abc)).length && !Object.keys(obj(p.lvl2)).length && !num(obj(d.stats).tasks);
}
// "32 words · 14 stickers · 3 albums"
export function countsOf(doc) {
  const d = obj(doc), keys = Object.keys(obj(d.bought)).filter(k => d.bought[k] > 0);
  return { words: Object.values(obj(obj(d.stats).words)).filter(n => n > 0).length, stickers: keys.length, albums: new Set(keys.map(k => k.split(':')[0])).size };
}

/* ================= merge ================= */
// a and b are { doc, at }: `at` is when the document last changed (ms). Fields are joined by what they mean, not by
// "who was later" (the table in cloud-sync.md 4.5): a lesson done, a sticker bought or a trophy is never lost; a few
// coins or the place of one sticker may be.
export function mergeDoc(a, b) {
  const [late, early] = num(a.at) >= num(b.at) ? [a.doc, b.doc] : [b.doc, a.doc];
  const L = copy(obj(late)), E = copy(obj(early));
  const maxMap = (x, y) => { const out = Object.assign({}, obj(y)); Object.entries(obj(x)).forEach(([k, n]) => { out[k] = Math.max(num(n), num(out[k])); }); return out; };
  // lessons: done on either device is done; the more stars win
  const prog = {};
  ['main', 'abc', 'lvl2'].forEach(tr => {
    const x = obj(obj(L.prog)[tr]), y = obj(obj(E.prog)[tr]); prog[tr] = Object.assign({}, y, x);
    Object.keys(prog[tr]).forEach(i => { prog[tr][i] = Math.max(starsOf(x[i]), starsOf(y[i])); });
  });
  // where the child is inside a lesson: the one further on (a later lesson, or more of its tasks done)
  const ls_ = steps(L.step), es_ = steps(E.step), step = {};
  new Set([...Object.keys(ls_), ...Object.keys(es_)]).forEach(tr => {
    const x = ls_[tr], y = es_[tr];
    step[tr] = !y || (x && (x.l > y.l || (x.l === y.l && x.i >= y.i))) ? x : y;
  });
  // counters: the larger one (both grew from the same base, a sum would double them)
  const ls = obj(L.stats), es = obj(E.stats), stats = {};
  new Set([...Object.keys(ls), ...Object.keys(es)]).forEach(k => {
    stats[k] = typeof ls[k] === 'object' || typeof es[k] === 'object' ? maxMap(ls[k], es[k]) : Math.max(num(ls[k]), num(es[k]));
  });
  // albums: each album as a whole from the later document; an album only the earlier one has stays
  const scenes = Object.assign({}, obj(E.scenes), obj(L.scenes));
  // the daily limit belongs to the child, not to the device
  const lt = obj(L.time), et = obj(E.time);
  const time = lt.day === et.day ? { day: lt.day || '', usedMs: Math.max(num(lt.usedMs), num(et.usedMs)) } : (lt.day || '') > (et.day || '') ? lt : et;
  return {
    schema: Math.max(num(L.schema, 1), num(E.schema, 1)),
    coins: num(L.coins),
    bought: maxMap(L.bought, E.bought),
    scenes,
    rewarded: [...new Set([...arr(E.rewarded), ...arr(L.rewarded)])],
    prog,
    step,
    lvl2open: !!L.lvl2open,
    lastTrack: L.lastTrack || E.lastTrack || 'main',
    stats,
    time,
    settings: Object.assign({}, obj(E.settings), obj(L.settings)),
    album: { hint: !!(obj(L.album).hint || obj(E.album).hint), last: obj(L.album).last || obj(E.album).last || null },
  };
}
