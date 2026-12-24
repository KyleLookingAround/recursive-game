// The water tanker. Paying for one in the heatwave event sets `s.tanker` (seconds of tanker water left); while it
// runs, a tanker truck stands on the lawn under the cooling plant with its hose in the plant's water line, and the
// chillers keep their water (G.heatLoss is 0). It drives in from the east when the tanker is bought, and on west
// when the time is up. A save loaded with a tanker on site shows it parked.
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { TS } from './layout.ts';
import { YARD } from './plant.ts';
import { alpha } from './paint.ts';
import { s } from './state.ts';

const Y = YARD.y - .85, PARK = YARD.x - .4, FROM = YARD.x - 11.4, LINE_X = YARD.x + .1; // tiles: its lane along the yard's north side, in from the west; where its tail stops; where it comes from and goes back to; the yard's water line
const LEN = 1.9; // the truck's length (tiles); it faces east, its cab towards the yard, and backs out the way it came
const T = { Away: 0, In: 1, Parked: 2, Out: 3 } as const;
let st: number = T.Away, x = FROM, ready = false;

export function stepTanker(dt: number) {
  const want = (s.tanker || 0) > 0;
  if (!ready) { ready = true; if (want) { st = T.Parked; x = PARK; } return; }
  if (want && (st === T.Away || st === T.Out)) { if (st === T.Away) x = FROM; st = T.In; }
  if (!want && (st === T.In || st === T.Parked)) st = T.Out;
  if (st === T.In) { x += dt * 3.2; if (x >= PARK) { x = PARK; st = T.Parked; } }
  else if (st === T.Out) { x -= dt * 3.2; if (x < FROM) st = T.Away; }
}

export function drawTanker(c: Ctx, now: number, night: number) {
  if (st === T.Away) return;
  const fx = x * TS, w = LEN * TS, y = Y * TS, h = 11, rear = fx + w;
  if (st === T.Parked) { // the hose: from the tank's back to the plant's water line, water running in
    c.strokeStyle = COL.coal; c.lineWidth = 2; c.beginPath(); c.moveTo(rear - 1, y + 4); c.quadraticCurveTo(rear + 8, y + 12, LINE_X * TS, y + 3); c.stroke();
    c.strokeStyle = alpha('water', 0.8); c.lineWidth = 1; c.setLineDash(DASH); c.lineDashOffset = now / 60;
    c.beginPath(); c.moveTo(rear - 1, y + 4); c.quadraticCurveTo(rear + 8, y + 12, LINE_X * TS, y + 3); c.stroke(); c.setLineDash(NONE); c.lineDashOffset = 0;
  }
  c.save(); c.translate(2 * fx + w, 0); c.scale(-1, 1); // drawn facing west, shown facing east
  c.fillStyle = alpha('void', 0.45); c.fillRect(fx - 3, y + 3, w, h);
  // the tank: a steel barrel with a blue band
  const tx = fx + 10;
  c.fillStyle = COL.metal; c.beginPath(); c.moveTo(tx + 3, y); c.lineTo(rear - 3, y); c.arcTo(rear, y, rear, y + 3, 3); c.lineTo(rear, y + h - 3); c.arcTo(rear, y + h, rear - 3, y + h, 3);
  c.lineTo(tx + 3, y + h); c.arcTo(tx, y + h, tx, y + h - 3, 3); c.lineTo(tx, y + 3); c.arcTo(tx, y, tx + 3, y, 3); c.fill();
  c.fillStyle = alpha('white', 0.25); c.fillRect(tx + 2, y + 2, rear - tx - 4, 1.5);
  c.fillStyle = COL.water; c.fillRect(tx, y + h / 2 - 1, rear - tx, 2.4);
  // the cab, facing west, with its windscreen
  c.fillStyle = COL.water; c.fillRect(fx, y + 1, 9, h - 1);
  c.fillStyle = COL.screen; c.fillRect(fx + 1, y + 2.5, 3, h - 5);
  c.fillStyle = COL.ink; c.beginPath(); c.arc(fx + 5, y + h, 2.4, 0, 7); c.arc(tx + 6, y + h, 2.4, 0, 7); c.arc(rear - 5, y + h, 2.4, 0, 7); c.fill();
  if (night > 0.3 && st !== T.Parked) { c.fillStyle = alpha('lamp', 0.35); c.beginPath(); c.moveTo(fx, y + 5); c.lineTo(fx - 22, y); c.lineTo(fx - 22, y + h); c.fill(); }
  c.restore();
}
const DASH = [3, 3], NONE: number[] = [];

/** For checks: 0 away, 1 driving in, 2 parked, 3 driving off. */
export function tankerState() { return { truck: st, x }; }
