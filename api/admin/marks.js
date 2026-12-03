// The marks "sounds wrong" of /admin/ (Specs/features/admin.md 3.6, 5). Admins only (_admin.js).
//   PUT    { key, note }  sets or changes the mark of a line; keeps the clip it was heard with and who marked it
//          200 { mark: { key, clip, note, by, at } }
//   DELETE { key }        takes the mark off; 200 { ok: true }
//   400 { error: 'unknown_line' }  the key is not a line of the list (api/_voicelines.js)
import { sql } from '../_db.js';
import { json } from '../_http.js';
import { admin } from '../_admin.js';
import { LINES } from '../_voicelines.js';

const CLIP = new Map(LINES.map(l => [l.k, l.clip]));
const MAX_NOTE = 1000;
async function bodyOf(request) { try { return await request.json(); } catch (e) { return null; } }

export default admin({
  PUT: async (request, account) => {
    const body = await bodyOf(request), key = body && typeof body.key === 'string' ? body.key : '';
    if (!CLIP.has(key)) return json({ error: 'unknown_line' }, 400);
    const note = String((body && body.note) || '').trim().slice(0, MAX_NOTE);
    const [mark] = await sql`
      insert into voice_marks (key, clip, note, marked_by) values (${key}, ${CLIP.get(key)}, ${note}, ${account.email})
      on conflict (key) do update set clip = excluded.clip, note = excluded.note, marked_by = excluded.marked_by, marked_at = now()
      returning key, clip, note, marked_by as by, marked_at as at`;
    return json({ mark });
  },
  DELETE: async request => {
    const body = await bodyOf(request), key = body && typeof body.key === 'string' ? body.key : '';
    if (!key) return json({ error: 'unknown_line' }, 400);
    await sql`delete from voice_marks where key = ${key}`;   // a line gone from the list can still lose its mark
    return json({ ok: true });
  },
});
