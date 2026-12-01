// Start-up (Specs/features/startup.md): from the launch screen to the first screen of the app.
//   boot()        the steps of a cold start: read the device, choose the screen, wait for the launch screen, show it
//   route()       which screen comes after the launch screen, by what is stored on the device
//   enterHome(id) a child starts playing: the profile is loaded, the new day and its coins are counted for that child
// and the two screens that can come before the home screen: the first run (for the grown-up) and "Who's playing?", which
// also opens from the child's picture on the home screen (Specs/features/account.md 3).
import { $ } from './stage.js';
import { U } from './session.js';
import { Profiles, MAX_PROFILES } from './profiles.js';
import { S, save, useProfile, newProfile, profileId, profileCards, avatarPic, freeAvatar, deviceLang, timeUp, AVATARS } from './state.js';
import { langPick, wireLangPick } from './langpick.js';
import { ECON, SETS } from './data.js';
import { I } from './icons.js';
import { today, esc } from './util.js';
import { say, ph, sfx, renderMute } from './audio.js';
import { renderHello, renderCoins, renderCollN, renderMe, overlay, closeOverlay, addCoins } from './ui.js';
import { go, onEnter } from './nav.js';
import { turn } from './platform.js';
import { Cloud } from './cloud.js';
import { mountSignIn, mountKids, mountFound } from './account.js';
import { text } from './acctext.js';
import { renderDots } from './remind.js';
import { openParent } from './parent.js';
import { Premium, promoAllowed } from './premium.js';
import { mountPromoStart, premiumText } from './paywall.js';

/* ================= the launch screen ================= */
// #splash is the first thing in the markup and is drawn before any script runs; here it only goes away.
const MIN = 2000, MAX = 2500;  // ms from the start of the page: long enough to see the picture, never a wait for the network
const splash = document.getElementById('splash');
// a touch on the launch screen is not a touch in the game: nothing reacts and the music does not start
if (splash) splash.addEventListener('pointerdown', ev => ev.stopPropagation());
const until = ms => new Promise(res => setTimeout(res, Math.max(0, ms - performance.now())));
// Resolves when the launch screen may leave: it has been up for MIN and `ready` has settled, or at MAX whatever
// `ready` does. `ready` is what the start waits for (the cloud copy of the progress); without it that is at MIN.
export function splashTime(ready) {
  const settled = Promise.resolve(ready).catch(() => {});
  return Promise.all([until(MIN), Promise.race([settled, until(MAX)])]);
}
export function hideSplash() {
  if (!splash || splash.classList.contains('out')) return;
  splash.classList.add('out');
  setTimeout(() => splash.remove(), 400);
}

/* ================= the route ================= */
// Where the launch screen leads (startup.md 4.2). Only what is stored on this device decides; the network never does.
//   { screen: 'firstrun' }                a device without profiles: the screen for the grown-up
//   { screen: 'who' }                     two or more children and they are asked who plays
//   { screen: 'home', profileId }         one child, or several and the parent chose "do not ask"
export function route() {
  const list = Profiles.list();
  if (!list.length) return { screen: 'firstrun' };
  if (list.length === 1) return { screen: 'home', profileId: list[0].id };
  if (Profiles.device().askWho === 'never') return { screen: 'home', profileId: Profiles.lastPlayed().id };
  return { screen: 'who' };
}
const starters = {
  home: r => enterHome(r.profileId),
  who: () => showWho(),
  firstrun: () => go('firstrun'),
};

/* ================= a child starts playing ================= */
// Called when the profile is known: right after the launch screen, by a tap on "Who's playing?", by "Start" on the
// first run, by "Switch" in the parent zone. The new day (the minutes of the daily limit start again) and the coins
// for coming back belong to this child. `greet`: the voice says hello.
export function enterHome(profileId, { greet = false } = {}) {
  if (!useProfile(profileId)) return false;
  const day = today(), newDay = S.day !== day, firstEver = !S.day;
  if (newDay) { S.day = day; S.usedMs = 0; save(); }
  U.home = 'home'; U.whoFrom = 'home'; U.backTo = null; U.pathTr = 'main'; U.sceneId = SETS[0].id; U.parentThen = null;
  renderHello(); renderCoins(); renderMute(); renderDots();
  go('home');
  Cloud.onProfile();
  if (greet) say(ph('hello'));
  // coins for the first visit of the day; not on the very first day, the child has the starting coins
  if (newDay && !firstEver) setTimeout(() => {
    if (U.current !== 'home') return;
    overlay(`<div class="bigpic">${I.coin}</div><div class="gain">+${ECON.daily} ${I.coin}</div><div class="row"><button class="btn orange" id="hi">Hi!</button></div>`);
    $('hi').onclick = () => { closeOverlay(); addCoins(ECON.daily, { x: 600, y: 400 }); say(ph('gift')); };
  }, 400);
  return true;
}

/* ================= first run ================= */
// For the grown-up, text only, nothing is spoken (account.md 3.1). Shown on a device without children, in steps:
//   'welcome'  create an account, sign in, or play without one; skipped without a network and where the server offers no
//              sign-in, so it never stands between a child and the game
//   'up' 'in' 'promo'   the form of the account, or the promo code and then the form
//   'player'   who will play: the name, the picture, the language
//   'kids'     children from the account that have no name there
//   'found'    the parent signed in on the site and this browser had progress of its own (4.3)
// and one that is no first run: 'add', the same form behind the "+" of "Who's playing?" (3.4).
let frLang = deviceLang(), frStep = null, frKids = [], frFound = null, frPic = null, frThen = null;
const start = () => (Cloud.waysKnown() && navigator.onLine !== false && !Cloud.account() ? 'welcome' : 'player');
// The server's answer comes after the screen is drawn on a slow network: the first step appears then, unless somebody is
// already typing in the second.
Cloud.providers().then(() => {
  renderDots();
  if (U.current === 'firstrun' && frStep === 'player' && !Profiles.list().length && !$('frName').value && document.activeElement !== $('frName')) { frStep = start(); renderFirstRun(); }
});
// after a sign-in: the children of the account, named if they have no name there; a new account makes its first child
function joined(r) {
  $('frSign').innerHTML = '';   // the form is done with; the typed password does not stay in the page
  if (r && r.step === 'found') { frFound = r; frStep = 'found'; return renderFirstRun(); }
  const bare = (r && r.kids || []).filter(id => !Profiles.load(id).local.kidName);
  if (bare.length) return showKids(bare);
  if (Profiles.list().length) return afterKids();
  frStep = 'player'; renderFirstRun();
}
// one child goes home, several are asked who plays
function afterKids() {
  frStep = null; frKids = []; frFound = null;
  const r = route(); if (r.screen === 'home') enterHome(r.profileId, { greet: true }); else starters[r.screen](r);
}
function showKids(ids) { frStep = 'kids'; frKids = ids; go('firstrun'); }
function showFound(f) { frStep = 'found'; frFound = f; go('firstrun'); }
// "+" of "Who's playing?", after the parent code
function showAdd(then) { frStep = 'add'; frThen = then; frLang = S.lang || deviceLang(); frPic = null; $('frName').value = ''; go('firstrun'); }
function renderFirstRun() {
  if (!frStep) frStep = start();
  const t = text(frLang), step = frStep, form = step === 'player' || step === 'add';
  $('firstrun').dataset.step = step;
  // every step but the first has a field to type in: upright (platform.js, the rule); "Found progress" has none and stays as
  // the step before it was
  if (U.current === 'firstrun' && step !== 'found') turn(step !== 'welcome');
  const show = (id, on) => { $(id).style.display = on ? '' : 'none'; };
  show('frWelcome', step === 'welcome'); show('frForm', form); show('frSign', ['up', 'in', 'promo'].includes(step));
  show('frKids', step === 'kids'); show('frFound', step === 'found'); show('frTitle', step !== 'kids');
  if (!['up', 'in', 'promo'].includes(step)) $('frSign').innerHTML = '';
  $('frTitle').textContent = form ? t.who : step === 'up' ? t.create : step === 'in' ? t.signIn : t.welcome;
  const back = to => () => { frStep = to; renderFirstRun(); };
  if (step === 'welcome') {
    // "I have a promo code" (subscription.md 5): on Android and on the site, where the free plan has its locks
    const promo = promoAllowed && Premium.limitsOn() && Premium.state().kind !== 'premium';
    $('frWelcome').innerHTML = `<div class="frwhy">${t.why}</div>
      <div class="frrow fract"><button class="btn orange" id="frUp">${t.create}</button><button class="btn frin" id="frIn">${t.signIn}</button></div>
      <div class="frlinks"><button class="fracc" id="frGuest">${t.guest}</button>${promo ? `<button class="fracc" id="frPromo">${premiumText(frLang).line}</button>` : ''}</div>
      <div class="frcorner">${langPick(frLang)}</div>`;
    wireLangPick($('frWelcome'), (p, l) => { frLang = l; renderFirstRun(); });
    $('frUp').onclick = back('up'); $('frIn').onclick = back('in'); $('frGuest').onclick = back('player');
    if ($('frPromo')) $('frPromo').onclick = back('promo');
  }
  if (step === 'up' || step === 'in') mountSignIn($('frSign'), { lang: frLang, firstRun: true, create: step === 'up', onBack: back('welcome'), onDone: joined });
  if (step === 'promo') mountPromoStart($('frSign'), { lang: frLang, onBack: back('welcome'), onDone: joined });
  if (step === 'kids') mountKids($('frKids'), frKids, frLang, afterKids);
  if (step === 'found') mountFound($('frFound'), frFound, S.lang || frLang, joined);
  if (form) {
    frPic = frPic || freeAvatar();
    $('frAsk').textContent = t.name; $('frPicL').textContent = t.pic; $('frLangL').textContent = t.lang;
    $('frName').placeholder = t.namePh;
    $('frNote').textContent = { off: t.noteLocal, local: t.noteLocal, ask: t.noteAsk, cloud: t.noteCloud }[Cloud.names()];
    $('frPics').innerHTML = AVATARS.map(a => `<button type="button" data-pic="${a}" class="${a === frPic ? 'on' : ''}">${avatarPic(a)}</button>`).join('');
    $('frPics').querySelectorAll('[data-pic]').forEach(b => b.onclick = () => { frPic = b.dataset.pic; $('frPics').querySelectorAll('[data-pic]').forEach(x => x.classList.toggle('on', x === b)); });
    $('frLangs').innerHTML = langPick(frLang);
    wireLangPick($('frLangs'), (p, l) => { frLang = l; renderFirstRun(); });
    $('frStart').textContent = step === 'add' ? t.add : t.start;
    $('frSkip').textContent = step === 'add' ? t.cancel : t.skip;
    show('frBack', step === 'player' && start() === 'welcome'); $('frBack').textContent = t.back;
  }
}
function playerDone(withName) {
  const id = newProfile({ kidName: withName ? $('frName').value.trim() : '', lang: frLang, avatar: frPic });
  frPic = null;
  if (!id) return;
  Cloud.markCard(id);
  if (frStep === 'add') { const then = frThen; frStep = null; Cloud.onProfile(); then(); return; }
  frStep = null; enterHome(id, { greet: true });
}
$('frStart').onclick = () => playerDone(true);
$('frSkip').onclick = () => { if (frStep === 'add') { const then = frThen; frStep = null; then(); } else playerDone(false); };
$('frBack').onclick = () => { frStep = 'welcome'; renderFirstRun(); };
$('frName').onkeydown = ev => { if (ev.key === 'Enter') playerDone(true); };
onEnter('firstrun', renderFirstRun);

/* ================= who's playing? ================= */
// Two ways here (account.md 3.3). At a cold start with two or more children ('start'): nobody is chosen yet, the settings
// and the language are those of the child who played last. From the picture on the home screen ('home'): the child who
// plays is marked, Back returns, and another child may be chosen.
export function showWho({ from = 'start' } = {}) {
  const last = Profiles.lastPlayed();
  if (!last) return go('firstrun');
  U.whoFrom = from;
  if (from === 'start') { useProfile(last.id, false); U.home = 'who'; }
  renderMute();
  go('who');
}
function renderWho() {
  const home = U.whoFrom === 'home', cards = profileCards(), last = Profiles.lastPlayed(), t = text(S.lang), ask = Profiles.device().askWho;
  $('whoTitle').textContent = t.playing;
  $('whoPar').innerHTML = `${I.parents}<span>${t.parents}</span>`;
  const mark = c => (home ? (c.id === profileId() ? 'now' : '') : last && c.id === last.id ? 'last' : '');
  $('whoCards').innerHTML = cards.map(c => `<button class="whocard ${mark(c)}" data-id="${c.id}">
      <span class="wav">${avatarPic(c.avatar)}</span><span class="wname ${c.name ? '' : 'none'}">${esc(c.name || '')}</span>${mark(c) === 'now' ? `<i class="wtick">${I.tick}</i>` : ''}</button>`).join('')
    + (cards.length < MAX_PROFILES ? `<button class="whocard whoadd" id="whoAdd" aria-label="${t.addPlayer}"><span class="wplus"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 8v32M8 24h32" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round"/></svg></span></button>` : '');
  // "I have a promo code": where the locks are on, the family has no premium, and not in the iOS app
  const promo = promoAllowed && Premium.limitsOn() && Premium.state().kind !== 'premium';
  $('whoPromo').style.display = promo ? '' : 'none'; $('whoPromo').textContent = premiumText(S.lang).line;
  renderDots();
  const again = () => showWho({ from: home ? 'home' : 'start' });
  // behind the parent code, then back here
  const locked = then => { sfx.pop(); U.backTo = 'who'; U.parentThen = then; go('parent'); };
  $('whoPar').onclick = () => { sfx.pop(); U.backTo = 'who'; openParent('settings'); };
  $('whoPromo').onclick = () => { sfx.pop(); U.backTo = 'who'; openParent('premium'); };
  if ($('whoAdd')) $('whoAdd').onclick = () => {
    if (!Premium.canAddProfile(cards.length)) { sfx.pop(); U.backTo = 'who'; openParent('premium'); return; }
    locked(() => showAdd(again));
  };
  let chosen = false;
  $('whoCards').querySelectorAll('[data-id]').forEach(b => b.onclick = () => {
    if (chosen) return;
    const id = b.dataset.id;
    if (home && id === profileId()) { sfx.pop(); go('home'); return; }
    // what was played so far is on the device already; it goes to the account in the background
    const enter = () => { save(); enterHome(id, { greet: true }); };
    // "Ask for the parent code"; and a child whose time is up does not go on with the other one's time
    if (ask === 'parent' || (home && timeUp())) { locked(enter); return; }
    chosen = true; sfx.pop(); b.classList.add('picked');
    setTimeout(enter, 380);
  });
  say(ph('whoPlays'));
}
onEnter('who', renderWho);
$('me').onclick = () => { sfx.pop(); showWho({ from: 'home' }); };

/* ================= boot ================= */
// What the last cold start did, for the Testing tab ("Boot log")
export const bootLog = { at: '', route: null, splashMs: 0, pull: 'no account on this device', profiles: [] };
// The cloud changed the game on screen, or the children on the device (startup.md 4.3): redrawn without sound or motion
Cloud.onChange(({ applied, profiles }) => {
  if (applied) { renderHello(); renderCoins(); renderCollN(); renderMute(); renderMe(); if (U.current === 'path') go('path'); }
  if (profiles && U.current === 'who') { const r = route(); if (U.whoFrom === 'home') { if (Profiles.has(profileId())) renderWho(); else starters[r.screen](r); } else if (r.screen === 'who') showWho(); else starters[r.screen](r); }
  renderDots();
});
// A cold start (startup.md 4.1). The numbers are the steps of the spec.
export async function boot() {
  // 2. what is on the device: a save from before profiles becomes profile 1
  const migrated = Profiles.migrate();
  // 3. the screen after the launch screen, by local data
  let r = route();
  // the site's card of a child leads here with ?who=<id> (account.md 4.4); the address loses it at once, a reload is an
  // ordinary start
  const url = new URL(location.href), who = url.searchParams.get('who');
  if (who !== null || url.searchParams.has('signedin')) { url.searchParams.delete('who'); url.searchParams.delete('signedin'); history.replaceState(null, '', url); }
  // 4-5. what happened on the site (a sign-in, a sign-out), then the cloud copy of the progress: asked for now, applied if
  // it comes before the launch screen must leave. A late answer is applied by cloud.js in a safe moment.
  let inTime = false, pulledRows = null, back = null, shown = false;
  const land = () => {
    // the parent has just signed in on the site and stands here: what was found is asked at once, and the children of
    // the account that have no name get one, unless the parent has already chosen who plays
    if (back && back.step === 'found') return showFound(back);
    if (who && Profiles.has(who)) return enterHome(who, { greet: true });
    const bare = (back && back.kids || []).filter(id => !Profiles.load(id).local.kidName);
    if (bare.length) return showKids(bare);
    if (shown || (r.screen === 'who' ? Profiles.list().length < 2 : r.screen === 'firstrun' ? Profiles.list().length : !(r.profileId && Profiles.has(r.profileId)))) r = route();
    starters[r.screen](r);
  };
  const pulled = Promise.resolve(Cloud.resume()).then(b => { back = b; return b ? null : Cloud.bootPull(); }).then(rows => {
    inTime = true; pulledRows = rows;
    // the device joined an account after the launch screen had left: if nobody has begun to play, the start is made again
    if (shown && back && ['firstrun', 'who', 'home'].includes(U.current) && (back.step === 'found' || back.lostCurrent || U.current === 'firstrun' || (who && Profiles.has(who)))) land();
    return rows;
  });
  // 6. the launch screen leaves; the chosen screen is drawn under it first
  await splashTime(pulled);
  const asked = Cloud.lastPull.text;
  land(); shown = true;
  hideSplash();
  Object.assign(bootLog, { at: new Date().toLocaleTimeString(), route: r, splashMs: Math.round(performance.now()),
    pull: !pulledRows && inTime ? asked : inTime ? asked + ', in time' : 'no answer before the launch screen left: applied later, in a safe moment',
    profiles: Profiles.list().map(p => { const l = Profiles.load(p.id).local;
      return { id: p.id, name: l.kidName, baseVersion: l.baseVersion, dirty: l.dirty, action: p.id === migrated ? 'migrated from the old save' : pulledRows && pulledRows[p.id] ? pulledRows[p.id].action : 'local, unchanged' }; }) });
  return r;
}
