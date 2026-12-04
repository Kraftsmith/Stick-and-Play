// /admin/mechanics/: the section «Механика» of the admin (Specs/features/admin.md 3б): the rules of the game, for balancing
// it. How each level's path is made, what ends a lesson, how the letter teams of level 3 are chosen, the difficulty
// ladders and the coins. Every circle is built by the game's own web/js/rules.js, the module the game builds its lessons
// with, for a child who finished every circle before it; paths, teams, ladders and coins are the game's web/js/data.js.
// Only the explanations in words are written here: when a rule in rules.js changes, change its words here too.
// Access, as in «Реплики», is the server's answer to /api/admin/lines (admin.md 2).
import { planLesson, knownBefore, chunkPool, starsFor, wordsOf, letterWords, teamWords } from '/play/js/rules.js';
import { TRACKS, LEVELS, SETS, LETTERS, CHUNKS, SHAPES, STICKERS, ECON, PZ_LEVELS, MEM_LEVELS, RACE, RACE_LEVELS, RAIN, RAIN_LEVELS,
  LINES_LEVELS, picOf, markWord, soundOf } from '/play/js/data.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// the game's pictures are relative to /play/
const art = html => String(html).replace(/<img /g, '<img loading="lazy" ').replace(/src="(?!\/|https?:)/g, 'src="/play/');
const uniq = a => [...new Set(a)];
const list = (ws, n = 10) => ws.length > n ? `${ws.slice(0, n).join(', ')} … (всего ${ws.length})` : ws.join(', ') || '—';
const count = (n, one, few, many) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many}`;

const TABS = [['levels', 'Уровни'], ['end', 'Конец урока'], ['teams', 'Сочетания'], ['ladder', 'Сложность и монеты']];
const PATHS = LEVELS.map(([id], i) => [id, i + 1]).filter(([id]) => TRACKS[id]);   // the levels that have lessons
const WHAT = { main: 'слова', abc: 'буквы', lvl2: 'сочетания' };
const FILTER_KEY = 'admin-mechanics-filter';   // this browser only: what the page showed last time
const F = Object.assign({ tab: 'levels', level: 'main' }, JSON.parse(localStorage.getItem(FILTER_KEY) || '{}'));
if (!TABS.some(([k]) => k === F.tab)) F.tab = 'levels';
if (!TRACKS[F.level]) F.level = 'main';
const saveFilter = () => localStorage.setItem(FILTER_KEY, JSON.stringify(F));

/* ---- names ---- */
const KIND = { words: 'Урок слов', shape: 'Урок фигуры', review: 'Повторение темы', letter: 'Урок буквы', letters: 'Повторение букв',
  chunk: 'Урок сочетания', chunkreview: 'Повторение сочетаний' };
const GAME = { pairs: 'Парочки', lines: 'Шарики', race: 'Гонки' };
const circleName = ls => ls.kind === 'game' ? GAME[ls.game] : KIND[ls.kind] || ls.kind;
const setOf = id => SETS.find(s => s.id === id);
// the sound of a letter team (IPA) and its kind: the order of the list puts one kind in each group
const TEAM = { sh: ['ʃ', 'c'], ch: ['tʃ', 'c'], ck: ['k', 'c'], ng: ['ŋ', 'c'], th: ['θ', 'c'], qu: ['kw', 'c'],
  ee: ['iː', 'l'], oo: ['uː', 'l'], ar: ['ɑː', 'r'], or: ['ɔː', 'r'], ai: ['eɪ', 'd'], oa: ['əʊ', 'd'], oy: ['ɔɪ', 'd'], ow: ['aʊ', 'd'] };
const TEAM_KIND = { c: 'согласный звук', l: 'долгая гласная', r: 'гласная + r', d: 'дифтонг' };
const TEAM_KINDS = { c: 'согласные', l: 'долгие гласные', r: 'гласные + r', d: 'дифтонги' };
const teamKind = c => TEAM[c] ? TEAM[c][1] : '';
// the level 3 groups with no lines circle: pinned in data.js LINES_IN_GROUP (Lines.md 5.1)
const noLines = () => TRACKS.lvl2.islands.filter(is => !is.lessons.some(l => l.kind === 'game' && l.game === 'lines')).map(is => is.label);
const LINES_RULE = () => `Кружок шариков есть в каждой группе${noLines().length ? `, кроме ${noLines().join(', ')}` : ''}. Группы выбраны 2026-11-11, когда сочетание было одним шариком: кружок ставили, если хотя бы два слова группы давали 3–4 шарика. С 2026-12-03 на каждом шарике одна буква, а кружки остались на местах: прогресс хранится по номеру кружка.`;

// what is new in a circle
function whatNew(ls) {
  switch (ls.kind) {
    case 'words': return `слова ${ls.part * 4 + 1}–${ls.part * 4 + 4} темы «${setOf(ls.theme).ru}»: ${wordsOf(ls).join(', ')}`;
    case 'shape': return `фигура «${SHAPES[ls.ti][0]}»${ls.part ? ' ещё раз: мельче и дважды' : ''}; слова ${ls.part ? 'всей темы' : '1–4'}`;
    case 'review': return `вся тема «${setOf(ls.theme).ru}»: 8 слов и фигура`;
    case 'letter': return `буква ${LETTERS[ls.li][0]}, звук ${soundOf(LETTERS[ls.li][0])}: ${letterWords([ls.li]).join(', ')}`;
    case 'letters': return `буквы ${ls.lis.map(li => LETTERS[li][0]).join(' и ')} и одна из прошлых групп`;
    case 'chunk': return `сочетание ${CHUNKS[ls.ci][0]}, звук «${CHUNKS[ls.ci][1]}»: ${teamWords(ls.ci).join(', ')}`;
    case 'chunkreview': return `сочетания ${ls.cis.map(ci => CHUNKS[ci][0]).join(' и ')} и одно из прошлых групп`;
    case 'game': return `игра к кружку «${circleName(ls.of)}» перед ней`;
  }
  return '';
}

/* ---- a task as a chip: [name, what, tip] ---- */
const lvOf = (table, lv) => table[Math.min(Math.max(lv || 1, 1), table.length) - 1];
const ownAndMore = (t, says) => `Свои слова${says ? ` (${says})` : ''}: ${list(uniq(t.words))}\nДобор, если своих не хватает: ${list(uniq(t.more).filter(w => !t.words.includes(w)))}`;
function taskInfo(t) {
  switch (t.t) {
    case 'pick': return ['Найди картинку', t.w];
    case 'pair': return ['Перетащи к тени', t.w];
    case 'odd': return ['Что лишнее?', ''];
    case 'trace':
      if (t.shape != null) return ['Обведи фигуру', SHAPES[t.shape][0] + (t.small ? ', мельче' : '')];
      if (t.w) return ['Обведи первую букву', `${t.w[0].toUpperCase()} в ${t.w}`];
      if (t.text != null) return t.text === CHUNKS[t.ci][0] ? ['Обведи буквы', t.text] : ['Обведи буквы в слове', `${CHUNKS[t.ci][0]} в ${t.text}`];
      return ['Обведи букву', LETTERS[t.li][0]];
    case 'find': return ['Найди букву', LETTERS[t.li][0]];
    case 'first': return ['С какой буквы?', LETTERS[t.li][0], `Слово — одно из слов-примеров буквы, наугад: ${letterWords([t.li]).join(', ')}`];
    case 'chunk': return ['Найди сочетание', CHUNKS[t.ci][0]];
    case 'missing': return ['Каких букв не хватает?', t.w];
    case 'puzzle': { const [c, r] = lvOf(PZ_LEVELS, t.level); return ['Пазл', `${t.w}, ${count(c * r, 'часть', 'части', 'частей')}`]; }
    case 'rain': { const R = lvOf(RAIN_LEVELS, t.level); return ['Стикерный дождь', `${count(R.kinds, 'слово', 'слова', 'слов')}`, `${ownAndMore(t, 'их называет голос')}\nНа экране ${count(R.kinds, 'разное слово', 'разных слова', 'разных слов')}: свои первыми, потом добор (только обманки)`]; }
    case 'pairs': { const [c, r] = lvOf(MEM_LEVELS, t.level); return ['Парочки', `${count(c * r / 2, 'пара', 'пары', 'пар')}`, `${ownAndMore(t)}\nПар: ${c * r / 2}, свои слова первыми`]; }
    case 'race': { const [g, , far] = lvOf(RACE_LEVELS, t.level); return ['Гонки', `${count(g, 'ворота', 'ворот', 'ворот')}`, `${ownAndMore(t)}\nОбманки на воротах: ${far && t.far.length ? `слова других тем (${list(uniq(t.far), 6)})` : 'свои слова и добор, не того же сочетания'}`]; }
    case 'lines': return ['Шарики', `${count(lvOf(LINES_LEVELS, t.level).words, 'слово', 'слова', 'слов')}`, linesTip(t)];
  }
  return [t.t, ''];
}
// where the words of lines come from (lines.js pickWords): 3–4 letters, words with mistakes first
function linesTip(t) {
  if (t.ci != null) {
    // one letter on every ball, a team too (Lines.md 5.1); five letters only when the shorter words run out
    const max = lvOf(LINES_LEVELS, t.level).maxLen, fit = t.cis.flatMap(teamWords).filter(w => w.length >= 3 && w.length <= max);
    return `Слова группы из 3–${max} букв: ${fit.map(w => `${w} = ${w.split('').join('·')}`).join(', ') || '—'}; потом слова пройденных сочетаний, потом любых сочетаний до этого; из 5 букв — только если этих не хватает. На каждом шарике одна буква, буквы сочетания тоже; сочетание выделено в подписи под картинкой`;
  }
  if (t.li != null) return `Слова-примеры буквы (${letterWords([t.li]).join(', ')}), потом пройденные слова и слова пройденных букв; 3–4 буквы, заглавные на шариках`;
  return `Пройденные слова темы «${setOf(t.theme).ru}», потом все пройденные; сначала из 3 букв, из 4 — если не хватает`;
}
const INTRO = { w: 'Знакомство: слова урока', li: 'Знакомство с буквой', ci: 'Знакомство с сочетанием' };
function chipsOf(plan) {
  const ins = plan.intro.length ? [`<span class="tch intro"><b>${INTRO[Object.keys(plan.intro[0])[0]]}</b>${plan.intro.length > 1 ? ` ×${plan.intro.length}` : ''}</span>`] : [];
  const game = plan.ls.kind === 'game';
  return [...ins, ...plan.tasks.map((t, i) => {
    const [name, what, tip] = taskInfo(t), fin = !game && i === plan.tasks.length - 1;
    return `<span class="tch ${fin ? 'fin' : ''} ${game ? 'gm' : ''}" ${tip ? `title="${esc(tip)}"` : ''}><b>${esc(name)}</b>${what ? ' ' + esc(what) : ''}</span>`;
  })].join('');
}

/* ================= tab «Уровни» ================= */
// the islands of a path, grouped by the order of their circles: "islands 1–8: Урок слов → Парочки → …"
function islandPatterns(tr) {
  const out = [];
  TRACKS[tr].islands.forEach((is, n) => {
    const p = is.lessons.map(circleName).join(' → '), last = out[out.length - 1];
    if (last && last.p === p) last.to = n + 1; else out.push({ p, from: n + 1, to: n + 1 });
  });
  return out.map(o => `<li>${o.from === o.to ? `Остров ${o.from}` : `Острова ${o.from}–${o.to}`}: ${esc(o.p)}.</li>`).join('');
}
// "1–2: 1 · 3–5: 2 · 6–8: 3": the difficulty of each island
function islandLevels(tr) {
  const out = [];
  TRACKS[tr].islands.forEach((is, n) => {
    const lv = is.lessons[0].level, last = out[out.length - 1];
    if (last && last.lv === lv) last.to = n + 1; else out.push({ lv, from: n + 1, to: n + 1 });
  });
  return out.map(o => `${o.from === o.to ? o.from : `${o.from}–${o.to}`} — ${o.lv}`).join(', ');
}
const islandName = (tr, is) => tr === 'main' ? `${is.icon} ${setOf(is.set.id).ru}` : `${art(picOf(...(tr === 'abc' ? LETTERS[is.lessons[0].li][1][0] : CHUNKS[is.lessons[0].ci][2][0])))} ${esc(is.label)}`;
const LEVEL_RULES = {
  main: () => `<li>${count(TRACKS.main.islands.length, 'тема', 'темы', 'тем')} в порядке альбомов: ${SETS.map(s => s.ru).join(', ')}. Слова темы — первые 8 стикеров её альбома, по 4 в уроке слов.</li>
    <li>Фигура темы — по номеру темы: ${SHAPES.map(s => s[0]).join(', ')}.</li>
    <li>Сложность пазлов и игр по темам: ${islandLevels('main')}.</li>`,
  abc: () => `<li>${count(LETTERS.length, 'буква', 'буквы', 'букв')} в порядке фоники, по две в группе: ${TRACKS.abc.islands.map(is => is.label).join(', ')}. Только заглавные; голос говорит звук буквы, не её название.</li>
    <li>Сложность игр по группам: ${islandLevels('abc')}.</li>
    <li>Повтор слова уровня 1 («Найди картинку») — в каждом уроке буквы и в каждом повторении букв.</li>`,
  lvl2: () => `<li>${count(CHUNKS.length, 'сочетание', 'сочетания', 'сочетаний')}, по два в группе: ${TRACKS.lvl2.islands.map(is => is.label).join(', ')}. Как выбраны и почему в такой паре — вкладка «Сочетания».</li>
    <li>Сложность игр по группам: ${islandLevels('lvl2')}.</li>
    <li>${LINES_RULE()}</li>`,
};
function renderLevels() {
  const tr = F.level, T = TRACKS[tr], n = PATHS.find(([id]) => id === tr)[1];
  const later = LEVELS.filter(([id]) => !TRACKS[id]);
  let rows = '';
  T.islands.forEach((is, k) => {
    rows += `<tr class="isl"><td colspan="5">${islandName(tr, is)} <span class="dim">· ${tr === 'main' ? 'тема' : 'группа'} ${k + 1} · ${count(is.lessons.length, 'кружок', 'кружка', 'кружков')} · сложность ${is.lessons[0].level}</span></td></tr>`;
    is.idx.forEach(i => {
      const ls = T.lessons[i], plan = planLesson(tr, i, knownBefore(tr, i));
      rows += `<tr class="${ls.kind === 'game' ? 'gm' : ''}"><td class="num">${i + 1}</td><td class="cn"><span class="mi">${art(ls.icon)}</span>${esc(circleName(ls))}</td>
        <td>${esc(whatNew(ls))}</td><td class="tasks">${chipsOf(plan)}</td><td class="num">${ls.level}</td></tr>`;
    });
  });
  return `
    <h2 class="mh2">Как формируются уровни</h2>
    <ul class="rules">
      <li>Уровней на дорожке ${LEVELS.length}; с уроками — ${PATHS.length}: ${PATHS.map(([id, k]) => `${k} (${WHAT[id] || id}, ${count(TRACKS[id].lessons.length, 'кружок', 'кружка', 'кружков')})`).join(', ')}. ${later.length ? `Уровни ${later.map(([id]) => LEVELS.findIndex(l => l[0] === id) + 1).join(', ')} — заглушки без уроков, всегда закрыты.` : ''}</li>
      <li>Следующий уровень открывается, когда предыдущий пройден целиком; родитель может открыть уровень раньше (Settings → Levels).</li>
      <li>Дорожка уровня — острова: тема, группа букв, группа сочетаний. На острове — кружки уроков; сразу после урока стоит кружок игры (парочки, шарики или гонки), он относится к этому уроку.</li>
      <li>Прогресс ребёнка хранится по номеру кружка (№ в таблице), поэтому новый кружок в середину дорожки ставится только с переносом прогресса.</li>
      <li>Задания урока собирает <code>web/js/rules.js</code>: состав — по виду урока, слова, буквы и сочетания — из того, что ребёнок уже прошёл. Таблица собрана как для ребёнка, который прошёл всё до кружка по порядку и без ошибок. Что игра выбирает наугад, здесь — один расклад; «Перемешать» — другой.</li>
    </ul>
    <section class="tools"><div class="trow" id="lvchips">
      ${PATHS.map(([id, k]) => `<button class="chip ${id === tr ? 'on' : ''}" data-level="${id}">Уровень ${k} · ${WHAT[id] || id}</button>`).join('')}
      <span class="sp"></span><button class="abtn" id="reroll">Перемешать</button></div></section>
    <h3 class="mh3">Уровень ${n}: ${count(T.islands.length, 'остров', 'острова', 'островов')}, ${count(T.lessons.length, 'кружок', 'кружка', 'кружков')}</h3>
    <ul class="rules">${islandPatterns(tr)}${LEVEL_RULES[tr] ? LEVEL_RULES[tr]() : ''}</ul>
    <p class="hint">Обведённое зелёным — последнее задание урока (вкладка «Конец урока»). У заданий с пунктиром — подсказка при наведении: откуда слова.</p>
    <div class="tw"><table class="mt lv">
      <thead><tr><th>№</th><th>Кружок</th><th>Что нового</th><th>Задания по порядку</th><th title="Сложность пазла и игр, 1–3">Сл.</th></tr></thead>
      <tbody>${rows}</tbody></table></div>
    <h3 class="mh3">Откуда слова и карточки</h3>
    <ul class="rules">
      <li><b>Найди картинку, Перетащи к тени</b>: верная картинка — слово задания; две другие — слова той же темы, наугад.</li>
      <li><b>Что лишнее?</b>: три картинки темы и одна из темы другой группы (животные ↔ вещи), наугад.</li>
      <li><b>Обведи первую букву</b> (уровень 1): первая буква нового слова поверх его картинки; букву не называют, звучит слово.</li>
      <li><b>Повтор слова уровня 1</b> («Найди картинку» в уроках букв): пройденное слово; если у ребёнка были ошибки — в 7 случаях из 10 слово с ошибкой.</li>
      <li><b>Найди букву, С какой буквы?</b>: эта буква и две из пройденных; пока пройденных меньше двух — следующие по порядку. Слово в «С какой буквы?» — одно из слов-примеров буквы, наугад.</li>
      <li><b>Найди сочетание, Каких букв не хватает?</b>: так же, из сочетаний.</li>
      <li><b>Дождь, парочки, гонки</b>: сначала свои слова кружка, недостающие — из добора; сколько слов, решает сложность (вкладка «Сложность и монеты»). Дождь и гонки ставят первыми слова, в которых ребёнок ошибался.</li>
      <li><b>Шарики</b>: слова из 3–4 букв. Уровень 1 — пройденные слова темы, потом все пройденные; уровень 2 — слова-примеры буквы, потом пройденных букв; уровень 3 — слова группы, потом пройденных сочетаний, из 5 букв — только если не хватает. На каждом шарике одна буква, на уровне 3 буквы сочетания тоже.</li>
    </ul>`;
}

/* ================= tab «Конец урока» ================= */
const END_RULE = {
  words: 'Пазл из одного из четырёх новых слов, наугад.',
  shape: 'Стикерный дождь: урок без пазла кончается дождём. Свои слова — слова урока: в первый раз слова 1–4 темы, во второй — все 8; обманки — пройденные слова.',
  review: 'Своего финала нет: последнее — обычное задание. Финал темы — следующий кружок, гонки.',
  letter: 'Стикерный дождь на картинках, не на буквах: голос называет слова этой буквы, потом слова пройденных букв; обманки — слова уровня 1.',
  letters: 'Своего финала нет: последнее — повтор слова уровня 1 (если пройденных слов нет — «С какой буквы?»). Финал группы — гонки.',
  chunk: 'Пазл из второго слова-примера — того, что было во втором «Каких букв не хватает?».',
  chunkreview: 'Своего финала нет: последнее — «Найди сочетание» с сочетанием прошлой группы (в первой группе — со вторым сочетанием этой). Дальше — парочки и гонки.',
};
const tally = m => [...m].map(([k, v]) => m.size > 1 ? `${esc(k)} <span class="dim">×${v}</span>` : esc(k)).join('<br>');
const CHEAPEST = Math.min(...Object.values(STICKERS).map(st => st.price));
function starRanges() {   // starsFor over 0..20 mistakes, as ranges: "0–1 → 3"
  const out = [];
  for (let m = 0; m <= 20; m++) { const s = starsFor(m), last = out[out.length - 1]; if (last && last.s === s) last.to = m; else out.push({ s, from: m, to: m }); }
  return out.map((o, i) => `<tr><td>${i === out.length - 1 ? `${o.from} и больше` : o.from === o.to ? o.from : `${o.from}–${o.to}`}</td><td class="st3" aria-label="${o.s} из 3"><b>${'★'.repeat(o.s)}</b>${'★'.repeat(3 - o.s)}</td></tr>`).join('');
}
function renderEnd() {
  const kinds = new Map();
  PATHS.forEach(([tr, n]) => TRACKS[tr].lessons.forEach((ls, i) => {
    if (ls.kind === 'game') return;
    const plan = planLesson(tr, i, knownBefore(tr, i)), last = plan.tasks[plan.tasks.length - 1], nx = TRACKS[tr].lessons[i + 1];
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
      <li>Повторения своего финала не имеют: после них на дорожке игра — гонки, на уровне 3 — парочки и гонки.</li>
      <li>Кружок игры — одна игра целиком; после неё сразу экран награды.</li>
    </ul>
    <p class="hint">Таблица собрана из всех кружков дорожек тем же кодом, что у игры: «Последнее задание» и «Следом на дорожке» посчитаны, правило — словами.</p>
    <div class="tw"><table class="mt">
      <thead><tr><th>Вид урока</th><th>Уровень</th><th>Кружков</th><th>Последнее задание</th><th>Следом на дорожке</th><th>Правило</th></tr></thead>
      <tbody>${rows}</tbody></table></div>
    <h3 class="mh3">Экран награды — после каждого кружка</h3>
    <div class="cols">
      <div><table class="mt sm"><thead><tr><th>Ошибок</th><th>Звёзды</th></tr></thead><tbody>${starRanges()}</tbody></table></div>
      <ul class="rules">
        <li><b>Звёзды</b> — за ошибки этого раза. Ошибка — неверное нажатие или неверная обводка в задании-вопросе (Найди, тень, лишнее, буквы, сочетания, обводка); в пазле и играх ошибок нет, поэтому кружок игры — всегда три звезды. Кружок на дорожке хранит лучший результат.</li>
        <li><b>Монеты</b>: +${ECON.task} за верный ответ и ещё +${ECON.firstTry}, если в задании не было ошибки; +${ECON.lessonFirst} за первое прохождение урока (у кружка игры этого бонуса нет — у игр свои монеты). На экране — весь запас, монеты урока падают в него «+N».</li>
        <li><b>Stick</b> появляется, когда монет не меньше самого дешёвого стикера (${CHEAPEST}) и в каком-то альбоме есть стикер по карману (закрытые подпиской не в счёт). Ведёт в альбом темы урока, если там хватает на стикер; иначе — в открытый последним; иначе — в первый альбом, где хватает.</li>
        <li><b>Play</b> — следующий кружок дорожки; после последнего — дорожка.</li>
        <li><b>Уровень пройден</b> (кружок, которым уровень пройден впервые): кубок с номером уровня, лучи, фейерверк, своя реплика.</li>
        <li>Что говорит голос — <a href="/admin/tasks/">«Задания»</a> → «Игры и конец урока».</li>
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
    notes.push('Спека уровня 3 (<code>Specs/levels/level-3.md</code>, 3) ставит в группу 6 «th · qu», а «ck» и «ng» переносит на уровень 4 (решено 2026-11-11: для 5 лет рано). В игре группа 6 пока «ck · ng».');
  if (T.lessons[0] && T.lessons[0].kind === 'chunk')
    notes.push('Урока 0 «Две буквы — один звук» (level-3.md, 4) в игре нет: дорожка начинается сразу с первого сочетания.');
  let rows = '';
  groups.forEach((cis, g) => {
    const is = T.islands[g], ks = kindsOf(cis), hasLines = is.lessons.some(l => l.kind === 'game' && l.game === 'lines');
    rows += `<tr class="isl"><td colspan="6">Группа ${g + 1}: ${esc(is.label)} <span class="dim">· ${ks.map(k => TEAM_KINDS[k] || '?').join(' и ')} · сложность ${is.lessons[0].level} · ${hasLines ? 'с шариками' : 'без шариков'}</span></td></tr>`;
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
        <td>${esc(TEAM_KIND[kind] || '—')}</td><td>${words}</td><td>${pool}<br><span class="dim">кружок ${li + 1}</span></td></tr>`;
    });
  });
  return `
    <h2 class="mh2">Как выбираются сочетания (sh, ch, ck) и дифтонги</h2>
    ${notes.map(x => `<p class="note">${x}</p>`).join('')}
    <ul class="rules">
      <li>Все сочетания — один список (<code>CHUNKS</code> в <code>web/js/data.js</code>). Его порядок решает всё: что идёт раньше, что стоит в паре, какая сложность у игр, какие варианты даёт «Найди».</li>
      <li>Группа — два соседних сочетания списка: ${groups.map(cis => cis.map(ci => CHUNKS[ci][0]).join(' · ')).join(', ')}.</li>
      <li>Порядок — от частых и легко слышимых звуков к трудным, и каждая группа — один тип звука: ${groups.map(cis => `${cis.map(ci => CHUNKS[ci][0]).join(' · ')} — ${kindsOf(cis).map(k => TEAM_KINDS[k] || '?').join(' и ')}`).join('; ')}.</li>
      <li>Согласное сочетание — две буквы, один согласный звук (sh в ship). Дифтонг — гласный звук, который скользит от одного к другому (oy в boy); долгая гласная — один протяжный звук (ee в bee); гласная + r — звук, где r не слышна отдельно (ar в car).</li>
      <li>Голос говорит звук сочетания, не названия букв («shh», не «эс-эйч»). У каждого сочетания два слова-примера с картинкой; в слове сочетание выделено, в «Каких букв не хватает?» на его месте пропуск.</li>
      <li>В группе: первое сочетание, второе, шарики, повторение (оба сочетания и одно прошлое), парочки, гонки. Сложность игр: ${islandLevels('lvl2')}.</li>
      <li>Шарики: на каждом шарике одна буква, буквы сочетания тоже (ship = s·h·i·p); сочетание выделено в подписи под картинкой. ${LINES_RULE()}</li>
      <li>Варианты в «Найди сочетание» и «Каких букв не хватает?»: это сочетание и два из пройденных; пока пройденных меньше двух — следующие по списку, ещё не пройденные (серые в таблице).</li>
      <li>Парочки: ${count(lvOf(MEM_LEVELS, 2)[0] * lvOf(MEM_LEVELS, 2)[1] / 2, 'пара', 'пары', 'пар')} на сложности 2 — четыре слова группы; ${count(lvOf(MEM_LEVELS, 3)[0] * lvOf(MEM_LEVELS, 3)[1] / 2, 'пара', 'пары', 'пар')} на сложности 3 — ещё слова пройденных сочетаний. Гонки: на воротах слова группы, потом пройденных сочетаний; обманка — слово другого сочетания.</li>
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
  ].join('');
  const where = PATHS.map(([tr, n]) => `<li>Уровень ${n} (${WHAT[tr] || tr}), по ${tr === 'main' ? 'темам' : 'группам'}: ${islandLevels(tr)}.</li>`).join('');
  const byRarity = r => uniq(Object.values(STICKERS).filter(st => st.rarity === r).map(st => st.price)).join(' / ');
  const all = Object.values(STICKERS), total = all.reduce((a, st) => a + st.price, 0);
  const coins = [
    ['Старт', `${ECON.start}`, 'ровно один обычный стикер: первая покупка открывает первый альбом'],
    ['Верный ответ', `${ECON.task}`, `и ещё +${ECON.firstTry}, если в задании не было ошибки`],
    ['Пазл', ECON.puzzle.join(' / '), 'по сложности 1 / 2 / 3'],
    ['Парочки', ECON.pairs.join(' / '), 'по сложности 1 / 2 / 3'],
    ['Шарики', ECON.lines.join(' / '), 'по сложности 1 / 2 / 3'],
    ['Гонки', `до ${ECON.race.max.join(' / ')}`, `по монете за каждую подобранную на дороге; на финише не меньше ${ECON.race.min}`],
    ['Стикерный дождь', `${ECON.rain.catch} за карточку`, `+${ECON.rain.bonus} за ${ECON.rain.series} подряд без промаха; если время вышло — не меньше ${ECON.rain.min}`],
    ['Первое прохождение урока', `${ECON.lessonFirst}`, 'не у кружка игры'],
    ['Первый заход за день', `${ECON.daily}`, ''],
  ].map(([a, b, c]) => `<tr><td><b>${a}</b></td><td class="num">${b}</td><td>${c}</td></tr>`).join('');
  return `
    <h2 class="mh2">Сложность и монеты</h2>
    <p class="hint">Каждый урок и кружок игры несёт сложность 1–3 (столбец «Сл.» во вкладке «Уровни»); по ней пазл и игры берут числа из этих лестниц (<code>web/js/data.js</code>).</p>
    <div class="tw"><table class="mt">
      <thead><tr><th>Игра</th><th>Сложность 1</th><th>Сложность 2</th><th>Сложность 3</th></tr></thead>
      <tbody>${ladder}</tbody></table></div>
    <ul class="rules">
      ${where}
      <li>Дождь: ${RAIN.catches} поимок за игру, не дольше ${RAIN.maxTime} с; слово звучит ещё раз через ${RAIN.again} с, подсказка через ${RAIN.hint} с, нужная карточка появляется не реже, чем раз в ${RAIN.gap} с.</li>
      <li>Гонки: трасса ${RACE.len} px; скорость без нажатий ${RACE.rest} px/с, с быстрыми нажатиями до ${RACE.top} px/с.</li>
    </ul>
    <h3 class="mh3">Монеты</h3>
    <div class="tw"><table class="mt">
      <thead><tr><th>За что</th><th>Монет</th><th>Как</th></tr></thead>
      <tbody>${coins}</tbody></table></div>
    <p class="hint">Стикеры: обычный ${byRarity('common')}, редкий ${byRarity('rare')}, особый ${byRarity('special')}; всего ${count(all.length, 'стикер', 'стикера', 'стикеров')} на ${total} монет.</p>`;
}

/* ---- the page ---- */
const RENDER = { levels: renderLevels, end: renderEnd, teams: renderTeams, ladder: renderLadder };
function start(data) {
  $('#me').innerHTML = `${esc(data.me)} · <a href="/account/">аккаунт</a>`;
  $('#main').innerHTML = `
    <h1>Механика</h1>
    <p class="lead">Правила игры — для балансировки. Каждый кружок собирает тот же модуль, что и игра (<code>web/js/rules.js</code>); дорожки, сочетания, сложность и монеты — из <code>web/js/data.js</code> игры на сайте. Здесь правила только видны: меняются они правкой кода игры, новой версией.</p>
    <nav class="trow" id="tabs" aria-label="Вкладки"></nav>
    <section id="tab"></section>`;
  $('#tabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (!b) return; F.tab = b.dataset.tab; saveFilter(); render(); };
  $('#tab').onclick = e => {
    const b = e.target.closest('[data-level]');
    if (b) { F.level = b.dataset.level; saveFilter(); render(); return; }
    if (e.target.closest('#reroll')) render();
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
