// GET /api/admin/lines: every line of the voice list and how it is recorded (api/_voicelines.js, written by app/voice.js),
// the voices of the languages and every mark "sounds wrong" (Specs/features/admin.md 3, 5). Admins only (_admin.js).
//   200 { voices, lines, marks: [{ key, clip, note, by, at }], me }
import { sql } from '../_db.js';
import { json } from '../_http.js';
import { admin } from '../_admin.js';
import { VOICES, LINES } from '../_voicelines.js';

export default admin({
  GET: async (request, account) => {
    const marks = await sql`select key, clip, note, marked_by as by, marked_at as at from voice_marks order by marked_at`;
    return json({ voices: VOICES, lines: LINES, marks, me: account.email });
  },
});
