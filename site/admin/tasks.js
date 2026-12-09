// /admin/tasks/: the section "Задания" of the admin (Specs/features/admin.md 3а). Every task of the game with every word,
// letter and letter team: what the child sees and what the voice says, whole, as the game says it. The phrases come from
// the game's own web/js/says.js, the module the game builds them with, so this page plays exactly what the game on the
// site says. Access, as in "Реплики", is the server's answer to /api/admin/lines (2); it also brings the marks.
import { SAY, GAME, END, done, retry } from '/play/js/says.js';
import { SETS, THEMES, WORD_INFO, LETTERS, CHUNKS, CHUNK_WORD, SHAPES, TRACKS, pic, picOf, gapWord, markWord, isSound } from '/play/js/data.js';
import { PHRASES, PRAISE, phrase } from '/play/js/phrases.js';
import { VOICE } from '/play/js/gen/voice.js';
import { planLesson, knownBefore } from '/play/js/rules.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LANG_NAMES = { ru: 'Русский', de: 'Deutsch', fr: 'Français', uk: 'Українська', es: 'Español', it: 'Italiano', en: 'English' };
const TAGS = { ru: 'ru-RU', en: 'en-US', de: 'de-DE', fr: 'fr-FR', uk: 'uk-UA', es: 'es-ES', it: 'it-IT' };
const LANGS = Object.keys(PHRASES.find);   // the languages of the instructions
const plain = s => String(s || '').toLowerCase().replace(/́/g, '');
// the game's pictures are relative to /play/
const art = html => String(html).replace(/<img /g, '<img loading="lazy" ').replace(/src="(?!\/|https?:)/g, 'src="/play/');

const FILTER_KEY = 'admin-tasks-filter';   // this browser only: what the page showed last time
const F = Object.assign({ lang: 'ru', level: '2', type: '', q: '' }, JSON.parse(localStorage.getItem(FILTER_KEY) || '{}'));
if (!LANGS.includes(F.lang)) F.lang = LANGS[0];
const saveFilter = () => localStorage.setItem(FILTER_KEY, JSON.stringify(F));
const marks = new Map();   // "lang|text" -> { note, by, at }: the marks of "Реплики"

// the constructors of a part for says.js, in the language the page shows (the game's own are in audio.js)
const partOf = (id, kind) => { const p = phrase(id, F.lang, {}); return p ? [p[0], p[1], kind] : null; };
const V = { ph: id => partOf(id, 'i'), cheer: id => partOf(id, 'c'), en: t => [t, 'en'] };
const P0 = PRAISE[0];   // the game picks one of PRAISE at random; here the first

/* ---- what is in the levels, in the order of the paths ---- */
const WORDS1 = SETS.flatMap(s => THEMES[s.id].map(([w]) => w));
const ABC = TRACKS.abc.lessons.filter(l => l.kind === 'letter').map(l => l.li);
const TEAMS = TRACKS.lvl2.lessons.filter(l => l.kind === 'chunk').map(l => l.ci);
const teamWords = ci => CHUNKS[ci][2].map(([w]) => w);
// where a task comes in the lessons of the spec (the farm): its groups, from the game's own plans (web/js/rules.js)
const SPEC_NAME = TRACKS.main.islands.filter(is => is.lessons[0].kind === 'spec').map(is => `«${SETS.find(s => s.id === is.set.id).ru}»`).join(', ');
const SPEC_AT = {}, SPEC_GROUPS = [];   // task type -> the numbers of the groups it is in; every group
TRACKS.main.lessons.forEach((ls, i) => {
  if (ls.kind !== 'spec') return;
  const p = planLesson('main', i, knownBefore('main', i));
  p.groups.forEach(g => { SPEC_GROUPS.push(g.n); p.tasks.slice(g.from, g.to).forEach(t => { const a = SPEC_AT[t.t] || (SPEC_AT[t.t] = []); if (!a.includes(g.n)) a.push(g.n); }); });
});
const spec = t => { const ns = SPEC_AT[t] || []; return `${SPEC_NAME} по спеке — ${!ns.length ? 'нет' : ns.length === SPEC_GROUPS.length ? 'в каждой группе' : `${ns.length > 1 ? 'группы' : 'группа'} ${ns.join(', ')}`}`; };

/* ---- the screen, simplified ---- */
const SPK = '<span class="sspk" title="Кнопка «повторить»">🔊</span>';
const picW = w => art(picOf(w, (WORD_INFO[w] || CHUNK_WORD[w] || {}).e || ''));
const card = (html, ok, cls = '') => `<span class="mc ${cls} ${ok ? 'ok' : ''}">${html}</span>`;
const screen = (top, cards, cls = '') => `<div class="scr ${cls}"><div class="stop">${top}</div>${cards ? `<div class="sopts">${cards}</div>` : ''}</div>`;
// three cards as the game deals them: the right one and two from what came before on the path; while there are fewer
// than three, the next ones in order (letterPool in lessons.js, chunkPool in state.js). Here the last two before it.
function dealt(order, x) {
  const i = order.indexOf(x), ids = [...order.slice(0, i), x];
  for (let k = 0; ids.length < 3 && k < order.length; k++) if (!ids.includes(order[k])) ids.push(order[k]);
  const others = ids.filter(y => y !== x).slice(-2), at = i % 3;
  return [...others.slice(0, at), x, ...others.slice(at)];
}
const letterCards = li => dealt(ABC, li).map(y => card(LETTERS[y][0], y === li, 'letter')).join('');
const teamCards = ci => dealt(TEAMS, ci).map(y => card(CHUNKS[y][0], y === ci, 'letter two')).join('');
function wordCards(w) {   // the right picture and two more of its theme
  const t = THEMES[WORD_INFO[w].theme].map(([x]) => x), i = t.indexOf(w), o = [t[(i + 1) % t.length], t[(i + 2) % t.length]], at = i % 3;
  return [...o.slice(0, at), w, ...o.slice(at)].map(x => card(art(pic(WORD_INFO[x])), x === w, 'pic')).join('');
}
const big = (text, cls = '') => `<span class="big ${cls}">${esc(text)}</span>`;
const shapeSvg = si => `<svg class="shape" viewBox="0 0 600 600" aria-hidden="true"><path d="${SHAPES[si][1]}" fill="none" stroke="#b49a78" stroke-width="22" stroke-dasharray="34 22" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const game = (icon, text) => screen(`<span class="gicon">${icon}</span>`, `<span class="gtext">${esc(text)}</span>`, 'game');

/* ---- the tasks: { level, key, name, where, retry, rows() -> [{ label, screen, ask, after }] } ---- */
const ask = s => s.ask, after = s => s.after && done(V, s.after, P0);   // a question: what follows the answer, then praise
const TYPES = [
  // level 1: words
  { level: '1', key: 'wordIntro', name: 'Знакомство со словом', where: `${spec('intro')}, первое задание группы с новыми словами; остальные темы — урок слов: карточки в начале урока, свой кружок на дорожке; нажатие повторяет слово`,
    rows: () => WORDS1.map(w => ({ label: w, screen: screen(`${picW(w)}<b class="sw">${esc(w.toUpperCase())}</b>`), ask: ask(SAY.wordIntro(V, w)) })) },
  { level: '1', key: 'pick', name: 'Найди (картинку по слову)', where: `${spec('pick')}; остальные темы — урок слов, урок фигуры, повторение темы; в уроках букв — повтор слова («Найди картинку»)`, retry: true,
    rows: () => WORDS1.map(w => { const s = SAY.pick(V, w); return { label: w, screen: screen(`${SPK}<b class="sw">${esc(w.toUpperCase())}</b>`, wordCards(w)), ask: ask(s), after: after(s) }; }) },
  { level: '1', key: 'pair', name: 'Перетащи к тени', where: `${spec('pair')}; остальные темы — урок слов, урок фигуры, повторение темы`, retry: true,
    rows: () => WORDS1.map(w => { const s = SAY.pair(V, w); return { label: w, screen: screen(`${SPK}<span class="shadow">${picW(w)}</span>`, wordCards(w)), ask: ask(s), after: after(s) }; }) },
  { level: '1', key: 'odd', name: 'Что лишнее?', where: `${spec('odd')}, четыре картинки из спеки; остальные темы — урок фигуры, повторение темы, лишняя картинка — из альбома другого раздела (животные ↔ вещи)`, retry: true,
    rows: () => SETS.map(set => {
      const ins = THEMES[set.id].slice(0, 3).map(([w]) => w), other = SETS.find(s => s.group !== set.group), out = THEMES[other.id][0][0];
      const s = SAY.odd(V, out), cards = [...ins, out].map(w => card(art(pic(WORD_INFO[w])), w === out, 'pic')).join('');
      return { label: `${set.name}: лишнее — ${out}`, screen: screen(`${SPK}<span class="gicon">🤔</span>`, cards), ask: ask(s), after: after(s) };
    }) },
  { level: '1', key: 'traceWord', name: 'Обведи первую букву слова', where: `${spec('-')}: на уровне 1 обводят только фигуру (решение владельца в спеке); остальные темы, пока их уроки не приняты в спеке, — урок слов: буква поверх картинки, голос называет только слово`, retry: true,
    rows: () => WORDS1.map(w => { const s = SAY.traceWord(V, w); return { label: w, screen: screen(`<span class="tpic">${picW(w)}${big(w[0].toUpperCase())}</span>`, '', 'tr'), ask: ask(s), after: after(s) }; }) },
  { level: '1', key: 'traceShape', name: 'Обведи фигуру', where: `${spec('trace')}; остальные темы — урок фигуры (во второй раз фигура меньше и дважды), повторение темы`, retry: true,
    rows: () => SHAPES.map(([name], si) => { const s = SAY.traceShape(V, si); return { label: name, screen: screen(shapeSvg(si), '', 'tr'), ask: ask(s), after: after(s) }; }) },
  { level: '1', key: 'puzzle1', name: 'Пазл', where: `${spec('puzzle')}; остальные темы — последнее задание урока слов; после — «Супер!» и слово, без другой похвалы`,
    rows: () => WORDS1.map(w => { const s = SAY.puzzle(V, w); return { label: w, screen: screen(`<span class="pz">${picW(w)}</span>`), ask: ask(s), after: s.after }; }) },
  // level 2: letters
  { level: '2', key: 'letterIntro', name: 'Знакомство с буквой', where: 'урок буквы: карточка в начале урока, свой кружок на дорожке; нажатие повторяет',
    rows: () => ABC.map(li => ({ label: LETTERS[li][0], ask: ask(SAY.letterIntro(V, li)),
      screen: screen(big(LETTERS[li][0], 'solid'), LETTERS[li][1].map(([w, e]) => `<span class="lw">${art(picOf(w, e))}<small><b>${esc(w[0].toUpperCase())}</b>${esc(w.slice(1).toUpperCase())}</small></span>`).join('')) })) },
  { level: '2', key: 'traceLetter', name: 'Обведи букву', where: 'урок буквы, урок повторения', retry: true,
    rows: () => ABC.map(li => { const s = SAY.traceLetter(V, li, false); return { label: LETTERS[li][0], screen: screen(big(LETTERS[li][0]), '', 'tr'), ask: ask(s), after: after(s) }; }) },
  { level: '2', key: 'find', name: 'Найди букву', where: 'урок буквы, урок повторения', retry: true,
    rows: () => ABC.map(li => { const s = SAY.find(V, li); return { label: LETTERS[li][0], screen: screen(SPK, letterCards(li)), ask: ask(s), after: after(s) }; }) },
  { level: '2', key: 'first', name: 'С какой буквы?', where: 'урок буквы (дважды, с разными словами), урок повторения; слово — одно из слов-примеров буквы, выбрано один раз в плане урока, его картинка — на кружке дорожки', retry: true,
    rows: () => ABC.flatMap(li => LETTERS[li][1].map(([w, e]) => { const s = SAY.first(V, li, w); return { label: `${LETTERS[li][0]} · ${w}`, screen: screen(`${SPK}${art(picOf(w, e))}`, letterCards(li)), ask: ask(s), after: after(s) }; })) },
  // level 3: letter teams
  { level: '3', key: 'chunkIntro', name: 'Знакомство с сочетанием', where: 'урок сочетания: карточка в начале урока, свой кружок на дорожке; нажатие повторяет',
    rows: () => TEAMS.map(ci => ({ label: CHUNKS[ci][0], ask: ask(SAY.chunkIntro(V, ci)),
      screen: screen(big(CHUNKS[ci][0], 'solid'), CHUNKS[ci][2].map(([w, e]) => `<span class="lw">${art(picOf(w, e))}<small>${markWord(w, CHUNKS[ci][0])}</small></span>`).join('')) })) },
  { level: '3', key: 'traceTeam', name: 'Обведи буквы', where: 'урок сочетания, первое задание', retry: true,
    rows: () => TEAMS.map(ci => { const s = SAY.traceTeam(V, ci); return { label: CHUNKS[ci][0], screen: screen(big(CHUNKS[ci][0]), '', 'tr'), ask: ask(s), after: after(s) }; }) },
  { level: '3', key: 'chunk', name: 'Найди (звук → сочетание)', where: 'урок сочетания, повторение сочетаний', retry: true,
    rows: () => TEAMS.map(ci => { const s = SAY.chunk(V, ci); return { label: CHUNKS[ci][0], screen: screen(SPK, teamCards(ci)), ask: ask(s), after: after(s) }; }) },
  { level: '3', key: 'missing', name: 'Каких букв не хватает?', where: 'урок сочетания (с обоими словами), повторение', retry: true,
    rows: () => TEAMS.flatMap(ci => teamWords(ci).map(w => { const s = SAY.missing(V, w); return { label: `${CHUNKS[ci][0]} · ${w}`, screen: screen(`${SPK}${picW(w)}<b class="sw">${gapWord(w, CHUNKS[ci][0])}</b>`, teamCards(ci)), ask: ask(s), after: after(s) }; })) },
  { level: '3', key: 'traceInWord', name: 'Обведи буквы в слове', where: 'урок сочетания, повторение; обводятся только буквы сочетания', retry: true,
    rows: () => TEAMS.flatMap(ci => teamWords(ci).map(w => { const s = SAY.traceInWord(V, ci, w); return { label: `${CHUNKS[ci][0]} · ${w}`, screen: screen(`<span class="big word">${markWord(w, CHUNKS[ci][0])}</span>`, '', 'tr'), ask: ask(s), after: after(s) }; })) },
  { level: '3', key: 'puzzle3', name: 'Пазл', where: 'последнее задание урока сочетания; после — «Супер!» и слово',
    rows: () => TEAMS.flatMap(ci => teamWords(ci).map(w => { const s = SAY.puzzle(V, w); return { label: `${CHUNKS[ci][0]} · ${w}`, screen: screen(`<span class="pz">${picW(w)}</span>`), ask: ask(s), after: s.after }; })) },
  // the games and the end of a lesson: the same on every level, with a sample word
  { level: 'g', key: 'pairs', name: 'Парочки', where: `${spec('pairs')}; уровень 1 — урок-игра после урока слов; уровень 3 — урок-игра после повторения сочетаний`,
    rows: () => [
      { label: 'Сначала все карточки открыты', screen: game('🃏', 'карточки открыты, потом переворачиваются'), ask: GAME.pairs.preview(V) },
      { label: 'Начало', screen: game('🃏', 'карточки рубашкой вверх'), ask: GAME.pairs.ask(V) },
      { label: 'Открыта карточка (и промах)', screen: game('🐄', 'одна карточка открыта'), ask: GAME.pairs.open(V, 'cow') },
      { label: 'Пара найдена', screen: game('🐄🐄', 'две одинаковые'), ask: GAME.pairs.match(V, 'cow') },
      { label: 'Три промаха подряд', screen: game('👀', 'пара покачивается'), ask: GAME.pairs.hint(V) },
      { label: 'Все пары найдены', screen: game('🎉', 'конфетти'), ask: done(V, [], P0) },
    ] },
  { level: 'g', key: 'lines', name: 'Шарики', where: `${spec('lines')}; уровень 1 — урок-игра после урока фигуры; уровень 2 — после урока буквы; уровень 3 — после второго урока сочетания темы (не во всех темах)`,
    rows: () => [
      { label: 'Начало', screen: game('🟠', 'шарики на поле, карточки слов слева'), ask: [...GAME.lines.ask(V, false), ...GAME.lines.word(V, 'cat')] },
      { label: 'Начало, буквы по порядку (уровень 2)', screen: game('🔤', 'шарики с буквами'), ask: GAME.lines.ask(V, true) },
      { label: 'Обучение: рука показывает', screen: game('👆', 'рука на шарике, потом на клетке'), ask: [...GAME.lines.tap(V), ...GAME.lines.where(V)] },
      { label: 'Нажатие на карточку', screen: game('🐱', 'карточка слова'), ask: GAME.lines.word(V, 'cat') },
      { label: 'Слово собрано', screen: game('✨', 'шарики слова исчезают'), ask: GAME.lines.made(V, 'cat') },
      { label: 'Подсказка', screen: game('👀', 'нужный шарик подсвечен'), ask: GAME.lines.hint(V) },
      { label: 'Все слова собраны', screen: game('🎉', 'конфетти'), ask: done(V, [], P0) },
    ] },
  { level: 'g', key: 'race', name: 'Гонки', where: `${spec('race')}, последнее задание группы; остальные темы — урок-игра в конце темы, на всех уровнях`,
    rows: () => [
      { label: 'Начало и отсчёт', screen: game('🏎️', '3, 2, 1, GO! на экране'), ask: [...GAME.race.ask(V), ...GAME.race.count.map(V.en)] },
      { label: 'Ворота впереди (и мимо)', screen: game('🚧', 'ворота с картинками'), ask: GAME.race.word(V, 'cat') },
      { label: 'Проехал верные ворота', screen: game('✅', 'монеты'), ask: GAME.race.got(V, 'cat') },
      { label: 'Финиш первым', screen: game('🏆', 'кубок'), ask: GAME.race.finish(V, true, P0) },
      { label: 'Финиш не первым', screen: game('🏁', 'флаг'), ask: GAME.race.finish(V, false, P0) },
    ] },
  { level: 'g', key: 'rain', name: 'Стикерный дождь', where: `${spec('rain')}, последнее задание группы; остальные темы — последнее задание урока фигуры (уровень 1) и урока буквы (уровень 2)`,
    rows: () => [
      { label: 'Начало', screen: game('🌧️', 'карточки падают'), ask: GAME.rain.ask(V) },
      { label: 'Голос называет', screen: game('🐑', 'нужная карточка среди падающих'), ask: GAME.rain.call(V, 'sheep') },
      { label: 'Поймал', screen: game('🧺', 'карточка в корзинке'), ask: GAME.rain.got(V, 'sheep') },
      { label: 'Все пойманы', screen: game('🎉', 'конфетти'), ask: done(V, [], P0) },
    ] },
  { level: 'g', key: 'end', name: 'Экран награды', where: 'после каждой группы урока (урок без групп — одна группа), со звёздами группы; и после каждого 3-го задания группы (3-е, 6-е, 9-е…), если монет хватает на стикер',
    rows: () => [
      { label: 'Группа пройдена, урок дальше', screen: game('⭐🪙', 'звёзды группы, монеты, Play'), ask: END.group(V, P0) },
      { label: 'Урок пройден', screen: game('⭐🪙', 'звёзды последней группы, монеты и бонус за урок'), ask: END.lesson(V, false) },
      { label: 'Уровень пройден', screen: game('🎆', 'кубок уровня, последний урок уровня'), ask: END.lesson(V, true) },
      { label: 'Монет хватает на стикер', screen: game('🪙', 'кнопка Stick'), ask: END.canBuy(V) },
      { label: '3-е, 6-е, 9-е… задание группы, монет хватает на стикер', screen: game('⭐', 'звёзды задания, монеты, Stick и Play; без конфетти и похвалы'), ask: END.canBuy(V) },
    ] },
];
const LEVELS = [['1', 'Уровень 1 · слова'], ['2', 'Уровень 2 · буквы'], ['3', 'Уровень 3 · сочетания'], ['g', 'Игры и экран награды']];

/* ---- the page ---- */
let SHOWN = [];   // the rows on the screen: { id, ask, after }
function start(data) {
  data.marks.forEach(m => marks.set(m.key, m));
  $('#me').innerHTML = `${esc(data.me)} · <a href="/account/">аккаунт</a>`;
  $('#main').innerHTML = `
    <h1>Задания</h1>
    <p class="lead">Что видит ребёнок и что говорит голос в каждом задании, целой фразой, как в игре. Фразы собирает тот же модуль, что и игра (<code>web/js/says.js</code>). Карточки-обманки — пример: в игре их выбирает сама игра из пройденного. Нажатие на текст части открывает её в «Репликах», там её можно отметить.</p>
    <section class="tools">
      <div class="trow" id="langs"></div>
      <div class="trow" id="levels"></div>
      <div class="trow"><input id="q" type="search" placeholder="Поиск: слово, буква, сочетание" value="${esc(F.q)}" aria-label="Поиск">
        <select id="type" aria-label="Задание"></select></div>
      <div class="trow">
        <button class="abtn" id="all">▶ Все показанные</button><button class="abtn" id="stop">■ Стоп</button>
        <span class="sp"></span><span class="count" id="count"></span>
      </div>
    </section>
    <section id="list"></section>`;
  $('#q').oninput = e => { F.q = e.target.value; saveFilter(); renderList(); };
  $('#type').onchange = e => { F.type = e.target.value; saveFilter(); renderList(); };
  $('#all').onclick = playAll;
  $('#stop').onclick = stop;
  $('#list').onclick = onListClick;
  renderChips(); renderList();
}
function renderChips() {
  $('#langs').innerHTML = '<span class="tl">Язык инструкций</span>' + LANGS.map(l => `<button class="chip ${F.lang === l ? 'on' : ''}" data-lang="${l}">${LANG_NAMES[l] || l}</button>`).join('');
  $('#levels').innerHTML = LEVELS.map(([k, label]) => `<button class="chip ${F.level === k ? 'on' : ''}" data-level="${k}">${label}</button>`).join('');
  $('#langs').onclick = e => { const b = e.target.closest('[data-lang]'); if (!b) return; stop(); F.lang = b.dataset.lang; saveFilter(); renderChips(); renderList(); };
  $('#levels').onclick = e => { const b = e.target.closest('[data-level]'); if (!b) return; stop(); F.level = b.dataset.level; F.type = ''; saveFilter(); renderChips(); renderList(); };
  const types = TYPES.filter(t => t.level === F.level);
  if (F.type && !types.some(t => t.key === F.type)) F.type = '';
  $('#type').innerHTML = '<option value="">Все задания</option>' + types.map(t => `<option value="${t.key}" ${t.key === F.type ? 'selected' : ''}>${esc(t.name)}</option>`).join('');
}
const textOf = parts => (parts || []).filter(Boolean).map(p => p[0]).join(' ');
function renderList() {
  const q = plain(F.q.trim());
  SHOWN = [];
  let total = 0;
  const html = TYPES.filter(t => t.level === F.level && (!F.type || t.key === F.type)).map(t => {
    const all = t.rows(); total += all.length;
    const rows = all.filter(r => !q || plain(r.label).includes(q) || plain(textOf(r.ask) + ' ' + textOf(r.after)).includes(q));
    if (!rows.length) return '';
    return `<section class="ttype"><h2>${esc(t.name)} <small>${rows.length}</small></h2>
      <p>Где: ${esc(t.where)}.</p>
      ${t.retry ? `<div class="chain miss"><span class="lab">После ошибки</span>${hintChips()} <span class="plus">и фраза задания снова</span></div>` : ''}
      ${rows.map(rowHtml).join('')}</section>`;
  }).join('');
  $('#list').innerHTML = html || '<p class="empty">Ничего не нашлось.</p>';
  $('#count').textContent = `Показано ${SHOWN.filter(x => !x.hint).length} из ${total}`;   // the hint rows are not tasks
}
// the three hints after a mistake: the first one, the second, fast taps (quiz.js answerQ, says.js retry)
function hintChips() {
  const id = 'h' + SHOWN.length;
  const parts = [retry(V, [], 1, false)[0], retry(V, [], 2, false)[0], retry(V, [], 1, true)[0]];
  SHOWN.push({ id, hint: true, ask: parts });
  return parts.map((p, i) => chip(p, id, 'ask', i)).join('<span class="plus">·</span>');
}
function rowHtml(r) {
  const id = 'r' + SHOWN.length;
  SHOWN.push({ id, ask: r.ask, after: r.after });
  return `<div class="tk" data-row="${id}">
    ${r.screen}
    <div class="tkb"><h3>${esc(r.label)}</h3>
      ${chainHtml('Просит', r.ask, id, 'ask')}
      ${r.after ? chainHtml('После ответа', r.after, id, 'after') : ''}
    </div></div>`;
}
function chainHtml(label, parts, id, where) {
  return `<div class="chain"><span class="lab">${label}</span><button class="abtn sm" data-chain="${where}" data-of="${id}" title="Вся фраза подряд">▶ фраза</button>
    ${parts.map((p, i) => chip(p, id, where, i)).filter(Boolean).join('<span class="plus">+</span>')}</div>`;
}
function chip(p, id, where, i) {
  if (!p) return '';
  const [text, lang] = p, k = lang + '|' + text, clip = VOICE[k], m = marks.get(k);
  const st = clip ? '' : isSound(text) ? '<em class="warn" title="Без клипа игра звук буквы не произносит">молчит</em>' : '<em class="warn" title="Клипа нет: в игре читает голос устройства">голос устройства</em>';
  return `<span class="pt ${m ? 'marked' : ''}"><button class="pp" data-part="${i}" data-where="${where}" data-of="${id}" aria-label="Слушать: ${esc(text)}">▶</button><span class="lg">${lang}</span><a class="ptx" href="/admin/#line=${encodeURIComponent(k)}" title="Открыть в «Репликах»">${esc(text)}</a>${st}${m ? `<span class="flag" title="Звучит не так${m.note ? ': ' + esc(m.note) : ''}">⚑</span>` : ''}</span>`;
}

/* ---- listening: the parts one after another, without pauses, as the game does (audio.js say) ---- */
const audio = new Audio();
let gen = 0;
function setNow(id) {
  document.querySelectorAll('.tk.now').forEach(r => r.classList.remove('now'));
  const row = id && $(`.tk[data-row="${id}"]`);
  if (row) { row.classList.add('now'); row.scrollIntoView({ block: 'nearest' }); }
}
function stop() { gen++; audio.pause(); if ('speechSynthesis' in window) speechSynthesis.cancel(); setNow(null); }
function hearPart(p) {
  return new Promise(res => {
    const [text, lang] = p, clip = VOICE[lang + '|' + text];
    if (clip) { audio.onended = audio.onerror = () => res(); audio.src = `/play/audio/voice/${clip}.mp3`; audio.play().catch(() => res()); return; }
    if (isSound(text) || !('speechSynthesis' in window)) return res();   // a letter's sound has no device voice in the game either
    const u = new SpeechSynthesisUtterance(text);
    u.lang = TAGS[lang] || lang; u.rate = lang === 'en' ? 0.8 : 0.95; u.pitch = 1.15;   // as the game does (web/js/audio.js)
    const v = speechSynthesis.getVoices().find(x => x.lang.replace('_', '-').startsWith(lang));
    if (v) u.voice = v;
    u.onend = u.onerror = () => res();
    speechSynthesis.speak(u);
  });
}
async function hearParts(parts, g) {
  for (const p of (parts || []).filter(Boolean)) { if (g !== gen) return false; await hearPart(p); }
  return g === gen;
}
const pause = ms => new Promise(r => setTimeout(r, ms));
async function playAll() {
  stop(); const g = gen;
  for (const r of SHOWN.filter(x => !x.hint)) {
    setNow(r.id);
    if (!await hearParts(r.ask, g)) return;
    if (r.after) { await pause(500); if (!await hearParts(r.after, g)) return; }
    await pause(700); if (g !== gen) return;
  }
  setNow(null);
}
async function onListClick(e) {
  const b = e.target.closest('[data-chain], [data-part]');
  if (!b) return;
  const r = SHOWN.find(x => x.id === b.dataset.of); if (!r) return;
  stop(); const g = gen, parts = r[b.dataset.chain || b.dataset.where];
  setNow(r.hint ? null : r.id);
  await hearParts(b.dataset.part != null ? [parts[+b.dataset.part]] : parts, g);
  if (g === gen) setNow(null);
}

// the filters stick right under the header, whatever its height (it wraps on a narrow window)
new ResizeObserver(([e]) => document.documentElement.style.setProperty('--bar', e.target.offsetHeight + 'px')).observe($('.abar'));

// ---- who may come in (admin.md 2): the server's answer decides, as on the page of "Реплики"
function gate(title, text, action) { $('#main').innerHTML = `<section class="gate"><h1>${title}</h1><p>${text}</p>${action}</section>`; }
const first = await fetch('/api/admin/lines', { credentials: 'same-origin' }).then(async r => ({ status: r.status, data: await r.json().catch(() => null) })).catch(() => ({ status: 0, data: null }));
if (first.status === 401) gate('Войдите аккаунтом владельца', 'Админка открывается после входа на сайте — тем же аккаунтом, что в игре.', '<a class="abtn main" href="/login/?next=/admin/tasks/">Войти</a>');
else if (first.status === 403 && first.data && first.data.error === 'unverified') gate('Подтвердите адрес', 'Этот адрес есть в списке администраторов, но ещё не подтверждён кодом из письма.', '<a class="abtn main" href="/account/family/">Подтвердить адрес</a>');
else if (first.status === 403) gate('Нет доступа', 'У этого аккаунта нет доступа к админке.', '<a class="abtn" href="/account/">Аккаунт</a>');
else if (first.status !== 200 || !first.data || !first.data.marks) gate('Не загрузилось', 'Сервер не ответил. Попробуйте обновить страницу чуть позже.', '<button class="abtn" onclick="location.reload()">Обновить</button>');
else start(first.data);
