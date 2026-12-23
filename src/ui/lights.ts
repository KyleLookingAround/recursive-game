/* Priority 2b: who is in, and which lights are on.
   - A shift for every person, from their index alone, so the same person always leaves at the same
     time: most arrive 7:30 to 10:00 and leave 16:30 to 20:00; about one in eight work nights.
   - "Fewer" (whisper w.fewer, era 1) sends people home for good, highest index first, so the
     desks empty from the back of each room and the car park thins. Nothing else announces it.
   - Rooms dim at night unless someone is in them; occupied rooms get a warm lamp pool.
   - Omega (whisper w.light): every room dark except the grading office. */
import { COL } from './colours.ts';
import { alpha, hash } from './paint.ts';
import { LAY, TS, siteK } from './layout.ts';
import { outline } from './theme.ts';

export interface Shift { arrive: number; leave: number; nights: boolean }

/* Person i's working hours (fills `out`, so a per-frame caller can reuse one object). */
export function shiftOf(i: number, out: Shift): Shift {
  out.nights = hash(i * 3 + 1) < 0.125;
  out.arrive = 7.5 + hash(i * 3 + 2) * 2.5;
  out.leave = 16.5 + hash(i * 3 + 3) * 3.5;
  return out;
}

const tmp: Shift = { arrive: 0, leave: 0, nights: false };

/* Is person i (of `total`) at work at this hour? `fewer` 0..1 is the share sent home for good.
   Person 0 is "you": always in. */
export function isIn(i: number, total: number, hour: number, fewer: number): boolean {
  if (i === 0) return true;
  if (i >= Math.ceil(total * (1 - fewer))) return false;
  shiftOf(i, tmp);
  const h = ((hour % 24) + 24) % 24, day = h >= tmp.arrive && h < tmp.leave;
  return tmp.nights ? !day : day;
}

/* How many of `total` are in right now (allocation free). */
export function staffIn(total: number, hour: number, fewer: number): number {
  let n = 0; for (let i = 0; i < total; i++) if (isIn(i, total, hour, fewer)) n++; return n;
}

/* Light level of a room, 0 (dark) .. 1 (fully lit).
   occupied: someone is working in it; machine: the room runs by itself (servers, the hall). */
export function roomLight(id: string, occupied: boolean, night: number, omega: boolean): number {
  if (omega) return id === 'grading' ? 1 : 0;
  if (occupied) return 1;
  if (id === 'servers' || id === 'power' || id === 'cooling' || id === 'hall') return 0.55; // equipment lights only
  return 1 - night * 0.85;
}

const glow = new Map<string, CanvasGradient>(); // one lamp gradient per room, made once (world coords)

/* Dim a room for the night or for Omega. Draw after the room's contents and before people,
   so people stay visible in the dark. level from roomLight(). */
export function drawRoomShade(c: CanvasRenderingContext2D, id: string, level: number, night: number, omega: boolean): void {
  const r = LAY[id], X = r.x * TS, Y = r.y * TS, W = r.w * TS, H = r.h * TS;
  const dark = omega ? (1 - level) * 0.82 : night * (0.3 + (1 - level) * 0.36); // every room dims at night; lit ones less
  if (dark > 0.01) { c.fillStyle = alpha('void', dark); c.beginPath(); outline(c, id); if (!omega && siteK(id) >= 0) c.rect(X + 8, Y + 6, W - 16, H - TS * 2.05); else if (!omega && id === 'evals') c.rect(X + 8, Y + 5, W - 16, 27); c.fill('evenodd'); } // a wall screen keeps its own light
  const warm = (omega ? 1 : night) * level;
  if (warm > 0.05) {
    let g = glow.get(id);
    if (!g) {
      g = c.createRadialGradient(X + W / 2, Y + H * 0.55, 4, X + W / 2, Y + H * 0.55, W * 0.62);
      g.addColorStop(0, alpha('lamp', 0.2)); g.addColorStop(0.7, alpha('lamp', 0.07)); g.addColorStop(1, alpha('lamp', 0)); glow.set(id, g);
    }
    c.globalAlpha = warm; c.fillStyle = g; c.beginPath(); outline(c, id); c.fill(); c.globalAlpha = 1;
  }
}

/* A ceiling lamp dot by each lit room's door, so lit rooms read at a glance from the corridor. */
export function drawDoorLamp(c: CanvasRenderingContext2D, id: string, level: number): void {
  const r = LAY[id], dx = (r.x + (r.dx ?? r.w / 2)) * TS, y = r.door === 'top' ? r.y * TS + 3 : (r.y + r.h) * TS - 3;
  c.fillStyle = level > 0.5 ? COL.lamp : COL.lampOff; c.fillRect(dx - 1, y - 1, 2, 2);
}
