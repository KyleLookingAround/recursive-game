// The railway along the campus's south edge. A freight train brings the racks for the data halls (a rack purchase
// once the server room is full) and stops at the halls' siding; a commuter train runs when a crowd of staff starts
// work (hires or a shift starting). The track is scenery from the start; trains run only on those causes.
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { TS } from './layout.ts';
import { alpha } from './paint.ts';

/** The line, and where a freight train stops by the halls' loading dock (tiles). */
export const RAIL_Y = 45.1, STOP_X = 9;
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
function train(c: Ctx, t: Train, y: number, night: number) {
  if (!t.on) return;
  const dir = t.v < 0 || (!t.freight) ? -1 : 1;
  for (let i = 0; i < t.cars + 1; i++) {
    // the locomotive leads, cars trail behind it
    const cx = (t.x - dir * i * CAR) * TS, w = (CAR - 0.15) * TS, h = 0.62 * TS, x = cx - (dir > 0 ? w : 0), yy = (y - 0.31) * TS;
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
  track(c, RAIL_Y, X0 - 20, X1 + 20);
  c.fillStyle = COL.kerb; c.fillRect((STOP_X - 5) * TS, (RAIL_Y - 1.05) * TS, 10 * TS, 0.5 * TS); // the halls' loading dock
  train(c, freight, RAIL_Y, night);
  train(c, commuter, RAIL_Y, night);
}
/* ---- the glimpse: the line is south of the campus, out of the default view. While a train runs there and the line is
   off screen, a slim band at the bottom of the lab's window shows that stretch of track, lined up with the map above
   (same x and scale), so the train is seen passing without panning. It fades in and out with the train. ---- */
let glimpse = 0;
/** Whether any train is on the stretch of line between world x0 and x1 (px). */
function onStretch(x0: number, x1: number) {
  for (const t of [freight, commuter]) { if (!t.on) continue; const dir = t.v < 0 || !t.freight ? -1 : 1, a = t.x * TS, b = (t.x - dir * (t.cars + 1) * CAR) * TS;
    if (Math.max(a, b) > x0 && Math.min(a, b) < x1) return true; }
  return false;
}
/** Draw the band in screen px: the window's left (vx) and width (vw), the band's bottom (by), the camera's x and scale. */
export function drawGlimpse(c: Ctx, vx: number, vw: number, by: number, camX: number, camY: number, camS: number, hv: number, dt: number, night: number) {
  const ry = RAIL_Y * TS, seen = ry > camY && ry < camY + hv / camS;
  const want = !seen && onStretch(camX - 40, camX + vw / camS + 40) ? 1 : 0;
  glimpse += (want - glimpse) * Math.min(1, dt * 5); if (glimpse < 0.02) { glimpse = want ? glimpse : 0; if (!want) return; }
  const h = Math.max(14, 0.9 * TS * camS), top = by - h * glimpse;
  c.save(); c.beginPath(); c.rect(vx, top, vw, h * glimpse); c.clip();
  c.fillStyle = alpha('void', 0.85); c.fillRect(vx, top, vw, h); c.fillStyle = COL.line; c.fillRect(vx, top, vw, 1);
  c.translate(vx - camX * camS, top + h / 2); c.scale(camS, camS); c.translate(0, -ry);
  const x0 = camX / TS - 2, x1 = camX / TS + vw / camS / TS + 2;
  track(c, RAIL_Y, x0, x1); train(c, freight, RAIL_Y, night); train(c, commuter, RAIL_Y, night);
  c.restore();
}
export function glimpseShown() { return glimpse; }
/** For checks: whether each train is out. */
export function trainsOut() { return { freight: freight.on, commuter: commuter.on, glimpse }; }
