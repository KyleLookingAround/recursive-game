// What drives on the river's map, drawn: the train and the bus. When they come and what they bring is railway.ts's and bus.ts's;
// who steps off, people.ts's. Drawn with the ground, under the people, in a frame only while it is out and on the screen.
import type { Ctx } from '../ui/canvas.ts';
import { COL } from '../ui/colours.ts';
import { TS, isBuilt } from '../ui/layout.ts';
import { alpha } from '../ui/paint.ts';
import { houseLine, stepArrivals, stepOmnibus } from '../ui/people.ts';
import { into, pic, ready, townLook } from '../study/folk.ts';
import { KEEP, RIVER, keepSide } from './plan.ts';
import { setOff, walkAll, whereNow } from './hands.ts';
import type { Hand } from './hands.ts';
import { LANE_X, clearVan, licensed, stepVan, tapVan, theVan, vanAt } from './van.ts';
import { way } from '../ui/walks.ts';
import { COMES } from '../ui/world.ts';
import { DOORS, at, bus, driver, fetch, tapBus } from './bus.ts';
import { CAR, cars, send, tapTrain } from './railway.ts';
import { LIGHTS, MOVERS } from './stands.ts';
import { TAPS, under } from './vehicles.ts';
import { FIRST, PER, RAIL, houseUnder } from './village.ts';

/** How big a car is drawn: beside the houses and people here, and not as small as the one that runs past the campus. */
const K = .92;
const seen = (c: Ctx, x: number, y = RAIL.y) => { const m = c.getTransform(), X = x * TS * m.a + m.e, Y = y * TS * m.d + m.f, r = 3 * TS * m.a; return X > -r && X < c.canvas.width + r && Y > -r && Y < c.canvas.height + r; };
function draw(c: Ctx, _now: number, dt: number): void { stepArrivals(dt); if (!ready) return; const L = cars().filter(x => seen(c, x)); if (!L.length) return; const front = cars()[0];
  c.fillStyle = alpha('void', .4); for (const x of L) c.fillRect((x - CAR / 2 + .1) * TS, (RAIL.y + .3) * TS, (CAR - .1) * TS, .32 * TS); // its shadow on the ballast
  into(c, () => { for (const x of L) pic(c, x === front ? 'engine' : 'train', x, RAIL.y + .2, true, K); }); for (const x of L) LIGHTS.push([x, RAIL.y - .1]); } // by night its windows light it, and the ground beside it
/** The bus: nearer to whoever looks than the houses it passes, farther than who waits for it. */
function omnibus(c: Ctx, _now: number, dt: number): void { stepOmnibus(dt); const r = bus(); if (!r || !ready) return; const [x, y] = at(r.d); if (!seen(c, x, y)) return;
  c.fillStyle = alpha('void', .4); c.fillRect((x - 1.35) * TS, (y - .02) * TS, 2.85 * TS, .3 * TS); into(c, () => pic(c, 'r_bus', x, y + .1, r.way > 0, .92)); LIGHTS.push([x, y - .3], [x - r.way * 1.9, y]);
  const w = driver()!, f = -r.way; if (w.who === 'villager') { if (w.down) { into(c, () => pic(c, 'p_stand_S_0', ...DOORS.driver, false, 1.12, DRIVER)); cap(c, DOORS.driver[0], DOORS.driver[1] - 1.01, 1.25); } else { c.fillStyle = DRIVER.skin; c.fillRect((x + f * .74 - .07) * TS, (y - .01) * TS, .14 * TS, .14 * TS); cap(c, x + f * .74, y - .01, .45); } } }
/** The bus's driver: one of the village, always the same one, in a cap; at the wheel, or by the door while the evening bus waits. A robot that drives in the evening is drawn by whoever sends it (`eveningDriver`). */
const DRIVER = townLook(3);
function cap(c: Ctx, x: number, y: number, k = 1) { c.fillStyle = COL.marker; c.beginPath(); c.roundRect((x - .2 * k) * TS, (y - .13 * k) * TS, .4 * k * TS, .17 * k * TS, 2 * k); c.fill(); c.fillStyle = COL.black; c.fillRect((x - .19 * k) * TS, (y + .02 * k) * TS, .38 * k * TS, .055 * k * TS); }
/** The van, and whoever takes its crates down the lane, over the bridge and to the archive. */
const crates: Hand[] = [];
function delivery(c: Ctx, _now: number, dt: number): void { if (stepVan(dt)) { const w = way(null, 'data'); if (w.length > 1) crates.push(setOff([[LANE_X - .2, w[0][1] + .1], ...keepSide(w, isBuilt('hall') ? KEEP.people : KEEP.papers).slice(1)] /* the papers' side is the Machine's belt once it stands there */, 'cur')); }
  const v = theVan(), p = vanAt(); if (v && p && ready && seen(c, p[0], p[1])) { c.fillStyle = alpha('void', .4); c.fillRect((p[0] - 1.05) * TS, (p[1] - .02) * TS, 2.2 * TS, .28 * TS); into(c, () => { pic(c, 'van_E', p[0], p[1] + .1, true, .92); if (v.full && v.stands > .7) pic(c, 'crate', p[0] + 1.25, p[1] + .35, false, .55); }); LIGHTS.push([p[0] - 1.4, p[1]]); }
  walkAll(c, crates, dt); }
/** A tap says what they bring, and who lives in a house. */
if (RIVER) { MOVERS.push(draw, omnibus, delivery); COMES.data = licensed; const quiet = COMES.quiet; COMES.quiet = () => { quiet?.(); clearVan(); crates.length = 0; }; TAPS.push(tapVan); TAPS.push((x, y) => tapTrain(x, y) || tapBus(x, y) || null, (x, y) => { const h = houseUnder(x, y); return h && houseLine(h); }); }
/** For checks and timings: a train with somebody on it, a bus with somebody due. */
if ((window as unknown as { __test?: boolean }).__test && RIVER) Object.assign(window, { __drive: { train: () => send([{ place: FIRST * PER }]), bus: () => fetch(-1), van: () => licensed(1) }, __van: () => ({ van: theVan(), at: vanAt(), hands: crates.map(whereNow), under: under() }) });
