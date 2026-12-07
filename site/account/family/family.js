// /account/family/ (Specs/features/account.md 3.10): the players and their progress, Premium, the account. Behind the
// parental code; what cannot be undone asks for the password.
import { PAYWALL, FREE, PLANS } from '/play/js/plan.js';
import { premiumText, day, promoErr, promoOk } from '/play/js/paytext.js';
import { report } from '/play/js/report.js';
import { text as accText, when, errText } from '/play/js/acctext.js';
import * as api from '../api.js';
import { $, t, lang, esc, pic, AVATARS, header, langOptions, dialog, lock, grown, lockAgain, playerForm } from '../common.js';

document.title = t.family + ' — Stick & Play';
$('#bar').innerHTML = header(`<a class="link" href="/account/">${t.back}</a>`);
const main = $('#main'), acc = accText(lang);   // acc: the game's words, where this page uses the same key for a player
let fam = null, prem = null, open = null, note = {}, busy = false;
const say = (where, text, bad) => { note = { [where]: { text, bad } }; };
const line = where => (note[where] ? `<p class="${note[where].bad ? 'err' : 'ok'}" role="status">${esc(note[where].text)}</p>` : '');
const on = (sel, fn) => { const e = main.querySelector(sel); if (e) e.onclick = fn; };
const val = sel => { const e = main.querySelector(sel); return e ? e.value : ''; };
// one change at a time; an error is one line in its block and nothing else changes
async function run(where, fn) {
  if (busy) return; busy = true; note = {}; main.classList.add('busy');
  try { await fn(); } catch (e) { say(where, e.kind === 'password' && where === 'account' ? t.passWrong : errText(e, t), true); }
  busy = false; main.classList.remove('busy');
  draw();
}
async function load() { fam = await api.family(); prem = await api.premium().catch(() => null); }

/* ---- the players ---- */
// A document comes from the account: every text of it is escaped, every number is made a number
const progressHtml = p => {
  const r = report({ ...p.state, schema: p.schema }), row = (a, b) => `<tr><th>${a}</th><td>${b}</td></tr>`, lv = l => t.of(l.done, l.of) + (l.now ? ' · ' + esc(l.now) : ''), n = x => +x || 0;
  return `<table class="prog">${row(t.lv[0], lv(r.levels.main))}${row(t.lv[1], lv(r.levels.abc))}${row(t.lv[2], lv(r.levels.lvl2))}${row(t.correct, n(r.correct) + '%')}
    ${row(t.wordsL, t.of(r.words.length, r.wordsOf) + (r.words.length ? `<small>${r.words.slice(-12).join(', ')}</small>` : ''))}${row(t.lettersL, t.of(r.letters.length, r.lettersOf) + (r.letters.length ? `<small>${r.letters.join(' ')}</small>` : ''))}
    ${row(t.mistakes, r.mistakes.map(([k, c]) => `${esc(k)} (${n(c)})`).join(', ') || '—')}${row(t.puzzles, n(r.puzzles))}${row(t.pairs, n(r.pairs))}${row(t.lines, n(r.lines))}${row(t.races, n(r.races))}
    ${row(t.stickers, t.of(r.stickers, r.stickersOf))}${row(t.today, t.min(n(r.minutes)))}</table><p class="note">${t.limitNote}</p>`;
};
const playersHtml = () => `<section id="players"><h2>${t.players}</h2>
  ${fam.players.map(p => `<div class="player" data-id="${esc(p.id)}">
    <button class="ppic" data-pic aria-label="${t.pic}">${pic(p.avatar)}</button>
    <div class="pmain"><input data-name maxlength="12" placeholder="${t.namePh}" value="${esc(p.name)}" aria-label="${t.name}">
      <label class="pl"><span>${t.instructions}</span><select data-lang>${langOptions(p.lang || lang)}</select></label>
      <small>${t.words(report({ ...p.state, schema: p.schema }).words.length)} · ${t.updated} ${when(p.at, lang)}</small></div>
    <div class="pbtn"><button class="btn2" data-prog aria-expanded="${open === p.id}">${t.progress}</button>${fam.players.length > 1 ? `<button class="btn2 red" data-del>${t.del}</button>` : ''}</div>
    ${open === p.id ? progressHtml(p) : ''}</div>`).join('')}
  ${fam.players.length < api.MAX_PLAYERS ? `<button class="btn2" id="plAdd">+ ${t.addPlayer}</button>` : `<p class="note">${t.most(api.MAX_PLAYERS)}</p>`}${line('players')}</section>`;
function playersWire() {
  main.querySelectorAll('.player').forEach(el => {
    const p = fam.players.find(x => x.id === el.dataset.id);
    el.querySelector('[data-name]').onchange = ev => { const name = ev.target.value.trim(); run('players', async () => { await api.setCard(p.id, { name }); p.name = name; say('players', t.saved); }); };
    el.querySelector('[data-lang]').onchange = ev => { const l = ev.target.value; run('players', async () => { await api.setLang(p.id, l); await load(); say('players', t.saved); }); };
    el.querySelector('[data-prog]').onclick = () => { open = open === p.id ? null : p.id; draw(); };
    el.querySelector('[data-pic]').onclick = () => {
      const d = dialog(`<h2>${t.pic}</h2><div class="pics">${AVATARS.map(a => `<button type="button" data-a="${a}" class="${a === p.avatar ? 'on' : ''}">${pic(a)}</button>`).join('')}</div><button class="link" data-close>${t.cancel}</button>`);
      d.querySelector('[data-close]').onclick = () => d.close();
      d.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { d.close(); run('players', async () => { await api.setCard(p.id, { avatar: b.dataset.a }); p.avatar = b.dataset.a; say('players', t.saved); }); });
    };
    const del = el.querySelector('[data-del]');
    if (del) del.onclick = () => { if (confirm(t.delAsk(p.name))) run('players', async () => { await api.removePlayer(p.id); await load(); }); };
  });
  on('#plAdd', () => playerForm({ taken: fam.players.map(p => p.avatar), onSave: async p => { await api.addPlayer(p); await load(); draw(); } }));
}

/* ---- Premium: shown when the locks are on, or when the family has it already (subscription.md 4) ---- */
const premOn = () => prem && (prem.forever || (prem.until && Date.parse(prem.until) > Date.now()));
const premShown = () => !!prem && (PAYWALL || prem.forever || !!prem.until);
function premiumHtml() {
  if (!premShown()) return '';
  const x = premiumText(lang), done = Math.max(0, ...fam.players.map(p => { const l = report({ ...p.state, schema: p.schema }).levels; return l.main.done + l.abc.done + l.lvl2.done; }));
  const state = premOn() ? (prem.forever ? x.forever : x.premium(day(Date.parse(prem.until), lang))) + (prem.source === 'promo' ? ' ' + x.byCode : '')
    : prem.until ? x.expired(day(Date.parse(prem.until), lang)) : x.free(Math.min(done, FREE.lessons), FREE.lessons);
  const names = { month: x.month, year: x.year, forever: x.life };
  return `<section id="premium"><h2>${t.premium}</h2><p class="state">${esc(state)}</p>
    ${premOn() && prem.forever ? '' : `<p>${x.what}</p><ul>${x.list.map(l => `<li>${l}</li>`).join('')}</ul>
    <div class="plans">${PLANS.map(p => `<div class="plan ${p.best ? 'best' : ''}"><b>${names[p.kind][0]}</b><strong>${p.price}</strong><small>${names[p.kind][1]}</small></div>`).join('')}</div><p class="note">${x.buyWeb}</p>`}
    <div class="row"><input id="promo" maxlength="24" autocomplete="off" autocapitalize="characters" placeholder="${x.promo}"><button class="btn2 main" id="promoGo">${x.apply}</button></div>${line('premium')}</section>`;
}
function premiumWire() {
  on('#promoGo', () => {
    const code = val('#promo').trim(); if (!code) return;
    run('premium', async () => {
      const r = await api.redeem(code), x = premiumText(lang);
      if (r.error) say('premium', promoErr(x, r.error), true); else { prem = await api.premium(); say('premium', promoOk(x, r, lang)); }
    });
  });
}

/* ---- the account ---- */
let mode = '', codeSent = false, devices = null;
function accountHtml() {
  const a = fam.account, pw = (id, ph, ac) => `<input type="password" id="${id}" placeholder="${ph}" autocomplete="${ac}" maxlength="128">`;
  const no = `<button class="btn2" id="no">${t.cancel}</button>`;
  const block = {
    pass: () => `<div class="ask"><p><b>${t.passTitle}</b></p><div class="row">${pw('cur', t.curPass, 'current-password')}${pw('next', t.newPass, 'new-password')}</div>
      <p class="note">${t.passNote}</p><div class="row"><button class="btn2 main" id="passGo">${t.passSave}</button>${no}</div></div>`,
    dev: () => `<div class="ask"><p><b>${t.devTitle}</b></p><table class="prog">${(devices || []).map(d => `<tr><th>${esc(d.device)}</th><td>${d.current ? t.here : when(Date.parse(d.at), lang)}</td></tr>`).join('')}</table>
      <div class="row">${devices && devices.length > 1 ? `<button class="btn2 main" id="others">${t.outOthers}</button>` : ''}<button class="btn2" id="no">${t.close}</button></div></div>`,
    out: () => `<div class="ask"><p>${t.outRemoveNote}</p><div class="row"><button class="btn2 main" id="outGo">${t.out}</button><button class="btn2" id="outAll">${t.outRemove}</button>${no}</div></div>`,
    del: () => `<div class="ask"><p>${acc.delAsk}</p><p>${t.delType} <b>${t.delWord}</b></p><div class="row"><input id="word" autocomplete="off">${pw('delPass', t.delPass, 'current-password')}</div>
      <div class="row"><button class="btn2 red" id="delGo">${acc.del}</button>${no}</div></div>`,
  };
  return `<section id="account"><h2>${t.account}</h2><p class="mail">${esc(a.email)}</p>
    ${a.verified ? '' : `<div class="ask"><p>${t.verifyAsk}</p><div class="row">${codeSent ? `<input id="code" inputmode="numeric" maxlength="6" placeholder="······" autocomplete="one-time-code"><button class="btn2 main" id="ver">${t.verifyOk}</button>` : ''}<button class="btn2" id="verSend">${codeSent ? t.again : t.verifySend}</button></div></div>`}
    ${block[mode] ? block[mode]() : `<div class="row"><button class="btn2" id="pass">${t.passTitle}</button><button class="btn2" id="dev">${t.devTitle}</button><button class="btn2" id="out">${t.out}</button><button class="btn2 red" id="del">${acc.del}</button></div>`}
    ${line('account')}<p class="note"><a href="/privacy/">${t.privacy}</a></p></section>`;
}
function accountWire() {
  const left = () => { lockAgain(); location.replace('/'); return new Promise(() => {}); };
  on('#no', () => { mode = ''; note = {}; draw(); });
  ['pass', 'out', 'del'].forEach(m => on('#' + m, () => { mode = m; note = {}; draw(); }));
  on('#dev', () => run('account', async () => { devices = await api.sessions(); mode = 'dev'; }));
  on('#others', () => run('account', async () => { await api.signOutOthers(); devices = await api.sessions(); say('account', t.othersDone); }));
  on('#verSend', () => run('account', async () => { await api.sendVerifyCode(fam.account.email); codeSent = true; say('account', `${t.codeAsk} ${fam.account.email}`); }));
  on('#ver', () => {
    const otp = val('#code').replace(/\D/g, '');
    run('account', async () => { await api.verifyEmail(fam.account.email, otp); fam.account.verified = true; codeSent = false; say('account', t.verified); });
  });
  on('#passGo', () => {
    const cur = val('#cur'), next = val('#next');
    run('account', async () => { if (next.length < 8) return say('account', t.short, true); await api.changePassword(cur, next); mode = ''; say('account', t.passDone); });
  });
  on('#outGo', () => run('account', async () => { await api.signOut(); await left(); }));
  on('#outAll', () => run('account', async () => { await api.signOut({ remove: true }); await left(); }));
  on('#delGo', () => {
    const word = val('#word').trim().toUpperCase(), p = val('#delPass');
    if (word !== t.delWord || !p) { main.querySelector(word !== t.delWord ? '#word' : '#delPass').focus(); return; }
    run('account', async () => { await api.deleteAccount(p); await left(); });
  });
}
function draw() {
  main.innerHTML = `<nav class="tabs"><a href="#players">${t.players}</a>${premShown() ? `<a href="#premium">${t.premium}</a>` : ''}<a href="#account">${t.account}</a></nav><h1>${t.family}</h1>${playersHtml()}${premiumHtml()}${accountHtml()}`;
  playersWire(); premiumWire(); accountWire();
}
async function start() {
  try { await load(); } catch (e) { main.innerHTML = `<p class="err">${t.noNet}</p>`; return; }
  draw();
  const s = location.hash && main.querySelector('#' + location.hash.replace(/[^a-z]/g, '')); if (s) s.scrollIntoView();
}
// the address typed by hand asks for the code too; without it there is nothing on the page
if (grown()) start();
else { main.innerHTML = `<button class="btn" id="enter">${t.lock}</button>`; $('#enter').onclick = () => lock(start); lock(start); }
