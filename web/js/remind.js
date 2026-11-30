// The reminder about the account (Specs/features/account.md 3.5), for the grown-up only: without a sign-in, after five
// lessons on this device, a dot on "Parents" and on the lock, and a line on top of the parent zone. "Not now" puts both
// away for 14 days. Nothing ever comes up over the game.
import { Cloud } from './cloud.js';
import { Profiles } from './profiles.js';
import { text } from './acctext.js';

const LESSONS = 5, DAYS = 14;
const lessonsHere = () => Profiles.list().reduce((n, p) => n + Object.values(Profiles.load(p.id).state.prog || {}).reduce((m, tr) => m + Object.keys(tr || {}).length, 0), 0);
export function reminding() {
  if (Cloud.account() || !Cloud.waysKnown()) return false;
  const d = Profiles.device();
  return (d.remindAfter || 0) <= Date.now() && (!!d.remindTest || lessonsHere() >= LESSONS);
}
export function renderDots() {
  const on = reminding();
  ['homeLock', 'whoPar'].forEach(id => { const e = document.getElementById(id); if (e) e.classList.toggle('reminddot', on); });   // not "dot": that is the circle of a lesson's progress (lesson.css)
}
export function remindHtml(lang) {
  if (!reminding()) return '';
  const t = text(lang);
  return `<div class="premind"><span>${t.remind}</span><button class="on" data-rem="up">${t.create}</button><button data-rem="in">${t.signIn}</button><button data-rem="later">${t.later}</button></div>`;
}
export function remindWire(p, { toAccount, redraw }) {
  p.querySelectorAll('[data-rem]').forEach(b => b.onclick = () => {
    if (b.dataset.rem !== 'later') { toAccount(b.dataset.rem); return; }
    Profiles.setDevice({ remindAfter: Date.now() + DAYS * 864e5, remindTest: false }); renderDots(); redraw();
  });
}
