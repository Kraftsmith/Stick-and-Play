// /login/: sign in, create the account, a new password (Specs/features/account.md 3.8). The form is the game's own.
import { mountSignIn } from '/play/js/signin.js';
import { readMark } from '/play/js/websession.js';
import * as api from '/account/api.js';
import { $, t, lang, header } from '/account/common.js';

$('#bar').innerHTML = header(`<a class="link" href="/play/">${t.game}</a>`);
document.title = t.login + ' — Stick & Play';
$('#title').textContent = t.login; $('#lead').textContent = t.loginLead;
// ?next=/admin/ or one of its sections: back to the admin after the sign-in (admin.md 2); no other address is taken from the link
const NEXT = ['/admin/', '/admin/tasks/', '/admin/mechanics/'];
const go = () => { const n = new URLSearchParams(location.search).get('next'); location.replace(NEXT.includes(n) ? n : '/account/'); };
// already signed in, here or in the game: there is nothing to ask. The record alone is not enough, the session decides.
const mark = readMark();
const user = mark && mark.id ? await api.session().catch(() => null) : null;
if (user) go();
else {
  const ways = await api.providers();
  if (ways.length) mountSignIn($('#form'), { api, lang, create: location.hash === '#create', onDone: go });
  else $('#form').textContent = t.noAccounts;
}
