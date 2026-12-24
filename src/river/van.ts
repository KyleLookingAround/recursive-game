// The van that brings licensed data (docs/ideas/WAYS.md): along the street from the right, by the lane down past Mazes, where its
// crates go on a cart over the bridge to the archive; then it drives on through the village. One van for all that was licensed
// since the last. What was licensed works at once, whether it has come or not. The rules of it, and no drawing.
import { LONG, at } from './bus.ts';
import { gone, setOut } from './vehicles.ts';
import type { P } from './plan.ts';

const FAST = 5.5, PULL = 2.6, STAND = 4.5, UNLOAD = 2;
/** Where it stops: at the head of the lane between Mazes and grading. */
export const LANE_X = 15.6;
const HERE = (() => { let best = 0; for (let d = 0; d < LONG; d += .1) if (Math.abs(at(d)[0] - LANE_X) < Math.abs(at(best)[0] - LANE_X)) best = d; return best; })();
export interface Van { d: number; v: number; stands: number; load: number; full: boolean }
let van: Van | null = null, wait = 0;
export const theVan = (): Readonly<Van> | null => van;
export const vanAt = (): P | null => van && at(van.d);
/** So many data sets were licensed: they come with the next van. */
export function licensed(n: number) { if (n > 0) wait += n; }
export function clearVan() { if (van) gone('van'); van = null; wait = 0; }
/** One step of `dt` seconds. True once a trip, when its crates come down: a cart sets off with them. */
export function stepVan(dt: number): boolean { if (!van) { if (wait && setOut('van', true)) { van = { d: 0, v: FAST, stands: 0, load: wait, full: true }; wait = 0; } return false; }
  const left = HERE - van.d; if (left > .01) { van.v = Math.min(FAST, Math.sqrt(2 * PULL * left) + .1); van.d += Math.min(left, van.v * dt); return false; }
  if (van.stands < STAND) { van.v = 0; van.stands += dt; if (van.full && van.stands >= UNLOAD) { van.full = false; return true; } return false; }
  van.v = Math.min(FAST, van.v + PULL * dt); van.d += van.v * dt; if (van.d > LONG) { van = null; gone('van'); } return false; }
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
/** What a tap at (x, y), in tiles, says; null: no van is there. */
export function tapVan(x: number, y: number): string | null { const p = vanAt(); if (!van || !p || Math.abs(x - p[0]) > 1.3 || y < p[1] - 1.2 || y > p[1] + .7) return null; if (!van.full) return 'Empty now. The data is on its way to the archive.'; const n = NUM[van.load] || String(van.load); return van.load === 1 ? 'A licensed data set for the archive.' : n[0].toUpperCase() + n.slice(1) + ' licensed data sets for the archive.'; }
