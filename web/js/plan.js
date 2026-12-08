// What is free, what Premium costs, and whether the locks are on (Specs/features/subscription.md 2, 3, 7). No DOM: the game
// (premium.js) and the family page of the site read the same border.
import { SETS } from './data.js';

// The locks are switched off until a subscription can really be bought in the stores (TASKS 3.9): a child must never
// meet a lock that the parent has no way to open. The Testing tab switches them on for one device.
export const PAYWALL = false;
// the free plan: 2 lessons of the path (the owner, 2026-12-08: «делаем бесплатный план 2 урока»; any levels, counted
// once and for ever; a lesson is all its stops), one album, one child
export const FREE = { lessons: 2, album: SETS[0].id, profiles: 1 };
// The plans. The prices are the ones set in the stores for the euro countries; inside the native apps the store's own
// price in the local currency replaces them when the purchases are connected (TASKS 3.2).
export const PLANS = [
  { id: 'premium_monthly', kind: 'month', price: '4,99 €' },
  { id: 'premium_yearly', kind: 'year', price: '29,99 €', best: true },
  { id: 'premium_lifetime', kind: 'forever', price: '69,99 €' },
];
