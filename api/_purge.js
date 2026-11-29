// What the Privacy Policy promises to remove (Specs/features/account.md 5.3): a child deleted by the parent is kept for
// 30 days in case it was a mistake, then goes; ended sessions (with their IP addresses) and spent codes go too.
// Safe to run any number of times. api/purge.js calls it once a day.
import { sql } from './_db.js';

export async function purge() {
  const profiles = await sql`delete from profiles where deleted_at < now() - interval '30 days' returning 1 as x`;
  const sessions = await sql`delete from session where "expiresAt" < now() returning 1 as x`;
  const codes = await sql`delete from verification where "expiresAt" < now() - interval '1 day' returning 1 as x`;
  return { profiles: profiles.length, sessions: sessions.length, codes: codes.length };
}
