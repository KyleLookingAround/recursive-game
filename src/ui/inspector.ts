// The inspector's car. When an audit happens, a car from the Compute Registry (fictional) drives up and parks in the
// visitor bay beside the entrance path; the auditors step out, walk in, audit the books in the grading office and walk back. The car
// leaves when they are back aboard. A less honest lab is audited for longer, so the car stays longer.
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { drawCar } from './carpark.ts';
import { SPINE, TS } from './layout.ts';
import { alpha } from './paint.ts';

const LANE_Y = -3.6 * TS + TS * 0.35;
/** The visitor bay, on the lawn just west of the entrance path, nose to the building (world px). */
export const PARK_X = SPINE[0] * TS - 20, PARK_Y = -1.5 * TS;
const X_IN = -180, X_OUT = 600;
const car = { x: X_IN, state: 0, out: 0, wait: 0, turn: 0 }; // state 0 away, 1 arriving, 2 parked, 3 leaving; turn 0 on the lane .. 1 in the bay
let parked: (() => void) | null = null;

/** An audit: the car comes (or, if it is already here, the auditors step straight out). then() runs once it is parked. */
export function inspectorArrive(auditors: number, then: () => void) {
  car.out += auditors;
  if (car.state === 2) { then(); return; }
  if (car.state === 0) { car.state = 1; car.x = X_IN; car.turn = 0; } else if (car.state === 3) car.state = 1;
  const prev = parked; parked = prev ? () => { prev(); then(); } : then;
}
/** An auditor is back at the car. */
export function inspectorBack() { car.out = Math.max(0, car.out - 1); if (car.out === 0) car.wait = 1; }

export function stepInspector(dt: number) {
  if (car.state === 1) {
    const d = PARK_X - car.x;
    if (d > 0.5) car.x += Math.min(d, Math.max(14, d * 1.8) * dt);
    else { car.x = PARK_X; car.turn = Math.min(1, car.turn + dt / 1.1); if (car.turn >= 1) { car.state = 2; car.wait = 0; const f = parked; parked = null; if (f) f(); } }
  } else if (car.state === 2 && car.out === 0) { car.wait -= dt; if (car.wait <= 0) car.state = 3; }
  else if (car.state === 3) {
    if (car.turn > 0) car.turn = Math.max(0, car.turn - dt / 1.1); // back out onto the lane
    else { car.x += dt * Math.min(120, 16 + (car.x - PARK_X) * 1.6); if (car.x > X_OUT) car.state = 0; }
  }
}

/** The car: white with a blue stripe and a light on the dash while it waits. */
export function drawInspector(c: Ctx, night: number, now: number) {
  if (!car.state) return;
  const q = car.turn, e = q * q * (3 - 2 * q), y = LANE_Y + 3 + (PARK_Y - LANE_Y - 3) * e, a = 1.5708 * (1 + e);
  c.strokeStyle = alpha('paper', 0.25); c.lineWidth = 0.8; c.strokeRect(PARK_X - 6.5, PARK_Y - 9, 13, 18); // the bay
  drawCar(c, car.x, y, a, COL.paper2, night > 0.3 && car.state !== 2, 0);
  c.save(); c.translate(car.x, y); c.rotate(a); c.fillStyle = COL.marker; c.fillRect(-1, -7, 2, 14); // the registry's stripe
  if (car.state === 2 && (now / 600 | 0) % 2) { c.fillStyle = alpha('water', 0.9); c.fillRect(-0.8, -4, 1.6, 1.6); } c.restore();
}
/** For checks: whether the car is out, and how many auditors are still inside the lab. */
export function inspectorState() { return { car: car.state, out: car.out }; }
