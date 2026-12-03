// The functions of /admin/ (Specs/features/admin.md 2): the account of a parent, signed in as anywhere on the site, whose
// e-mail is in ADMIN_EMAILS (the Vercel project's settings, comma-separated, any case) and is confirmed by the code from
// the letter. Without the confirmation anyone could make an account with the owner's address before the owner did.
//   401 { error: 'unauthorized' }  no session (from api() of _http.js)
//   403 { error: 'not_admin' }     the e-mail is not in the list
//   403 { error: 'unverified' }    the e-mail is in the list, not confirmed yet
import { api, json } from './_http.js';

const admins = () => (process.env.ADMIN_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
export const isAdmin = account => !!account && admins().includes(String(account.email || '').toLowerCase());

// `routes` as in api(): { GET, PUT, ... }, each (request, account) -> Response, called only for an admin
export function admin(routes) {
  const guarded = {};
  Object.entries(routes).forEach(([method, route]) => {
    guarded[method] = (request, account) => !isAdmin(account) ? json({ error: 'not_admin' }, 403)
      : !account.verified ? json({ error: 'unverified' }, 403)
      : route(request, account);
  });
  return api(guarded);
}
