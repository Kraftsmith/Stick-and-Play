// Joins the second copy with what was played before it could be read (vault.js, Specs/features/startup.md 5.2).
// Both grew from the same state, so this is a three-way join, exact where the join of two devices (doc.js mergeDoc) has
// to guess:   base  localStorage as the start found it      copy  the base and the writes localStorage had lost
//             mine  the base and what was done since
// The result is the copy with the changes base -> mine made again on top of it: coins and counters by the difference,
// finished lessons and trophies from both, anything else from the side that changed it, mine if both did.
// No DOM and no storage: objects "key of localStorage -> text" in and out.
import { shelf, starsOf, toDoc, isEmptyDoc } from './doc.js';

const LIST = 'sticker-profiles', CURRENT = 'sticker-current', MAX_KIDS = 4;
const DOC = 'sticker-profile-', LOCAL = 'sticker-local-';
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const obj = v => (isObj(v) ? v : {}), arr = v => (Array.isArray(v) ? v : []);
const num = v => (typeof v === 'number' && isFinite(v) ? v : 0);
const parse = text => { try { return JSON.parse(text); } catch (e) { return undefined; } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const names = (...os) => [...new Set(os.flatMap(o => Object.keys(obj(o))))];
const changed = (b, m, c) => (same(m, b) ? c : m);
// a counter; without a base (both sides made the same profile) the larger one
const count = (b, m, c, has) => (has ? Math.max(0, num(c) + num(m) - num(b)) : Math.max(num(m), num(c)));
const counts = (b, m, c, has) => Object.fromEntries(names(m, c).map(k => [k, count(obj(b)[k], obj(m)[k], obj(c)[k], has)]).filter(([, n]) => n > 0));

export const kidsOf = keys => arr(parse(keys[LIST])).filter(p => p && p.id);

// one album: the pieces as they lie now; what the lost writes added comes back, what they took away goes
function joinAlbum(b, m, c) {
  if (same(m, b)) return arr(c);
  if (same(c, b)) return arr(m);
  const out = arr(m).slice(), of = (list, k) => arr(list).filter(i => i.k === k);
  new Set([...arr(b), ...arr(c)].map(i => i.k)).forEach(k => {
    const was = of(b, k), now = of(c, k), fresh = now.filter(i => !was.some(x => same(x, i)));
    for (let n = now.length - was.length; n > 0; n--) out.push(fresh.pop() || now[now.length - 1]);
    for (let n = was.length - now.length; n > 0; n--) {
      const gone = out.findIndex(i => i.k === k && !now.some(x => same(x, i))), at = gone >= 0 ? gone : out.findIndex(i => i.k === k);
      if (at >= 0) out.splice(at, 1);
    }
  });
  return out;
}
export function joinGame(b, m, c, has = true) {
  b = obj(b); m = obj(m); c = obj(c);
  const out = {};
  names(m, c).forEach(k => { out[k] = has ? changed(b[k], m[k], c[k]) : k in m ? m[k] : c[k]; });
  out.coins = count(b.coins, m.coins, c.coins, has);
  out.bought = counts(b.bought, m.bought, c.bought, has);
  out.scenes = Object.fromEntries(names(m.scenes, c.scenes).map(id => [id, has ? joinAlbum(obj(b.scenes)[id] || [], obj(m.scenes)[id] || [], obj(c.scenes)[id] || []) : obj(m.scenes)[id] || obj(c.scenes)[id]]));
  // a sticker on a page is the child's, whatever the sums say
  const placed = {};
  Object.values(out.scenes).forEach(list => arr(list).forEach(i => { placed[i.k] = (placed[i.k] || 0) + 1; }));
  Object.entries(placed).forEach(([k, n]) => { if ((out.bought[k] || 0) < n) out.bought[k] = n; });
  out.inv = shelf(out.bought, out.scenes);
  out.prog = Object.fromEntries(names(m.prog, c.prog).map(tr => {
    const x = obj(obj(m.prog)[tr]), y = obj(obj(c.prog)[tr]);
    return [tr, Object.fromEntries(names(y, x).map(i => [i, starsOf(x[i]) >= starsOf(y[i]) ? x[i] : y[i]]))];
  }));
  out.stats = Object.fromEntries(names(m.stats, c.stats).map(k => {
    const x = obj(m.stats)[k], y = obj(c.stats)[k], z = obj(b.stats)[k];
    return [k, k === 'lastLessonAt' ? Math.max(num(x), num(y)) : isObj(x) || isObj(y) ? counts(z, x, y, has) : count(z, x, y, has)];
  }));
  ['rewarded', 'unlocked'].forEach(k => { if (m[k] || c[k]) out[k] = [...new Set([...arr(c[k]), ...arr(m[k])])]; });
  // the minutes of the daily limit: of the same day they add up, otherwise the later day counts
  if (m.day === c.day) { out.day = m.day; out.usedMs = count(b.day === m.day ? b.usedMs : 0, m.usedMs, c.usedMs, has); }
  else { const later = (m.day || '') > (c.day || '') ? m : c; out.day = later.day; out.usedMs = num(later.usedMs); }
  return out;
}
function joinLocal(b, m, c, has) {
  b = obj(b); m = obj(m); c = obj(c);
  const out = {};
  names(m, c).forEach(k => { out[k] = has ? changed(b[k], m[k], c[k]) : k in m ? m[k] : c[k]; });
  // the result holds what both sides knew of the cloud, and changes the cloud may not have
  out.baseVersion = Math.max(num(m.baseVersion), num(c.baseVersion)); out.dirty = !!(m.dirty || c.dirty);
  if (m.changedAt || c.changedAt) out.changedAt = Math.max(num(m.changedAt), num(c.changedAt));
  return out;
}
// { keys, aside }: what localStorage must hold, and games that found no place in it: [ { id, state, local } ]
export function joinKeys(base, mine, copy) {
  const keys = {}, aside = [], put = (id, doc, local) => { keys[DOC + id] = doc; if (local != null) keys[LOCAL + id] = local; };
  const putAside = (id, from) => aside.push({ id, state: obj(parse(from[DOC + id])), local: obj(parse(from[LOCAL + id])) });
  names(mine, copy).filter(k => k !== LIST && k !== CURRENT && !k.startsWith(DOC) && !k.startsWith(LOCAL)).forEach(k => {
    const v = changed(base[k], mine[k], copy[k]); if (v != null) keys[k] = v;
  });
  const bk = kidsOf(base), mk = kidsOf(mine), ck = kidsOf(copy), find = (l, id) => l.find(p => p.id === id);
  let list = [];
  [...ck, ...mk.filter(p => !find(ck, p.id))].forEach(p => {
    const id = p.id, b = find(bk, id), m = find(mk, id), c = find(ck, id), D = DOC + id, L = LOCAL + id;
    if (m && c) {
      const gb = parse(base[D]), gm = parse(mine[D]), gc = parse(copy[D]), has = !!b && isObj(gb);
      if (!isObj(gm)) put(id, copy[D], copy[L]);                                        // nothing readable here
      else if (!isObj(gc) || mine[D] === copy[D]) put(id, mine[D], mine[L]);
      else if (gm.progV !== gc.progV && base[D] !== mine[D]) { putAside(id, copy); put(id, mine[D], mine[L]); }   // two ways of counting lessons
      else put(id, has && base[D] === mine[D] ? copy[D] : JSON.stringify(joinGame(gb, gm, gc, has)), JSON.stringify(joinLocal(parse(base[L]), parse(mine[L]), parse(copy[L]), has)));
      list.push({ ...c, ...m, lastPlayedAt: Math.max(num(m.lastPlayedAt), num(c.lastPlayedAt)) });
    } else if (c) {
      // not here: localStorage lost the child, or a grown-up has just deleted it
      if (!b) { put(id, copy[D], copy[L]); list.push(c); } else putAside(id, copy);
    } else if (b) {
      // not in the copy: deleted in the writes localStorage lost; somebody who has played since stays
      if (mine[D] !== base[D]) { put(id, mine[D], mine[L]); list.push(m); } else putAside(id, mine);
    } else if (!bk.length && ck.length && isEmptyDoc(toDoc(parse(mine[D])))) {
      // made by the first-run screen, which only came because localStorage was empty; nobody has played there
    } else { put(id, mine[D], mine[L]); list.push(m); }
  });
  list.sort((x, y) => num(x.createdAt) - num(y.createdAt));
  while (list.length > MAX_KIDS) {
    const p = [...list].reverse().find(x => !find(ck, x.id)) || list[list.length - 1];
    putAside(p.id, keys); delete keys[DOC + p.id]; delete keys[LOCAL + p.id]; list = list.filter(x => x !== p);
  }
  if (list.length || LIST in mine || LIST in copy) keys[LIST] = JSON.stringify(list);
  const cur = [changed(base[CURRENT], mine[CURRENT], copy[CURRENT]), mine[CURRENT], copy[CURRENT]].find(id => find(list, id)) || (list[0] && list[0].id);
  if (cur) keys[CURRENT] = cur;
  return { keys, aside };
}
