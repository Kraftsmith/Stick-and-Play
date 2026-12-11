// Stick & Play, the app: main.js loads it after the second copy of the device's data is read (vault.js).
// Importing a screen module registers it with the navigation; boot() starts the app.
import './path.js';
import './quiz.js';
import './trace.js';
import './puzzle.js';
import './pairs.js';
import './lines.js';
import './race.js';
import './rain.js';
import './hats.js';
import './album.js';
import './collection.js';
import './parent.js';
import { $ } from './stage.js';
import { registerOffline, fullscreenOnFirstTouch } from './platform.js';
import { VERSION } from './version.js';
import { boot } from './startup.js';
import { Cloud } from './cloud.js';
import { Premium } from './premium.js';
import { U } from './session.js';
import { whenSafe } from './vault.js';

/* ================= start ================= */
$('note').textContent = 'Stick & Play · ' + VERSION;
registerOffline();
fullscreenOnFirstTouch();
Cloud.init();
Premium.init();
// A copy that answered late restarts the page (vault.js): only on a screen where nothing is being done, with no card over
// it, and not before the coins for a new day had their chance to appear (startup.js enterHome). Not in the parent zone:
// something may be being typed there.
let settled = false;
boot().then(() => setTimeout(() => { settled = true; }, 1000));
whenSafe(() => settled && ['home', 'path', 'who', 'firstrun'].includes(U.current) && !$('overlay').classList.contains('on'));
