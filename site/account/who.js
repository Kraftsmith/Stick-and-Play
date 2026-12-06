// /account/: "Who's playing?" of the site (Specs/features/account.md 3.9). A card opens the game as that child; "+", the
// promo code and the family page are behind the parental code.
import { PAYWALL } from '/play/js/plan.js';
import { premiumText } from '/play/js/paytext.js';
import { report } from '/play/js/report.js';
import * as api from './api.js';
import { $, t, lang, esc, pic, header, gear, lock, playerForm } from './common.js';

document.title = t.playing + ' — Stick & Play';
$('#bar').innerHTML = header(`<button class="gear" id="gear" aria-label="${t.family}">${gear}</button>`);
$('#title').textContent = t.playing; $('#turn').textContent = t.turn;
const toFamily = hash => lock(() => { location.href = '/account/family/' + (hash || ''); });
$('#gear').onclick = () => toFamily();

async function draw() {
  let f;
  try { f = await api.family(); } catch (e) { $('#cards').innerHTML = `<p class="err">${t.noNet}</p>`; return; }
  const words = p => report({ ...p.state, schema: p.schema }).words.length;
  $('#cards').innerHTML = f.players.map(p => `<a class="pcard" href="/play/?who=${p.id}"><span class="ppic">${pic(p.avatar)}</span><b>${esc(p.name)}</b><small>${t.words(words(p))}</small></a>`).join('')
    + (f.players.length < api.MAX_PLAYERS ? `<button class="pcard add" id="add" aria-label="${t.addPlayer}"><span class="plus">+</span></button>` : '');
  $('#foot').textContent = f.players.length ? '' : t.first;
  if ($('#add')) $('#add').onclick = () => lock(() => playerForm({ taken: f.players.map(p => p.avatar), onSave: async p => { await api.addPlayer(p); await draw(); } }));
  // the promo code: by the rules of "Unlock all" (subscription.md 4), and not for a family that has premium
  if (PAYWALL) {
    const prem = await api.premium().catch(() => null), open = prem && (prem.forever || (prem.until && Date.parse(prem.until) > Date.now()));
    if (prem && !open) { $('#foot').insertAdjacentHTML('beforeend', `<button class="link" id="promo">${premiumText(lang).line}</button>`); $('#promo').onclick = () => toFamily('#premium'); }
  }
}
draw();
// back from the game with the browser's Back: the page is as it was, the numbers are not
addEventListener('pageshow', ev => { if (ev.persisted) draw(); });
