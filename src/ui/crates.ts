// The crates of data by each training room's door. The free public data comes in a mess (SORT in src/sim/logic.ts): brown
// crates dropped anyhow, papers spilling out. As curators sort it they turn into a neat teal stack, and crawled data
// muddles them again: how many of a stack are muddled is the messy share of what comes in (G.mess), the same number that
// makes the model cheat, so the stack at the door says what the cards on the bench will be like. A crate moves only when
// that share changes. `spot()` is the one place that says where a room's stack stands.
import type { Ctx } from './canvas.ts';
import { built } from '../sim/logic.ts';
import type { Derived } from '../sim/logic.ts';
import { COL } from './colours.ts';
import { LAY, TS, doorOf, siteId } from './layout.ts';
import { alpha, hash } from './paint.ts';
import { block } from './setdress.ts';
import { s } from './state.ts';
import { RIVER } from '../river/plan.ts';

/** Crates in a stack, the seconds one takes to change, and its size (world px): width, depth of its top, height of its front. */
export const CRATES = { n: 4, turn: .8, w: 7.5, d: 2.2, h: 5 };
/** Where the neat stack's crates stand, from the stack's foot: three in a row and one on top. */
const NEAT: [number, number][] = [[0, 0], [8.4, 0], [16.8, 0], [8.4, -5.2]];
/** Where they lie in a mess: apart, askew (the third number, radians). */
const MESS: [number, number, number][] = [[-1.5, 1.5, -.3], [9.5, -1.5, .22], [19.5, 2.5, -.16], [8, -6.5, .42]];
/** How muddled each crate of every stack is drawn (1: in a mess, 0: neat). Off until the first draw, which takes the lab as it is. */
const now = new Float32Array(CRATES.n).fill(-1);
/** Whether crate i is muddled at a messy share: 1 in 4 of them at a quarter, all of them at 1. The top one is put right last. */
const muddled = (i: number, mess: number) => mess * CRATES.n > i + .5 ? 1 : 0;
/** A room's stack stands outside, right of its door against the wall; a room across the hallway sets its own a little further on, clear of the stack opposite. */
function spot(id: string): [number, number] { const r = LAY[id], d = doorOf(id); if (r.door === 'east' || r.door === 'west') return [r.door === 'east' ? (r.x + r.w) * TS + 6 : r.x * TS - 32, (d.yCor + 1.15) * TS]; if (RIVER) return [d.x * TS - (r.door === 'top' ? 56 : 39) /* clear of the board beside a door in the back wall */, r.door === 'top' ? r.y * TS - 5 : (r.y + r.h) * TS + 12.5]; /* left of the door: right of it is where the bridge comes in */ return [d.x * TS + (r.door === 'top' ? 35 : 27), r.door === 'top' ? r.y * TS - 5 : (r.y + r.h) * TS + 12.5]; }

function crate(c: Ctx, X: number, Y: number, i: number, v: number, seed: number) {
  const [nx, ny] = NEAT[i], [mx, my, a] = MESS[i], x = X + nx + (mx - nx) * v, y = Y + ny + (my - ny) * v, { w, d, h } = CRATES;
  c.save(); c.translate(x + w / 2, y); c.rotate(a * v); c.translate(-w / 2, -h - d);
  if (v > .5) { // brown, scuffed, with papers sticking out
    block(c, 0, 0, w, d, h, 'tan', 'brown'); c.fillStyle = alpha('walnut', .7); c.fillRect(0, d + 2, w, .8);
    for (let j = 0; j < 3; j++) { const q = hash(seed * 7 + i * 3 + j); c.fillStyle = j === 1 ? COL.flagDark : COL.paper2; c.save(); c.translate(1 + q * (w - 3), -.6); c.rotate(q * 2 - 1); c.fillRect(0, -1.6, 2.4, 2.8); c.restore(); }
  } else { block(c, 0, 0, w, d, h, 'data', 'dataDark'); c.fillStyle = COL.diskBody; c.fillRect(1.4, d + 1.4, w - 2.8, 1); c.fillStyle = COL.paper; c.fillRect(1.4, d + 3, 2.4, 1); } // sorted: labelled and closed
  c.restore();
}
/** On the river the crates stand in a low wooden tray by the door, for lying about on the grass they were taken for rubbish: sorted, a neat row with one on top; in a mess, brown ones askew with white sheets sticking out, but all of it in the tray. */
function inTray(c: Ctx, X: number, Y: number, seed: number) { const W = 31, x0 = X - 3; c.fillStyle = alpha('void', .35); c.fillRect(x0 + 1.5, Y - 5, W + 1.5, 9.5); c.fillStyle = COL.walnut; c.fillRect(x0, Y - 8, W, 9); c.fillStyle = COL.brown; c.fillRect(x0 + 1.2, Y - 6.8, W - 2.4, 6.6);
  for (let i = 0; i < CRATES.n; i++) { const v = now[i], [nx, ny] = NEAT[i], { w, d, h } = CRATES; c.save(); c.translate(X + nx + w / 2 + (i === 3 ? v * 2.4 : 0), Y + ny - .6); c.rotate(MESS[i][2] * .45 * v); c.translate(-w / 2, -h - d);
    if (v > .5) { c.fillStyle = COL.paper2; for (let j = 0; j < 2; j++) { const q = hash(seed * 7 + i * 3 + j); c.save(); c.translate(1.4 + j * 3 + q, -.4); c.rotate(q * .8 - .4); c.fillRect(0, -2, 2.4, 3); c.restore(); } block(c, 0, 0, w, d, h, 'tan', 'brown'); c.fillStyle = alpha('walnut', .7); c.fillRect(0, d + 2, w, .8); }
    else { block(c, 0, 0, w, d, h, 'data', 'dataDark'); c.fillStyle = COL.paper; c.fillRect(1.8, d + 1.4, w - 3.6, 1.8); } c.restore(); }
  c.fillStyle = COL.tan; c.fillRect(x0, Y - .4, W, 2.6); c.fillStyle = COL.walnut; c.fillRect(x0, Y + 1.8, W, .8); }
/** Draws the stack at every training room that still learns from real data (the Machine's rooms make their own). */
export function drawCrates(c: Ctx, G: Derived, dt: number) {
  for (let i = 0; i < CRATES.n; i++) { const to = muddled(i, G.mess), v = now[i]; now[i] = v < 0 ? to : v < to ? Math.min(to, v + dt / CRATES.turn) : Math.max(to, v - dt / CRATES.turn); }
  if (s.machine) return;
  for (const x of built(s)) { const [X, Y] = spot(siteId(x.k)); if (RIVER) { inTray(c, X, Y, x.k); continue; }
    c.fillStyle = alpha('void', .3); c.fillRect(X - 2, Y - 1, 30, 2.5);
    if (now[0] > .5) { c.fillStyle = alpha('paper2', .55); c.fillRect(X + 5, Y + 3, 2.6, 1.8); c.fillStyle = alpha('flagDark', .7); c.fillRect(X + 15.5, Y + 4, 2.2, 1.6); } // loose sheets on the floor
    for (let i = 0; i < CRATES.n; i++) crate(c, X, Y, i, now[i], x.k); } // the row, then the one on top
}
/** For checks: how muddled each crate is drawn, and where the stacks stand (world px). */
export function crateState() { return { v: [...now], at: s.machine ? [] : built(s).map(x => spot(siteId(x.k))) }; }
