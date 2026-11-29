// The parent's account on screen (Specs/features/cloud-sync.md 3, startup.md 3.3): the sign-in, the Account block of
// the parent zone, "Found progress" and "Who are these children?". Text only, for the grown-up, never spoken; the
// language is the language of the instructions. What happens behind these screens is cloud.js.
import { Cloud } from './cloud.js';
import { Profiles, MAX_PROFILES } from './profiles.js';
import { S, save, profileId, profileCards, avatarPic, deviceLang, LANGS } from './state.js';
import { langPick, wireLangPick } from './langpick.js';
import { toDoc, countsOf } from './doc.js';
import { text, when, errText } from './acctext.js';
import { mountSignIn as form } from './signin.js';
import { esc } from './util.js';

export const mountSignIn = (el, o) => form(el, { api: Cloud, ...o });

/* ================= the Account block of the parent zone ================= */
// `onJoined()` is called when the device joined an account or left it: the lists around the block have changed.
let mounted = null, want = null;
// the reminder leads here with the form already open (remind.js): 'in' | 'up'
export function openSignIn(how) { want = how; if (mounted && mounted.redraw) mounted.redraw(); }
export function mountAccount(el, { onJoined }) {
  const lang = S.lang || deviceLang(), t = text(lang);
  let mode = 'idle', found = null, err = '', note = '', busy = false, ways = null, codeSent = false, devices = null;
  mounted = el;
  const joined = r => {
    if (r && r.step === 'found') { found = r; mode = 'found'; return draw(); }
    mode = 'idle'; found = null; onJoined(r || {});
  };
  const run = async fn => { busy = true; err = ''; note = ''; draw(); try { await fn(); } catch (e) { err = errText(e, t); } busy = false; if (el.isConnected) draw(); };
  function draw() {
    const acc = Cloud.account(), st = Cloud.status(), off = busy ? 'disabled' : '';
    // no account and the server offers no way to sign in (or has not answered yet): the block is not shown
    if (!acc && !(ways && ways.length)) { el.innerHTML = ''; return; }
    if (want && !acc && mode === 'idle') mode = 'signin';
    let body;
    if (mode === 'found') body = foundHtml(found, t, lang, off);
    else if (!acc || mode === 'signin') body = `<div class="pnote">${t.intro}</div><div id="accIn"></div>`;
    else if (acc.pending) body = `<div class="accmail">${esc(acc.email)}</div><div class="accst warn">${t.finish} <button id="accCont" ${off}>${t.cont}</button></div>`;
    else if (mode === 'out') body = `<div class="accmail">${esc(acc.email)}</div><div class="pnote">${t.outAsk}</div><div class="pnote">${t.outRemoveNote}</div>
      <div class="accbtns"><button class="on" id="accOutYes" ${off}>${t.out}</button><button id="accOutAll" ${off}>${t.outRemove}</button><button id="accNo" ${off}>${t.cancel}</button></div>`;
    else if (mode === 'pass') body = `<div class="accmail">${t.passTitle}</div><div class="signin"><div class="sirow">
        <input type="password" id="accCur" placeholder="${t.curPass}" autocomplete="current-password" maxlength="128" ${off}>
        <input type="password" id="accNew" placeholder="${t.newPass}" autocomplete="new-password" maxlength="128" ${off}></div>
      <div class="sinote">${t.passNote}</div></div>
      <div class="accbtns"><button class="on" id="accPassYes" ${off}>${t.passSave}</button><button id="accNo" ${off}>${t.cancel}</button></div>`;
    else if (mode === 'dev') body = `<div class="accmail">${t.devTitle}</div>${devices ? devicesHtml(devices, t, lang) : '…'}
      <div class="accbtns">${devices && devices.length > 1 ? `<button class="on" id="accOthers" ${off}>${t.outOthers}</button>` : ''}<button id="accNo" ${off}>${t.back}</button></div>`;
    else if (mode === 'del') body = `<div class="accmail">${esc(acc.email)}</div><div class="pnote">${t.delAsk}</div>
      <div class="accbtns">${t.delType} <b>${t.delWord}</b> <input type="text" id="accWord" autocomplete="off" ${off}>
      <input type="password" id="accDelPass" placeholder="${t.delPass}" autocomplete="current-password" maxlength="128" ${off}>
      <button class="pkdel" id="accDelYes" ${off}>${t.del}</button><button id="accNo" ${off}>${t.cancel}</button></div>`;
    else body = `<div class="accmail">${esc(acc.email)}</div>
      ${Cloud.names() === 'ask' ? `<div class="accask"><div>${t.namesAsk}</div><div class="accbtns"><button class="on" id="accNamesC">${t.namesCloud}</button><button id="accNamesL">${t.namesLocal}</button></div></div>` : ''}
      ${st.state !== 'relogin' && !acc.verified ? `<div class="accask"><div>${t.verifyAsk}</div><div class="accbtns">
        ${codeSent ? `<input type="text" id="accCode" inputmode="numeric" maxlength="6" placeholder="······" autocomplete="one-time-code" ${off}><button class="on" id="accVer" ${off}>${t.verifyOk}</button>` : ''}
        <button id="accVerSend" ${off}>${codeSent ? t.again : t.verifySend}</button></div></div>` : ''}
      <div class="accst ${st.state}">${st.state === 'saved' ? (st.at ? `✓ ${t.saved} · ${when(st.at, lang)}` : t.notYet)
        : st.state === 'saving' ? `⟳ ${t.saving}`
        : st.state === 'offline' ? `${t.offline} ${st.at ? when(st.at, lang) : t.never}`
        : st.state === 'relogin' ? `${t.relogin} <button id="accRe">${t.ok}</button>` : t.update}</div>
      <div class="accbtns"><button id="accPass">${t.passTitle}</button><button id="accDev">${t.devTitle}</button><button id="accOut">${t.out}</button><button class="pkdel" id="accDel">${t.del}</button></div>
      ${['cloud', 'local'].includes(Cloud.names()) ? `<div class="pnote accnames">${t.namesNow[Cloud.names()]} <button class="silink" id="accNames">${t.change}</button></div>` : ''}`;
    el.innerHTML = `<div class="pkids pacc"><div class="ph">${t.account}</div>${body}${err ? `<div class="sierr">${err}</div>` : note ? `<div class="pnote pgood">${note}</div>` : ''}</div>`;
    const on = (id, fn) => { const b = el.querySelector('#' + id); if (b) b.onclick = fn; };
    if (el.querySelector('#accIn')) mountSignIn(el.querySelector('#accIn'), { lang, create: want === 'up', onDone: r => { want = null; joined(r); } });
    on('accRe', () => { mode = 'signin'; draw(); });
    on('accCont', () => run(async () => joined(await Cloud.link())));
    on('accOut', () => { mode = 'out'; draw(); });
    on('accDel', () => { mode = 'del'; draw(); });
    on('accNo', () => { mode = 'idle'; err = note = ''; draw(); });
    on('accNamesC', () => { Cloud.setNames('cloud'); draw(); });
    on('accNamesL', () => { Cloud.setNames('local'); draw(); });
    on('accNames', () => { Cloud.setNames(Cloud.names() === 'cloud' ? 'local' : 'cloud'); draw(); });
    on('accVerSend', () => run(async () => { await Cloud.sendVerifyCode(); codeSent = true; note = `${t.codeAsk} ${esc(acc.email)}`; }));
    on('accVer', () => { const otp = el.querySelector('#accCode').value.replace(/\D/g, ''); run(async () => { await Cloud.verifyEmail(otp); codeSent = false; note = t.verified; }); });
    on('accPass', () => { mode = 'pass'; err = note = ''; draw(); el.querySelector('#accCur').focus(); });
    on('accPassYes', () => {
      const cur = el.querySelector('#accCur').value, next = el.querySelector('#accNew').value;
      if (next.length < 8) { err = t.short; draw(); return; }
      run(async () => { try { await Cloud.changePassword(cur, next); } catch (e) { if (e.kind === 'password') { err = t.passWrong; return; } throw e; } mode = 'idle'; note = t.passDone; });
    });
    on('accDev', () => { mode = 'dev'; devices = null; run(async () => { try { devices = await Cloud.sessions(); } catch (e) { mode = 'idle'; throw e; } }); });
    on('accOthers', () => run(async () => { await Cloud.signOutOthers(); devices = await Cloud.sessions(); note = t.othersDone; }));
    on('accOutAll', () => run(async () => { await Cloud.signOut({ remove: true }); mode = 'idle'; onJoined({}); }));
    on('accOutYes', () => run(async () => { await Cloud.signOut(); mode = 'idle'; onJoined({}); }));
    on('accDelYes', () => {
      if (el.querySelector('#accWord').value.trim().toUpperCase() !== t.delWord) { el.querySelector('#accWord').focus(); return; }
      const pw = el.querySelector('#accDelPass').value;
      if (!pw) { el.querySelector('#accDelPass').focus(); return; }
      run(async () => { try { await Cloud.deleteAccount(pw); } catch (e) { if (e.kind === 'password') { err = t.passWrong; return; } throw e; } mode = 'idle'; onJoined({}); });
    });
    on('foundTake', () => joined(Cloud.choose('cloud')));
    on('foundKeep', () => joined(Cloud.choose('keep')));
  }
  draw();
  Cloud.providers().then(w => { ways = w; if (el.isConnected && mode === 'idle' && !busy) draw(); });
  mounted.redraw = () => { if (el.isConnected && (mode === 'idle') && !busy && !(document.activeElement && el.contains(document.activeElement) && document.activeElement.tagName === 'INPUT')) draw(); };
}
// the devices the parent is signed in on: shown as the server tells them, no addresses (api/account/sessions.js)
const devicesHtml = (list, t, lang) => `<table class="accdev">${list.map(d => `<tr><td>${esc(d.device)}</td><td>${d.current ? t.here : when(Date.parse(d.at), lang)}</td></tr>`).join('')}</table>`;
// the lines of the block follow the sync: saving, saved, no connection
Cloud.onChange(() => { if (mounted && mounted.redraw) mounted.redraw(); });

// "Found progress" right after the launch screen: the parent signed in on the site, and this browser had progress of its
// own (account.md 4.3). `onDone(result)` gets what Cloud.choose() did.
export function mountFound(el, found, lang, onDone) {
  el.innerHTML = `<div class="signin">${foundHtml(found, text(lang), lang, '')}</div>`;
  el.querySelector('#foundTake').onclick = () => onDone(Cloud.choose('cloud'));
  el.querySelector('#foundKeep').onclick = () => onDone(Cloud.choose('keep'));
}
// "Found progress" (cloud-sync.md 3.3): both the cloud and the device have progress, the parent chooses once
function foundHtml(f, t, lang, off) {
  const line = c => t.counts(c.words, c.stickers, c.albums);
  return `<div class="found"><b>${t.foundTitle}</b>
    <div class="frow"><span>● ${t.inCloud}:</span><span>${f.cloud.map(c => `${line(c)}<small>${t.updated} ${when(c.at, lang)}</small>`).join('<br>')}</span></div>
    <div class="frow"><span>● ${t.onDevice}:</span><span>${f.local.map(l => (l.name ? esc(l.name) + ' · ' : '') + line(l)).join('<br>')}</span></div>
    <div class="accbtns"><button class="on" id="foundTake" ${off}>${t.take}</button><button id="foundKeep" ${f.canKeep ? off : 'disabled'}>${t.keepNew}</button></div>
    <div class="pnote">${t.takeNote}${f.canKeep ? '' : ' ' + t.noSlot(MAX_PROFILES)}</div></div>`;
}

/* ================= "Who are these children?" ================= */
// After a sign-in on a device without profiles (startup.md 3.3), for the children the account has no name for: one row per
// child, with the picture and the counters, a field for the name and the language of the instructions, already chosen as
// the child had it on the other device.
export function mountKids(el, ids, lang, onDone) {
  const t = text(lang);
  const kids = profileCards().filter(k => ids.includes(k.id)).map(k => {
    const { state } = Profiles.load(k.id);
    return { ...k, lang: LANGS.some(l => l[0] === state.lang) ? state.lang : deviceLang(), counts: countsOf(toDoc(state)) };
  });
  const draw = () => {
    el.innerHTML = `<div class="kidstep"><div class="frtitle">${t.kidsTitle}</div>
      ${kids.map((k, i) => `<div class="kidrow">
        <span class="kav">${avatarPic(k.avatar)}</span>
        <span class="kmid"><input type="text" data-i="${i}" maxlength="12" placeholder="${t.namePh}" value="${esc(k.name)}">
          <small>${t.counts(k.counts.words, k.counts.stickers, k.counts.albums)}</small></span>
        <span class="frlangs">${langPick(k.lang, `data-i="${i}"`)}</span>
      </div>`).join('')}
      <div class="sinote">${t.kidsNote}</div>
      <div class="frrow fract"><button class="btn orange" id="kidsDone">${t.done}</button></div></div>`;
    el.querySelectorAll('input[data-i]').forEach(i => i.oninput = () => { kids[+i.dataset.i].name = i.value.trim(); });
    wireLangPick(el, (p, l) => { kids[+p.dataset.i].lang = l; draw(); });
    el.querySelector('#kidsDone').onclick = () => {
      kids.forEach(k => {
        if ((Profiles.load(k.id).local.kidName || '') !== k.name) { Profiles.setLocal(k.id, { kidName: k.name }); Cloud.markCard(k.id); }
        if (k.id === profileId()) { S.kidName = k.name; S.lang = k.lang; save(); }
        else if (Profiles.load(k.id).state.lang !== k.lang) { Profiles.patch(k.id, { lang: k.lang }); Cloud.markDirty(k.id); }
      });
      onDone();
    };
  };
  draw();
}
