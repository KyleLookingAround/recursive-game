// Drawing's finished pictures on the river (the founder, 24 Dec 2026): once Drawing has passed they stand in a row on the grass
// at the head of the second green, by its door and off the field, one more for each level it reaches. On today's map the same
// stand is in its hallway (src/study/study.ts, HALL3). Looks only.
import { into, pic, ready } from '../study/folk.ts';
import { PASS_SPY, pictures } from '../ui/graduation.ts';
import { RIVER } from './plan.ts';
import { STANDS } from './stands.ts';
import { TAPS } from './vehicles.ts';

/** Where the stand's foot is (tiles), and how large it is drawn. */
export const GALLERY_AT = { x: 13.5, y: 39.45, k: 1.15 };
const { x, y, k } = GALLERY_AT, NUM = ['', 'A picture', 'Two pictures', 'Three pictures', 'Four pictures', 'Five pictures'];
if (RIVER) { STANDS.push({ key: () => { const n = pictures(); if (!n) PASS_SPY.art = 0; return n ? 'g' + n : ''; }, boxes: () => pictures() ? [[x - 1.4, y - 1.5, 2.8, 1.7]] : [],
    paint: (c, near) => { const n = pictures(); if (!n || !ready || !near(x, y - .6, 2)) return; into(c, () => { pic(c, 'gallery', x, y, false, k); for (let i = 0; i < n; i++) pic(c, 'art_' + i, x, y, false, k); }); PASS_SPY.art = n; } });
  TAPS.push((a, b) => pictures() && Math.abs(a - x) < 1.1 && b > y - 1.2 && b < y + .3 ? NUM[pictures()] + ' by Drawing.' : null); }
