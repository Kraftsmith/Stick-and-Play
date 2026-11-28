// Stick & Play: the entry point. The second copy of what the app keeps on the device is read first (vault.js): when
// localStorage lost what the copy has (the app was closed before its last writes reached the disk), the copy is put
// back before any module reads the device. Then the app itself (app.js).
import { restore } from './vault.js';
restore().catch(() => {}).then(() => import('./app.js'));
