// Service worker: the app works offline in the browser, like the installed app does (SPEC 7, "Офлайн").
// The app shell (page, styles, scripts) is served network-first, so an update arrives as soon as there is a
// connection and the cached copy carries the app when there is none. Artwork, music and voice clips never change
// once published (new words get new files), so they are served cache-first and fetched once.
// The native shells (Capacitor) bundle every file and do not register this worker (js/platform.js).
import { ART, BG, RACE_ART, ICON_ART } from './js/gen/art.js';
import { VOICE } from './js/gen/voice.js';
import { SFX } from './js/gen/sfx.js';
import { sfxFile, CAROUSEL_ART, CAKE_ART } from './js/data.js';

const CACHE = 'stick-and-speak-80';   // the name keeps the app's first name on purpose; 80: set icons of their own (img/icons), the city's houses instead of its fire truck, arrows that page the album's shelf; 79: the city's man, woman, boy, girl and car; 78: the rain falls in 4 columns in the middle, the city's pharmacy is now the hospital; 77: the city's doctor is a girl; 76: the city's artwork, 12 stickers and the street background; 75: the city's three lessons like the forest's (level1.js), smaller hint balls under a long word; 74: the city, the ninth theme and album (city.md); 73: the reward card no longer speaks once closed (it cut the next task's instruction); 72: the cake's candles burn and are blown out (cake layers); 71: the magic hats (hats.js) in every group of the paths; 70: the letter teams "ch", "ar", "ng" and the word "ant" recorded anew; 69: the forest of the spec, lessons 4–6 (level1.js), progress moved (document format 4); 68: two stops in a row on one word no longer look the same (coloured puzzle pieces on «Пазл», the letter on «Первая буква», a new card on a letter's «Знакомство», three cards and a speaker on «Найди», one pencil icon on «Обведи»), the group's stars on its reward screen, the reward screen after every 3rd task when a sticker can be bought, «Можно выбрать стикер!», no group numbers on the path, a race gate comes up with its word; 67: a smaller word in the quiz prompt; 66: a stop on the path for every task, the reward screen after every group, the free plan of 2 lessons; 65: stars at the end of a group; 64: one letter on every ball of the letter teams; 63: the turning carousel and the tree's blinking balls; 62: pairs show every card first on every level; 61: the farm of the spec, level1.js; 60: rules.js, how lessons are built, in one module (the admin's «Механика»); 59: words in capitals on levels 1–2; 58: Italian; 57: says.js, the phrases of the tasks in one module (the admin's «Задания»); 56: English, Ukrainian and Spanish lines, their parent zone, the Ukrainian voice; 55: the next-level button; 54: the rain names the word alone; 53: "Turtle. С какой буквы начинается это слово?"; 52: the sticker rain; 51: upright wherever something is typed; 50: upright settings on a phone, the field stays in sight; 49: the reminder's dot no longer shrinks the lock; 48: the player's account; 47: every album looks open, no "new album" phrase; 46: a late copy is joined with recent play (vaultjoin.js); 45: a second copy of the progress (vault.js); 44: album layers, sounds volume, levels in Settings; 43: the clip "Позови маму или папу!" recorded anew; 41: privacy links in Settings; 19: a sticker is bought by dragging
const SHELL = [
  './', 'index.html', 'manifest.json', 'icon.png',
  'css/base.css', 'css/home.css', 'css/learn.css', 'css/lesson.css', 'css/album.css', 'css/collection.css', 'css/parent.css', 'css/startup.css',
  'js/main.js', 'js/app.js', 'js/vault.js', 'js/vaultjoin.js', 'js/version.js', 'js/phrases.js', 'js/langpick.js', 'js/platform.js', 'js/icons.js', 'js/gen/art.js', 'js/gen/voice.js', 'js/gen/sfx.js', 'js/data.js', 'js/util.js', 'js/stage.js',
  'js/session.js', 'js/startup.js', 'js/profiles.js', 'js/state.js', 'js/audio.js', 'js/ui.js', 'js/nav.js', 'js/lessons.js', 'js/rules.js', 'js/level1.js', 'js/says.js', 'js/quiz.js', 'js/trace.js', 'js/puzzle.js',
  'js/pairs.js', 'js/lines.js', 'js/race.js', 'js/rain.js', 'js/hats.js', 'js/path.js', 'js/album.js', 'js/collection.js', 'js/parent.js', 'js/voicelist.js', 'js/cloud.js', 'js/account.js', 'js/doc.js', 'js/backup.js', 'js/premium.js', 'js/paywall.js',
  'js/langs.js', 'js/avatars.js', 'js/newgame.js', 'js/report.js', 'js/websession.js', 'js/acctext.js', 'js/signin.js', 'js/remind.js', 'js/plan.js', 'js/paytext.js',
];
const ARTWORK = ['img/splash.jpg', ...BG.map(b => `img/bg/${b}.jpg`), ...Object.entries(ART).flatMap(([set, words]) => words.map(w => `img/stickers/${set}/${w}.png`)), ...(RACE_ART || []).map(n => `img/race/${n}.png`), ...(ICON_ART || []).map(n => `img/icons/${n}.png`), ...Object.values(CAROUSEL_ART), ...Object.values(CAKE_ART)];
const MUSIC = ['audio/main.mp3', 'audio/lesson.mp3'];
const CLIPS = [...SFX.map(sfxFile), ...[...new Set(Object.values(VOICE))].map(f => `audio/voice/${f}.mp3`)];
const isAsset = url => /\/(img|audio)\//.test(url.pathname);

// fetch what is not cached yet, one file at a time, and never fail the whole batch over one file
async function fill(cache, urls) {
  for (const u of urls) {
    if (await cache.match(u)) continue;
    try { await cache.add(u); } catch (e) {}
  }
}

self.addEventListener('install', ev => {
  ev.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(SHELL);          // without the shell there is no app: a failure here fails the install
    await fill(cache, [...ARTWORK, ...MUSIC]);
    self.skipWaiting();
  })());
});

self.addEventListener('activate', ev => {
  ev.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
    // the voice clips come last and in the background: the app is usable before they are all here
    fill(await caches.open(CACHE), CLIPS);
  })());
});

self.addEventListener('fetch', ev => {
  const req = ev.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  // the cloud copy of the progress must never come from a cache (cloud-sync.md 5.3)
  if (url.pathname.startsWith('/api/')) return;
  ev.respondWith(isAsset(url) ? cacheFirst(req) : networkFirst(req));
});

async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req.url, { ignoreSearch: true });
  if (hit) return withRange(req, hit);
  const res = await fetch(req);
  if (res.ok) cache.put(req.url, res.clone());
  return res;
}

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch (e) {
    const hit = await cache.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' && await cache.match('index.html'));
    return hit || Response.error();
  }
}

// Audio elements may ask for a byte range; a cached whole file is sliced to answer it (Safari refuses a 200 otherwise).
async function withRange(req, res) {
  const range = req.headers.get('range');
  if (!range) return res;
  const buf = await res.arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  const start = m && m[1] ? +m[1] : 0, end = m && m[2] ? Math.min(+m[2], buf.byteLength - 1) : buf.byteLength - 1;
  return new Response(buf.slice(start, end + 1), { status: 206, headers: {
    'Content-Type': res.headers.get('Content-Type') || 'application/octet-stream',
    'Content-Range': `bytes ${start}-${end}/${buf.byteLength}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes',
  } });
}
