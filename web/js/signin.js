// The sign-in form of the parent: the parent zone, the first run and the site's /login/ (Specs/features/cloud-sync.md 3.1,
// account.md 3.8). It imports nothing of the game.
import { text, errText } from './acctext.js';
import { esc } from './util.js';

/* ================= the sign-in ================= */
const MIN_PASSWORD = 8;   // as api/_auth.js
// E-mail and password (cloud-sync.md 4.1, decided 2026-11-15: no Google, no Apple). One form signs in or creates the
// account; "Forgot password?" sends a 6-digit code, and the code with a new password signs in. `onDone(result)` gets
// what api.link() found; `onBack`, if given, adds a "Back" line (the first run). While a request runs the buttons are off.
// `api`: what it calls (cloud.js in the game, site/account/api.js on the site). `create`: the parent came to make an account.
export function mountSignIn(el, { api, lang, firstRun = false, create = false, onDone, onBack }) {
  const t = text(lang);
  let mode = 'form', email = '', err = '', busy = false, ways = null, shown = false;
  const draw = () => {
    if (!ways) { el.innerHTML = ''; return; }   // the server has not said yet what it offers
    const off = busy ? 'disabled' : '';
    const pass = (id, ph, ac) => `<input type="${shown ? 'text' : 'password'}" id="${id}" placeholder="${ph}" autocomplete="${ac}" maxlength="128" ${off}>
      <button class="sishow ${shown ? 'on' : ''}" id="siShow" type="button" ${off}>${t.show}</button>`;
    // the error stays next to the buttons, where it is seen with the on-screen keyboard up. On a phone held sideways
    // the form is in two columns (parent.css): what has the class sif takes one of them
    const errLine = err ? `<div class="sierr ${mode === 'form' ? 'sif' : ''}">${err}</div>` : '';
    el.innerHTML = `<div class="signin ${mode === 'forgot' ? '' : 'two'} ${busy ? 'busy' : ''}">${
      mode === 'form' ? `<div class="sirow sif"><input type="email" id="siEmail" placeholder="${t.emailPh}" value="${esc(email)}" autocomplete="email" ${off}></div>
          <div class="sirow sif">${pass('siPass', t.pass, create ? 'new-password' : 'current-password')}</div>
          <div class="sirow ${err ? 'sif' : ''}">${create ? `<button class="on" id="siUp" ${off}>${t.create}</button><button id="siIn" ${off}>${t.ok}</button>`
            : `<button class="on" id="siIn" ${off}>${t.ok}</button><button id="siUp" ${off}>${t.create}</button>`}</div>
          ${errLine}
          <div class="sinote">${t.passNote}</div>
          <button class="silink" id="siForgot" ${off}>${t.forgot}</button>`
      : mode === 'forgot' ? `<div class="sinote">${t.forgotNote}</div>
          <div class="sirow"><input type="email" id="siEmail" placeholder="${t.emailPh}" value="${esc(email)}" autocomplete="email" ${off}>
          <button class="on" id="siSend" ${off}>${t.send}</button><button id="siBack" ${off}>${t.back}</button></div>${errLine}`
      : `<div class="sinote">${t.codeAsk} <b>${esc(email)}</b></div>
          <div class="sirow sif"><input type="text" id="siCode" inputmode="numeric" maxlength="6" placeholder="······" autocomplete="one-time-code" ${off}></div>
          <div class="sirow sif">${pass('siNew', t.newPass, 'new-password')}</div>
          <div class="sirow"><button class="on" id="siSet" ${off}>${t.setPass}</button><button id="siAgain" ${off}>${t.again}</button><button id="siBack" ${off}>${t.back}</button></div>${errLine}`}
      ${onBack && mode === 'form' ? `<button class="silink" id="siLeave" ${off}>${t.back}</button>` : ''}</div>`;
    const on = (id, fn) => { const b = el.querySelector('#' + id); if (b) b.onclick = fn; };
    const val = id => { const i = el.querySelector('#' + id); return i ? i.value : ''; };
    const readEmail = () => { if (el.querySelector('#siEmail')) email = val('siEmail').trim(); return /^\S+@\S+\.\S+$/.test(email); };
    on('siShow', () => { const keep = { siPass: val('siPass'), siNew: val('siNew'), siCode: val('siCode') }; readEmail(); shown = !shown; draw();
      Object.entries(keep).forEach(([id, v]) => { const i = el.querySelector('#' + id); if (i) i.value = v; }); });
    on('siLeave', onBack);
    on('siBack', () => { mode = mode === 'reset' ? 'forgot' : 'form'; err = ''; draw(); });
    on('siForgot', () => { readEmail(); mode = 'forgot'; err = ''; draw(); focus('siEmail'); });
    // sign in or create: the same two fields
    const go = up => {
      const pw = val('siPass');
      if (!readEmail()) { err = t.badEmail; return draw(); }
      if (up && pw.length < MIN_PASSWORD) { err = t.short; return redraw('siPass', pw); }
      if (!pw) { err = t.badPass; return redraw('siPass', pw); }
      run(async () => { onDone(await (up ? api.signUp(email, pw) : api.signIn(email, pw))); return true; }, 'siPass');
    };
    on('siIn', () => go(false)); on('siUp', () => go(true));
    const send = () => {
      if (!readEmail()) { err = t.badEmail; return draw(); }
      run(async () => { await api.sendResetCode(email); mode = 'reset'; }, 'siCode');
    };
    on('siSend', send); on('siAgain', send);
    const set = () => {
      const code = val('siCode').replace(/\D/g, ''), pw = val('siNew');
      if (code.length !== 6) { err = t.badCode; return redraw('siNew', pw, code); }
      if (pw.length < MIN_PASSWORD) { err = t.short; return redraw('siNew', pw, code); }
      run(async () => { onDone(await api.resetPassword(email, code, pw)); return true; });
    };
    on('siSet', set);
    const key = (id, fn) => { const i = el.querySelector('#' + id); if (i) i.onkeydown = ev => { if (ev.key === 'Enter') fn(); }; };
    key('siEmail', mode === 'forgot' ? send : () => focus('siPass')); key('siPass', () => go(create)); key('siCode', () => focus('siNew')); key('siNew', set);
  };
  // after an error the typed password stays in its field
  const redraw = (id, pw, code) => { draw(); const i = el.querySelector('#' + id); if (i) { i.value = pw; i.focus(); } if (code != null && el.querySelector('#siCode')) el.querySelector('#siCode').value = code; };
  const focus = id => { const i = el.querySelector('#' + id); if (i) i.focus(); };
  // one request at a time; an error is one line under the buttons and nothing else changes
  async function run(fn, then) {
    const typed = ['siPass', 'siNew', 'siCode'].map(id => [id, el.querySelector('#' + id) ? el.querySelector('#' + id).value : null]);
    busy = true; err = ''; draw();
    let left = false;
    try { left = await fn(); } catch (e) { err = errText(e, t, firstRun); }
    busy = false;
    if (left || !el.isConnected) return;
    draw();
    // after an error what was typed stays; after a step forward (the code was sent) the new fields start empty
    if (err) typed.forEach(([id, v]) => { const i = el.querySelector('#' + id); if (i && v != null) i.value = v; });
    focus(err && el.querySelector('#siPass') ? 'siPass' : then);
  }
  draw();
  api.providers().then(w => { ways = w; if (el.isConnected && mode === 'form' && !busy) draw(); });
}

