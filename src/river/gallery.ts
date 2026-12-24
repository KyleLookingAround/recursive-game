// Drawing's finished pictures on the river (the founder, 24 Dec 2026): once Drawing has passed they stand on easels of their own
// in a row on the grass at the head of the second green, towards its door and off the field, one more for each level it reaches,
// each as large as a person. (On one board, as in the hallway of today's map, they read as a notice about the field.) Looks only.
import { into, pic, ready } from '../study/folk.ts';
import { PASS_SPY, pictures } from '../ui/graduation.ts';
import { RIVER } from './plan.ts';
import { STANDS } from './stands.ts';
import { TAPS } from './vehicles.ts';

/** The easels' feet (tiles), the one nearest Drawing's door first, and how large they are drawn. */
export const EASELS: [number, number][] = [14.62, 13.64, 12.66, 11.68, 10.7].map(x => [x, 39.5]); const K = 1.3;
/** Each picture as it lies in its sheet (src/study/atlas-site.json, art_0 to art_4): where its foot is in it, and its size, in the sheet's px. They were drawn for the board, so each is moved and sized to its easel's canvas. */
const ART = [[38, 68, 36, 28], [-2, 68, 36, 28], [39, 38, 25, 20], [12, 38, 24, 20], [-14, 38, 25, 20]], PX = 64, WIDE = .62, UP = .66, NUM = ['', 'A picture', 'Two pictures', 'Three pictures', 'Four pictures', 'Five pictures'];
if (RIVER) { STANDS.push({ key: () => { const n = pictures(); if (!n) PASS_SPY.art = 0; return n ? 'g' + n : ''; }, boxes: () => pictures() ? [[10, 38.2, 5.3, 1.6]] : [],
    paint: (c, near) => { const n = pictures(); if (!n || !ready) return; into(c, () => { for (let i = 0; i < n; i++) { const [x, y] = EASELS[i]!, [a, b, w, h] = ART[i] as [number, number, number, number], k = WIDE * K * PX / w; if (!near(x, y - .7, 1.2)) continue; pic(c, 'easel', x, y, false, K); pic(c, 'art_' + i, x + (a - w / 2) / PX * k, y - UP * K + (b - h / 2) / PX * k, false, k); } }); PASS_SPY.art = n; } });
  TAPS.push((a, b) => EASELS.slice(0, pictures()).some(([x, y]) => Math.abs(a - x) < .5 && b > y - 1.5 && b < y + .2) ? NUM[pictures()] + ' by Drawing.' : null); }
