// POST /api/account/delete { password? }: the parent deletes the account (cloud-sync.md 6.2). The profiles, the sessions,
// the ways to sign in and the used promo codes go with the user row (on delete cascade).
// The password is checked when it is sent: the site and the app from 0.7.0 always send it, older versions cannot.
// RevenueCat "delete subscriber" joins here together with the subscription (TASKS 3).
import { sql } from '../_db.js';
import { api, json } from '../_http.js';
import { passwordFits } from '../_auth.js';

export default api({
  POST: async (request, account) => {
    let body; try { body = await request.json(); } catch (e) { body = null; }
    if (body && body.password !== undefined && !(typeof body.password === 'string' && await passwordFits(request, body.password)))
      return json({ error: 'password' }, 400);
    await sql`delete from "user" where id = ${account.id}`;
    return json({ ok: true });
  },
});
