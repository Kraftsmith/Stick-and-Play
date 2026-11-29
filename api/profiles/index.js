// GET /api/profiles: every living profile of the signed-in parent (cloud-sync.md 5.3). The name and the picture of a
// child are beside the document (account.md 4.2, 4.8); null: never set.
import { sql } from '../_db.js';
import { api, json } from '../_http.js';

export default api({
  GET: async (request, account) => {
    const rows = await sql`select id, version, schema, state, name, avatar, updated_at, created_at from profiles
      where account_id = ${account.id} and deleted_at is null order by created_at`;
    return json({ account: { id: account.id, email: account.email, verified: account.verified }, profiles: rows });
  },
});
