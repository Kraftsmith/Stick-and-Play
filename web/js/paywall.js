// Premium on screen (Specs/features/subscription.md 4, 5): the "Unlock all" tab of the parent zone and the promo code
// of the first run. Text only, for the grown-up, never spoken, in the language of the instructions. A child never
// sees a price or the word "buy": these screens are behind the parent lock or on the first-run screen for the adult.
import { Premium, FREE, PLANS, promoAllowed } from './premium.js';
import { Cloud } from './cloud.js';
import { mountSignIn } from './account.js';
import { isNative } from './platform.js';
import { premiumText, day, promoErr as errText, promoOk as okText } from './paytext.js';
import { esc } from './util.js';

export { premiumText };

/* ================= the "Unlock all" tab of the parent zone ================= */
// `toSettings()` opens the tab with the Account block: a promo code needs the parent's account.
export function mountPremium(el, { lang, toSettings }) {
  const t = premiumText(lang);
  let note = null, busy = false, typed = '';
  function draw() {
    const st = Premium.state(), acc = Cloud.account();
    const status = st.kind === 'premium' ? (st.forever ? t.forever : t.premium(day(st.until, lang))) + (st.source === 'promo' ? ' ' + t.byCode : '')
      : st.kind === 'expired' ? t.expired(day(st.until, lang)) : st.kind === 'stale' ? t.stale
      : t.free(Math.min(Premium.lessonsDone(), FREE.lessons), FREE.lessons);
    const names = { month: t.month, year: t.year, forever: t.life };
    const plans = PLANS.map(p => { const [name, per, why] = names[p.kind];
      return `<div class="plan ${p.best ? 'best' : ''}"><b>${name}</b><span class="pprice">${p.price}</span><small>${per}</small>${why ? `<i>${why}</i>` : ''}</div>`; }).join('');
    const promo = !promoAllowed ? '' : `<div class="pkids ppromo"><div class="ph">${t.promo}</div>${
      acc && !acc.pending ? `<div class="pkrow"><input type="text" id="pmCode" maxlength="24" autocomplete="off" autocapitalize="characters" placeholder="${t.ph}" value="${esc(typed)}" ${busy ? 'disabled' : ''}>
          <button class="on" id="pmApply" ${busy ? 'disabled' : ''}>${t.apply}</button></div>`
        : `<div class="pnote">${t.needAcc}</div><div class="pkrow"><button id="pmSign">${t.toSettings}</button></div>`}
      ${note ? `<div class="pnote ${note.bad ? 'pbad' : 'pgood'}">${esc(note.text)}</div>` : ''}</div>`;
    el.innerHTML = `<div class="pkids pprem ${st.kind}"><div class="ph">Premium</div>
        <div class="pstate">${esc(status)}</div>
        ${st.kind === 'premium' && st.forever ? '' : `<div class="pnote">${t.what}</div><ul class="pwhat">${t.list.map(x => `<li>${x}</li>`).join('')}</ul>
        <div class="plans">${plans}</div>
        <div class="pnote">${isNative ? t.buySoon : t.buyWeb}</div>`}
      </div>${promo}`;
    const on = (id, fn) => { const b = el.querySelector('#' + id); if (b) b.onclick = fn; };
    on('pmSign', toSettings);
    const apply = async () => {
      typed = el.querySelector('#pmCode').value.trim(); if (!typed || busy) return;
      busy = true; note = null; draw();
      const r = await Premium.redeem(typed);
      busy = false;
      note = r.ok ? { text: okText(t, r, lang) } : { text: errText(t, r.error), bad: true };
      if (r.ok) typed = '';
      if (el.isConnected) draw();
    };
    on('pmApply', apply);
    const input = el.querySelector('#pmCode'); if (input) input.onkeydown = ev => { if (ev.key === 'Enter') apply(); };
  }
  draw();
  Premium.refresh().then(() => { if (el.isConnected && !busy) draw(); });
}

/* ================= the promo code of the first run ================= */
// "I have a promo code" on the first-run screen (Android and the site; never in the iOS app): the code, then the
// sign-in, then the code is applied to the account. `onDone(joined)` gets what the sign-in found (the children that
// came from the cloud), or null if the parent was signed in already; `onBack()` returns to the form.
export function mountPromoStart(el, { lang, onBack, onDone }) {
  const t = premiumText(lang);
  let step = 'code', code = '', err = '', done = '', busy = false, joined = null;
  async function apply() {
    busy = true; err = ''; draw();
    const r = await Premium.redeem(code);
    busy = false;
    if (r.ok) { done = okText(t, r, lang); step = 'done'; } else { err = errText(t, r.error); step = 'code'; }
    if (el.isConnected) draw();
  }
  function draw() {
    const off = busy ? 'disabled' : '', acc = Cloud.account();
    if (step === 'signin') {
      mountSignIn(el, { lang, firstRun: true, onBack: () => { step = 'code'; draw(); }, onDone: r => { joined = r; apply(); } });
      return;
    }
    el.innerHTML = `<div class="signin promo ${busy ? 'busy' : ''}">${
      step === 'done' ? `<div class="sinote good">${esc(done)}</div><div class="sirow"><button class="on" id="prCont">${t.cont}</button></div>`
      : `${acc ? '' : `<div class="sinote">${t.intro}</div>`}
        <div class="sirow"><input type="text" id="prCode" maxlength="24" autocomplete="off" autocapitalize="characters" placeholder="${t.ph}" value="${esc(code)}" ${off}>
          <button class="on" id="prNext" ${off}>${acc ? t.apply : t.next}</button></div>
        ${err ? `<div class="sierr">${esc(err)}</div>` : ''}
        <button class="silink" id="prBack" ${off}>${joined ? t.without : t.back}</button>`}</div>`;
    const on = (id, fn) => { const b = el.querySelector('#' + id); if (b) b.onclick = fn; };
    const next = () => {
      code = el.querySelector('#prCode').value.trim(); if (!code) return;
      if (Cloud.account()) apply(); else { step = 'signin'; draw(); }
    };
    on('prNext', next);
    on('prCont', () => onDone(joined));
    // after a sign-in there is no way back to "not signed in": the line continues without a code
    on('prBack', () => (joined ? onDone(joined) : onBack()));
    const input = el.querySelector('#prCode');
    if (input) { input.onkeydown = ev => { if (ev.key === 'Enter') next(); }; if (!busy) input.focus(); }
  }
  draw();
}
