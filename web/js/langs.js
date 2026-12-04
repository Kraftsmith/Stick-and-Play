// The languages of the instructions (SPEC 3.10). No DOM: the site's account pages import it too (features/account.md 12).
export const LANGS = [['en', 'English'], ['ru', 'Русский'], ['uk', 'Українська'], ['de', 'Deutsch'], ['fr', 'Français'], ['es', 'Español'], ['it', 'Italiano']];
// the device's language if it is one of them, English otherwise
export function deviceLang() {
  const l = (typeof navigator !== 'undefined' && navigator.language || 'en').slice(0, 2).toLowerCase();
  return LANGS.some(x => x[0] === l) ? l : 'en';
}
