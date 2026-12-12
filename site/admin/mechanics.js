// /admin/mechanics/: the section «Механика» of the admin (Specs/features/admin.md 3б): the rules of the game, for balancing
// it. How the game is built and its task types (with screenshots, img/), how each level's path is made, what ends a
// lesson, how the letter teams of level 3 are chosen, the difficulty ladders and the coins. The words of «Как устроена
// игра» follow the spec's tab «Механика» (the owner, 2026-12-09: «перепиши это чтобы соответсвовало спеке»): the rule as the
// spec has it, then, marked «в игре пока иначе», what the game does while it differs. Every circle is built by the game's own web/js/rules.js, the module the game builds its lessons
// with, for a child who finished every circle before it; paths, teams, ladders and coins are the game's web/js/data.js.
// Only the explanations in words are written here: when a rule in rules.js changes, change its words here too.
// The words follow the owner's structure of the game (2026-12-04): a level is several themes, a theme several lessons,
// a lesson several groups. On the path a theme is an island and every task of a lesson a circle, a stop (since 0.8.8;
// a game after a lesson is a lesson of one task). Access, as in «Реплики», is the server's answer to /api/admin/lines
// (admin.md 2).
import { planLesson, knownBefore, chunkPool, starsFor, wordsOf, letterWords, teamWords } from '/play/js/rules.js';
import { TRACKS, LEVELS, SETS, LETTERS, CHUNKS, CHUNK_WORD, SHAPES, STICKERS, ECON, PZ_LEVELS, MEM_LEVELS, RACE, RACE_LEVELS, RAIN, RAIN_LEVELS,
  LINES_LEVELS, HATS, HATS_LEVELS, picOf, markWord, soundOf } from '/play/js/data.js';
import { FREE, PAYWALL } from '/play/js/plan.js';
import { VERSION } from '/play/js/version.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// the game's pictures are relative to /play/
const art = html => String(html).replace(/<img /g, '<img loading="lazy" ').replace(/src="(?!\/|https?:)/g, 'src="/play/');
const uniq = a => [...new Set(a)];
const list = (ws, n = 10) => ws.length > n ? `${ws.slice(0, n).join(', ')} … (всего ${ws.length})` : ws.join(', ') || '—';
const count = (n, one, few, many) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many}`;

const TABS = [['game', 'Как устроена игра'], ['levels', 'Уровни'], ['end', 'Конец урока и награда'], ['teams', 'Сочетания'], ['ladder', 'Сложность и монеты']];
const PATHS = LEVELS.map(([id], i) => [id, i + 1]).filter(([id]) => TRACKS[id]);   // the levels that have lessons
const WHAT = { main: 'слова', abc: 'буквы', lvl2: 'сочетания' };
const FILTER_KEY = 'admin-mechanics-filter';   // this browser only: what the page showed last time
const F = Object.assign({ tab: 'game', level: 'main' }, JSON.parse(localStorage.getItem(FILTER_KEY) || '{}'));
if (!TABS.some(([k]) => k === F.tab)) F.tab = 'game';
if (!TRACKS[F.level]) F.level = 'main';
const saveFilter = () => localStorage.setItem(FILTER_KEY, JSON.stringify(F));

// The plan of a lesson as the game makes it (web/js/lessons.js planOf, since 0.8.8): what rules.js picks by chance is
// picked with the lesson's own seed, so a lesson is the same each time it is played and its stops on the path show what
// will be played; the plan changes only when what the child has learned changes. The two functions below are copies of
// those in lessons.js (which this page cannot import: it runs the game's screens); change them together.
function seeded(seed, fn) {   // fn with Math.random giving a fixed sequence (mulberry32)
  const r = Math.random; let a = seed >>> 0;
  Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  try { return fn(); } finally { Math.random = r; }
}
const seedOf = s => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);
// a lesson for a child who finished every lesson before it, in order and without mistakes (knownBefore)
const planOf = (tr, i) => seeded(seedOf(tr + ':' + i), () => planLesson(tr, i, knownBefore(tr, i)));
// its stops on the path: every task, and the intro cards of a lesson that is not the spec's as a stop of their own
const stopsOf = plan => plan.tasks.length + (plan.intro.length ? 1 : 0);
// the plans of every lesson of a level, made once per page
const PLANS = {};
const plansOf = tr => PLANS[tr] || (PLANS[tr] = TRACKS[tr].lessons.map((_, i) => planOf(tr, i)));
const stopsOfLevel = tr => plansOf(tr).reduce((a, p) => a + stopsOf(p), 0);

/* ---- names ---- */
const KIND = { spec: 'Урок по спеке', words: 'Урок слов', shape: 'Урок фигуры', review: 'Повторение темы', letter: 'Урок буквы', letters: 'Повторение букв',
  chunk: 'Урок сочетания', chunkreview: 'Повторение сочетаний' };
const GAME = { pairs: 'Парочки', lines: 'Шарики', race: 'Гонки' };
const circleName = ls => ls.kind === 'game' ? GAME[ls.game] : KIND[ls.kind] || ls.kind;
const setOf = id => SETS.find(s => s.id === id);
// the sound of a letter team (IPA) and its kind: the order of the list puts one kind in each theme
const TEAM = { sh: ['ʃ', 'c'], ch: ['tʃ', 'c'], ck: ['k', 'c'], ng: ['ŋ', 'c'], th: ['θ', 'c'], qu: ['kw', 'c'],
  ee: ['iː', 'l'], oo: ['uː', 'l'], ar: ['ɑː', 'r'], or: ['ɔː', 'r'], ai: ['eɪ', 'd'], oa: ['əʊ', 'd'], oy: ['ɔɪ', 'd'], ow: ['aʊ', 'd'] };
const TEAM_KIND = { c: 'согласный звук', l: 'долгая гласная', r: 'гласная + r', d: 'дифтонг' };
const TEAM_KINDS = { c: 'согласные', l: 'долгие гласные', r: 'гласные + r', d: 'дифтонги' };
const teamKind = c => TEAM[c] ? TEAM[c][1] : '';
// the level 3 themes (islands) with no lines game: pinned in data.js LINES_IN_GROUP (Lines.md 5.1)
const noLines = () => TRACKS.lvl2.islands.filter(is => !is.lessons.some(l => l.kind === 'game' && l.game === 'lines')).map(is => is.label);
const LINES_RULE = () => `Урок-игра «Шарики» есть в каждой теме${noLines().length ? `, кроме ${noLines().join(', ')}` : ''}. Темы выбраны 2026-11-11, когда сочетание было одним шариком: урок-игру ставили, если хотя бы два слова темы давали 3–4 шарика. С 2026-12-03 на каждом шарике одна буква, а уроки-игры остались на местах: прогресс хранится по номеру урока на дорожке.`;

// what is new in a circle
function whatNew(ls) {
  switch (ls.kind) {
    case 'spec': return `урок ${ls.n + 1} темы «${setOf(ls.theme).ru}» по спеке: ${ls.spec.title}; ${ls.teaches.length ? `новые слова: ${ls.teaches.join(', ')}` : 'новых слов нет'}`;
    case 'words': return `слова ${ls.part * 4 + 1}–${ls.part * 4 + 4} темы «${setOf(ls.theme).ru}»: ${wordsOf(ls).join(', ')}`;
    case 'shape': return `фигура «${SHAPES[ls.ti][0]}»${ls.part ? ' ещё раз: мельче и дважды' : ''}; слова ${ls.part ? 'всей темы' : '1–4'}`;
    case 'review': return `вся тема «${setOf(ls.theme).ru}»: 8 слов и фигура`;
    case 'letter': return `буква ${LETTERS[ls.li][0]}, звук ${soundOf(LETTERS[ls.li][0])}: ${letterWords([ls.li]).join(', ')}`;
    case 'letters': return `буквы ${ls.lis.map(li => LETTERS[li][0]).join(' и ')} и одна из прошлых тем`;
    case 'chunk': return `сочетание ${CHUNKS[ls.ci][0]}, звук «${CHUNKS[ls.ci][1]}»: ${teamWords(ls.ci).join(', ')}`;
    case 'chunkreview': return `сочетания ${ls.cis.map(ci => CHUNKS[ci][0]).join(' и ')} и одно из прошлых тем`;
    case 'game': return `игра к уроку «${circleName(ls.of)}» перед ней`;
  }
  return '';
}

/* ---- a task as a chip: [name, what, tip] ---- */
const lvOf = (table, lv) => table[Math.min(Math.max(lv || 1, 1), table.length) - 1];
const ownAndMore = (t, says) => `Свои слова${says ? ` (${says})` : ''}: ${list(uniq(t.words))}\nДобор, если своих не хватает: ${list(uniq(t.more).filter(w => !t.words.includes(w)))}`;
// a lesson of the spec names the words of its games (t.exact) and the words the wrong pictures come from (t.from)
const wrongTip = t => t.from ? `Неверные картинки — две из: ${t.from.filter(w => w !== t.w).join(', ')} (какие две и где верная — наугад)` : '';
function specGame(t) {
  const n = uniq(t.words).length, ws = uniq(t.words).join(', ');
  switch (t.t) {
    case 'rain': return ['Стикерный дождь', ws, `Падают только эти ${count(n, 'слово', 'слова', 'слов')}; голос называет каждое, по порядку спеки. Поимок ${Math.max(RAIN.catches, n)}`];
    case 'pairs': return ['Парочки', ws, `${count(n, 'пара', 'пары', 'пар')}: по паре на слово`];
    case 'race': return ['Гонки', ws, `${count(n, 'ворота', 'ворот', 'ворот')}, по порядку спеки; на воротах неверная картинка — одно из этих же слов`];
    case 'lines': return ['Шарики', ws, 'Слова из спеки; поле шире, если слово длиннее поля'];
  }
  return null;
}
function taskInfo(t) {
  if (t.exact) return specGame(t);
  switch (t.t) {
    case 'intro': return ['Знакомство со словами', t.words.join(', ')];
    case 'pick': return ['Найди картинку', t.w, wrongTip(t)];
    case 'pair': return ['Перетащи к тени', t.w, wrongTip(t)];
    case 'odd': return t.with ? ['Что лишнее?', `${t.w} среди ${t.with.join(', ')}`] : ['Что лишнее?', ''];
    case 'trace':
      if (t.shape != null) return ['Обведи фигуру', SHAPES[t.shape][0] + (t.small ? ', мельче' : '')];
      if (t.w) return ['Обведи первую букву', `${t.w[0].toUpperCase()} в ${t.w}`];
      if (t.text != null) return t.text === CHUNKS[t.ci][0] ? ['Обведи буквы', t.text] : ['Обведи буквы в слове', `${CHUNKS[t.ci][0]} в ${t.text}`];
      return ['Обведи букву', LETTERS[t.li][0]];
    case 'find': return ['Найди букву', LETTERS[t.li][0]];
    case 'first': return ['С какой буквы?', t.w ? `${LETTERS[t.li][0]} · ${t.w}` : LETTERS[t.li][0], `Слово выбрано один раз, в плане урока, из слов-примеров буквы (${letterWords([t.li]).join(', ')}); его картинка — на кружке дорожки. Два таких задания в уроке буквы берут разные слова`];
    case 'chunk': return ['Найди сочетание', CHUNKS[t.ci][0]];
    case 'missing': return ['Каких букв не хватает?', t.w];
    case 'puzzle': { const [c, r] = lvOf(PZ_LEVELS, t.level); return ['Пазл', `${t.w}, ${count(c * r, 'часть', 'части', 'частей')}`]; }
    case 'rain': { const R = lvOf(RAIN_LEVELS, t.level); return ['Стикерный дождь', `${count(R.kinds, 'слово', 'слова', 'слов')}`, `${ownAndMore(t, 'их называет голос')}\nНа экране ${count(R.kinds, 'разное слово', 'разных слова', 'разных слов')}: свои первыми, потом добор (только обманки)`]; }
    case 'pairs': { const [c, r] = lvOf(MEM_LEVELS, t.level); return ['Парочки', `${count(c * r / 2, 'пара', 'пары', 'пар')}`, `${ownAndMore(t)}\nПар: ${c * r / 2}, свои слова первыми`]; }
    case 'race': { const [g, , far] = lvOf(RACE_LEVELS, t.level); return ['Гонки', `${count(g, 'ворота', 'ворот', 'ворот')}`, `${ownAndMore(t)}\nОбманки на воротах: ${far && t.far.length ? `слова других тем (${list(uniq(t.far), 6)})` : 'свои слова и добор, не того же сочетания'}`]; }
    case 'lines': return ['Шарики', `${count(lvOf(LINES_LEVELS, t.level).words, 'слово', 'слова', 'слов')}`, linesTip(t)];
    case 'hats': { const H = lvOf(HATS_LEVELS, t.level), what = t.lis ? t.lis.map(li => LETTERS[li][0]) : t.cis ? t.cis.map(ci => CHUNKS[ci][0]) : uniq(t.words);
      return ['Волшебные шляпы', `${count(H.hats, 'шляпа', 'шляпы', 'шляп')}`, `Под шляпами: ${what.join(', ')}${t.lis || t.cis ? ' (голос говорит звук)' : ''}; недостающие — из пройденных\nВопросов: ${H.asks}, вопрос ${H.before ? 'до' : 'после'} перемешивания. Добавлено игрой, в таблицах спеки этого задания нет`]; }
  }
  return [t.t, ''];
}
// where the words of lines come from (lines.js pickWords): 3–4 letters, words with mistakes first
function linesTip(t) {
  if (t.ci != null) {
    // one letter on every ball, a team too (Lines.md 5.1); five letters only when the shorter words run out
    const max = lvOf(LINES_LEVELS, t.level).maxLen, fit = t.cis.flatMap(teamWords).filter(w => w.length >= 3 && w.length <= max);
    return `Слова темы из 3–${max} букв: ${fit.map(w => `${w} = ${w.split('').join('·')}`).join(', ') || '—'}; потом слова пройденных сочетаний, потом любых сочетаний до этого; из 5 букв — только если этих не хватает. На каждом шарике одна буква, буквы сочетания тоже; сочетание выделено в подписи под картинкой`;
  }
  if (t.li != null) return `Слова-примеры буквы (${letterWords([t.li]).join(', ')}), потом пройденные слова и слова пройденных букв; 3–4 буквы, заглавные на шариках`;
  return `Пройденные слова темы «${setOf(t.theme).ru}», потом все пройденные; сначала из 3 букв, из 4 — если не хватает`;
}
const INTRO = { w: 'Знакомство: слова урока', li: 'Знакомство с буквой', ci: 'Знакомство с сочетанием' };
// the intro cards: the first stop of the lesson (lessons.js planOf makes them a task of their own)
const introChip = intro => `<span class="tch intro"><i>1</i><b>${INTRO[Object.keys(intro[0])[0]]}</b>${intro.length > 1 ? ` ×${intro.length}` : ''}</span>`;
// a task as a chip; n: its place in the lesson, the number of its stop; the last task of a lesson (not of a game) is its finale
function chip(t, n, last, game) {
  const [name, what, tip] = taskInfo(t);
  return `<span class="tch ${last && !game ? 'fin' : ''} ${game ? 'gm' : ''}" ${tip ? `title="${esc(tip)}"` : ''}><i>${n}</i><b>${esc(name)}</b>${what ? ' ' + esc(what) : ''}</span>`;
}

/* ---- the groups of a lesson ----
   A group is the part of a lesson about one thing: one letter, one letter team; on level 1 the lesson's words or the
   theme's shape; in the letter lessons also a level 1 word to review. The owner's rule (2026-12-04): one letter or
   letter team in a group. A task that takes the words of several groups at once (a game on the theme's two letters)
   is shown as a block of its own and marked. */
const LK = li => 'L' + li, CK = ci => 'C' + ci;
const subjectOf = ls => ls.kind === 'game' ? ls.of : ls;   // a game belongs to the lesson before it
function keysOf(t, ls) {
  const o = subjectOf(ls), l1 = ['words', 'shape', 'review'].includes(o.kind);
  switch (t.t) {
    case 'pick': case 'pair': return [l1 ? 'W' : 'R'];
    case 'odd': return ['W'];
    case 'trace': return t.shape != null ? ['S'] : t.w ? ['W'] : t.ci != null ? [CK(t.ci)] : [LK(t.li)];
    case 'find': case 'first': return [LK(t.li)];
    case 'chunk': return [CK(t.ci)];
    case 'missing': return [CK(CHUNK_WORD[t.w].ci)];
    case 'puzzle': return o.kind === 'chunk' ? [CK(CHUNK_WORD[t.w].ci)] : ['W'];
    case 'rain': return o.kind === 'letter' ? [LK(o.li)] : ['W'];
    case 'lines': return t.li != null ? [LK(t.li)] : t.ci != null ? t.cis.map(CK) : ['W'];
    case 'race': case 'pairs': return o.lis ? o.lis.map(LK) : o.cis ? o.cis.map(CK) : ['W'];
    case 'hats': return t.lis ? t.lis.map(LK) : t.cis ? t.cis.map(CK) : ['W'];
  }
  return ['?'];
}
// the letters and teams the lesson teaches or reviews; any other is one learned before ("прошлая"). A game: all its own.
const ownKeys = ls => { const o = subjectOf(ls); return o.li != null ? [LK(o.li)] : o.lis ? o.lis.map(LK) : o.ci != null ? [CK(o.ci)] : o.cis ? o.cis.map(CK) : []; };
// a group: [name, what it holds, what it is in the lesson]
function groupOf(key, ls, items) {
  const o = subjectOf(ls), own = ls.kind === 'game' || ownKeys(ls).includes(key);
  if (key === 'W') return o.kind === 'words' || (o.kind === 'shape' && !o.part) ? ['Слова урока', wordsOf(o).join(', '), 'слова урока']
    : ['Слова темы', `все 8 слов темы «${setOf(o.theme).ru}»`, 'слова темы'];
  if (key === 'S') return ['Фигура темы', SHAPES[o.ti][0], 'фигура темы'];
  if (key === 'R') { const it = items.find(x => x.t && x.t.t === 'pick'); return ['Повтор слова уровня 1', it ? it.t.w : '', 'повтор слова уровня 1']; }
  if (key[0] === 'L') { const li = +key.slice(1); return [`${own ? 'Буква' : 'Прошлая буква'} ${LETTERS[li][0]}`, letterWords([li]).join(', '), own ? 'буква урока' : 'прошлая буква']; }
  if (key[0] === 'C') { const ci = +key.slice(1); return [`${own ? 'Сочетание' : 'Прошлое сочетание'} ${CHUNKS[ci][0]}`, teamWords(ci).join(', '), own ? 'сочетание урока' : 'прошлое сочетание']; }
  return [key, '', key];
}
// a lesson of the spec has its groups written out: «Группа 1.1» and its tasks, numbered by their place in the group
function specGroups(plan) {
  const last = plan.tasks.length - 1;
  return plan.groups.map(g => ({ keys: [g.n], both: false, name: `Группа ${g.n}`, what: g.title, roles: ['группы по спеке'],
    html: plan.tasks.slice(g.from, g.to).map((t, k) => chip(t, k + 1, g.from + k === last, false)).join('') }));
}
// the lesson's tasks by group, the groups in the order they first come
function groupsOf(ls, plan) {
  if (plan.groups) return specGroups(plan);
  const items = [], game = ls.kind === 'game';
  const first = plan.intro.length ? 2 : 1;   // the intro cards are stop 1
  if (plan.intro.length) { const c = plan.intro[0]; items.push({ keys: [c.w != null ? 'W' : c.li != null ? LK(c.li) : CK(c.ci)], html: introChip(plan.intro) }); }
  plan.tasks.forEach((t, i) => items.push({ keys: keysOf(t, ls), t, html: chip(t, i + first, i === plan.tasks.length - 1, game) }));
  const blocks = new Map();
  items.forEach(it => { const k = it.keys.join('+'); if (!blocks.has(k)) blocks.set(k, []); blocks.get(k).push(it); });
  return [...blocks].map(([k, its]) => {
    const keys = k.split('+'), gs = keys.map(x => groupOf(x, ls, its));
    return { keys, both: keys.length > 1, name: gs.map(g => g[0]).join(' + '), what: gs.map(g => g[1]).join('; '), roles: gs.map(g => g[2]), html: its.map(x => x.html).join('') };
  });
}
const groupCount = gs => uniq(gs.flatMap(g => g.keys)).length;
const groupsCell = gs => gs.map(g => `<div class="grp ${g.both ? 'both' : ''}"><div class="gh"><b>${esc(g.name)}</b>${g.what ? `<span class="dim">${esc(g.what)}</span>` : ''}${g.both ? `<span class="warn" title="Одно задание берёт слова сразу нескольких групп: в нём не одна буква или сочетание">одно задание на ${count(g.keys.length, 'группу', 'группы', 'групп')}</span>` : ''}</div><div class="gt">${g.html}</div></div>`).join('');
// lessons of one kind on the path: how many, groups in a lesson, which groups, how many have a task on several groups
function structureRows(T, plans) {
  const m = new Map();
  T.lessons.forEach((ls, i) => {
    const gs = groupsOf(ls, plans[i]), name = circleName(ls), c = groupCount(gs);
    const k = m.get(name) || { n: 0, min: 99, max: 0, roles: new Set(), both: 0 };
    k.n++; k.min = Math.min(k.min, c); k.max = Math.max(k.max, c);
    gs.forEach(g => g.roles.forEach(r => k.roles.add(r)));
    if (gs.some(g => g.both)) k.both++;
    m.set(name, k);
  });
  return [...m].map(([name, k]) => `<tr><td><b>${esc(name)}</b></td><td class="num">${k.n}</td><td class="num">${k.min === k.max ? k.min : `${k.min}–${k.max}`}</td>
    <td>${esc([...k.roles].join(', '))}</td><td>${k.both ? `<span class="warn">${count(k.both, 'урок', 'урока', 'уроков')} из ${k.n}</span>` : '—'}</td></tr>`).join('');
}

/* ================= tab «Как устроена игра» ================= */
// The spec's tab «Механика» (doc «Stick and Play Spec»), in its order: level, theme, lesson, group, task, the path, then the
// rules of the whole game. Where the game still does otherwise, the rule is followed by GAP and what the game does.
const SPEC_DOC = 'https://docs.google.com/document/d/1ROViWVJEx1KcUSumdT9m2EVANjzGQ1PJWXShzWtHnwk/edit?tab=t.kx1umzup0cgh';
const GAP = '<span class="warn" title="Так решено в спеке, а игра пока делает по-другому">в игре пока иначе</span>';
const WHAT_LONG = { main: 'слова', abc: 'буквы', lvl2: 'сочетания букв' };
// the free plan (web/js/plan.js FREE, subscription.md 3): any FREE.lessons lessons, counted once and for ever; for a child
// who goes in order, the first lessons of the path
function isFree(tr, i) {
  let left = FREE.lessons;
  for (const [id] of PATHS) { if (id === tr) return i < left; left = Math.max(0, left - TRACKS[id].lessons.length); }
  return false;
}
function freeRule() {
  const [tr, n] = PATHS[0], idx = TRACKS[tr].lessons.map((_, i) => i).filter(i => isFree(tr, i));
  const stops = idx.reduce((a, i) => a + stopsOf(plansOf(tr)[i]), 0);
  return `<b>Бесплатный план</b> — ${count(FREE.lessons, 'урок', 'урока', 'уроков')} дорожки (владелец, 2026-12-08: «делаем бесплатный план 2 урока»), ${setOf(FREE.album) ? `один альбом («${setOf(FREE.album).ru}»)` : 'один альбом'}, ${FREE.profiles === 1 ? 'один ребёнок' : count(FREE.profiles, 'ребёнок', 'ребёнка', 'детей')}. Уроки — любые, на любых уровнях, считаются один раз и навсегда; урок — все его кружки. У ребёнка, который идёт по порядку, это ${idx.length > 1 ? 'уроки' : 'урок'} ${idx.map(i => i + 1).join(' и ')} уровня ${n} — ${count(stops, 'кружок', 'кружка', 'кружков')} (на вкладке «Уровни» — «бесплатно»); дальше — замок до подписки. ${PAYWALL ? '' : 'Сейчас замки выключены во всей игре, пока подписку нельзя купить в магазинах: ребёнок их не встречает; на одном устройстве их включает Testing.'}`;
}
// the themes whose lessons are the spec's: "Ферма (уроки 1–3)"
const specThemes = () => TRACKS.main.islands.filter(is => is.lessons[0].kind === 'spec')
  .map(is => `${setOf(is.set.id).ru} (уроки ${is.idx[0] + 1}–${is.idx[is.idx.length - 1] + 1})`).join(', ') || 'ни одна тема';
// the spec: as many lessons on every level, ±10%
function balance() {
  const ns = PATHS.map(([id]) => TRACKS[id].lessons.length), mean = ns.reduce((a, b) => a + b, 0) / ns.length;
  const dev = ns.map(x => Math.round((x / mean - 1) * 100));
  if (dev.every(d => Math.abs(d) <= 10)) return '';
  return ` ${GAP} уроков не поровну: ${ns.join(', ')} — от среднего (${Math.round(mean)}) ${dev.map(d => d > 0 ? `+${d}%` : d < 0 ? `−${-d}%` : '0%').join(', ')}.`;
}
// rules.js starsFor in words: "0–1 → 3, 2–3 → 2, 4 и больше → 1"
function starsText() {
  const out = [];
  for (let m = 0; m <= 20; m++) { const s = starsFor(m), last = out[out.length - 1]; if (last && last.s === s) last.to = m; else out.push({ s, from: m, to: m }); }
  return out.map((o, i) => `${i === out.length - 1 ? `${o.from} и больше` : o.from === o.to ? o.from : `${o.from}–${o.to}`} → ${count(o.s, 'звезда', 'звезды', 'звёзд')}`).join(', ');
}
// lessons with a task that takes the words of several groups (a game on the theme's two letters or letter teams)
const multiGroup = () => PATHS.reduce((a, [tr]) => a + TRACKS[tr].lessons.filter((ls, i) => groupsOf(ls, plansOf(tr)[i]).some(g => g.both)).length, 0);
const levelsSpan = ns => ns.length > 2 && ns[ns.length - 1] - ns[0] === ns.length - 1 ? `${ns[0]}–${ns[ns.length - 1]}` : ns.join(', ');

/* ---- the task types ----
   The spec's list (tab «Механика»), in its order: the first nine are the owner's list on tab 1, the rest are not in it (17, the hats, the game added).
   Screenshots in img/: the game on a phone held sideways (760×360), each task opened with the game's Testing entry
   (lessons.js startAt) on a new child, game SHOTS_TAKEN, 2026-12-09. SHOTS_OF is the last game version whose task screens
   were checked to be the same (0.9.1 changed only the forest's lessons and words, 0.9.2 one voice clip, 0.9.3 added the hats, 0.9.4 the album's cake, 0.9.5 the reward card's voice). The hats' pictures (hats-*.webp) are
   of 0.9.3, 2026-12-12, theme 3 (difficulty 2) and the first letter group of level 2. When a task's screen changes, take its
   picture again and set both.
   keys: [the kind of task (typeKey), its name when a type has several, what differs from the spec]. */
const SHOTS_TAKEN = '0.9.0';
const SHOTS_OF = '0.9.5';
const typeKey = t => t.t === 'intro' ? (t.words || t.w != null ? 'intro-words' : t.li != null ? 'intro-letter' : 'intro-chunk')
  : t.t !== 'trace' ? t.t : t.shape != null ? 'trace-shape' : t.w ? 'trace-first'
  : t.text != null ? (t.text === CHUNKS[t.ci][0] ? 'trace-chunk' : 'trace-word') : 'trace-letter';
const TYPES = [
  { n: 1, name: 'Шарики', keys: [['lines']], shots: [['lines']], what: 'Мини-игра: собрать слово из шариков с буквами.',
    from: 'В уроках по спеке — ровно слова из спеки. В остальных — слова из 3–4 букв: уровень 1 — пройденные слова темы, потом все пройденные; уровень 2 — слова-примеры буквы, потом пройденных букв; уровень 3 — слова темы, потом пройденных сочетаний, из 5 букв — только если не хватает. На каждом шарике одна буква, буквы сочетания тоже.' },
  { n: 2, name: 'Парочки', keys: [['pairs']], shots: [['pairs']], what: 'Мини-игра: найти пары одинаковых карточек.',
    from: 'По паре на слово. В уроках по спеке — ровно слова из спеки; в остальных — свои слова урока, недостающие — из добора; сколько пар, решает сложность.' },
  { n: 3, name: 'Обведи букву или фигуру', keys: [['trace-shape', 'фигура'], ['trace-first', 'первая буква слова', 'по спеке на уровне 1 букву не обводят; это уроки слов в темах, которых ещё нет в спеке'], ['trace-letter', 'буква'], ['trace-chunk', 'сочетание'], ['trace-word', 'сочетание в слове']],
    shots: [['trace-shape', 'фигура'], ['trace-letter', 'буква'], ['trace-word', 'сочетание в слове']],
    what: 'Ребёнок обводит по пунктиру букву, сочетание букв (отдельно или внутри слова) или фигуру.',
    from: 'Фигура — фигура темы, по номеру темы (вкладка «Уровни»); буква и сочетание — урока; слово — пример сочетания, обводятся только буквы сочетания. Первая буква — нового слова, поверх его картинки; голос называет только слово.' },
  { n: 4, name: 'Дождь (стикерный дождь)', keys: [['rain']], shots: [['rain']], what: 'Карточки падают, голос называет слово, ребёнок ловит его карточку. Может быть последним заданием группы.',
    from: 'В уроках по спеке — только слова из спеки, голос называет их по порядку спеки. В остальных — свои слова урока, недостающие — из добора (только обманки); первыми — слова, в которых ребёнок ошибался. В уроке буквы — картинки слов этой буквы.' },
  { n: 5, name: 'Найди картинку', keys: [['pick']], shots: [['pick']], what: 'Голос называет слово, ребёнок выбирает его картинку из трёх.',
    from: 'Верная картинка — слово задания; две неверные — из слов, которые разрешают правила группы (в уроках по спеке, например «только из слов группы»), в остальных — слова той же темы; какие две и где верная — наугад. На уровне 2 это повтор слова уровня 1: пройденное слово, а если были ошибки — в 7 случаях из 10 слово с ошибкой.' },
  { n: 6, name: 'Перетащи к тени', keys: [['pair']], shots: [['pair']], what: 'На экране тень картинки и три картинки; ребёнок перетаскивает к тени нужную.',
    from: 'Как в «Найди картинку»: тень — слово задания, две неверные картинки — из слов, которые разрешают правила группы, наугад.' },
  { n: 7, name: 'Пазл', keys: [['puzzle']], shots: [['puzzle']], what: 'Собрать картинку слова из кусочков.',
    from: 'В уроках по спеке — слово из спеки; в уроке слов — одно из новых слов, выбранное один раз в плане урока; в уроке сочетания — второе слово-пример. Сколько кусочков, решает сложность.' },
  { n: 8, name: 'Что лишнее? (Найди лишнее)', keys: [['odd']], shots: [['odd']], what: 'Из четырёх картинок одна не подходит к остальным; ребёнок находит её.',
    from: 'В уроках по спеке — четыре картинки из спеки; в остальных — три картинки темы и одна из темы другого раздела (животные ↔ вещи), наугад.' },
  { n: 9, name: 'Знакомство со словами', keys: [['intro-words']], shots: [['intro-words']], what: 'Карточки новых слов: картинка, слово, голос называет слово. Ответа нет. Всегда в начале группы.',
    from: 'Новые слова группы (в уроках по спеке) или урока слов.' },
  { n: 10, name: 'Гонки', keys: [['race']], shots: [['race']], what: 'Мини-игра: машинка едет к воротам с нужным словом.',
    from: 'В уроках по спеке — ворота на каждое слово из спеки, по порядку; неверная картинка на воротах — одно из этих же слов. В остальных — свои слова урока, недостающие — из добора; первыми — слова, в которых ребёнок ошибался; сколько ворот, решает сложность.' },
  { n: 11, name: 'Знакомство с буквой', keys: [['intro-letter']], shots: [['intro-letter']], what: 'Карточка буквы и слова-примеры; голос говорит звук буквы, а не её название. Ответа нет.',
    from: 'Буква урока и её слова-примеры.' },
  { n: 12, name: 'Найди букву', keys: [['find']], shots: [['find']], what: 'Голос говорит звук, ребёнок выбирает букву из трёх.',
    from: 'Эта буква и две из пройденных; пока пройденных меньше двух — следующие по порядку.' },
  { n: 13, name: 'С какой буквы?', keys: [['first']], shots: [['first']], what: 'Картинка слова; ребёнок выбирает из трёх букву, с которой слово начинается.',
    from: 'Буквы — как в «Найди букву». Слово — одно из слов-примеров буквы, выбрано один раз в плане урока; его картинка — на кружке дорожки. В уроке буквы два таких задания берут разные слова.' },
  { n: 14, name: 'Знакомство с сочетанием', keys: [['intro-chunk']], shots: [['intro-chunk']], what: 'Карточка сочетания букв (например, sh) и слова-примеры; голос говорит звук сочетания. Ответа нет.',
    from: 'Сочетание урока и его слова-примеры.' },
  { n: 15, name: 'Найди сочетание', keys: [['chunk']], shots: [['chunk']], what: 'Голос говорит звук, ребёнок выбирает сочетание букв из трёх.',
    from: 'Это сочетание и два из пройденных; пока пройденных меньше двух — следующие по порядку.' },
  { n: 16, name: 'Каких букв не хватает?', keys: [['missing']], shots: [['missing']], what: 'Картинка и слово с пропуском; ребёнок выбирает недостающие буквы из трёх вариантов.',
    from: 'Слово — пример сочетания урока; варианты — как в «Найди сочетание».' },
  { n: 17, name: 'Волшебные шляпы', keys: [['hats']],
    shots: [['hats-show', 'показ: голос называет стикеры'], ['hats-ask', '«Где …?»: шляпы перемешаны'], ['hats-wrong', 'ошибка: под шляпой другой стикер'], ['hats-letters', 'уровень 2: буквы, голос говорит звук']],
    what: 'Мини-игра на слух и внимание: на столе стикеры, голос называет каждый, сверху опускаются шляпы и меняются местами. Голос спрашивает «Где …?», ребёнок нажимает на шляпу. Что искать, на экране не написано: найти можно, только поняв слово на слух. Добавлено игрой (владелец, 2026-12-11), в таблицах спеки его нет; спека игры — features/hats.md.',
    how: () => {
      const [a, b, c] = HATS_LEVELS;
      return [
        `Сложности 1–2 (${a.hats} и ${count(b.hats, 'шляпа', 'шляпы', 'шляп')}): вопрос до перемешивания. Голос говорит «Следи за …!», нужная шляпа на миг приподнимается, потом шляпы меняются местами и звучит «Где …?». После ответа шляпы поднимаются, стикеры называются снова, загадывается другое слово (одно слово два раза подряд не загадывается).`,
        `Сложность 3 (${count(c.hats, 'шляпа', 'шляпы', 'шляп')}): вопрос после перемешивания, честная игра на память. Голос говорит «Смотри внимательно!», шляпы меняются местами, и только потом «Где …?». Найденный стикер уходит со стола, оставшиеся шляпы перемешиваются снова, короче. Последнюю шляпу игра поднимает сама и называет стикер: за партию звучат все слова.`,
        'Неверная шляпа поднимается, голос называет стикер под ней, шляпа опускается на то же место. Подсказка — сразу после первой ошибки: «Попробуй ещё! Посмотри, вот здесь!», и верная шляпа качается, пока на неё не нажмут. Застрять нельзя.',
        `Нет нажатия ${HATS.again} с — вопрос звучит ещё раз; ещё ${HATS.again} с — верная шляпа качается. Это не ошибка.`,
        `Монеты: +${ECON.hats.firstTry} за стикер, найденный с первой попытки, +${ECON.hats.finish} за финиш. Ответ после подсказки — ошибка в статистике слова: оно чаще попадает в повторение. Слова с ошибками загадываются первыми.`,
        'Числа по сложностям (шляпы, вопросы, перестановки, скорость) — вкладка «Сложность и монеты». Реплики «Следи за…», «Смотри внимательно!», «Где…?» — на языке инструкций, слово после них — по-английски.',
      ];
    },
    from: 'В уроках по спеке (Ферма, Лес, Город) — в каждой группе, перед её последней игрой (дождём или гонками), на словах группы. В остальных — последнее задание урока повторения: уровень 1 — слова темы; уровень 2 — буквы группы и пройденные, на стикере крупная буква; уровень 3 — сочетания группы и пройденные. Недостающие — из пройденных; где пройденных мало, шляп столько, сколько есть (в первой группе уровня 2 — две).' },
];
// how many stops of each kind of task the paths have: { key: { track: n } }
function typeCounts() {
  const c = {}, add = (k, tr) => { (c[k] = c[k] || {})[tr] = (c[k][tr] || 0) + 1; };
  PATHS.forEach(([tr]) => plansOf(tr).forEach(p => {
    if (p.intro.length) add(typeKey({ t: 'intro', ...p.intro[0] }), tr);   // the intro cards: one stop
    p.tasks.forEach(t => add(typeKey(t), tr));
  }));
  return c;
}
const SHOT = k => `/admin/mechanics/img/${k}.webp`;
function typeCard(ty, C) {
  const shots = ty.shots.map(([k, cap]) => `<a href="${SHOT(k)}" target="_blank" rel="noopener"><img src="${SHOT(k)}" alt="${esc(ty.name + (cap ? ': ' + cap : ''))}" loading="lazy" width="760" height="360">${cap ? `<span>${esc(cap)}</span>` : ''}</a>`).join('');
  const use = ty.keys.map(([k, label, gap]) => {
    const m = C[k] || {}, s = PATHS.filter(([tr]) => m[tr]).map(([tr, n]) => `уровень ${n} — ${m[tr]}`).join(', ');
    return `<li>${label ? `${esc(label)}: ` : ''}${s || 'на дорожке нет'}${gap && s ? ` ${GAP} ${esc(gap)}` : ''}</li>`;
  }).join('');
  return `<article class="ty"><div class="shots n${ty.shots.length}">${shots}</div>
    <h4><span class="dim">${ty.n}.</span> ${esc(ty.name)}</h4><p>${esc(ty.what)}</p>
    ${ty.how ? `<div class="small"><b>Как идёт партия</b><ul>${ty.how().map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>` : ''}
    <p class="small"><b>Слова и карточки.</b> ${esc(ty.from)}</p>
    <div class="small"><b>Кружков на дорожке</b><ul>${use}</ul></div></article>`;
}

function renderGame() {
  const later = LEVELS.map(([id], i) => [id, i + 1]).filter(([id]) => !TRACKS[id]).map(([, n]) => n);
  const mg = multiGroup(), C = typeCounts();
  const pairsOf = tr => TRACKS[tr].islands.slice(0, 2).map(is => is.label).join(', ');
  return `
    <h2 class="mh2">Как устроена игра</h2>
    <p class="hint">Правила — по вкладке «Механика» <a href="${SPEC_DOC}" target="_blank" rel="noopener">спеки</a>. Где игра ${VERSION} пока делает по-другому, после правила стоит пометка ${GAP} и как сейчас в игре. Числа посчитаны кодом игры.</p>
    <p class="lead2">Игра состоит из уровней, уровень — из тем, тема — из уроков, урок — из групп, группа — из заданий.</p>
    <ul class="rules">
      <li><b>Уровень</b> — несколько тем. Уроков во всех уровнях поровну, с отклонением не больше ±10%. Уровней с уроками ${PATHS.length}: ${PATHS.map(([id, k]) => `${k} — ${WHAT_LONG[id] || id} (${count(TRACKS[id].islands.length, 'тема', 'темы', 'тем')}, ${count(TRACKS[id].lessons.length, 'урок', 'урока', 'уроков')})`).join(', ')}.${balance()}${later.length ? ` Уровни ${levelsSpan(later)} пока пустые и всегда закрыты.` : ''}</li>
      <li><b>Тема</b> — несколько уроков, которые объединяет одно общее. На уровне 1 это тема слов (${SETS.slice(0, 3).map(s => s.ru).join(', ')}…), слова темы — стикеры её альбома. На уровне 2 тему объединяют две буквы (${pairsOf('abc')}…), на уровне 3 — два сочетания с похожим звуком (${pairsOf('lvl2')}…). На дорожке тема — только картинка: значок над её первым кружком и финиш с кубком на последнем.</li>
      <li><b>Урок</b> — несколько групп. Урок бывает с заданиями (урок слов, урок буквы, повторение) или урок-игра (парочки, шарики, гонки). Урок-игра стоит сразу после урока, к которому относится, и берёт его слова. В уроках по спеке (${specThemes()}) уроков-игр нет: игры — задания внутри групп.</li>
      <li><b>Группа</b> — часть урока про что-то одно: одну букву или одно сочетание; на уровне 1 — слова урока или фигуру темы. В уроках букв своя группа есть и у повтора слова уровня 1. Задание берёт слова только своей группы.${mg ? ` ${GAP} в ${count(mg, 'уроке', 'уроках', 'уроках')} игра на две буквы или два сочетания темы берёт слова двух групп (на вкладке «Уровни» — «одно задание на 2 группы»).` : ''}</li>
      <li><b>Конец группы.</b> После каждой группы — экран награды со звёздами группы. Звёзды — средняя оценка прохождения заданий группы. ${GAP} звёзды считаются по ошибкам во всей группе: ${starsText()} (вкладка «Конец урока и награда»).</li>
      <li><b>Задание</b> — один шаг группы: «Найди картинку», «Обведи букву», пазл и так далее. Номер задания — его место в группе. Типов заданий ${TYPES.length}, все — ниже, с картинками. ${GAP} урок, которого нет в спеке, игра считает одной группой: экран награды и звёзды — в конце урока, номер задания — его место в уроке. Группы таких уроков на вкладке «Уровни» — только по тому, о чём задание.</li>
      <li><b>Дорожка</b> — задания, как их видит ребёнок, и его прогресс по ним. Каждое задание — свой кружок, остановка (владелец, 2026-12-08: «каждое задание - один кружок, остановка»); карточки знакомства — тоже кружок; урок-игра — один кружок. Новая группа начинается после длинной линии; номеров групп на дорожке нет (владелец, 2026-12-09), в админке они есть. Кружков ${PATHS.map(([tr, n]) => `на уровне ${n} — ${stopsOfLevel(tr)}`).join(', ')}.</li>
      <li><b>Следующий уровень</b> открывается, когда предыдущий пройден целиком. Родитель не может открыть уровень раньше (решение 2026-12-04). ${GAP} в родительской зоне ещё есть Settings → Levels: там уровень можно открыть раньше.</li>
      <li><b>Номера уроков.</b> Уроки уровня пронумерованы подряд (№ на вкладке «Уровни»), и игра запоминает пройденные уроки по этим номерам. Если вставить урок в середину, номера после него сдвинутся, а отметки «пройдено» останутся на старых номерах. Поэтому такую вставку выпускают вместе с переносом: игра один раз переводит отметки на новые номера.</li>
      <li><b>Выход посреди урока.</b> Потом ребёнок продолжает с того задания, на котором остановился; это задание начинается сначала. Пройденные задания урока не повторяются.</li>
      <li><b>Кто задаёт задания.</b> Какие задания в уроке, в каком порядке и с какими словами, буквами и сочетаниями, задаёт спека. Игра наугад выбирает только неверные картинки и места карточек. Так сейчас в уроках по спеке: ${specThemes()} (<code>web/js/level1.js</code>). ${GAP} остальные уроки игра собирает сама (<code>web/js/rules.js</code>): какие задания — по виду урока, слова, буквы и сочетания — из того, что ребёнок уже прошёл. Что выбирается по случаю (слово для пазла, слово для повтора, слово в «С какой буквы?»), выбирается один раз: у каждого урока своё зерно, и урок одинаков при каждом запуске, пока ребёнок не выучит нового. Админка показывает уроки ребёнка, который прошёл всё по порядку и без ошибок.</li>
      <li>${freeRule()}</li>
    </ul>
    <h2 class="mh2">Типы заданий</h2>
    <p class="hint">Все ${TYPES.length}, в порядке списка спеки: первые девять — список владельца (вкладка Tab 1), 10–${TYPES.length} в нём нет. Снимки — игра ${SHOTS_TAKEN} на телефоне (2026-12-09)${SHOTS_OF !== SHOTS_TAKEN ? `, в ${SHOTS_OF} экраны заданий те же` : ''}, шляпы — 0.9.3 (2026-12-12); нажмите на снимок — откроется крупно. «Кружков на дорожке» — сколько таких заданий во всех уроках уровня. Что говорит голос — раздел <a href="/admin/tasks/">«Задания»</a>.</p>
    ${VERSION !== SHOTS_OF ? `<p class="hint err">Игра уже ${VERSION}, а снимки сверены с ${SHOTS_OF}: если экран задания поменялся, снимок надо переснять.</p>` : ''}
    <div class="types">${TYPES.map(ty => typeCard(ty, C)).join('')}</div>`;
}

/* ================= tab «Уровни» ================= */
// the groups of the spec's lessons that trace the theme's shape: "группы 1.3, 2.3, 3.3"
function specTraces() {
  const ns = TRACKS.main.lessons.flatMap((ls, i) => {
    if (ls.kind !== 'spec') return [];
    const p = plansOf('main')[i];
    return p.groups.filter(g => p.tasks.slice(g.from, g.to).some(t => t.t === 'trace')).map(g => g.n);
  });
  return ns.length ? `${ns.length > 1 ? 'группы' : 'группа'} ${ns.join(', ')}` : 'обводки нет';
}
const islandName = (tr, is) => tr === 'main' ? `${is.icon} ${setOf(is.set.id).ru}` : `${art(picOf(...(tr === 'abc' ? LETTERS[is.lessons[0].li][1][0] : CHUNKS[is.lessons[0].ci][2][0])))} ${esc(is.label)}`;
// "1–2 — 1, 3–5 — 2, 6–8 — 3": the difficulty of each theme (the tabs «Сочетания», «Сложность и монеты»)
function islandLevels(tr) {
  const out = [];
  TRACKS[tr].islands.forEach((is, n) => {
    const lv = is.lessons[0].level, last = out[out.length - 1];
    if (last && last.lv === lv) last.to = n + 1; else out.push({ lv, from: n + 1, to: n + 1 });
  });
  return out.map(o => `${o.from === o.to ? o.from : `${o.from}–${o.to}`} — ${o.lv}`).join(', ');
}
// the themes of a level, one row each: its lessons, its stops, how its lessons are made (the titles of the spec's lessons,
// or the game's kinds of lesson, written once for themes made alike), on level 1 its shape, and its difficulty
function themesTable(tr) {
  const T = TRACKS[tr], plans = plansOf(tr), seen = new Map();
  const rows = T.islands.map((is, k) => {
    const a = is.idx[0] + 1, b = is.idx[is.idx.length - 1] + 1, stops = is.idx.reduce((s, i) => s + stopsOf(plans[i]), 0);
    let how;
    if (is.lessons[0].kind === 'spec') how = `<b>по спеке:</b> ${is.lessons.map(l => esc(l.spec.title)).join(' → ')}`;
    else {
      const p = is.lessons.map(circleName).join(' → ');
      how = seen.has(p) ? `<span class="dim">как в теме ${seen.get(p)}</span>` : `<b>собирает игра:</b> ${esc(p)}`;
      if (!seen.has(p)) seen.set(p, k + 1);
    }
    return `<tr><td class="num">${k + 1}</td><td class="cn">${islandName(tr, is)}</td><td class="num">${a === b ? a : `${a}–${b}`}</td><td class="num">${stops}</td><td>${how}</td>${tr === 'main' ? `<td>${SHAPES[k] ? SHAPES[k][0] : '—'}</td>` : ''}<td class="num">${is.lessons[0].level}</td></tr>`;
  }).join('');
  return `<div class="tw"><table class="mt thm">
    <thead><tr><th>№</th><th>Тема</th><th>Уроки</th><th>Кружков</th><th>Уроки темы</th>${tr === 'main' ? '<th>Фигура</th>' : ''}<th title="Сложность пазла и игр, 1–3">Сложность</th></tr></thead>
    <tbody>${rows}</tbody></table></div>`;
}
const LEVEL_RULES = {
  main: () => `<li><b>Слова темы</b> — стикеры её альбома: в уроках по спеке все 12, в остальных — первые 8, по 4 в уроке слов.</li>
    <li><b>Уроки по спеке</b> — ${specThemes()}: группы, задания по порядку и слова каждого задания — из вкладки «Уровень 1» спеки. Игры (парочки, шарики, дождь, гонки) и пазл — задания внутри групп. Урок кончается гонками и экраном награды. Обводят только фигуру темы (${specTraces()}).</li>
    <li><b>Остальные темы</b> — пока их уроков нет в спеке, уроки собирает игра. Игры там — отдельные уроки после уроков, урок-игра — один кружок. ${GAP} в уроке слов третье задание — «Обведи первую букву» нового слова, а по спеке на уровне 1 обводят только фигуру.</li>`,
  abc: () => `<li>${count(LETTERS.length, 'буква', 'буквы', 'букв')} в порядке фоники, по две в теме. Только заглавные; голос говорит звук буквы, не её название.</li>
    <li>Повтор слова уровня 1 («Найди картинку») — своя группа в каждом уроке буквы и в каждом повторении букв.</li>
    <li>Уроков уровня 2 в спеке пока нет: все уроки собирает игра (<code>web/js/rules.js</code>); игры — отдельные уроки, урок-игра — один кружок.</li>`,
  lvl2: () => `<li>${count(CHUNKS.length, 'сочетание', 'сочетания', 'сочетаний')}, по два в теме. Как выбраны и почему в такой паре — вкладка «Сочетания».</li>
    <li>${LINES_RULE()}</li>
    <li>Уроков уровня 3 в спеке пока нет: все уроки собирает игра (<code>web/js/rules.js</code>); игры — отдельные уроки, урок-игра — один кружок.</li>`,
};
function renderLevels() {
  const tr = F.level, T = TRACKS[tr], n = PATHS.find(([id]) => id === tr)[1];
  const plans = plansOf(tr);
  let rows = '';
  T.islands.forEach((is, k) => {
    rows += `<tr class="isl"><td colspan="4">${islandName(tr, is)} <span class="dim">· тема ${k + 1} · ${count(is.lessons.length, 'урок', 'урока', 'уроков')} · сложность ${is.lessons[0].level}</span></td></tr>`;
    is.idx.forEach(i => {
      const ls = T.lessons[i], gs = groupsOf(ls, plans[i]);
      rows += `<tr class="${ls.kind === 'game' ? 'gm' : ''}"><td class="num">${i + 1}</td><td class="cn" title="${esc(whatNew(ls))}"><span class="mi">${art(ls.icon)}</span>${esc(circleName(ls))}${ls.kind === 'spec' ? `<br><span class="dim">${esc(ls.spec.title)}</span>` : ''}<br><span class="dim gc">${count(groupCount(gs), 'группа', 'группы', 'групп')} · ${count(stopsOf(plans[i]), 'кружок', 'кружка', 'кружков')}</span>${isFree(tr, i) ? '<br><span class="free" title="Входит в бесплатный план у ребёнка, который идёт по порядку">бесплатно</span>' : ''}</td>
        <td class="groups">${groupsCell(gs)}</td><td class="num">${ls.level}</td></tr>`;
    });
  });
  return `
    <section class="tools"><div class="trow" id="lvchips">
      ${PATHS.map(([id, k]) => `<button class="chip ${id === tr ? 'on' : ''}" data-level="${id}">Уровень ${k} · ${WHAT[id] || id}</button>`).join('')}</div></section>
    <h2 class="mh2">Уровень ${n} · ${WHAT_LONG[tr] || tr}: ${count(T.islands.length, 'тема', 'темы', 'тем')}, ${count(T.lessons.length, 'урок', 'урока', 'уроков')}, ${count(stopsOfLevel(tr), 'кружок', 'кружка', 'кружков')} на дорожке</h2>
    <p class="hint">Как устроены уровень, тема, урок и группа — вкладка «Как устроена игра».</p>
    <h3 class="mh3">Темы</h3>
    ${themesTable(tr)}
    <ul class="rules">${LEVEL_RULES[tr] ? LEVEL_RULES[tr]() : ''}</ul>
    <h3 class="mh3">Группы в уроках уровня ${n}</h3>
    <div class="tw"><table class="mt">
      <thead><tr><th>Урок</th><th>Сколько на уровне</th><th>Групп в уроке</th><th>Какие группы</th><th>С заданием на несколько групп</th></tr></thead>
      <tbody>${structureRows(T, plans)}</tbody></table></div>
    <h3 class="mh3">Уровень ${n} по темам и урокам</h3>
    <p class="hint">Число на задании — номер его кружка в уроке (в уроках по спеке — место в группе). Обведённое зелёным — последнее задание урока (вкладка «Конец урока и награда»). У заданий с пунктиром — подсказка при наведении: откуда слова. Наведите на название урока — что в нём нового.</p>
    <div class="tw"><table class="mt lv">
      <thead><tr><th>№</th><th>Урок</th><th>Группы и их задания</th><th title="Сложность пазла и игр, 1–3">Сл.</th></tr></thead>
      <tbody>${rows}</tbody></table></div>`;
}

/* ================= tab «Конец урока» ================= */
const END_RULE = {
  spec: 'Как в спеке: группы кончаются дождём и гонками по очереди, урок — гонками.',
  words: 'Пазл из одного из четырёх новых слов, выбранного один раз в плане урока.',
  shape: 'Стикерный дождь: урок без пазла кончается дождём. Свои слова — слова урока: в первый раз слова 1–4 темы, во второй — все 8; обманки — пройденные слова.',
  review: 'Своего финала нет: последнее — обычное задание. Финал темы — следующий урок, урок-игра «Гонки».',
  letter: 'Стикерный дождь на картинках, не на буквах: голос называет слова этой буквы, потом слова пройденных букв; обманки — слова уровня 1.',
  letters: 'Своего финала нет: последнее — повтор слова уровня 1 (если пройденных слов нет — «С какой буквы?»). Финал темы — гонки.',
  chunk: 'Пазл из второго слова-примера — того, что было во втором «Каких букв не хватает?».',
  chunkreview: 'Своего финала нет: последнее — «Найди сочетание» с сочетанием прошлой темы (в первой теме — со вторым сочетанием этой). Дальше — парочки и гонки.',
};
const tally = m => [...m].map(([k, v]) => m.size > 1 ? `${esc(k)} <span class="dim">×${v}</span>` : esc(k)).join('<br>');
const CHEAPEST = Math.min(...Object.values(STICKERS).map(st => st.price));
function starRanges() {   // starsFor over 0..20 mistakes in a group, as ranges: "4 и больше → 1"
  const out = [];
  for (let m = 0; m <= 20; m++) { const s = starsFor(m), last = out[out.length - 1]; if (last && last.s === s) last.to = m; else out.push({ s, from: m, to: m }); }
  return out.map((o, i) => `<tr><td>${i === out.length - 1 ? `${o.from} и больше` : o.from === o.to ? o.from : `${o.from}–${o.to}`}</td><td class="st3" aria-label="${o.s} из 3"><b>${'★'.repeat(o.s)}</b>${'★'.repeat(3 - o.s)}</td></tr>`).join('');
}
function renderEnd() {
  const kinds = new Map();
  PATHS.forEach(([tr, n]) => TRACKS[tr].lessons.forEach((ls, i) => {
    if (ls.kind === 'game') return;
    const plan = planOf(tr, i), last = plan.tasks[plan.tasks.length - 1], nx = TRACKS[tr].lessons[i + 1];
    const k = kinds.get(ls.kind) || { lv: new Set(), n: 0, last: new Map(), next: new Map() };
    const inc = (m, x) => m.set(x, (m.get(x) || 0) + 1);
    k.lv.add(n); k.n++; inc(k.last, taskInfo(last)[0]); inc(k.next, nx ? circleName(nx) : 'конец уровня → дорожка');
    kinds.set(ls.kind, k);
  }));
  const rows = [...kinds].map(([kind, k]) => `<tr><td><b>${esc(KIND[kind] || kind)}</b></td><td class="num">${[...k.lv].join(', ')}</td><td class="num">${k.n}</td>
    <td>${tally(k.last)}</td><td>${tally(k.next)}</td><td>${esc(END_RULE[kind] || '')}</td></tr>`).join('');
  return `
    <h2 class="mh2">Что в конце урока</h2>
    <ul class="rules">
      <li>Урок, в котором есть пазл (урок слов, урок сочетания), кончается пазлом; урок знакомства без пазла (урок фигуры, урок буквы) — стикерным дождём: пазл и дождь чередуются (rain.md 2).</li>
      <li>Повторения своего финала не имеют: после них в теме урок-игра — гонки, на уровне 3 — парочки и гонки.</li>
      <li>Урок-игра — одна игра целиком; после неё сразу экран награды.</li>
    </ul>
    <p class="hint">Таблица собрана из всех уроков всех тем тем же кодом, что у игры: «Последнее задание» и «Следом на дорожке» посчитаны, правило — словами.</p>
    <div class="tw"><table class="mt">
      <thead><tr><th>Вид урока</th><th>Уровень</th><th>Уроков</th><th>Последнее задание</th><th>Следом на дорожке</th><th>Правило</th></tr></thead>
      <tbody>${rows}</tbody></table></div>
    <h3 class="mh3">Экран награды — после каждой группы и после каждого 3-го задания, если хватает на стикер</h3>
    <div class="cols">
      <div><table class="mt sm"><thead><tr><th>Ошибок в группе</th><th>Звёзды</th></tr></thead><tbody>${starRanges()}</tbody></table></div>
      <ul class="rules">
        <li><b>Звёзды</b> — в конце группы, за ошибки в её заданиях: ребёнок видит их на экране награды этой группы, над монетами, заработанные загораются по одной (с 0.9.0; до того — отдельная карточка перед экраном награды). Ошибка — неверное нажатие или неверная обводка в задании-вопросе (Найди, тень, лишнее, буквы, сочетания, обводка); в пазле и играх ошибок нет. Урок без групп (все уроки, кроме расписанных в спеке) — одна группа: его звёзды — после последнего задания. У урока своих звёзд нет: на экране награды — только звёзды группы, под кружками на дорожке звёзд нет.</li>
        <li><b>Монеты</b>: +${ECON.task} за верный ответ и ещё +${ECON.firstTry}, если в задании не было ошибки; +${ECON.lessonFirst} за первое прохождение урока, на экране после его последней группы (у урока-игры этого бонуса нет — у игр свои монеты). На экране — весь запас, монеты группы падают в него «+N».</li>
        <li><b>Stick</b> появляется, когда монет не меньше самого дешёвого стикера (${CHEAPEST}) и в каком-то альбоме есть стикер по карману (закрытые подпиской не в счёт). Ведёт в альбом темы урока, если там хватает на стикер; иначе — в открытый последним; иначе — в первый альбом, где хватает.</li>
        <li><b>Каждое 3-е задание</b> группы (3-е, 6-е, 9-е… от её начала; с 0.9.0): тот же экран, если монет хватает на стикер, — звёзды последнего задания по той же шкале, монеты с прошлого экрана, Stick и Play (следующее задание); без конфетти и похвалы. Не хватает — экрана нет, игра идёт дальше.</li>
        <li><b>Play</b> — следующая группа урока; после последней группы — следующий урок дорожки; после последнего урока — дорожка.</li>
        <li><b>Уровень пройден</b> (урок, которым уровень пройден впервые): кубок с номером уровня, лучи, фейерверк, своя реплика.</li>
        <li>Что говорит голос — <a href="/admin/tasks/">«Задания»</a> → «Игры и экран награды».</li>
      </ul>
    </div>`;
}

/* ================= tab «Сочетания» ================= */
function renderTeams() {
  const T = TRACKS.lvl2, groups = T.islands.map(is => is.lessons.filter(l => l.kind === 'chunk').map(l => l.ci));
  const lessonOf = ci => T.lessons.findIndex(l => l.kind === 'chunk' && l.ci === ci);
  const kindsOf = cis => uniq(cis.map(ci => teamKind(CHUNKS[ci][0])));
  const notes = [];
  if (!CHUNKS.some(c => c[0] === 'th') && CHUNKS.some(c => c[0] === 'ck'))
    notes.push('Спека уровня 3 (<code>Specs/levels/level-3.md</code>, 3) ставит в шестую тему (в спеке — «группа 6») «th · qu», а «ck» и «ng» переносит на уровень 4 (решено 2026-11-11: для 5 лет рано). В игре тема 6 пока «ck · ng».');
  if (T.lessons[0] && T.lessons[0].kind === 'chunk')
    notes.push('Урока 0 «Две буквы — один звук» (level-3.md, 4) в игре нет: дорожка начинается сразу с первого сочетания.');
  let rows = '';
  groups.forEach((cis, g) => {
    const is = T.islands[g], ks = kindsOf(cis), hasLines = is.lessons.some(l => l.kind === 'game' && l.game === 'lines');
    rows += `<tr class="isl"><td colspan="6">Тема ${g + 1}: ${esc(is.label)} <span class="dim">· ${ks.map(k => TEAM_KINDS[k] || '?').join(' и ')} · сложность ${is.lessons[0].level} · ${hasLines ? 'с шариками' : 'без шариков'}</span></td></tr>`;
    cis.forEach(ci => {
      const [c, s] = CHUNKS[ci], [ipa, kind] = TEAM[c] || ['', ''], li = lessonOf(ci), K = knownBefore('lvl2', li);
      const pool = chunkPool(K, ci).map(x => x === ci ? `<b>${CHUNKS[x][0]}</b>` : K.chunks.includes(x) ? CHUNKS[x][0] : `<span class="dim" title="ещё не пройдено: добор по порядку списка">${CHUNKS[x][0]}</span>`).join(' · ');
      const words = CHUNKS[ci][2].map(([w, e]) => {
        // the balls of the word: one letter each (Lines.md 5.1); five letters only when the shorter words run out
        const tiles = w.split(''), n = tiles.length, fit = n >= 3 && n <= 4;
        const tip = fit ? 'годится для шариков' : n === 5 ? 'в шарики — только если слов из 3–4 букв не хватает' : `не для шариков: ${n < 3 ? 'меньше 3' : 'больше 5'} букв`;
        return `<span class="ex">${art(picOf(w, e))}<span>${markWord(esc(w), c)}<br><span class="${fit ? '' : 'dim'}" title="${tip}">${tiles.map(x => `<span class="tile">${esc(x)}</span>`).join('')}</span></span></span>`;
      }).join('');
      rows += `<tr><td class="num">${ci + 1}</td><td><span class="big2">${esc(c)}</span></td><td>/${esc(ipa)}/<br><span class="dim">голос: «${esc(s)}»</span></td>
        <td>${esc(TEAM_KIND[kind] || '—')}</td><td>${words}</td><td>${pool}<br><span class="dim">урок ${li + 1}</span></td></tr>`;
    });
  });
  return `
    <h2 class="mh2">Как выбираются сочетания (sh, ch, ck) и дифтонги</h2>
    ${notes.map(x => `<p class="note">${x}</p>`).join('')}
    <ul class="rules">
      <li>Все сочетания — один список (<code>CHUNKS</code> в <code>web/js/data.js</code>). Его порядок решает всё: что идёт раньше, что стоит в паре, какая сложность у игр, какие варианты даёт «Найди».</li>
      <li>Тема уровня 3 — два соседних сочетания списка: ${groups.map(cis => cis.map(ci => CHUNKS[ci][0]).join(' · ')).join(', ')}. В уроке каждое сочетание — своя группа (вкладка «Уровни»).</li>
      <li>Порядок — от частых и легко слышимых звуков к трудным, и каждая тема — один тип звука: ${groups.map(cis => `${cis.map(ci => CHUNKS[ci][0]).join(' · ')} — ${kindsOf(cis).map(k => TEAM_KINDS[k] || '?').join(' и ')}`).join('; ')}.</li>
      <li>Согласное сочетание — две буквы, один согласный звук (sh в ship). Дифтонг — гласный звук, который скользит от одного к другому (oy в boy); долгая гласная — один протяжный звук (ee в bee); гласная + r — звук, где r не слышна отдельно (ar в car).</li>
      <li>Голос говорит звук сочетания, не названия букв («shh», не «эс-эйч»). У каждого сочетания два слова-примера с картинкой; в слове сочетание выделено, в «Каких букв не хватает?» на его месте пропуск.</li>
      <li>Уроки темы: первое сочетание, второе, шарики, повторение (оба сочетания и одно прошлое), парочки, гонки. Сложность игр по темам: ${islandLevels('lvl2')}.</li>
      <li>Шарики: на каждом шарике одна буква, буквы сочетания тоже (ship = s·h·i·p); сочетание выделено в подписи под картинкой. ${LINES_RULE()}</li>
      <li>Варианты в «Найди сочетание» и «Каких букв не хватает?»: это сочетание и два из пройденных; пока пройденных меньше двух — следующие по списку, ещё не пройденные (серые в таблице).</li>
      <li>Парочки: ${count(lvOf(MEM_LEVELS, 2)[0] * lvOf(MEM_LEVELS, 2)[1] / 2, 'пара', 'пары', 'пар')} на сложности 2 — четыре слова темы; ${count(lvOf(MEM_LEVELS, 3)[0] * lvOf(MEM_LEVELS, 3)[1] / 2, 'пара', 'пары', 'пар')} на сложности 3 — ещё слова пройденных сочетаний. Гонки: на воротах слова темы, потом пройденных сочетаний; обманка — слово другого сочетания.</li>
    </ul>
    <div class="tw"><table class="mt">
      <thead><tr><th>№</th><th>Сочетание</th><th>Звук</th><th>Тип</th><th>Слова-примеры и шарики</th><th title="Верное сочетание и два наугад из остальных">Варианты в «Найди»: из каких</th></tr></thead>
      <tbody>${rows}</tbody></table></div>`;
}

/* ================= tab «Сложность и монеты» ================= */
function renderLadder() {
  const row = (name, cells, where) => `<tr><td><b>${name}</b><br><span class="dim">${where}</span></td>${cells.map(c => `<td>${c}</td>`).join('')}</tr>`;
  const ladder = [
    row('Пазл', PZ_LEVELS.map(([c, r, g]) => `${count(c * r, 'часть', 'части', 'частей')} (${c}×${r})${g ? ', с подложкой-подсказкой' : ''}`), 'урок слов, урок сочетания'),
    row('Парочки', MEM_LEVELS.map(([c, r, p]) => `${count(c * r / 2, 'пара', 'пары', 'пар')} (${c}×${r}), ${p ? `сначала открыты ${p / 1000} с` : 'сразу закрыты'}`), 'после урока слов; повторение сочетаний'),
    row('Гонки', RACE_LEVELS.map(([g, t, f, b]) => `${count(g, 'ворота', 'ворот', 'ворот')}, ${t} с на выбор полосы, обманка ${f ? 'из другой темы' : 'из своих слов и добора'}${b !== 1 ? `, скорость ×${b}` : ''}`), 'после каждого повторения'),
    row('Стикерный дождь', RAIN_LEVELS.map(R => `до ${R.cards} карточек на экране, ${count(R.kinds, 'разное слово', 'разных слова', 'разных слов')}, падает ${R.fall} с, ${count(R.hold, 'поимка', 'поимки', 'поимок')} одного слова подряд`), 'урок фигуры, урок буквы'),
    row('Шарики', LINES_LEVELS.map(V => `поле ${V.cols}×${V.rows}, ${count(V.words, 'слово', 'слова', 'слов')} (${V.start} на поле сразу), до ${V.maxLen} букв, ${V.spawn ? `+${count(V.spawn, 'шарик', 'шарика', 'шариков')} после хода без слова` : 'новых шариков нет'}, подсказка через ${count(V.hint, 'ход', 'хода', 'ходов')}, ${V.letters ? 'буквы на шариках' : 'только цвета'}`), 'после урока фигуры, буквы, сочетаний'),
    row('Волшебные шляпы', HATS_LEVELS.map(H => `${count(H.hats, 'шляпа', 'шляпы', 'шляп')}, ${count(H.asks, 'вопрос', 'вопроса', 'вопросов')}, вопрос ${H.before ? 'до' : 'после'} перемешивания, ${H.swaps.join('–')} перестановок по ${H.swapMs / 1000} с`), 'в каждой группе: перед последней игрой группы по спеке, в конце повторения'),
  ].join('');
  const where = PATHS.map(([tr, n]) => `<li>Уровень ${n} (${WHAT[tr] || tr}), по темам: ${islandLevels(tr)}.</li>`).join('');
  const byRarity = r => uniq(Object.values(STICKERS).filter(st => st.rarity === r).map(st => st.price)).join(' / ');
  const all = Object.values(STICKERS), total = all.reduce((a, st) => a + st.price, 0);
  const coins = [
    ['Старт', `${ECON.start}`, 'ровно один обычный стикер: первая покупка открывает первый альбом'],
    ['Верный ответ', `${ECON.task}`, `и ещё +${ECON.firstTry}, если в задании не было ошибки`],
    ['Пазл', ECON.puzzle.join(' / '), 'по сложности 1 / 2 / 3'],
    ['Парочки', ECON.pairs.join(' / '), 'по сложности 1 / 2 / 3'],
    ['Шарики', ECON.lines.join(' / '), 'по сложности 1 / 2 / 3'],
    ['Волшебные шляпы', `${ECON.hats.firstTry} за ответ + ${ECON.hats.finish}`, `монета за стикер, найденный с первой попытки, и ${ECON.hats.finish} за финиш`],
    ['Гонки', `до ${ECON.race.max.join(' / ')}`, `по монете за каждую подобранную на дороге; на финише не меньше ${ECON.race.min}`],
    ['Стикерный дождь', `${ECON.rain.catch} за карточку`, `+${ECON.rain.bonus} за ${ECON.rain.series} подряд без промаха; если время вышло — не меньше ${ECON.rain.min}`],
    ['Первое прохождение урока', `${ECON.lessonFirst}`, 'не у урока-игры'],
    ['Первый заход за день', `${ECON.daily}`, ''],
  ].map(([a, b, c]) => `<tr><td><b>${a}</b></td><td class="num">${b}</td><td>${c}</td></tr>`).join('');
  return `
    <h2 class="mh2">Сложность и монеты</h2>
    <p class="hint">Каждый урок и урок-игра несёт сложность 1–3 (столбец «Сл.» во вкладке «Уровни»); по ней пазл и игры берут числа из этих лестниц (<code>web/js/data.js</code>).</p>
    <div class="tw"><table class="mt">
      <thead><tr><th>Игра</th><th>Сложность 1</th><th>Сложность 2</th><th>Сложность 3</th></tr></thead>
      <tbody>${ladder}</tbody></table></div>
    <ul class="rules">
      ${where}
      <li>Дождь: ${RAIN.catches} поимок за игру, не дольше ${RAIN.maxTime} с; слово звучит ещё раз через ${RAIN.again} с, подсказка через ${RAIN.hint} с, нужная карточка появляется не реже, чем раз в ${RAIN.gap} с.</li>
      <li>Гонки: трасса ${RACE.len} px; скорость без нажатий ${RACE.rest} px/с, с быстрыми нажатиями до ${RACE.top} px/с.</li>
      <li>Уроки по спеке (${specThemes()}): сложность задаёт пазлу число частей, парочкам — сколько секунд карточки открыты, гонкам — время на выбор полосы, дождю — сколько карточек на экране и как быстро падают, шарикам — поле и цвета без букв. Сколько слов — решает спека: пара, ворота, поимка на каждое слово; трасса гонок длиннее, если ворот больше, чем в лестнице, поле шариков шире, если слово длиннее поля.</li>
    </ul>
    <h3 class="mh3">Монеты</h3>
    <div class="tw"><table class="mt">
      <thead><tr><th>За что</th><th>Монет</th><th>Как</th></tr></thead>
      <tbody>${coins}</tbody></table></div>
    <p class="hint">Стикеры: обычный ${byRarity('common')}, редкий ${byRarity('rare')}, особый ${byRarity('special')}; всего ${count(all.length, 'стикер', 'стикера', 'стикеров')} на ${total} монет.</p>`;
}

/* ---- the page ---- */
const RENDER = { game: renderGame, levels: renderLevels, end: renderEnd, teams: renderTeams, ladder: renderLadder };
function start(data) {
  $('#me').innerHTML = `${esc(data.me)} · <a href="/account/">аккаунт</a>`;
  $('#main').innerHTML = `
    <h1>Механика</h1>
    <p class="lead">Правила игры — для балансировки, по вкладке «Механика» спеки. Устройство: уровень → темы → уроки → группы → задания. Уроки собирает тот же код, что и игру (<code>web/js/level1.js</code>, <code>web/js/rules.js</code>); темы, сочетания, сложность и монеты — из <code>web/js/data.js</code> игры на сайте. Здесь правила только видны: меняются они правкой кода игры, новой версией.</p>
    <nav class="trow" id="tabs" aria-label="Вкладки"></nav>
    <section id="tab"></section>`;
  $('#tabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (!b) return; F.tab = b.dataset.tab; saveFilter(); render(); };
  $('#tab').onclick = e => {
    const b = e.target.closest('[data-level]');
    if (b) { F.level = b.dataset.level; saveFilter(); render(); }
  };
  render();
}
function render() {
  $('#tabs').innerHTML = TABS.map(([k, label]) => `<button class="chip ${F.tab === k ? 'on' : ''}" data-tab="${k}">${label}</button>`).join('');
  const y = window.scrollY;
  $('#tab').innerHTML = RENDER[F.tab]();
  window.scrollTo(0, y);
}

// the bar of the levels sticks right under the header, whatever its height (it wraps on a narrow window)
new ResizeObserver(([e]) => document.documentElement.style.setProperty('--bar', e.target.offsetHeight + 'px')).observe($('.abar'));

// ---- who may come in (admin.md 2): the server's answer decides, as on the page of "Реплики"
function gate(title, text, action) { $('#main').innerHTML = `<section class="gate"><h1>${title}</h1><p>${text}</p>${action}</section>`; }
const first = await fetch('/api/admin/lines', { credentials: 'same-origin' }).then(async r => ({ status: r.status, data: await r.json().catch(() => null) })).catch(() => ({ status: 0, data: null }));
if (first.status === 401) gate('Войдите аккаунтом владельца', 'Админка открывается после входа на сайте — тем же аккаунтом, что в игре.', '<a class="abtn main" href="/login/?next=/admin/mechanics/">Войти</a>');
else if (first.status === 403 && first.data && first.data.error === 'unverified') gate('Подтвердите адрес', 'Этот адрес есть в списке администраторов, но ещё не подтверждён кодом из письма.', '<a class="abtn main" href="/account/family/">Подтвердить адрес</a>');
else if (first.status === 403) gate('Нет доступа', 'У этого аккаунта нет доступа к админке.', '<a class="abtn" href="/account/">Аккаунт</a>');
else if (first.status !== 200 || !first.data || !first.data.marks) gate('Не загрузилось', 'Сервер не ответил. Попробуйте обновить страницу чуть позже.', '<button class="abtn" onclick="location.reload()">Обновить</button>');
else start(first.data);
