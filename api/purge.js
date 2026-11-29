// Once a day (vercel.json, schedules.purge). The trigger schedule/v1beta makes this function private: it has no address
// on the internet, only Vercel's scheduler calls it, so there is no secret to keep.
import { handleSchedule } from '@vercel/schedules';
import { purge } from './_purge.js';

export const POST = handleSchedule(async () => {
  const n = await purge();
  console.log(`purge: ${n.profiles} deleted profiles, ${n.sessions} ended sessions, ${n.codes} spent codes`);
});
