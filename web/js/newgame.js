// A new game: a profile's saved game is laid over it (state.js), and the site makes a new child from it
// (features/account.md 4.5), so the start is the same wherever the child was added. No DOM.
import { ECON } from './data.js';

export const fresh = () => ({
  coins: ECON.start,
  inv: {},        // stickers on the shelf, ready to place: key -> count
  bought: {},     // total ever bought: key -> count
  scenes: {},     // sceneId -> placed items
  unlocked: [],   // (old saves) scenes opened by completing sets — no longer used
  rewarded: [],   // set ids whose completion reward was given
  stats: { tasks:0, correct:0, wrong:0, puzzles:0, pairs:0, lines:0, linesWords:0, races:0, raceWins:0, rains:0, words:{}, letters:{} },
  limit: 0, day: '', usedMs: 0,   // daily limit in minutes, 0 = none; only a parent sets it
  prog: null,     // track -> { lessonIdx: done mark } (1; older saves: stars 1..3, 'ok' | 'gold'; read with starsOf)
  step: {},       // track -> { l: the lesson being played, i: its tasks done } (state.js stepOf; a stop on the path each)
  lastTrack: null,
  stickHint: false, // the hand on the album shelf was shown (features/stick.md 3)
  lastScene: null,  // the album the child opened last: Stick on the home screen opens it (features/stick.md 3)
});
