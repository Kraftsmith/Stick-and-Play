// The pictures a child chooses from (features/account.md 4.8): the eight word stickers of the Farm set, as they always
// were, and twelve from the other albums. No DOM: the site's account pages import it too.
// A picture is kept in the account beside the document: versions up to 0.6.9 know only the first eight and put a farm
// one into the document instead of a picture they do not know.
import { STICKERS, SETS } from './data.js';

export const AVATARS = [...SETS[0].items.slice(0, 8).map(([, w]) => SETS[0].id + ':' + w),
  'forest:fox', 'forest:owl', 'sea:dolphin', 'sea:turtle', 'savanna:lion', 'savanna:elephant',
  'toys:teddy bear', 'toys:robot', 'kitchen:strawberry', 'kitchen:donut', 'space:rocket', 'space:astronaut'];
export const avatarOf = key => STICKERS[AVATARS.includes(key) ? key : AVATARS[0]];
// in the account a key has no spaces: 'toys:teddy-bear'
export const toCard = key => key.replace(/ /g, '-');
export const fromCard = card => AVATARS.find(a => toCard(a) === card) || null;
