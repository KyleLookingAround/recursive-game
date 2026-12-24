// What stands on the second green besides grass (docs/design/GREEN2.md): a place to sit that comes with each of the four rooms
// round it, and lamps that come with the paths up its sides. All of it is in the ground's kept picture. The middle belongs to the
// field where the robots the workshop wakes play (src/ui/habits.ts): an oval 2.9 by 4.4 about (11.8, 44.8), which everything here
// keeps out of (tests/green2.test.ts). Data only: green2stand.ts puts it on the map.
import type { P } from './plan.ts';

/** The field in the middle: its centre and half its size, tiles. */
export const FIELD = { x: 11.8, y: 44.8, rx: 2.9, ry: 4.4 };
/** The way they come onto it and leave, from the path in the west: x0, y0, x1, y1. */
export const WAYIN = [7.75, 41.8, 9, 44.9];
export const BENCH: P[] = [[-.27, -.05], [.27, -.05]], TABLE: P[] = [[-.5, -.75], [.5, -.75], [-.5, .75], [.5, .75]];
/** Each room by its name in content/rooms.json, where one sits because of it, and the lamps along its stretch of path. Four lamps for the whole green, with the one at its foot: seven cost a tenth of a frame at night, since the light of each is laid anew every frame. */
export const COMES: { room: string; table: boolean; at: P; lamps: P[] }[] = [
  { room: 'fold', table: false, at: [9.3, 40.7], lamps: [[8.15, 41.3]] },
  { room: 'draw', table: true, at: [14.75, 40.7], lamps: [[15.4, 44.6]] },
  { room: 'kernel', table: false, at: [9.2, 49.4], lamps: [[8.15, 47.4]] },
  { room: 'code', table: true, at: [14.55, 48.95], lamps: [] },
];
/** One more where the way round closes, at the foot of the green. */
export const FOOT: P = [11.8, 50.7];
