// The railway along the campus's south edge. A freight train brings the racks for the data halls (a rack purchase
// once the server room is full) and stops at the halls' siding; a commuter train runs when a crowd of staff starts
// work (hires or a shift starting). The track is scenery from the start; trains run only on those causes.
import { dims } from './canvas.ts';
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { DROP, TS } from './layout.ts';
import { alpha } from './paint.ts';

/** The line, and where a freight train stops by the halls' loading dock (tiles). */
export const RAIL_Y = 45.1 + DROP, STOP_X = 9;
/** The through line, a tile south of the halls' siding: the commuter train runs on it, so no train ever meets another on one track. */
export const LINE2_Y = RAIL_Y + 1;
const X0 = -12, X1 = 34; // trains appear and leave off the world's edges
const CAR = 1.9; // one car's length in tiles

interface Train { on: boolean; x: number; v: number; stop: number; cars: number; freight: boolean; done: boolean; pop: (() => void) | null; }
const freight: Train = { on: false, x: 0, v: 0, stop: 0, cars: 0, freight: true, done: false, pop: null };
const commuter: Train = { on: false, x: 0, v: 0, stop: 0, cars: 0, freight: false, done: false, pop: null };

/** Send a freight train with n cars of racks; then() runs when it stops at the halls. False if one is already out. */
export function sendFreight(n: number, then: () => void): boolean {
  if (freight.on) return false;
  freight.on = true; freight.x = X0; freight.v = 4; freight.stop = 2.2; freight.cars = Math.max(1, Math.min(6, n)); freight.done = false; freight.pop = then; return true;
}
/** Send a commuter train with n coaches (it runs through without stopping on the map). */
export function sendCommuter(n: number): boolean {
  if (commuter.on) return false;
  commuter.on = true; commuter.x = X1; commuter.v = -5.5; commuter.stop = 0; commuter.cars = Math.max(2, Math.min(5, n)); commuter.done = true; commuter.pop = null; return true;
}
function step(t: Train, dt: number) {
  if (!t.on) return;
  const head = t.x;
  if (!t.done && t.v > 0 && head >= STOP_X + (t.cars * CAR) / 2) { t.v = 0; t.done = true; if (t.pop) t.pop(); t.pop = null; }
  if (t.v === 0) { t.stop -= dt; if (t.stop <= 0) t.v = 4; return; }
  // ease in near the siding, otherwise run at line speed
  const near = !t.done && t.v > 0 ? Math.min(1, Math.max(0.25, (STOP_X + (t.cars * CAR) / 2 - head) / 6)) : 1;
  t.x += t.v * near * dt;
  if (t.x > X1 + 12 || t.x < X0 - 12) t.on = false;
}
export function stepTrains(dt: number) { step(freight, dt); step(commuter, dt); }

/** The track: sleepers and two rails. */
function track(c: Ctx, y: number, x0: number, x1: number) {
  c.fillStyle = COL.wood; for (let x = x0; x < x1; x += 0.45) c.fillRect(x * TS, (y - 0.32) * TS, 3, 0.64 * TS);
  c.fillStyle = COL.metal; c.fillRect(x0 * TS, (y - 0.22) * TS, (x1 - x0) * TS, 1.2); c.fillRect(x0 * TS, (y + 0.22) * TS - 1.2, (x1 - x0) * TS, 1.2);
}
/* For checks (tests set window.__test): every rect the railway drew last frame, in CSS px on the lab canvas, so a check
   can prove no train or track lands inside the building's outline (the owner, 21 Dec 2026: no train inside the lab). */
let spy: number[][] | null = null;
export function spyRail() { spy = []; return spy; }
/** A world rect as CSS px on the lab canvas under the current transform. */
export function onCanvas(c: Ctx, x: number, y: number, w: number, h: number): number[] {
  const m = c.getTransform(), d = dims.l?.[2] || 1; return [(m.a * x + m.e) / d, (m.d * y + m.f) / d, (m.a * w) / d, (m.d * h) / d];
}
function seen(c: Ctx, x: number, y: number, w: number, h: number) { if (spy) spy.push(onCanvas(c, x, y, w, h)); }
/** The 3D look paints the railway itself (src/study/study.ts): the track and the dock, and each car (`i` 0 is the engine; `x` its middle, tiles). */
export const RAIL3: { track: ((c: Ctx) => void) | null; car: ((c: Ctx, x: number, y: number, i: number, freight: boolean, dir: number) => void) | null; light: ((c: Ctx, x: number, y: number, i: number, freight: boolean, dir: number) => void) | null } = { track: null, car: null, light: null };
function train(c: Ctx, t: Train, y: number, night: number) {
  if (!t.on) return;
  if (boxes) { const d = t.v < 0 || !t.freight ? -1 : 1, a = t.x, b = t.x - d * (t.cars + 1) * CAR; boxes.push([Math.min(a, b), y - .5, Math.max(a, b), y + .5]); }
  const dir = t.v < 0 || (!t.freight) ? -1 : 1;
  for (let i = 0; i < t.cars + 1; i++) {
    // the locomotive leads, cars trail behind it
    const cx = (t.x - dir * i * CAR) * TS, w = (CAR - 0.15) * TS, h = 0.62 * TS, x = cx - (dir > 0 ? w : 0), yy = (y - 0.31) * TS;
    if (RAIL3.car) seen(c, x, (y - 1.3) * TS, w + 2, 1.7 * TS); else seen(c, x, yy, w + 2, h + 3); // the 3D look's cars stand a tile high
    if (RAIL3.car) { RAIL3.car(c, (x + w / 2) / TS, y, i, t.freight, dir); continue; }
    c.fillStyle = alpha('void', 0.45); c.fillRect(x + 2, yy + 3, w, h);
    if (i === 0) {
      c.fillStyle = t.freight ? COL.or : COL.steel; c.fillRect(x, yy, w, h);
      c.fillStyle = COL.screen; c.fillRect(dir > 0 ? x + w - 7 : x + 2, yy + 2, 5, h - 4);
      if (night > 0.3) { c.fillStyle = alpha('lamp', 0.35); c.beginPath(); const fx = dir > 0 ? x + w : x; c.moveTo(fx, yy + h / 2); c.lineTo(fx + dir * 30, yy - 4); c.lineTo(fx + dir * 30, yy + h + 4); c.fill(); }
    } else if (t.freight) {
      c.fillStyle = COL.panel; c.fillRect(x, yy + 1, w, h - 2);
      c.fillStyle = COL.rack; for (let k = 0; k < 3; k++) c.fillRect(x + 3 + k * (w - 6) / 3, yy + 3, (w - 6) / 3 - 2, h - 6); // racks on board
    } else {
      c.fillStyle = COL.slate; c.fillRect(x, yy, w, h);
      c.fillStyle = night > 0.3 ? COL.lamp : COL.screen; for (let k = 0; k < 5; k++) c.fillRect(x + 3 + k * (w - 6) / 5, yy + 3, (w - 6) / 5 - 2, h - 6);
    }
  }
}
export function drawRail(c: Ctx, night: number) {
  if (spy) spy.length = 0;
  if (boxes) boxes.length = 0;
  if (RAIL3.track) RAIL3.track(c); else { track(c, RAIL_Y, X0 - 20, X1 + 20); track(c, LINE2_Y, X0 - 20, X1 + 20); } seen(c, (X0 - 20) * TS, (RAIL_Y - (RAIL3.track ? 2.4 : 1.05)) * TS, (X1 - X0 + 40) * TS, (RAIL3.track ? 3.9 : 2.37) * TS); // the track and the dock
  if (!RAIL3.track) c.fillStyle = COL.kerb, c.fillRect((STOP_X - 5) * TS, (RAIL_Y - 1.05) * TS, 10 * TS, 0.5 * TS); // the halls' loading dock
  train(c, freight, RAIL_Y, night);
  train(c, commuter, LINE2_Y, night);
}
/** For checks: both trains out and halfway across the map, over the building's width. */
export function trainsMidway() { for (const t of [freight, commuter]) { t.on = true; t.x = 9; t.v = t.freight ? 4 : -5.5; t.cars = 4; t.done = true; t.pop = null; } }
/** For checks: whether each train is out. */
/** At night, after the dark is laid: each car out lights its own lamps (the 3D look). */
export function trainLights(c: Ctx) { if (!RAIL3.light) return; for (const [t, y] of [[freight, RAIL_Y], [commuter, LINE2_Y]] as [Train, number][]) { if (!t.on) continue; const dir = t.v < 0 || !t.freight ? -1 : 1; for (let i = 0; i < t.cars + 1; i++) { const w = CAR - .15, x = t.x - dir * i * CAR - (dir > 0 ? w : 0); RAIL3.light(c, x + w / 2, y, i, t.freight, dir); } } }
const boxes: number[][] | null = (window as unknown as { __test?: boolean }).__test ? [] : null;
/** For checks: which trains are out, and the ground each one out covered when last drawn (tiles: x0, y0, x1, y1). */
export function trainsOut() { return { freight: freight.on, commuter: commuter.on, boxes: boxes ? boxes.map(b => b.slice()) : [] }; }
