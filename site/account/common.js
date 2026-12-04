// What the account pages of the site share (Specs/features/account.md 3.8-3.10): their texts, the language, the parental
// code, the form of a child. The language is the browser's, if it is in LANGS. Nothing here is spoken.
import { text as accText } from '/play/js/acctext.js';
import { LANGS, deviceLang } from '/play/js/langs.js';
import { AVATARS, avatarOf } from '/play/js/avatars.js';
import { esc } from '/play/js/util.js';

export const lang = deviceLang();
export { LANGS, AVATARS, esc };
export const $ = s => document.querySelector(s);
export const pic = key => `<img src="/play/${avatarOf(key).img}" alt="" draggable="false">`;

const T = {
  en: { login: 'Log in', loginLead: 'One account for the whole family: the children, their stickers and progress are on every device.', home: 'Home', game: 'Play',
    first: 'Add the first player', turn: 'Turn the phone sideways to play.', family: 'Our family', lock: 'For grown-ups', tap: 'Tap in order:', back: 'Back', close: 'Close',
    players: 'Players', progress: 'Progress', premium: 'Premium', account: 'Account', del: 'Delete', save: 'Save', saved: 'Saved',
    delAsk: n => `Delete ${n || 'this player'}? The stickers and albums will be gone on all your devices.`, words: n => `${n} words`, most: n => `An account holds ${n} players.`,
    limitNote: 'The daily limit and the volumes are set in the game.', updated: 'saved', never: 'has not played yet',
    lv: ['Level 1: words', 'Level 2: letters', 'Level 3: letter teams'], of: (a, b) => `${a} of ${b}`, correct: 'Correct answers', wordsL: 'English words', lettersL: 'Letters', mistakes: 'Frequent mistakes',
    puzzles: 'Puzzles solved', pairs: 'Pairs games', lines: 'Lines games', races: 'Races', stickers: 'Stickers collected', today: 'Time today', min: n => `${n} min`,
    privacy: 'Privacy Policy', outGone: 'You are signed out.', free: 'Free plan', instructions: 'Instructions:', noAccounts: 'The sign-in is not available right now. Try again later.' },
  ru: { login: 'Вход', loginLead: 'Один аккаунт на всю семью: дети, их стикеры и прогресс — на каждом устройстве.', home: 'Главная', game: 'Играть',
    first: 'Добавьте первого игрока', turn: 'Чтобы играть, поверните телефон.', family: 'Наша семья', lock: 'Это для взрослых', tap: 'Нажмите по порядку:', back: 'Назад', close: 'Закрыть',
    players: 'Игроки', progress: 'Прогресс', premium: 'Премиум', account: 'Аккаунт', del: 'Удалить', save: 'Сохранить', saved: 'Сохранено',
    delAsk: n => `Удалить: ${n || 'этот игрок'}? Стикеры и альбомы пропадут на всех ваших устройствах.`, words: n => `слов: ${n}`, most: n => `В аккаунте до ${n} игроков.`,
    limitNote: 'Лимит времени и громкость меняются в игре.', updated: 'сохранено', never: 'ещё не играл',
    lv: ['Уровень 1: слова', 'Уровень 2: буквы', 'Уровень 3: сочетания'], of: (a, b) => `${a} из ${b}`, correct: 'Верные ответы', wordsL: 'Английские слова', lettersL: 'Буквы', mistakes: 'Частые ошибки',
    puzzles: 'Собрано пазлов', pairs: 'Игры в парочки', lines: 'Игры в шарики', races: 'Гонки', stickers: 'Собрано стикеров', today: 'Время сегодня', min: n => `${n} мин`,
    privacy: 'Политика приватности', outGone: 'Вы вышли из аккаунта.', free: 'Бесплатный план', instructions: 'Инструкции:', noAccounts: 'Вход сейчас недоступен. Попробуйте позже.' },
  uk: { login: 'Вхід', loginLead: 'Один акаунт на всю родину: діти, їхні стікери та прогрес — на кожному пристрої.', home: 'Головна', game: 'Грати',
    first: 'Додайте першого гравця', turn: 'Щоб грати, поверніть телефон.', family: 'Наша родина', lock: 'Це для дорослих', tap: 'Натисніть по порядку:', back: 'Назад', close: 'Закрити',
    players: 'Гравці', progress: 'Прогрес', premium: 'Преміум', account: 'Акаунт', del: 'Видалити', save: 'Зберегти', saved: 'Збережено',
    delAsk: n => `Видалити: ${n || 'цей гравець'}? Стікери й альбоми зникнуть на всіх ваших пристроях.`, words: n => `слів: ${n}`, most: n => `В акаунті до ${n} гравців.`,
    limitNote: 'Ліміт часу й гучність змінюються у грі.', updated: 'збережено', never: 'ще не грали',
    lv: ['Рівень 1: слова', 'Рівень 2: літери', 'Рівень 3: сполучення'], of: (a, b) => `${a} із ${b}`, correct: 'Правильні відповіді', wordsL: 'Англійські слова', lettersL: 'Літери', mistakes: 'Часті помилки',
    puzzles: 'Складено пазлів', pairs: 'Ігри в парочки', lines: 'Ігри в кульки', races: 'Перегони', stickers: 'Зібрано стікерів', today: 'Час сьогодні', min: n => `${n} хв`,
    privacy: 'Політика приватності', outGone: 'Ви вийшли з акаунта.', free: 'Безкоштовний план', instructions: 'Інструкції:', noAccounts: 'Вхід зараз недоступний. Спробуйте пізніше.' },
  de: { login: 'Anmelden', loginLead: 'Ein Konto für die ganze Familie: die Kinder, ihre Sticker und ihr Fortschritt sind auf jedem Gerät.', home: 'Startseite', game: 'Spielen',
    first: 'Fügen Sie das erste Kind hinzu', turn: 'Drehen Sie das Telefon quer, um zu spielen.', family: 'Unsere Familie', lock: 'Für Erwachsene', tap: 'Tippen Sie der Reihe nach:', back: 'Zurück', close: 'Schließen',
    players: 'Kinder', progress: 'Fortschritt', premium: 'Premium', account: 'Konto', del: 'Löschen', save: 'Speichern', saved: 'Gespeichert',
    delAsk: n => `${n || 'Dieses Kind'} löschen? Die Sticker und Alben gehen auf allen Ihren Geräten verloren.`, words: n => `${n} Wörter`, most: n => `Ein Konto fasst ${n} Kinder.`,
    limitNote: 'Tageslimit und Lautstärke stellen Sie im Spiel ein.', updated: 'gesichert', never: 'hat noch nicht gespielt',
    lv: ['Level 1: Wörter', 'Level 2: Buchstaben', 'Level 3: Buchstabenteams'], of: (a, b) => `${a} von ${b}`, correct: 'Richtige Antworten', wordsL: 'Englische Wörter', lettersL: 'Buchstaben', mistakes: 'Häufige Fehler',
    puzzles: 'Gelöste Puzzles', pairs: 'Paare-Spiele', lines: 'Reihen-Spiele', races: 'Rennen', stickers: 'Gesammelte Sticker', today: 'Zeit heute', min: n => `${n} Min.`,
    privacy: 'Datenschutzerklärung', outGone: 'Sie sind abgemeldet.', free: 'Kostenlose Version', instructions: 'Anleitungen:', noAccounts: 'Die Anmeldung ist gerade nicht möglich. Versuchen Sie es später.' },
  fr: { login: 'Connexion', loginLead: 'Un seul compte pour toute la famille : les enfants, leurs stickers et leur progression sur chaque appareil.', home: 'Accueil', game: 'Jouer',
    first: 'Ajoutez le premier enfant', turn: 'Tournez le téléphone pour jouer.', family: 'Notre famille', lock: 'Pour les adultes', tap: 'Touchez dans l’ordre :', back: 'Retour', close: 'Fermer',
    players: 'Enfants', progress: 'Progression', premium: 'Premium', account: 'Compte', del: 'Supprimer', save: 'Enregistrer', saved: 'Enregistré',
    delAsk: n => `Supprimer ${n || 'cet enfant'} ? Les stickers et les albums seront perdus sur tous vos appareils.`, words: n => `${n} mots`, most: n => `Un compte contient ${n} enfants.`,
    limitNote: 'La limite par jour et le volume se règlent dans le jeu.', updated: 'sauvegardé', never: 'n’a pas encore joué',
    lv: ['Niveau 1 : mots', 'Niveau 2 : lettres', 'Niveau 3 : groupes de lettres'], of: (a, b) => `${a} sur ${b}`, correct: 'Bonnes réponses', wordsL: 'Mots anglais', lettersL: 'Lettres', mistakes: 'Erreurs fréquentes',
    puzzles: 'Puzzles terminés', pairs: 'Parties de paires', lines: 'Parties de boules', races: 'Courses', stickers: 'Stickers collectés', today: 'Temps aujourd’hui', min: n => `${n} min`,
    privacy: 'Politique de confidentialité', outGone: 'Vous êtes déconnecté.', free: 'Version gratuite', instructions: 'Consignes :', noAccounts: 'La connexion n’est pas disponible pour le moment. Réessayez plus tard.' },
  es: { login: 'Iniciar sesión', loginLead: 'Una cuenta para toda la familia: los niños, sus stickers y su progreso, en cada dispositivo.', home: 'Inicio', game: 'Jugar',
    first: 'Añade al primer niño', turn: 'Gira el teléfono para jugar.', family: 'Nuestra familia', lock: 'Para adultos', tap: 'Toca en orden:', back: 'Atrás', close: 'Cerrar',
    players: 'Niños', progress: 'Progreso', premium: 'Premium', account: 'Cuenta', del: 'Eliminar', save: 'Guardar', saved: 'Guardado',
    delAsk: n => `¿Eliminar a ${n || 'este niño'}? Los stickers y los álbumes se perderán en todos tus dispositivos.`, words: n => `${n} palabras`, most: n => `Una cuenta admite ${n} niños.`,
    limitNote: 'El límite diario y el volumen se ajustan en el juego.', updated: 'guardado', never: 'aún no ha jugado',
    lv: ['Nivel 1: palabras', 'Nivel 2: letras', 'Nivel 3: grupos de letras'], of: (a, b) => `${a} de ${b}`, correct: 'Respuestas correctas', wordsL: 'Palabras en inglés', lettersL: 'Letras', mistakes: 'Errores frecuentes',
    puzzles: 'Puzles resueltos', pairs: 'Juegos de parejas', lines: 'Juegos de bolas', races: 'Carreras', stickers: 'Stickers reunidos', today: 'Tiempo hoy', min: n => `${n} min`,
    privacy: 'Política de privacidad', outGone: 'Has cerrado la sesión.', free: 'Versión gratuita', instructions: 'Instrucciones:', noAccounts: 'El inicio de sesión no está disponible ahora. Inténtalo más tarde.' },
  it: { login: 'Accedi', loginLead: 'Un solo account per tutta la famiglia: i bambini, i loro sticker e i progressi su ogni dispositivo.', home: 'Home', game: 'Gioca',
    first: 'Aggiungi il primo giocatore', turn: 'Gira il telefono in orizzontale per giocare.', family: 'La nostra famiglia', lock: 'Per gli adulti', tap: 'Tocca in ordine:', back: 'Indietro', close: 'Chiudi',
    players: 'Giocatori', progress: 'Progressi', premium: 'Premium', account: 'Account', del: 'Elimina', save: 'Salva', saved: 'Salvato',
    delAsk: n => `Eliminare ${n || 'questo giocatore'}? Gli sticker e gli album andranno persi su tutti i tuoi dispositivi.`, words: n => `${n} parole`, most: n => `Un account può avere ${n} giocatori.`,
    limitNote: 'Il limite giornaliero e il volume si impostano nel gioco.', updated: 'salvato', never: 'non ha ancora giocato',
    lv: ['Livello 1: parole', 'Livello 2: lettere', 'Livello 3: gruppi di lettere'], of: (a, b) => `${a} su ${b}`, correct: 'Risposte giuste', wordsL: 'Parole inglesi', lettersL: 'Lettere', mistakes: 'Errori frequenti',
    puzzles: 'Puzzle completati', pairs: 'Partite a coppie', lines: 'Partite a palline', races: 'Corse', stickers: 'Sticker raccolti', today: 'Tempo oggi', min: n => `${n} min`,
    privacy: 'Informativa sulla privacy', outGone: 'Disconnessione effettuata.', free: 'Versione gratuita', instructions: 'Istruzioni:', noAccounts: 'L’accesso non è disponibile in questo momento. Riprova più tardi.' },
};
export const t = { ...accText(lang), ...T.en, ...T[lang] };
document.documentElement.lang = lang;

export function langOptions(value) { return LANGS.map(([k, n]) => `<option value="${k}" ${k === value ? 'selected' : ''}>${n}</option>`).join(''); }
export function dialog(html) {
  const d = document.createElement('dialog'); d.className = 'dlg'; d.innerHTML = html; document.body.appendChild(d);
  d.addEventListener('close', () => d.remove());
  d.addEventListener('pointerdown', ev => { if (ev.target === d) d.close(); });
  d.showModal(); return d;
}

/* ---- the parental code: three numbers in words, as in the game. It stops a child, not a burglar; what cannot be undone
   asks for the password. Once entered it holds for 10 minutes in this tab. ---- */
const DIGITS = { en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'], de: ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun'],
  fr: ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'], ru: ['ноль', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять'],
  uk: ['нуль', 'один', 'два', 'три', 'чотири', 'п’ять', 'шість', 'сім', 'вісім', 'дев’ять'], es: ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'],
  it: ['zero', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove'] };
const GROWN = 'sp-grown', HOLD = 10 * 60000;
export const grown = () => { try { return Date.now() - (+sessionStorage.getItem(GROWN) || 0) < HOLD; } catch (e) { return false; } };
export function lock(then) {
  if (grown()) return then();
  const code = []; while (code.length < 3) { const n = 1 + Math.floor(Math.random() * 9); if (!code.includes(n)) code.push(n); }
  let at = 0;
  const d = dialog(`<h2>${t.lock}</h2><p>${t.tap} <b id="lockcode">${code.map(n => (DIGITS[lang] || DIGITS.en)[n]).join(', ')}</b></p>
    <div class="keys" id="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => `<button data-n="${n}">${n}</button>`).join('')}</div><button class="link" data-close>${t.back}</button>`);
  d.querySelector('[data-close]').onclick = () => d.close();
  d.querySelectorAll('[data-n]').forEach(b => b.onclick = () => {
    at = +b.dataset.n === code[at] ? at + 1 : 0;
    if (at < 3) return;
    try { sessionStorage.setItem(GROWN, Date.now()); } catch (e) {}
    d.close(); then();
  });
}
export const lockAgain = () => { try { sessionStorage.removeItem(GROWN); } catch (e) {} };

/* ---- a new player: the same three questions as in the game ---- */
export function playerForm({ taken, onSave }) {
  let avatar = AVATARS.find(a => !taken.includes(a)) || AVATARS[0], busy = false;
  const d = dialog(`<h2>${t.who}</h2>
    <label class="fld"><span>${t.name}</span><input id="plName" maxlength="12" autocomplete="off"></label><p class="note">${t.noteCloud}</p>
    <div class="fld"><span>${t.pic}</span><div class="pics">${AVATARS.map(a => `<button type="button" data-a="${a}" class="${a === avatar ? 'on' : ''}">${pic(a)}</button>`).join('')}</div></div>
    <label class="fld"><span>${t.lang}</span><select id="plLang">${langOptions(lang)}</select></label>
    <p class="err" id="plErr"></p><div class="row"><button class="btn" id="plSave">${t.add}</button><button class="link" data-close>${t.cancel}</button></div>`);
  d.querySelector('[data-close]').onclick = () => d.close();
  d.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { avatar = b.dataset.a; d.querySelectorAll('[data-a]').forEach(x => x.classList.toggle('on', x === b)); });
  const save = async () => {
    if (busy) return; busy = true; $('#plSave').disabled = true;
    try { await onSave({ name: $('#plName').value.trim(), avatar, lang: $('#plLang').value }); d.close(); }
    catch (e) { busy = false; $('#plSave').disabled = false; $('#plErr').textContent = e.kind === 'full' ? t.most(2) : t.noNet; }
  };
  $('#plSave').onclick = save; $('#plName').onkeydown = ev => { if (ev.key === 'Enter') save(); };
}
export const header = extra => `<a class="logo" href="/"><b>Stick</b><i>&amp;</i><b>Play</b></a><span class="sp"></span>${extra || ''}`;
export const gear = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zm8 3.5 2-1.4-2-3.5-2.4.9a7 7 0 0 0-1.7-1L15.5 4h-4l-.4 2.6-.4.4a7 7 0 0 0-1.7 1L6.600 7.100l-2 3.500L6.500 12l-1.900 1.400 2 3.500 2.400-.9a7 7 0 0 0 1.700 1l.4 2.600h4l.4-2.600a7 7 0 0 0 1.700-1l2.400.9 2-3.500z"/></svg>';
