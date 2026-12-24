// What drives on the river's map, drawn: the train. When it comes and what it brings is railway.ts's; who steps off it,
// people.ts's. Drawn with the ground, under the people, in a frame only while it is out and on the screen.
import type { Ctx } from '../ui/canvas.ts';
import { TS } from '../ui/layout.ts';
import { alpha } from '../ui/paint.ts';
import { stepArrivals } from '../ui/people.ts';
import { into, pic, ready } from '../study/folk.ts';
import { RIVER } from './plan.ts';
import { CAR, train, trainLine } from './railway.ts';
import { LIGHTS, MOVERS } from './stands.ts';
import { RAIL } from './village.ts';

/** How big a car is drawn: beside the houses and people here, and not as small as the one that runs past the campus. */
const K = .92;
/** The middle of each car, engine first, tiles. */
function cars(): number[] { const t = train(); return t ? Array.from({ length: t.cars + 1 }, (_, i) => t.x + (i + .5) * CAR) : []; }
const seen = (c: Ctx, x: number) => { const m = c.getTransform(), X = x * TS * m.a + m.e, Y = RAIL.y * TS * m.d + m.f, r = 3 * TS * m.a; return X > -r && X < c.canvas.width + r && Y > -r && Y < c.canvas.height + r; };
function draw(c: Ctx, _now: number, dt: number): void { stepArrivals(dt); if (!ready) return; const L = cars().filter(x => seen(c, x)); if (!L.length) return; const front = cars()[0];
  c.fillStyle = alpha('void', .4); for (const x of L) c.fillRect((x - CAR / 2 + .1) * TS, (RAIL.y + .3) * TS, (CAR - .1) * TS, .32 * TS); // its shadow on the ballast
  into(c, () => { for (const x of L) pic(c, x === front ? 'engine' : 'train', x, RAIL.y + .2, true, K); }); for (const x of L) LIGHTS.push([x, RAIL.y - .1]); } // by night its windows light it, and the ground beside it
if (RIVER) MOVERS.push(draw);
/** What a tap at (x, y), in tiles, says; '': nothing that drives is there. */
export function tapMoving(x: number, y: number): string { return cars().some(q => Math.abs(q - x) < CAR / 2 + .3) && y > RAIL.y - 1.8 && y < RAIL.y + 1 ? trainLine() : ''; }
