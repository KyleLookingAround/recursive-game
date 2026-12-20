// The bus stop by the entrance. The car park has 30 bays; staff past that come by bus. When more of them start work
// (a hire or a shift starting), a bus pulls in, they step off and walk up the path to the door; when they go home,
// they walk out to the stop and the bus takes them. The shelter stands once the lab has more staff than bays.
// Fixed pool of riders, no per-frame allocation.
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { BAYS } from './carpark.ts';
import { SPINE, TS } from './layout.ts';
import { alpha } from './paint.ts';

const ROAD_Y = -3.6 * TS, LANE_Y = ROAD_Y + TS * 0.35, KERB_Y = ROAD_Y + TS * 0.7;
const STOP_X = SPINE[0] * TS - 30;     // the shelter, just west of the entrance path (world px)
const PATH_X = SPINE[0] * TS, DOOR_Y = -TS - 2; // the path up to the front door
const X_IN = -160, X_OUT = 560;          // where the bus appears and leaves (world px)
const MAXR = 10;

/** riders: phase 0 off, 1 walking bus→door, 2 walking door→bus (u is 0..1 along the walk). */
const rph = new Int8Array(MAXR), ru = new Float32Array(MAXR);
const bus = { x: X_IN, state: 0, wait: 0, off: 0, on: 0 }; // state 0 away, 1 arriving, 2 at the stop, 3 leaving
let have = -1, pendOff = 0, pendOn = 0;

/** Staff past the bays who are at work now (they came by bus). */
function riders(atWork: number) { return Math.max(0, atWork - BAYS); }

/** Call every frame with the staff at work. A change past the bays sends a bus. */
export function stepBus(atWork: number, dt: number) {
  const n = riders(atWork);
  if (have < 0) have = n; // on load, nobody arrives
  if (n > have) pendOff += n - have; else if (n < have) pendOn += have - n;
  have = n;
  if (bus.state === 0 && (pendOff || pendOn)) { bus.state = 1; bus.x = X_IN; bus.off = Math.min(MAXR, pendOff); bus.on = Math.min(MAXR, pendOn); pendOff = pendOn = 0;
    for (let i = 0; i < bus.on; i++) { rph[i] = 2; ru[i] = -i * 0.12; } } // the leavers walk out as the bus comes
  if (bus.state === 1) { const d = STOP_X - bus.x; bus.x += Math.min(d, Math.max(18, d * 1.6) * dt); if (d < 0.5) { bus.x = STOP_X; bus.state = 2; bus.wait = 1.2;
    for (let i = 0; i < bus.off; i++) { const j = MAXR - 1 - i; rph[j] = 1; ru[j] = -i * 0.12; } } }
  for (let i = 0; i < MAXR; i++) if (rph[i]) { ru[i] += dt * 0.55; if (ru[i] >= 1) { if (rph[i] === 2 && bus.state !== 2) ru[i] = 1; else rph[i] = 0; } }
  if (bus.state === 2) { bus.wait -= dt; let boarding = 0; for (let i = 0; i < MAXR; i++) if (rph[i] === 2) boarding++; if (bus.wait <= 0 && boarding === 0) bus.state = 3; }
  if (bus.state === 3) { bus.x += dt * Math.min(110, 20 + (bus.x - STOP_X) * 1.5); if (bus.x > X_OUT) bus.state = 0; }
}

/** A walk between the stop and the door: along the pavement to the path, then up it. */
function walkPos(u: number, lane: number): [number, number] {
  const a = Math.abs(PATH_X - STOP_X), b = DOOR_Y - (KERB_Y + 5), L = a + Math.abs(b), d = Math.max(0, Math.min(1, u)) * L;
  return d < a ? [STOP_X + d + lane, KERB_Y + 5] : [PATH_X + lane - 2, KERB_Y + 5 + (d - a) * Math.sign(b)];
}

/** The shelter (once staff outnumber the bays), the bus, and the riders walking. */
export function drawBus(c: Ctx, onBooks: number, night: number) {
  if (onBooks > BAYS || bus.state) {
    const x = STOP_X - 11, y = KERB_Y + 1;
    c.fillStyle = alpha('void', 0.4); c.fillRect(x + 2, y + 2, 22, 8);
    c.fillStyle = COL.panel; c.fillRect(x, y, 22, 8); // the roof
    c.fillStyle = alpha('water', 0.35); c.fillRect(x + 1, y + 6, 20, 1.5); // the glass back
    c.fillStyle = COL.gate; c.fillRect(x + 25, y - 2, 1.2, 9);
    c.fillStyle = COL.data; c.beginPath(); c.arc(x + 25.6, y - 2.5, 2.4, 0, 7); c.fill(); // the stop's sign
  }
  if (bus.state) {
    const x = bus.x - 22, y = LANE_Y - 5;
    c.fillStyle = alpha('black', 0.3); c.fillRect(x + 1, y + 1, 44, 11);
    c.fillStyle = COL.data; c.fillRect(x, y, 44, 10);
    c.fillStyle = night > 0.3 ? COL.lamp : COL.dataDark; for (let k = 0; k < 6; k++) c.fillRect(x + 3 + k * 6.4, y + 1.5, 4.6, 2.2); // windows
    c.fillStyle = COL.screen; c.fillRect(x + 38, y + 1, 5, 8);
    if (night > 0.3) { c.fillStyle = alpha('lamp', 0.3); c.beginPath(); c.moveTo(x + 44, y + 5); c.lineTo(x + 68, y); c.lineTo(x + 68, y + 10); c.fill(); }
  }
  for (let i = 0; i < MAXR; i++) {
    if (!rph[i] || ru[i] < 0) continue;
    const u = rph[i] === 1 ? ru[i] : 1 - ru[i], [px, py] = walkPos(u, (i % 3) * 2.2 - 2);
    c.fillStyle = alpha('void', 0.4); c.beginPath(); c.arc(px + 0.6, py + 1, 2, 0, 7); c.fill();
    c.fillStyle = i % 2 ? COL.or2 : COL.slate; c.beginPath(); c.arc(px, py, 1.9, 0, 7); c.fill();
  }
}
/** For checks: whether the bus is out and how many riders are walking. */
export function busState() { let w = 0; for (let i = 0; i < MAXR; i++) if (rph[i]) w++; return { bus: bus.state, walking: w }; }
