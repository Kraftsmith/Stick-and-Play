// /admin/: the administration of the game (Specs/features/admin.md). One section so far, "Реплики" (3): every line the
// game says, its clip and how it was recorded (api/_voicelines.js, written by app/voice.js), with the marks "sounds
// wrong" kept on the server. Access is decided by the server on every request (2); this page only shows its answer.
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LANG_NAMES = { ru: 'Русский', en: 'English', de: 'Deutsch', fr: 'Français', uk: 'Українська', es: 'Español', it: 'Italiano' };
const TAGS = { ru: 'ru-RU', en: 'en-US', de: 'de-DE', fr: 'fr-FR', uk: 'uk-UA', es: 'es-ES', it: 'it-IT' };
// the tones of app/voice-ru.js
const TONES = { joy: 'радостно', invite: 'приглашение', ask: 'вопрос', gentle: 'мягко', mystery: 'таинственно', explain: 'объяснение', quiet: 'тихо', plain: 'приветливо' };
const WHO = { '': 'мама или папа (по умолчанию)', mom: 'мама', dad: 'папа', grandma: 'бабушка', grandpa: 'дедушка' };
const clipUrl = clip => `/play/audio/voice/${clip}.mp3`;
const isSound = text => /^\/[a-z]+\/$/.test(text);   // a letter's sound: the game has no fallback voice for it (phonics.md, rule 1)
const plain = s => String(s || '').toLowerCase().replace(/\u0301/g, '');
const groupsOf = l => [l.g, ...(l.also || [])];   // "star": a word and a shape
const when = at => new Date(at).toLocaleString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

let D = null;                 // { voices, lines, me }
let BY = new Map();           // key -> line
const marks = new Map();      // key -> { key, clip, note, by, at }
let openKey = null;
const FILTER_KEY = 'admin-lines-filter';   // this browser only: what the list showed last time
const F = Object.assign({ lang: 'all', group: '', noclip: false, marked: false, q: '' }, JSON.parse(localStorage.getItem(FILTER_KEY) || '{}'));
const saveFilter = () => localStorage.setItem(FILTER_KEY, JSON.stringify(F));

async function call(method, path, body) {
  const res = await fetch(path, { method, credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  let data = null; try { data = await res.json(); } catch (e) {}
  return { status: res.status, data };
}

// a link from "Задания" (/admin/#line=<key>): the list shows that line, open
function lineFromLink() {
  const m = /^#line=(.+)$/.exec(location.hash), l = m && BY.get(decodeURIComponent(m[1]));
  if (!l) return null;
  Object.assign(F, { lang: l.lang, group: '', noclip: false, marked: false, q: l.text });
  openKey = l.k; return l.k;
}
function start(data) {
  D = data;
  BY = new Map(D.lines.map(l => [l.k, l]));
  data.marks.forEach(m => marks.set(m.key, m));
  const linked = lineFromLink();
  $('#me').innerHTML = `${esc(D.me)} · <a href="/account/">аккаунт</a>`;
  $('#main').innerHTML = `
    <h1>Реплики</h1>
    <p class="lead">Всё, что говорит игра: текст, клип и как он записан. Список — на момент последнего запуска <code>app/voice.js</code>; клипы — те же файлы, что звучат в игре на сайте.</p>
    <section class="sum" id="sum"></section>
    <section class="tools">
      <div class="trow"><input id="q" type="search" placeholder="Поиск по тексту или заметке" value="${esc(F.q)}" aria-label="Поиск">
        <select id="group" aria-label="Группа"></select></div>
      <div class="trow" id="langs"></div>
      <div class="trow">
        <label class="chk"><input type="checkbox" id="noclip" ${F.noclip ? 'checked' : ''}> Без клипа</label>
        <label class="chk"><input type="checkbox" id="marked" ${F.marked ? 'checked' : ''}> Отмеченные</label>
        <span class="sp"></span><span class="count" id="count"></span>
      </div>
      <div class="trow">
        <button class="abtn" id="all">▶ Все показанные</button><button class="abtn" id="stop">■ Стоп</button>
        <span class="sp"></span>
        <button class="abtn" id="copy">Скопировать для перезаписи</button><button class="abtn" id="file">Скачать marked.txt</button>
      </div>
      <p class="hint" id="msg" role="status"></p>
    </section>
    <section class="list" id="list"></section>`;
  $('#q').oninput = e => { F.q = e.target.value; saveFilter(); renderList(); };
  $('#group').onchange = e => { F.group = e.target.value; saveFilter(); renderList(); };
  $('#noclip').onchange = e => { F.noclip = e.target.checked; saveFilter(); renderList(); };
  $('#marked').onchange = e => { F.marked = e.target.checked; saveFilter(); renderList(); };
  $('#all').onclick = playAll;
  $('#stop').onclick = stop;
  $('#copy').onclick = copyMarked;
  $('#file').onclick = downloadMarked;
  $('#list').onclick = onListClick;
  $('#list').onchange = onListChange;
  renderSummary(); renderFilters(); renderList();
  if (linked) { const row = $('#list').querySelector('.ln.open'); if (row) row.scrollIntoView({ block: 'center' }); }
}

// ---- the summary of each language (3.2)
function renderSummary() {
  const langs = [...new Set(D.lines.map(l => l.lang))];
  $('#sum').innerHTML = langs.map(lang => {
    const ls = D.lines.filter(l => l.lang === lang), clips = ls.filter(l => l.clip).length, v = D.voices[lang];
    const marked = ls.filter(l => marks.has(l.k)).length;
    return `<div class="scard"><b>${LANG_NAMES[lang] || lang}</b>
      <div class="snum"><span>строк <b>${ls.length}</b></span><span>с клипом <b>${clips}</b></span>
        <span class="${clips < ls.length ? 'warn' : ''}">голос устройства <b>${ls.length - clips}</b></span><span class="${marked ? 'flag' : ''}">отмечено <b>${marked}</b></span></div>
      <div class="svoice">${v ? `Голос: ${esc(v.about)} · <a href="https://elevenlabs.io/voices/${esc(v.id)}" target="_blank" rel="noopener">${esc(v.id)}</a><br>Модель: <code>${esc(v.model)}</code>` : 'Голоса в ElevenLabs нет: всё читает голос устройства'}</div></div>`;
  }).join('');
}
function renderFilters() {
  const langs = [...new Set(D.lines.map(l => l.lang))];
  if (F.lang !== 'all' && !langs.includes(F.lang)) F.lang = 'all';
  $('#langs').innerHTML = [['all', 'Все языки'], ...langs.map(l => [l, LANG_NAMES[l] || l])]
    .map(([k, label]) => `<button class="chip ${F.lang === k ? 'on' : ''}" data-lang="${k}">${label}</button>`).join('');
  $('#langs').onclick = e => { const b = e.target.closest('[data-lang]'); if (!b) return; F.lang = b.dataset.lang; saveFilter(); renderFilters(); renderList(); };
  const groups = [...new Set(D.lines.filter(l => F.lang === 'all' || l.lang === F.lang).flatMap(groupsOf))];
  if (F.group && !groups.includes(F.group)) F.group = '';
  $('#group').innerHTML = `<option value="">Все группы</option>` + groups.map(g => `<option ${g === F.group ? 'selected' : ''}>${esc(g)}</option>`).join('');
}

// ---- the list (3.3, 3.4)
function shown() {
  const q = plain(F.q.trim());
  return D.lines.filter(l => (F.lang === 'all' || l.lang === F.lang) && (!F.group || groupsOf(l).includes(F.group)) && (!F.noclip || !l.clip)
    && (!F.marked || marks.has(l.k)) && (!q || plain(l.text).includes(q) || plain(l.note).includes(q) || plain((marks.get(l.k) || {}).note).includes(q)));
}
function rowHtml(l) {
  const m = marks.get(l.k), stale = m && m.clip !== l.clip;
  return `<div class="ln ${m ? 'marked' : ''} ${openKey === l.k ? 'open' : ''}" data-k="${esc(l.k)}">
    <button class="play" data-play="${l.clip ? 'clip' : 'device'}" title="${l.clip ? 'Клип' : 'Голос браузера: клипа нет'}" aria-label="Слушать">▶</button>
    <span class="lg">${l.lang}</span>
    <button class="tx" data-toggle aria-expanded="${openKey === l.k}">${esc(l.text)}${m && m.note ? `<small class="mnote">⚑ ${esc(m.note)}</small>` : ''}</button>
    <span class="gr">${esc(groupsOf(l).join(', '))}</span>
    <span class="st">${l.clip ? '<span class="ok">клип</span>' : '<span class="warn">голос устройства</span>'}${m ? `<span class="flag" title="Звучит не так">⚑${stale ? ' перезаписан' : ''}</span>` : ''}</span>
  </div>${openKey === l.k ? `<div class="det">${detailHtml(l)}</div>` : ''}`;
}
function renderList() {
  const rows = shown();
  $('#count').textContent = `Показано ${rows.length} из ${D.lines.length}`;
  $('#list').innerHTML = rows.length ? rows.map(rowHtml).join('') : '<p class="empty">Ничего не нашлось.</p>';
}
function rerenderRow(key) {
  const row = $('#list').querySelector(`.ln[data-k="${CSS.escape(key)}"]`);
  if (!row) return;
  if (row.nextElementSibling && row.nextElementSibling.classList.contains('det')) row.nextElementSibling.remove();
  row.insertAdjacentHTML('afterend', rowHtml(BY.get(key)));
  row.remove();
}

// ---- how a line is recorded (3.5)
function siblings(l) {
  if (l.ids) return D.lines.filter(x => x !== l && x.ids && x.ids[0] === l.ids[0] && (x.who ?? null) === (l.who ?? null));
  // an English word comes as "sheep", "sheep." and "sheep!": the same word with another intonation
  const base = l.text.replace(/[.!,]$/, '');
  return D.lines.filter(x => x !== l && x.lang === l.lang && x.g === l.g && x.text.replace(/[.!,]$/, '') === base);
}
function detailHtml(l) {
  const v = D.voices[l.lang], rq = l.req || {}, s = rq.voice_settings;
  const rows = [];
  rows.push(['Клип', l.clip ? `<code>audio/voice/${esc(l.clip)}.mp3</code>`
    : isSound(l.text) ? '<span class="warn">нет: без клипа игра молчит</span>' : '<span class="warn">нет: в игре читает голос устройства</span>']);
  rows.push(['Голос', v ? `${esc(v.about)} · <a href="https://elevenlabs.io/voices/${esc(v.id)}" target="_blank" rel="noopener">${esc(v.id)}</a>` : 'у языка нет голоса в ElevenLabs']);
  if (rq.model_id) rows.push(['Модель', `<code>${esc(rq.model_id)}</code> · ${rq.language_code ? `язык передаётся (<code>${esc(rq.language_code)}</code>)` : 'язык модель берёт из текста'}`]);
  if (s) rows.push(['Настройки', [`стабильность ${s.stability}`, s.similarity_boost != null && `похожесть ${s.similarity_boost}`, s.style != null && `стиль ${s.style}`,
    s.speed != null && `скорость ${s.speed}`, s.use_speaker_boost && 'усиление голоса'].filter(Boolean).join(' · ')]);
  if (rq.text) rows.push(['В модель ушло', `<span class="say">${esc(rq.text)}</span>${l.lang === 'ru' ? ' <small>знак над гласной — ударение</small>' : ''}`]);
  if (rq.next_text) rows.push([l.cont ? 'Продолжение фразы' : 'Тон', `${l.tone ? `<b>${TONES[l.tone] || esc(l.tone)}</b>: ` : ''}«${esc(rq.next_text.trim())}» <small>модель слышит после реплики, но не произносит</small>`]);
  if (rq.previous_text) rows.push(['Перед репликой', `«${esc(rq.previous_text)}» <small>модель слышит до реплики, но не произносит</small>`]);
  if (l.take) rows.push(['Дубль', esc(l.take)]);
  if (l.note) rows.push(['Как должна звучать', esc(l.note)]);
  if (l.err) rows.push(['Ошибка', `<span class="warn">${esc(l.err)}</span>`]);
  const where = [esc(groupsOf(l).join(', '))];
  if (l.ids) where.push(`фраза ${l.ids.map(id => `<code>${esc(id)}</code>`).join(', ')} в <code>web/js/phrases.js</code>`);
  if (l.who != null) where.push(`обращение: ${WHO[l.who] || esc(l.who)}`);
  if (l.uses && l.uses.length) where.push(`говорит ${l.uses.map(f => `<code>${esc(f)}</code>`).join(', ')}`);
  rows.push(['Где звучит', where.join(' · ')]);
  const sib = siblings(l);
  if (sib.length) rows.push([l.ids ? 'На других языках' : 'Другие варианты', `<div class="sibs">${sib.map(x => `<div class="sib" data-k="${esc(x.k)}">
    <button class="play" data-play="${x.clip ? 'clip' : 'device'}" aria-label="Слушать">▶</button><span class="lg">${x.lang}</span><span>${esc(x.text)}</span></div>`).join('')}</div>`]);
  const m = marks.get(l.k), stale = m && m.clip !== l.clip;
  return `<div class="dhear">
      <button class="abtn" data-play="clip" ${l.clip ? '' : 'disabled'}>▶ Клип</button>
      <button class="abtn" data-play="device" ${isSound(l.text) ? 'disabled' : ''}>▶ Голос браузера</button>
      <small>В игре строку без клипа читает голос устройства; голос браузера похож на него, но не совпадает.</small>
    </div>
    <dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
    <div class="mk">
      <label class="chk big"><input type="checkbox" data-mark ${m ? 'checked' : ''}> Звучит не так</label>
      <textarea data-note maxlength="1000" rows="2" placeholder="Что не так: ударение, интонация, лишнее слово…">${esc(m ? m.note : '')}</textarea>
      <div class="trow"><button class="abtn main" data-save>Сохранить</button><span class="hint" data-msg>${m ? `Отмечено: ${esc(m.by)}, ${when(m.at)}` : ''}</span></div>
      ${stale ? '<p class="warn">Клип перезаписан после отметки: послушайте ещё раз и снимите отметку, если теперь звучит верно.</p>' : ''}
    </div>`;
}

// ---- marks (3.6)
async function setMark(key, note) {
  const r = await call('PUT', '/api/admin/marks', { key, note }).catch(() => ({ status: 0 }));
  if (r.status !== 200 || !r.data || !r.data.mark) return failed(r);
  marks.set(key, r.data.mark); return true;
}
async function dropMark(key) {
  const r = await call('DELETE', '/api/admin/marks', { key }).catch(() => ({ status: 0 }));
  if (r.status !== 200) return failed(r);
  marks.delete(key); return true;
}
function failed(r) {
  if (r.status === 401 || r.status === 403) { location.reload(); return false; }
  say('Не сохранилось: сервер не ответил. Попробуйте ещё раз.', true); return false;
}
function say(text, bad) { const m = $('#msg'); m.textContent = text; m.classList.toggle('err', !!bad); }
async function onListChange(e) {
  if (!e.target.matches('[data-mark]')) return;
  const det = e.target.closest('.det'), key = det.previousElementSibling.dataset.k;
  e.target.disabled = true;
  const ok = e.target.checked ? await setMark(key, det.querySelector('[data-note]').value) : await dropMark(key);
  if (!ok) e.target.checked = !e.target.checked;
  rerenderRow(key); renderSummary();
}
async function saveNote(det) {
  const key = det.previousElementSibling.dataset.k, b = det.querySelector('[data-save]');
  b.disabled = true;
  if (await setMark(key, det.querySelector('[data-note]').value)) { rerenderRow(key); renderSummary(); say('Сохранено.'); }
  else b.disabled = false;
}
const markedLines = () => D.lines.filter(l => marks.has(l.k));
// the file of `node app/voice.js --redo <file>`: lang, tab, text (what it reads), tab, what is wrong
const redoText = () => markedLines().map(l => [l.lang, l.text, (marks.get(l.k).note || '').replace(/\s+/g, ' ')].join('\t')).join('\n') + '\n';
// where the Clipboard API is refused (some web views, a page without focus): the old way, through a selected text box
function copyOld(text) {
  const t = document.createElement('textarea');
  t.value = text; t.readOnly = true; t.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
  document.body.append(t); t.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
  t.remove(); return ok;
}
async function copyMarked() {
  const n = markedLines().length, text = redoText();
  if (!n) return say('Отмеченных строк нет.');
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch (e) { ok = copyOld(text); }
  if (ok) say(`Скопировано строк: ${n}. Для перезаписи: node app/voice.js --redo marked.txt`);
  else say('Браузер не дал скопировать: скачайте файл.', true);
}
function downloadMarked() {
  if (!markedLines().length) return say('Отмеченных строк нет.');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([redoText()], { type: 'text/plain;charset=utf-8' }));
  a.download = 'marked.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---- listening (3.5, 3.7)
const audio = new Audio();
let playGen = 0;
function setNow(key) {
  document.querySelectorAll('.ln.now').forEach(r => r.classList.remove('now'));
  if (!key) return;
  const row = $('#list').querySelector(`.ln[data-k="${CSS.escape(key)}"]`);
  if (row) { row.classList.add('now'); row.scrollIntoView({ block: 'nearest' }); }
}
function stop() { playGen++; audio.pause(); if ('speechSynthesis' in window) speechSynthesis.cancel(); setNow(null); }
// resolves when the line has been heard (or cut short)
function hear(l, how) {
  return new Promise(done => {
    if (how === 'clip' && l.clip) {
      audio.onended = audio.onerror = () => done();
      audio.src = clipUrl(l.clip); audio.play().catch(() => done());
      return;
    }
    if (isSound(l.text) || !('speechSynthesis' in window)) return done();
    const u = new SpeechSynthesisUtterance(l.text);
    u.lang = TAGS[l.lang] || l.lang; u.rate = l.lang === 'en' ? 0.8 : 0.95; u.pitch = 1.15;   // as the game does (web/js/audio.js)
    const v = speechSynthesis.getVoices().find(x => x.lang.replace('_', '-').startsWith(l.lang));
    if (v) u.voice = v;
    u.onend = u.onerror = () => done();
    speechSynthesis.speak(u);
  });
}
async function hearOne(key, how) {
  stop(); const me = playGen, l = BY.get(key);
  setNow(key); await hear(l, how);
  if (me === playGen) setNow(null);
}
async function playAll() {
  stop(); const me = playGen;
  for (const l of shown()) {
    if (me !== playGen) return;
    setNow(l.k); await hear(l, l.clip ? 'clip' : 'device');
    await new Promise(r => setTimeout(r, 350));
  }
  if (me === playGen) setNow(null);
}
function onListClick(e) {
  const play = e.target.closest('[data-play]');
  if (play) { const holder = play.closest('[data-k]') || play.closest('.det').previousElementSibling; return hearOne(holder.dataset.k, play.dataset.play); }
  if (e.target.closest('[data-save]')) return saveNote(e.target.closest('.det'));
  const t = e.target.closest('[data-toggle]');
  if (t) { const key = t.closest('.ln').dataset.k, was = openKey; openKey = openKey === key ? null : key; if (was) rerenderRow(was); if (openKey) rerenderRow(openKey); }
}

// the filters stick right under the header, whatever its height (it wraps on a narrow window)
new ResizeObserver(([e]) => document.documentElement.style.setProperty('--bar', e.target.offsetHeight + 'px')).observe($('.abar'));

// ---- who may come in (admin.md 2): the server's answer decides
function gate(title, text, action) {
  $('#main').innerHTML = `<section class="gate"><h1>${title}</h1><p>${text}</p>${action}</section>`;
}
const first = await call('GET', '/api/admin/lines').catch(() => ({ status: 0, data: null }));
if (first.status === 401) gate('Войдите аккаунтом владельца', 'Админка открывается после входа на сайте — тем же аккаунтом, что в игре.', '<a class="abtn main" href="/login/?next=/admin/">Войти</a>');
else if (first.status === 403 && first.data && first.data.error === 'unverified') gate('Подтвердите адрес', 'Этот адрес есть в списке администраторов, но ещё не подтверждён кодом из письма.', '<a class="abtn main" href="/account/family/">Подтвердить адрес</a>');
else if (first.status === 403) gate('Нет доступа', 'У этого аккаунта нет доступа к админке.', '<a class="abtn" href="/account/">Аккаунт</a>');
else if (first.status !== 200 || !first.data || !first.data.lines) gate('Не загрузилось', 'Сервер не ответил. Попробуйте обновить страницу чуть позже.', '<button class="abtn" onclick="location.reload()">Обновить</button>');
else start(first.data);
