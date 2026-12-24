// What drives on the river's map, drawn: the train and the bus. When they come and what they bring is railway.ts's and bus.ts's;
// who steps off, people.ts's. Drawn with the ground, under the people, in a frame only while it is out and on the screen.
import type { Ctx } from '../ui/canvas.ts';
import { TS } from '../ui/layout.ts';
import { alpha } from '../ui/paint.ts';
import { houseLine, stepArrivals, stepOmnibus } from '../ui/people.ts';
import { into, pic, ready } from '../study/folk.ts';
import { RIVER } from './plan.ts';
import { at, bus, fetch, tapBus } from './bus.ts';
import { CAR, cars, send, tapTrain } from './railway.ts';
import { LIGHTS, MOVERS } from './stands.ts';
import { TAPS } from './vehicles.ts';
import { FIRST, PER, RAIL, houseUnder } from './village.ts';

/** How big a car is drawn: beside the houses and people here, and not as small as the one that runs past the campus. */
const K = .92;
const seen = (c: Ctx, x: number, y = RAIL.y) => { const m = c.getTransform(), X = x * TS * m.a + m.e, Y = y * TS * m.d + m.f, r = 3 * TS * m.a; return X > -r && X < c.canvas.width + r && Y > -r && Y < c.canvas.height + r; };
function draw(c: Ctx, _now: number, dt: number): void { stepArrivals(dt); if (!ready) return; const L = cars().filter(x => seen(c, x)); if (!L.length) return; const front = cars()[0];
  c.fillStyle = alpha('void', .4); for (const x of L) c.fillRect((x - CAR / 2 + .1) * TS, (RAIL.y + .3) * TS, (CAR - .1) * TS, .32 * TS); // its shadow on the ballast
  into(c, () => { for (const x of L) pic(c, x === front ? 'engine' : 'train', x, RAIL.y + .2, true, K); }); for (const x of L) LIGHTS.push([x, RAIL.y - .1]); } // by night its windows light it, and the ground beside it
/** The bus: nearer to whoever looks than the houses it passes, farther than who waits for it. */
function omnibus(c: Ctx, _now: number, dt: number): void { stepOmnibus(dt); const r = bus(); if (!r || !ready) return; const [x, y] = at(r.d); if (!seen(c, x, y)) return;
  c.fillStyle = alpha('void', .4); c.fillRect((x - 1.35) * TS, (y - .02) * TS, 2.85 * TS, .3 * TS); into(c, () => pic(c, 'r_bus', x, y + .1, r.way > 0, .92)); LIGHTS.push([x, y - .3], [x - r.way * 1.9, y]); }
/** A tap says what they bring, and who lives in a house. */
if (RIVER) { MOVERS.push(draw, omnibus); TAPS.push((x, y) => tapTrain(x, y) || tapBus(x, y) || null, (x, y) => { const h = houseUnder(x, y); return h && houseLine(h); }); }
/** For checks and timings: a train with somebody on it, a bus with somebody due. */
if ((window as unknown as { __test?: boolean }).__test && RIVER) Object.assign(window, { __drive: { train: () => send([{ place: FIRST * PER }]), bus: () => fetch(-1) } });
