// The boat that brings racks, generators and chillers to the far bank (docs/ideas/WAYS.md), and the jetty it ties up at. It
// comes from the right, lies in front of the meadow while it is unloaded, and goes back the way it came; it never passes the
// bridge. Looks only: what was bought works when the rules say so.
import type { Ctx } from '../ui/canvas.ts';
import { LOOK } from '../ui/colours.ts';
import { TS, isBuilt } from '../ui/layout.ts';
import { alpha, hash } from '../ui/paint.ts';
import { into, pic, ready } from '../study/folk.ts';
import { JETTY, RIVER } from './plan.ts';
import type { P } from './plan.ts';
import { LIGHTS, MOVERS, STANDS } from './stands.ts';

export type Goods = 'rack' | 'generator' | 'chiller';
/** The three boats, by how much they carry: how long each is, and where its cargo stands on the deck, along it from the middle (tiles). */
const BOATS = [{ long: 3.2, at: [-.95, -.35, .25] }, { long: 4.1, at: [-1.3, -.7, -.1, .5] }, { long: 5, at: [-1.7, -1.1, -.5, .1, .7] }], TILT = 20 * Math.PI / 180, SIZE: Record<Goods, number> = { rack: .5, generator: .42, chiller: .42 };
export const sizeFor = (n: number) => n <= 3 ? 0 : n <= 8 ? 1 : 2;

const L = LOOK.river, there = () => isBuilt('servers');
/** The jetty, once there is a server room to bring anything to: planks on posts, from the bank out to the boat's side. */
STANDS.push({ key: () => there() ? 'j' : '', boxes: () => there() ? [[JETTY.x0 - .3, JETTY.y0, JETTY.x1 - JETTY.x0 + .6, 3]] : [],
  paint: (c, near) => { if (!there() || !near(JETTY.x0 + .7, JETTY.y0 + 1, 3)) return; const { x0, x1, y0, y1 } = JETTY, w = x1 - x0; c.fillStyle = alpha('void', .45); c.fillRect((x0 + .22) * TS, (y0 + .3) * TS, w * TS, (y1 - y0 - .3) * TS);
    c.fillStyle = L.post; for (const x of [x0 + .1, x1 - .22]) for (let y = y0 + .15; y < y1 - .6; y += .7) c.fillRect(x * TS, y * TS, .14 * TS, .55 * TS); // its legs, in the water
    for (let y = y0, i = 0; y < y1; y += .27, i++) { c.fillStyle = L.deck[Math.floor(hash(i * 7 + 3) * 3)]; c.fillRect(x0 * TS, y * TS, w * TS, .24 * TS); c.fillStyle = alpha('void', .5); c.fillRect(x0 * TS, (y + .24) * TS, w * TS, .03 * TS); }
    c.fillStyle = L.post; c.fillRect(x0 * TS, y0 * TS, w * TS, .05 * TS); for (const [x, y] of [[x0 - .06, y0 + .1], [x1 - .14, y0 + .1], [x0 - .06, y0 + 1.1]] as P[]) { c.fillStyle = L.post; c.fillRect(x * TS, (y - .38) * TS, .2 * TS, .48 * TS); c.fillStyle = L.rail; c.fillRect(x * TS, (y - .42) * TS, .2 * TS, .12 * TS); } } }); // bollards

/** The middle of a boat of this size as it lies at the jetty. */
export const berth = (size: number): P => [JETTY.stern[0] - Math.cos(TILT) * BOATS[size].long / 2, JETTY.stern[1] - Math.sin(TILT) * BOATS[size].long / 2];
/** Draws the boat with its middle at (x, y), its bow to the west, or to the east on its way back, and what is left of its cargo. */
export function drawBoat(c: Ctx, x: number, y: number, size: number, cargo: Goods[], back = false) { if (!ready) return; const { at, long } = BOATS[size], q = back ? -1 : 1, aft = (long / 2 - .7) * q; LIGHTS.push([x + Math.cos(TILT) * aft, y + Math.sin(TILT) * aft - .2]);
  into(c, () => { pic(c, 'r_boat' + size + (back ? 'out' : ''), x, y); cargo.slice(0, at.length).forEach((g, i) => { const d = at[i] * q; pic(c, g, x + Math.cos(TILT) * d, y + Math.sin(TILT) * d - .2, false, SIZE[g]); }); }); }

if (RIVER) { let still: { size: number; cargo: Goods[] } | null = null; MOVERS.push(c => { if (still) drawBoat(c, ...berth(still.size), still.size, still.cargo); });
  if ((window as unknown as { __test?: boolean }).__test) Object.assign(window, { __boatStill: (size: number, cargo: Goods[]) => { still = { size, cargo }; } }); }
