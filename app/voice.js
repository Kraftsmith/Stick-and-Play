// Voice clips with ElevenLabs: every spoken line of the app -> web/audio/voice/<hash>.mp3, the manifest
// web/audio/voice/manifest.json and the module web/js/gen/voice.js (key "lang|text" -> file).
// Run: node app/voice.js            (skips clips that already exist; re-run after changing texts)
//      node app/voice.js --force    (re-render everything, e.g. after changing the voice)
//      node app/voice.js --force --lang en   (re-render one language only, e.g. after changing its model)
//      node app/voice.js --list     (only print the lines that have no clip yet and refresh the manifest; no API calls)
//      node app/voice.js --level    (bring every existing clip to one loudness and cut breaths and silence with ffmpeg;
//                                    no API calls. New clips get the same as they are rendered)
//      node app/voice.js --redo marked.txt  (re-render the lines in the file: "lang<TAB>text" per line, as Testing → Voices →
//                                             Copy marked gives them)
//      node app/voice.js --check --lang de  (speech recognition of the clips, ElevenLabs Scribe: prints the clips whose
//                                             words differ from the text; costs recognition time, renders nothing)
// The API key is read from ELEVENLABS_API_KEY or from the .env file in ENV_FILE (never stored here).
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { pathToFileURL } = require('url');
const ROOT = path.join(__dirname, '..');
const WEB = path.join(ROOT, 'web');
const OUT = path.join(WEB, 'audio', 'voice');
const GEN = path.join(WEB, 'js', 'gen', 'voice.js');
const ENV_FILE = process.env.ENV_FILE || 'C:/Users/User/Documents/Projects/EgzaminPolskiB1/.env';
const FORCE = process.argv.includes('--force');
const LIST = process.argv.includes('--list');
const LEVEL = process.argv.includes('--level');
const CHECK = process.argv.includes('--check');
const ONLY_LANG = process.argv.includes('--lang') ? process.argv[process.argv.indexOf('--lang') + 1] : null;
const REDO = process.argv.includes('--redo') ? process.argv[process.argv.indexOf('--redo') + 1] : null;

// ---- voices: one per language. An English voice reads Russian with an accent, so Russian lines need
// a native Russian voice from the ElevenLabs library (added to "My voices", then its id goes here or in VOICE_RU).
const VOICES = {
  en: process.env.VOICE_EN || 'XrExE9yKIg1WjnnlVkGX',   // "Matilda"
  // the owner's choice of 2026-11-14 (https://elevenlabs.io/voices/CYZATuZ1tjgW8es1QfPG); it replaces "Kate" (7G0NvIkWRnU0Dqjgz13p), who
  // sounded tired. The voice must be in "My voices" of the account. Every Russian clip was rendered with it on 2026-11-14.
  ru: process.env.VOICE_RU || 'CYZATuZ1tjgW8es1QfPG',
  // German: the owner's choice of 2026-11-15 (https://elevenlabs.io/voices/BswSp506E1rUw7uja1V5), TASKS 4б.1
  de: process.env.VOICE_DE || 'BswSp506E1rUw7uja1V5',
  // French: the owner's choice of 2026-11-15 (https://elevenlabs.io/voices/K7gx0ylJdff0yjM2uVQS), TASKS 4в.1
  fr: process.env.VOICE_FR || 'K7gx0ylJdff0yjM2uVQS',
  // Ukrainian: the owner's choice of 2026-12-03 (https://elevenlabs.io/voices/2OXYbN1uGomXXJtv9Dq6), TASKS 4.6
  uk: process.env.VOICE_UK || '2OXYbN1uGomXXJtv9Dq6',
  // Italian: the owner's choice of 2026-12-03 (https://elevenlabs.io/voices/NtS6nEHDYMQC9QczMQuq), TASKS 4г.1
  it: process.env.VOICE_IT || 'NtS6nEHDYMQC9QczMQuq',
  // es: the lines are in phrases.js (2026-12-03), the voice is to be chosen by the owner (TASKS 4.6): the key cannot
  // list the library. A language without a voice here keeps its lines in the list (Testing → Voices shows them as
  // "device voice"), and no clip is rendered for it. Also VOICE_<LANG> in the environment.
};
for (const [k, v] of Object.entries(process.env)) { const m = /^VOICE_([A-Z]{2})$/.exec(k); if (m && v) VOICES[m[1].toLowerCase()] = v; }
// ---- model, one per language. English must enforce the language: eleven_multilingual_v2 ignores language_code and
// guesses the language from the text, and a lone English word has nothing to guess from ("kite" came out as Italian
// "ki-te"). Only Turbo v2.5 and Flash v2.5 honour language_code, so English stays on Turbo v2.5.
// Russian: whole Russian sentences leave nothing to guess, and Turbo v2.5 read them with an accent and wrong stresses;
// from 2026-11-12 Russian lines use Multilingual v2 (TASKS 4а.2). Every clip was re-rendered on 2026-11-14 (TASKS 4а.0б).
// Any other language starts on Multilingual v2, like Russian: its lines are whole sentences (choose per language, 4б.1).
const MODELS = { en: process.env.VOICE_MODEL_EN || 'eleven_turbo_v2_5', ru: process.env.VOICE_MODEL_RU || 'eleven_multilingual_v2' };
const modelFor = lang => process.env['VOICE_MODEL_' + lang.toUpperCase()] || MODELS[lang] || 'eleven_multilingual_v2';
const takesLanguageCode = model => /_v2_5$|^eleven_v3$/.test(model);
// One model for every line of a language (2026-11-14). Until then eight short Russian lines had eleven_v3: it kept the
// Russian accent on a word or two, but it sounded like another speaker next to the rest and added breaths and sighs
// after the words. Now a short line gets its language from CONTEXT instead: text the model is told came just before
// (previous_text), which it does not speak. LINE_MODEL stays for a line that cannot be made to sound right otherwise.
const LINE_MODEL = {};
// English gets no context: with one the model added to the word ("a dinosaur", "stars", "of course" for "horse"), and
// language_code already holds its language.
const CONTEXT = { ru: 'Мы играем и учим английские слова. Слушай внимательно.', de: 'Wir spielen und lernen englische Wörter. Hör gut zu.',
  fr: 'On joue et on apprend des mots anglais. Écoute bien.', uk: 'Ми граємося й вивчаємо англійські слова. Слухай уважно.',
  es: 'Jugamos y aprendemos palabras en inglés. Escucha bien.', it: 'Giochiamo e impariamo parole inglesi. Ascolta bene.' };
// Russian: the stresses and the tone of each line (decided 2026-11-14: the tones of Specs/features/sounds.md, 2б, are to be
// followed when recording). See app/voice-ru.js.
const RU = require('./voice-ru.js');
const howOf = (lang, text) => lang === 'ru' && RU.LINES[text] || null;
// The sounds of the letters ("/s/", Specs/features/phonics.md, rule 1). A model reads a lone letter as its name, so a
// sound is rendered from a phoneme tag in CMU Arpabet, which only eleven_flash_v2 understands. The voice is American:
// the short O is AA.
const ARPABET = { s: 'S', a: 'AE1', t: 'T', p: 'P', i: 'IH1', n: 'N', m: 'M', d: 'D', g: 'G', o: 'AA1', k: 'K', e: 'EH1', u: 'AH1', h: 'HH', r: 'R',
  b: 'B', f: 'F', l: 'L', j: 'JH', v: 'V', w: 'W', y: 'Y', z: 'Z', ks: 'K S' };
const soundIn = text => (/^\/([a-z]+)\/$/.exec(text) || [])[1];
const SOUND_MODEL = process.env.VOICE_MODEL_SOUND || 'eleven_flash_v2';
// English lines a model reads wrong as they are written:
//   say, model - what is sent instead, and the model for it (a phoneme tag is read only by eleven_flash_v2 and eleven_turbo_v2)
//   join       - [line, text]: the clip of another line, a pause of JOIN_PAUSE, then text rendered as a line of its own;
//                [line] alone: a copy of that line's clip. The source line is rendered first, a re-render of it remakes these
//   last       - true: the clip keeps only the release at the end of the word, after the silence of its closure (the K of
//                "Duck."); a take with less than min of it is rendered again
//   low, high  - Hz: the clip keeps only its longest run of loud frames whose spectrum centre is below low (a hum) or
//                above high (a burst and its puff) (keepBand); a take with less of it than min (seconds, 0.15 if not given)
//                is rendered again
//   take       - the line's own take: a new name for the clip (see TAKE)
//   note       - why, shown in /admin/ ("Как должна звучать")
// 2026-12-09, the letter team "ch": "ch." was sent as it is written, and Turbo v2.5 put a vowel before the sound (the clip
// was heard as "much"); in "ch, as in chick" a vowel after it ("teach as in chick", "cheech"). A phoneme tag CH on Flash v2
// gives the bare sound, but only as a line of its own: in 18 renders of the phrase with the tag (Flash v2, Turbo v2,
// Arpabet and IPA, a comma, a full stop or a dash after it) the model said "chi" or "chuh". So the phrases are joined from
// the clip of the sound and "As in ..." rendered alone. The tagged sound is a lottery (some takes are a 60 ms click): a
// re-render (--redo) must be checked by ear or by its spectrum, see Specs/features/sounds.md 9.
// 2026-12-03, "ant": the three clips said "anti", "on it", "can't" ("Find the ant!" was right). Out of 47 renders more,
// scored by speech recognition (two Whisper models, "ant" against "and", "aunt", "anti", "can't"...): "ant" in small
// letters on Turbo v2.5 is a lottery ("anti", "aunt", "can't"), Flash v2.5 no better; a phoneme tag (Turbo v2, Flash v2)
// gives one syllable but a weak final T, heard as "and"; "Ant" with a capital on Turbo v2.5 came out right in 6 of 18.
// The clips are the takes both models heard as "ant". A render anew (--force, --redo) must be checked the same way.
const ANT_NOTE = 'Слово «ant», не «anti», «aunt» или «can’t». С большой буквы «Ant» на Turbo v2.5 выходит верно примерно в трети дублей; взяты дубли, которые Whisper слышит как «ant».';
const antCap = p => ({ say: 'Ant' + p, take: 2, note: ANT_NOTE });
const ph =(arpabet, word) => `<phoneme alphabet="cmu-arpabet" ph="${arpabet}">${word}</phoneme>`;
const JOIN_PAUSE = 0.3;
const CH_NOTE = 'Звук «ч» без гласной: не «much» и не «чи». Звук — фонемный тег CH на Flash v2; во фразе после тега модель всегда добавляет гласную, поэтому фразы склеены из клипа «ch.», паузы и «As in …».';
// 2026-12-09, the letter team "ar": "ar." came out as a drawn-out growl, 1.1 s of voice (the owner: "the sound of a car");
// speech recognition heard no word in it. "Are." on Turbo v2.5 gave a short /ar/ in 3 renders of 3 (0.43 s, heard as
// "are" or "R"), the vowel of "car" and of the phrases "ar, as in car". The phoneme tag AA1 R on Flash v2 sounds the same,
// but one take of three was a 90 ms click.
const AR_NOTE = 'Короткое «ар», как в «car», а не протяжное «а-а-рррр» (звучало как мотор). Записано текстом «Are.».';
// 2026-12-09, the letter team "ng": "ng." was two syllables ("en-gee"; heard as "Happy!"), "ng," and the phrases began
// with a vowel ("nung", "No, as in ring"). No English word begins with this sound, and no model says it alone: in 28
// renders (phoneme tags NG, NG NG NG and IPA ŋ on Flash v2 and Turbo v2, "Nng", "Nnnnggg", a context ending in "ri") every
// one put a vowel before it ("ing", "ung"). The tag NG NG NG on Flash v2 gives the longest hum after that vowel, so the
// clip keeps only the hum (keepBand, below): its run of frames with a low spectrum. The phrases are joined, as for "ch".
const NG_NOTE = 'Звук «нг» — гудение носом, без гласной: не «эн-ги», не «инг». Модель не говорит этот звук отдельно (перед ним всегда гласная), поэтому из записи тега NG NG NG оставлено только гудение; фразы склеены из этого клипа, паузы и «As in …».';
// 2026-12-09, the letter team "ck": "k." was the letter's name, "kay" (300 ms of vowel; heard as "K"), and so were "k,"
// and the phrases ("K as in duck"). The phoneme tag K (Flash v2, Turbo v2) gives no burst: the puff rises over 200 ms and
// a whispered vowel follows, in 8 renders of 8, more a "khh" than a K. A word that begins with K has the burst: "Key." on
// Turbo v2.5 starts with it, then 110-125 ms of puff, then the vowel; the owner heard that K as wrong (before "ee" it is
// fronted, a hissing "ky"). Of four K's cut from words (the end of "Duck.", the start of "Cook.", "Car.", and the tag
// with a short whispered vowel) the owner chose the end of "Duck." (2026-12-09): the release after the closure, about
// 75 ms, sharp. The clip keeps only that release (last). The phrases are joined, as for "ch".
const K_NOTE = 'Звук «к», короткий и резкий, без гласной: не «кей» (название буквы), не «кə» и не шипящее «кь». Взят из конца слова «Duck» — владелец выбрал его из четырёх вариантов 2026-12-09; фразы склеены из этого клипа, паузы и «As in …».';
const EN_LINES = {
  ant: antCap(''), 'ant.': antCap('.'), 'ant!': antCap('!'),
  'ar.': { say: 'Are.', take: 2, note: AR_NOTE },
  'k.': { say: 'Duck.', last: true, min: 0.05, take: 3, note: K_NOTE },
  'k,': { join: ['k.'], take: 3, note: K_NOTE },
  'k, as in duck.': { join: ['k.', 'As in duck.'], take: 3, note: K_NOTE },
  'k, as in duck, and clock.': { join: ['k.', 'As in duck, and clock.'], take: 3, note: K_NOTE },
  'ng.': { say: ph('NG NG NG', 'ng') + '.', model: SOUND_MODEL, low: 1100, take: 2, note: NG_NOTE },
  'ng,': { join: ['ng.'], take: 2, note: NG_NOTE },
  'ng, as in ring.': { join: ['ng.', 'As in ring.'], take: 2, note: NG_NOTE },
  'ng, as in ring, and king.': { join: ['ng.', 'As in ring, and king.'], take: 2, note: NG_NOTE },
  'ch.': { say: ph('CH', 'ch') + '.', model: SOUND_MODEL, take: 2, note: CH_NOTE },
  'ch,': { join: ['ch.'], take: 2, note: CH_NOTE },
  'ch, as in chick.': { join: ['ch.', 'As in chick.'], take: 2, note: CH_NOTE },
  'ch, as in chick, and cheese.': { join: ['ch.', 'As in chick, and cheese.'], take: 2, note: CH_NOTE },
};
const enHow = (lang, text) => lang === 'en' && EN_LINES[text] || null;
const modelOf = (lang, text) => soundIn(text) ? SOUND_MODEL : (enHow(lang, text) || {}).model || LINE_MODEL[lang + '|' + text] || modelFor(lang);
// what is sent to the model for a line: the line itself, its say from EN_LINES, or the phoneme tag of a sound
const textFor = (lang, text) => {
  if (enHow(lang, text) && enHow(lang, text).say) return enHow(lang, text).say;
  const s = soundIn(text); if (!s) return text;
  if (!ARPABET[s]) throw new Error('no phonemes for ' + text);
  return `<phoneme alphabet="cmu-arpabet" ph="${ARPABET[s]}">${s}</phoneme>.`;
};
// v3 takes stability 0 / 0.5 / 1 only and no other settings
// Russian is livelier (2026-11-14: the owner wants a joyful voice; with style 0 the reading was flat)
const LANG_SETTINGS = { ru: { stability: 0.45, style: 0.3 }, de: { stability: 0.45, style: 0.3 }, fr: { stability: 0.45, style: 0.3 },
  uk: { stability: 0.45, style: 0.3 }, es: { stability: 0.45, style: 0.3 },
  it: { stability: 0.45, style: 0.3 } };   // German and French like Russian (2026-11-15), Ukrainian and Spanish (2026-12-03) and Italian (2026-12-02) too
const settingsFor = (model, lang, how) => model === 'eleven_v3' ? { stability: 0.5 } : { ...SETTINGS, ...LANG_SETTINGS[lang], speed: SPEED[lang], ...(how && how.set) };   // how.set: a line's own settings (app/voice-ru.js)
// style 0: with more "style" the models act the line out, and a breath or a sigh is part of the act
const SETTINGS = { stability: 0.6, similarity_boost: 0.8, style: 0, use_speaker_boost: true };
const SPEED = { ru: 0.95, uk: 0.95, de: 0.95, fr: 0.95, es: 0.95, it: 0.95, en: 0.85 };   // English a bit slower: the child is hearing new words; other languages: the model's own speed

function apiKey() {
  if (process.env.ELEVENLABS_API_KEY) return process.env.ELEVENLABS_API_KEY;
  const m = fs.readFileSync(ENV_FILE, 'utf8').match(/^elevenlabs_api_key=(.+)$/im);
  if (!m) throw new Error('no elevenlabs_api_key in ' + ENV_FILE);
  return m[1].trim().replace(/^"|"$/g, '');
}

// ---- every line the app can say. The lines of the instructions come from the table of web/js/phrases.js (every
// language, every form of the grown-up); the English words from the app's data module, so the word lists never drift.
// An English line carries its group as a third element (word, set, sound...), shown in /admin/ (writeAdmin below).
function allLines({ SETS, LETTERS, CHUNKS, SHAPES, soundOf }, phrases) {
  let group = null;
  const en = t => ['en', t, group];
  const lines = phrases.allPhrases();
  // English: words, sticker names, set names, letters, sounds and the lesson sentences built from them
  const words = new Set();
  group = 'set';
  SETS.forEach(s => { lines.push(en(s.name), en(s.name + '!')); s.items.forEach(([, w]) => words.add(w)); });
  group = 'sound';
  LETTERS.forEach(([ch, ws]) => {
    ws.forEach(([w]) => words.add(w));
    lines.push(en(soundOf(ch)));   // the sound, never the name (phonics.md, rule 1); the lesson's phrases are built from it and the words
  });
  group = 'chunk';
  CHUNKS.forEach(([c, s, ws]) => {
    ws.forEach(([w]) => words.add(w));
    lines.push(en(s + '.'), en(s + ','), en(`${s}, as in ${ws.map(w => w[0]).join(', and ')}.`), en(`${s}, as in ${ws[0][0]}.`));
  });
  group = 'word';
  words.forEach(w => lines.push(en(w), en(w + '.'), en(w + '!')));
  group = 'shape';
  SHAPES.forEach(([name]) => lines.push(en(name)));   // the shapes traced on level 1
  group = 'test';
  lines.push(en('Hello!'), en('Hello! This is a test.'));
  group = 'countdown';
  lines.push(en('Three!'), en('Two!'), en('One!'), en('Go!'));   // the race countdown
  return lines;
}

// ---- one loudness for every clip, as the ear hears it. Two voices and four models come out at different levels, and
// the plain mean level (what this step used until 2026-11-14) does not match what is heard: measured that day, the
// English clips sounded about 1.5 dB louder than the Russian ones and single clips were up to 9 dB apart. So the level
// is measured the way loudness meters do it: the sound is weighted like the ear (little below 100 Hz, more above
// 1.5 kHz) and only the loud part of the clip counts, the frames within 20 dB of the loudest one; pauses and the
// tail do not pull the number down. Every clip is brought to LEVEL_DB; a limiter holds the peaks under PEAK_DB.
// The same step cuts what is not speech: silence at both ends and, in the clips of every language but English (Russian, German), a breath or a sigh the model
// added before or after the words (eleven_v3 does that): a stretch of 200 ms or more, apart from the words and at
// least 10 dB weaker than them, and whatever follows the last frame within 26 dB of the loudest one. English clips
// keep their ends: a final "s" or "t" looks the same to these rules.
// A clip that needs less than 0.7 dB and no cut is left alone, so the step can be run again and again. Needs ffmpeg.
const { spawnSync } = require('child_process');
const LEVEL_DB = -18, PEAK_DB = -1, RATE = 44100, FRAME = 882;   // 20 ms frames
const EAR = 'highpass=f=100,highshelf=f=1500:g=4';
let noFfmpeg = false;
function pcmOf(f, af) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', f, ...(af ? ['-af', af] : []), '-ac', '1', '-ar', String(RATE), '-f', 's16le', '-'], { maxBuffer: 1 << 27 });
  if (r.error) { noFfmpeg = true; console.error('ffmpeg not found: the clips keep the level they were recorded at'); return null; }
  return new Int16Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length >> 1);
}
const framesOf = pcm => { const fr = []; for (let i = 0; i + FRAME <= pcm.length; i += FRAME) { let s = 0; for (let j = 0; j < FRAME; j++) s += pcm[i + j] * pcm[i + j]; fr.push(s / FRAME / (32768 * 32768)); } return fr; };
const dB = x => 10 * Math.log10(x + 1e-12);
// stretches of sound, apart from each other by 60 ms of quiet or more
function segsOf(fr, top) {
  const segs = []; let quiet = 99;
  fr.forEach((x, i) => {
    if (x > top / 3162) { if (quiet >= 3 || !segs.length) segs.push({ from: i, to: i, max: x }); else { const s = segs[segs.length - 1]; s.to = i; s.max = Math.max(s.max, x); } quiet = 0; }
    else quiet++;
  });
  return segs;
}
const weakIn = (segs, s) => s.to - s.from + 1 >= 10 && s.max < Math.max(...segs.filter(o => o !== s).map(o => o.max)) / 10;
// a clip (not English) as the model gave it: is there a breath before or after the words? (a weak stretch at either end, or
// a quarter of a second of quiet sound after the last loud frame). Such a clip is rendered again, see the render loop.
function breathy(f) {
  if (noFfmpeg) return false;
  const raw = pcmOf(f); if (!raw || raw.length < FRAME * 3) return false;
  const fr = framesOf(raw), top = Math.max(...fr), segs = segsOf(fr, top);
  if (segs.length > 1 && (weakIn(segs, segs[0]) || weakIn(segs, segs[segs.length - 1]))) return true;
  let last = fr.length - 1; while (last > 0 && fr[last] < top / 400) last--;
  let n = 0; for (let i = last + 1; i < fr.length; i++) if (fr[i] > top / 3162) n++;
  return n >= 12;
}
// returns what was done: { gain, cut } (dB added, seconds removed), or null when the clip was left as it is
function level(f, lang) {
  if (noFfmpeg) return null;
  const raw = pcmOf(f); if (!raw || raw.length < FRAME * 3) return null;
  const fr = framesOf(raw), top = Math.max(...fr);
  const segs = segsOf(fr, top);
  if (!segs.length) return null;
  if (lang !== 'en') {
    const weak = s => weakIn(segs, s);
    while (segs.length > 1 && weak(segs[segs.length - 1])) segs.pop();
    while (segs.length > 1 && weak(segs[0])) segs.shift();
  }
  const dur = raw.length / RATE;
  let from = Math.max(0, segs[0].from * FRAME / RATE - 0.02), to = Math.min(dur, (segs[segs.length - 1].to + 1) * FRAME / RATE + 0.06);
  // a clip that is not English also ends 80 ms after its last frame within 26 dB of the loudest: what follows is the model's breath
  if (lang !== 'en') { let last = fr.length - 1; while (last > 0 && fr[last] < top / 400) last--; to = Math.min(to, (last + 1) * FRAME / RATE + 0.08); }
  if (from < 0.04) from = 0;
  if (dur - to < 0.04) to = dur;
  const cut = dur - (to - from);
  // how loud the kept part sounds, and its peak
  const ear = framesOf(pcmOf(f, EAR).subarray(Math.round(from * RATE), Math.round(to * RATE))), earTop = Math.max(...ear), loud = ear.filter(x => x > earTop / 100);
  let peak = 0; for (let i = Math.round(from * RATE); i < Math.round(to * RATE); i++) if (Math.abs(raw[i]) > peak) peak = Math.abs(raw[i]);
  const peakDb = 20 * Math.log10(peak / 32768 + 1e-9);
  // the limiter may take up to 6 dB off the peaks; a clip that would need more stays a little quieter
  const gain = Math.min(LEVEL_DB - dB(loud.reduce((x, y) => x + y, 0) / loud.length), PEAK_DB - peakDb + 6);
  if (Math.abs(gain) < 0.7 && cut < 0.04) return null;
  const af = [...(cut >= 0.04 ? [`atrim=start=${from.toFixed(3)}:end=${to.toFixed(3)}`, 'asetpts=PTS-STARTPTS', `afade=t=out:st=${Math.max(0, to - from - 0.03).toFixed(3)}:d=0.03`] : []),
    `volume=${gain.toFixed(1)}dB`, ...(peakDb + gain > PEAK_DB ? [`alimiter=limit=${Math.pow(10, PEAK_DB / 20).toFixed(3)}:level=disabled:attack=2:release=40`] : [])];
  const tmp = f + '.tmp.mp3';
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-y', '-i', f, '-af', af.join(','), '-ac', '1', '-ar', String(RATE), '-c:a', 'libmp3lame', '-b:a', '64k', tmp], { encoding: 'utf8' });
  if (r.status !== 0) { try { fs.unlinkSync(tmp); } catch (e) {} console.error('level FAILED', f); return null; }
  fs.renameSync(tmp, f);
  return { gain, cut: cut >= 0.04 ? cut : 0 };
}

// ---- render
const key =([lang, text]) => lang + '|' + text;
// TAKE: raised when every clip of a language is recorded anew (another voice). It goes into the file name, so the new
// clips get new names: browsers and the offline cache keep a clip for ever under its name and would go on playing the
// old voice. 2 for Russian: the voice of 2026-11-14.
const TAKE = { ru: 2 };
// a single line recorded anew has a take of its own (take: in app/voice-ru.js, in EN_LINES), for the same reason
const takeOf = k => {
  const i = k.indexOf('|'), lang = k.slice(0, i), text = k.slice(i + 1);
  return (lang === 'ru' ? (RU.LINES[text] || {}).take : (enHow(lang, text) || {}).take) || TAKE[lang];
};
const file = k => { const t = takeOf(k); return crypto.createHash('md5').update(t ? k + '|take' + t : k).digest('hex').slice(0, 10) + '.mp3'; };
// what is sent to ElevenLabs for a line: tts() sends it, /admin/ shows it as "how it is recorded" (writeAdmin). A joined
// line (EN_LINES) sends only its text after the pause; a copy of another clip sends nothing (null).
function requestOf(lang, text) {
  const en = enHow(lang, text);
  if (en && en.join) return en.join[1] ? requestOf(lang, en.join[1]) : null;
  const model = modelOf(lang, text), how = howOf(lang, text);
  return { text: how ? how.say : textFor(lang, text), model_id: model, ...(takesLanguageCode(model) ? { language_code: lang } : {}),
    ...(model !== 'eleven_v3' && !soundIn(text) && CONTEXT[lang] ? { previous_text: how && how.prev || CONTEXT[lang] } : {}),
    ...(model !== 'eleven_v3' && how && (how.next || RU.TONE[how.tone]) ? { next_text: how.next || RU.TONE[how.tone] } : {}), voice_settings: settingsFor(model, lang, how) };
}
async function tts(lang, text) {
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICES[lang]}?output_format=mp3_44100_64`, {
    method: 'POST', headers: { 'xi-api-key': apiKey(), 'Content-Type': 'application/json' }, body: JSON.stringify(requestOf(lang, text)),
  });
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
  return Buffer.from(await r.arrayBuffer());
}
// low and high of EN_LINES: the longest run of 20 ms frames within 30 dB of the loudest whose spectrum centre is below band.low (a nasal hum,
// 0.6-0.9 kHz; a vowel sits at 1.4 kHz and up) or above band.high (the burst and puff of a K, 6.5-9 kHz; the whispered
// vowel after it about 3 kHz). Returns its length in seconds; with trim, the clip keeps only that run, with 15 ms fades.
const BAND_MIN = 0.15;
const bandOf = en => en && (en.last ? { last: true } : en.low ? { low: en.low } : en.high ? { high: en.high } : null);
function keepBand(f, band, trim) {
  const inBand = c => band.low ? c < band.low : c > band.high;
  const raw = pcmOf(f); if (!raw) return 0;
  const fr = framesOf(raw), top = Math.max(...fr), BINS = FRAME >> 1;
  const centre = i => {   // spectrum centre of frame i over the whole band (a plain DFT, Hann window)
    let num = 0, den = 0;
    for (let k = 1; k <= BINS; k++) {
      let re = 0, im = 0;
      for (let j = 0; j < FRAME; j++) { const x = raw[i * FRAME + j] * (0.5 - 0.5 * Math.cos(2 * Math.PI * j / FRAME)), w = 2 * Math.PI * k * j / FRAME; re += x * Math.cos(w); im -= x * Math.sin(w); }
      const m = Math.hypot(re, im); num += m * k * RATE / FRAME; den += m;
    }
    return num / (den || 1);
  };
  let best = null, run = null;
  if (band.last) {   // the end of the last loud stretch (the vowel), the quiet of the closure, then the release up to its end
    let v = fr.length - 1; while (v > 0 && fr[v] < top / 25) v--;
    let q = v + 1; while (q < fr.length && fr[q] >= top / 10000) q++;
    let a = q; while (a < fr.length && fr[a] < top / 2500) a++;
    let b = fr.length - 1; while (b > a && fr[b] < top / 2500) b--;
    if (q < fr.length && a < fr.length) best = { from: a, to: b };
  } else fr.forEach((x, i) => {
    // within 30 dB of the loudest: the puff of a K is 17-27 dB under the vowel after it
    if (x > top / 1000 && inBand(centre(i))) { run = run ? { from: run.from, to: i } : { from: i, to: i }; if (!best || run.to - run.from > best.to - best.from) best = { ...run }; }
    else run = null;
  });
  const kept = best ? (best.to - best.from + 1) * FRAME / RATE : 0;
  if (!trim || !best) return kept;
  const from = best.from * FRAME / RATE, tmp = f + '.band.mp3';
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-y', '-i', f, '-af', `atrim=start=${from.toFixed(3)}:end=${(from + kept).toFixed(3)},asetpts=PTS-STARTPTS,afade=t=in:d=0.015,afade=t=out:st=${(kept - 0.015).toFixed(3)}:d=0.015`,
    '-ac', '1', '-ar', String(RATE), '-c:a', 'libmp3lame', '-b:a', '64k', tmp], { encoding: 'utf8' });
  if (r.status !== 0) { try { fs.unlinkSync(tmp); } catch (e) {} throw new Error('ffmpeg could not trim ' + f); }
  fs.renameSync(tmp, f);
  return kept;
}
// a joined line of EN_LINES into f: the source line's clip (it must exist), a pause, the text rendered and levelled alone
async function renderJoined(lang, text, f) {
  const [src, tail] = enHow(lang, text).join, srcF = path.join(OUT, file(lang + '|' + src));
  if (!fs.existsSync(srcF)) throw new Error(`no clip of "${src}" to join`);
  if (!tail) { fs.copyFileSync(srcF, f); return 0; }
  const tmp = f + '.tail.mp3';
  fs.writeFileSync(tmp, await tts(lang, text));
  level(tmp, lang);
  const mono = 'aresample=44100,aformat=channel_layouts=mono';
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-y', '-i', srcF, '-f', 'lavfi', '-t', String(JOIN_PAUSE), '-i', 'anullsrc=r=44100:cl=mono', '-i', tmp,
    '-filter_complex', `[0:a]${mono}[a];[1:a]${mono}[b];[2:a]${mono}[c];[a][b][c]concat=n=3:v=0:a=1`, '-c:a', 'libmp3lame', '-b:a', '64k', f], { encoding: 'utf8' });
  fs.unlinkSync(tmp);
  if (r.status !== 0) throw new Error('ffmpeg could not join: ' + (r.stderr || '').slice(-200));
  return tail.length;
}
(async () => {
  const data = await import(pathToFileURL(path.join(WEB, 'js', 'data.js')).href);
  const phrases = await import(pathToFileURL(path.join(WEB, 'js', 'phrases.js')).href);
  const all = allLines(data, phrases);
  const uniq = [...new Map(all.map(l => [key(l), l])).values()];
  // for /admin/: every group of a line (a word can also be a shape), before the duplicates are dropped
  const groups = new Map();
  all.forEach(l => { if (!l[2]) return; const g = groups.get(key(l)) || []; if (!g.includes(l[2])) g.push(l[2]); groups.set(key(l), g); });
  ADMIN = { phrases, groups };
  fs.mkdirSync(OUT, { recursive: true });
  // --redo: the lines listed in the file, re-rendered even if their clip exists (a line not in the list is reported)
  const redo = REDO ? new Set(fs.readFileSync(REDO, 'utf8').split(/\r?\n/).filter(s => s.trim()).map(s => { const [lang, text] = s.split('\t'); return lang.trim() + '|' + text; })) : null;
  if (redo) [...redo].filter(k => !uniq.some(l => key(l) === k)).forEach(k => console.log('not in the list, skipped:', k));
  const voiceless = [...new Set(uniq.map(l => l[0]))].filter(l => !VOICES[l]);
  voiceless.forEach(l => console.log(`no voice for "${l}" in VOICES: its ${uniq.filter(x => x[0] === l).length} lines are read by the device's voice`));
  const todo = uniq.filter(l => VOICES[l[0]] && (!ONLY_LANG || l[0] === ONLY_LANG) && (redo ? redo.has(key(l)) : FORCE || !fs.existsSync(path.join(OUT, file(key(l))))));
  // a joined line (EN_LINES) is remade with its source line, and after it
  const joinOf = l => (enHow(...l) || {}).join;
  uniq.filter(l => joinOf(l) && !todo.includes(l) && todo.some(t => t[0] === l[0] && t[1] === joinOf(l)[0])).forEach(l => todo.push(l));
  const joins = todo.filter(joinOf);
  joins.forEach(l => todo.splice(todo.indexOf(l), 1));
  console.log(`${uniq.length} lines, ${todo.length + joins.length} to render`);
  uniq.filter(l => l[0] === 'ru' && !howOf(...l)).forEach(l => console.log('no stresses and tone in app/voice-ru.js:', l[1]));
  if (LIST) { [...todo, ...joins].forEach(([lang, text]) => console.log(lang, text)); writeManifest(uniq); return; }
  // --level: bring the clips that exist to one loudness, no API calls
  if (LEVEL) {
    let changed = 0;
    uniq.filter(l => !ONLY_LANG || l[0] === ONLY_LANG).forEach(l => {
      const f = path.join(OUT, file(key(l)));
      if (!fs.existsSync(f)) return;
      const g = level(f, l[0]);
      if (g) { changed++; console.log(`${g.gain > 0 ? '+' : ''}${g.gain.toFixed(1)} dB${g.cut ? `  cut ${g.cut.toFixed(2)} s` : ''}  ${l[0]} ${l[1]}`); }
    });
    console.log(`levelled ${changed} clips to ${LEVEL_DB} dB`);
    writeManifest(uniq); return;
  }
  // --check: speech recognition (ElevenLabs Scribe) of every clip of the language; prints the clips whose words differ
  if (CHECK) {
    const words = s => s.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean).join(' ');
    const lines = uniq.filter(l => (!ONLY_LANG || l[0] === ONLY_LANG) && !soundIn(l[1]) && fs.existsSync(path.join(OUT, file(key(l)))));
    let bad = 0;
    const queue = lines.slice();
    await Promise.all(Array.from({ length: 3 }, async () => {
      for (let l; (l = queue.shift());) {
        const form = new FormData();
        form.append('model_id', 'scribe_v1'); form.append('language_code', l[0]);
        form.append('file', new Blob([fs.readFileSync(path.join(OUT, file(key(l))))], { type: 'audio/mpeg' }), 'clip.mp3');
        const r = await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: { 'xi-api-key': apiKey() }, body: form });
        if (!r.ok) { bad++; console.log('FAILED', l[0], l[1], r.status, (await r.text()).slice(0, 200)); continue; }
        const heard = (await r.json()).text || '';
        if (words(heard) !== words(l[1])) { bad++; console.log(`DIFFERS  ${l[0]} "${l[1]}"  heard: "${heard.trim()}"`); }
      }
    }));
    console.log(`checked ${lines.length} clips, ${bad} differ`);
    return;
  }
  let made = 0, chars = 0, failed = 0;
  const queue = todo.slice();
  await Promise.all(Array.from({ length: 2 }, async () => {
    for (let l; (l = queue.shift());) {
      const [lang, text] = l;
      try {
        const f = path.join(OUT, file(key(l)));
        // a clip (not English) with a breath in it is rendered again, up to four times; the last one is kept and trimmed
        let tries = 0;
        do { fs.writeFileSync(f, await tts(lang, text)); tries++; chars += text.length; } while (lang !== 'en' && tries < 4 && breathy(f));
        // low, high (EN_LINES): only that band is kept. Up to eight renders until one has BAND_MIN of it; the take with the
        // most is kept and trimmed. With none long enough the clip is removed (the game then says nothing for it)
        const band = bandOf(enHow(lang, text)), min = (enHow(lang, text) || {}).min || BAND_MIN;
        if (band) {
          let best = { kept: keepBand(f, band), buf: fs.readFileSync(f) };
          while (best.kept < min && tries < 8) {
            fs.writeFileSync(f, await tts(lang, text)); tries++; chars += text.length;
            const kept = keepBand(f, band); if (kept > best.kept) best = { kept, buf: fs.readFileSync(f) };
          }
          fs.writeFileSync(f, best.buf);
          if (best.kept < min) { fs.unlinkSync(f); throw new Error(`at most ${best.kept.toFixed(2)} s in the band in ${tries} renders`); }
          keepBand(f, band, true);
        }
        const breath = lang !== 'en' && tries === 4 && breathy(f);
        level(f, lang); made++; process.stdout.write(`${lang} ${text}${tries > 1 ? `   (${tries} renders${breath ? ', still a breath: trimmed' : ''})` : ''}\n`);
      }
      catch (e) { failed++; console.error('FAILED', lang, text, e.message.slice(0, 200)); }
    }
  }));
  for (const [lang, text] of joins) {
    try {
      const f = path.join(OUT, file(lang + '|' + text));
      chars += await renderJoined(lang, text, f);
      level(f, lang); made++; console.log(`${lang} ${text}   (joined: ${enHow(lang, text).join.join(' + ')})`);
    } catch (e) { failed++; console.error('FAILED', lang, text, e.message.slice(0, 200)); }
  }
  const n = writeManifest(uniq);
  console.log(`made ${made} clips (${chars} chars), failed ${failed}, manifest ${n}`);
})();
// VOICE: the lines that have a clip; LINES: every line of the list, with or without a clip (the Voices table in the
// parent zone, Testing, shows both, so a line spoken by the device's voice is easy to find)
function writeManifest(uniq) {
  const manifest = {};
  uniq.forEach(l => { const f = file(key(l)); if (fs.existsSync(path.join(OUT, f))) manifest[key(l)] = f.slice(0, -4); });
  fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest));
  fs.writeFileSync(GEN, `// Generated by app/voice.js: every spoken line, "lang|text" -> audio/voice/<file>.mp3. Do not edit by hand.\n`
    + `export const VOICE = ${JSON.stringify(manifest)};\n`
    + `// every line of the list in app/voice.js, recorded or not\nexport const LINES = ${JSON.stringify(uniq.map(key))};\n`);
  writeAdmin(uniq);
  return Object.keys(manifest).length;
}

// ---- what /admin/ shows (Specs/features/admin.md 3.5, 4): every line of the list, its clip, what is sent to ElevenLabs
// for it, its group and where the game says it. Written with the manifest on every run, without API calls, into
// api/_voicelines.js: only the functions of the admin read it, the game does not need it.
let ADMIN = null;   // { phrases, groups }, set by the main function once the modules are loaded
const ADMIN_FILE = path.join(ROOT, 'api', '_voicelines.js');
const VOICE_ABOUT = { en: 'Matilda', ru: 'выбран владельцем 2026-11-14 (вместо Kate)', de: 'выбран владельцем 2026-11-15', fr: 'выбран владельцем 2026-11-15', uk: 'выбран владельцем 2026-12-03', it: 'выбран владельцем 2026-12-03' };
// The sections of PHRASES (web/js/phrases.js) by their first id. The ids keep their order there, so an id belongs to the
// last section that starts at or before it; a new section needs its first id here, or it shows under the one before.
const PHRASE_GROUPS = [['find', 'Задания уроков'], ['slowDown', 'После ответа'], ['bravo', 'Похвала'], ['remember', 'Игры'],
  ['moreCoins', 'Альбом и стикеры'], ['hello', 'Старт и родительская зона'], ['showParent', 'Со взрослым']];
const EN_GROUPS = { word: 'Английские слова', set: 'Наборы стикеров', sound: 'Звуки букв', chunk: 'Сочетания букв', shape: 'Фигуры',
  test: 'Привет и проверка звука', countdown: 'Отсчёт гонки' };
// The comment after each line of app/voice-ru.js (how it is to sound, sounds.md 2б), with its "//   // ..." continuation
function ruNotes() {
  const notes = {}; let last = null;
  fs.readFileSync(path.join(__dirname, 'voice-ru.js'), 'utf8').split(/\r?\n/).forEach(s => {
    const m = /^\s*"((?:[^"\\]|\\.)*)":\s*\{.*\},?\s*\/\/\s*(.+)$/.exec(s);
    if (m) { last = JSON.parse(`"${m[1]}"`); notes[last] = m[2].trim(); return; }
    const c = /^\s*\/\/\s+\/\/\s*(.+)$/.exec(s);
    if (c && last) notes[last] += ' ' + c[1].trim(); else last = null;
  });
  return notes;
}
// The files of the game that say a phrase: a line that calls ph(...) or cheer(...) with its id; the praise is said
// through PRAISE; otherwise any file that names the id.
function usesOf(ids, praise) {
  const dir = path.join(WEB, 'js');
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.js') && f !== 'phrases.js').map(f => [f, fs.readFileSync(path.join(dir, f), 'utf8')]);
  const out = {};
  ids.forEach(id => {
    const q = new RegExp(`['"]${id}['"]`);
    const said = files.filter(([, src]) => src.split('\n').some(s => /\b(ph|cheer)\(/.test(s) && q.test(s)));
    out[id] = (said.length ? said : praise.includes(id) ? files.filter(([, s]) => /\bPRAISE\b/.test(s)) : files.filter(([, s]) => q.test(s))).map(([f]) => f);
  });
  return out;
}
function writeAdmin(uniq) {
  if (!ADMIN) return;
  const { PHRASES, ADDRESS, PRAISE } = ADMIN.phrases;
  // "lang|text" -> { ids, who, group } for the lines of PHRASES, in every form of the grown-up
  const meta = new Map();
  let group = null;
  const starts = new Map(PHRASE_GROUPS);
  Object.entries(PHRASES).forEach(([id, p]) => {
    group = starts.get(id) || group;
    const put = (lang, text, who) => {
      const k = lang + '|' + text, m = meta.get(k) || { ids: [], group };
      if (!m.ids.includes(id)) m.ids.push(id);
      if (who != null) m.who = who;
      meta.set(k, m);
    };
    Object.entries(p).forEach(([l, t]) => {
      if (typeof t !== 'function') put(l, t);
      else if (ADDRESS[l]) Object.entries(ADDRESS[l].who).forEach(([who, f]) => put(l, t(f), who));
    });
  });
  const uses = usesOf(Object.keys(PHRASES), PRAISE), notes = ruNotes();
  const lineOf = l => {
    const [lang, text] = l, k = key(l), f = file(k), m = meta.get(k);
    const e = { k, lang, text, clip: fs.existsSync(path.join(OUT, f)) ? f.slice(0, -4) : null };
    if (m) Object.assign(e, { g: m.group, ids: m.ids, uses: [...new Set(m.ids.flatMap(id => uses[id] || []))] }, m.who != null ? { who: m.who } : {});
    else {   // the first group, and any other the line also belongs to ("star": a word and a shape)
      const gs = (ADMIN.groups.get(k) || []).map(g => EN_GROUPS[g] || g);
      e.g = gs[0] || 'Другое';
      if (gs.length > 1) e.also = gs.slice(1);
    }
    if (VOICES[lang]) {
      try { e.req = requestOf(lang, text); } catch (err) { e.err = err.message; }
      if (e.req && e.req.text === text) delete e.req.text;   // the text itself: no need to repeat it
      const how = howOf(lang, text), take = takeOf(k);
      if (how && how.tone) e.tone = how.tone;
      if (how && how.next) e.cont = true;   // the start of a sentence: next_text is its continuation, not a tone
      if (take) e.take = take;
      if (lang === 'ru' && notes[text]) e.note = notes[text];
      const en = enHow(lang, text);
      if (en) {
        if (en.note) e.note = en.note;
        if (en.join) e.note = (e.note ? e.note + ' ' : '') + `Склеено: клип «${en.join[0]}»${en.join[1] ? `, пауза ${JOIN_PAUSE} с, «${en.join[1]}»` : ' (копия)'}.`;
      }
    }
    return e;
  };
  const voices = {};
  Object.entries(VOICES).forEach(([l, id]) => { voices[l] = { id, about: VOICE_ABOUT[l] || '', model: modelFor(l) }; });
  fs.writeFileSync(ADMIN_FILE, '// Generated by app/voice.js for /admin/ (Specs/features/admin.md 4): every line of the voice list, its clip,\n'
    + '// what is sent to ElevenLabs for it and where the game says it. Do not edit by hand.\n'
    + `export const VOICES = ${JSON.stringify(voices)};\n`
    + `export const LINES = [\n${uniq.map(l => JSON.stringify(lineOf(l))).join(',\n')}\n];\n`);
}
