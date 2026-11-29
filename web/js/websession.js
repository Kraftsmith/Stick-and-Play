// The site and the game share one cookie, and scripts cannot see it. This record in the browser tells each of them that
// the other one signed in or out (Specs/features/account.md 4.3, 5.4): { id, email, at } or { id: null, at }.
// Its name does not begin with "sticker-" on purpose: the second copy of the progress (vault.js) keeps every sticker-*
// key and would bring a sign-in back after a sign-out. The native apps have nothing to share it with and never write it.
const KEY = 'sp-web-session';
export function readMark() {
  try { const m = JSON.parse(localStorage.getItem(KEY)); return m && typeof m === 'object' && typeof m.at === 'number' ? m : null; } catch (e) { return null; }
}
export function writeMark(user) {
  try { localStorage.setItem(KEY, JSON.stringify({ id: user ? user.id : null, email: user ? user.email : '', at: Date.now() })); } catch (e) {}
}
