// Where the parent is signed in (Specs/features/account.md 3.6).
//   GET     { sessions: [ { device, at, current } ] }   newest first; no tokens and no IP addresses leave the server
//   DELETE  signs out everywhere but here
// Better Auth has a list of its own, but it hands out the tokens of the other sessions and refuses one older than a day.
import { sql } from '../_db.js';
import { api, json } from '../_http.js';

// "Chrome · Windows", "Android app": only what a parent needs to recognise the device
export function deviceOf(ua) {
  const s = String(ua || '');
  const os = /Windows/.test(s) ? 'Windows' : /iPhone/.test(s) ? 'iPhone' : /iPad/.test(s) ? 'iPad' : /Android/.test(s) ? 'Android'
    : /CrOS/.test(s) ? 'ChromeOS' : /Mac OS X|Macintosh/.test(s) ? 'Mac' : /Linux/.test(s) ? 'Linux' : '';
  if (/; wv\)/.test(s)) return 'Android app';
  const br = /Edg\//.test(s) ? 'Edge' : /OPR\//.test(s) ? 'Opera' : /SamsungBrowser/.test(s) ? 'Samsung Internet' : /Firefox\/|FxiOS/.test(s) ? 'Firefox'
    : /Chrome\/|CriOS/.test(s) ? 'Chrome' : /Safari\//.test(s) ? 'Safari' : os === 'iPhone' || os === 'iPad' ? 'App' : '';
  return [br, os].filter(Boolean).join(' · ') || '?';
}

export default api({
  GET: async (request, account) => {
    const rows = await sql`select id, "userAgent" as ua, "updatedAt" as at from session
      where "userId" = ${account.id} and "expiresAt" > now() order by "updatedAt" desc limit 30`;
    return json({ sessions: rows.map(r => ({ device: deviceOf(r.ua), at: r.at, current: r.id === account.session })) });
  },
  DELETE: async (request, account) => {
    await sql`delete from session where "userId" = ${account.id} and id <> ${account.session}`;
    return json({ ok: true });
  },
});
