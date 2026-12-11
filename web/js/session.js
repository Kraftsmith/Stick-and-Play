import { SETS } from './data.js';

// Screen state that is not saved between visits. Modules read and write these fields directly.
export const U = {
  current: 'home',       // the open screen
  home: 'home',          // where Back leads from the top screens: 'home', or 'who' while nobody is chosen yet
  whoFrom: 'start',      // "Who's playing?" was opened by the start of the app, or from the 'home' screen
  backTo: null,          // where Back leads from the parent zone, when it was not opened from a top screen
  pathTr: 'main',        // the level shown on the lesson path
  sceneId: 'farm',       // the album page
  parentThen: null,      // what the parent code unlocks: null = the parent zone, 'extend' = 15 more minutes
};
// lesson screens: quiet music; spoken instructions can be switched off there (settings)
export const LESSON_SCREENS = ['intro', 'quiz', 'trace', 'puzzle', 'pairs', 'lines', 'race', 'rain', 'hats'];
