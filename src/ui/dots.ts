// The buy dots (owner, 22 Dec 2026): a small still dot in the top-right corner of each room whose sheet has something the
// player can buy right now (offers.ts decides, as it does for the sheet's own buttons). Drawn over the map in one call from
// world.ts; a tap on it is a tap on the room.
import { anyOffer } from '../sim/offers.ts';
import type { Derived, State } from '../sim/logic.ts';
import type { Ctx } from './canvas.ts';
import { LAY, TS } from './layout.ts';
import type { Visible } from './layout.ts';
import { LABEL, alpha } from './paint.ts';
import { OR, s } from './state.ts';

/** Asked this often (ms), and a change must last this long before the dot follows it: money wavering about a price, or a
 *  passing dip, never makes it flicker. */
export const DOT_EVERY = 250, DOT_HOLD = 600;
/** The dot's radius and its dark ring on screen, in CSS px; in the lab's own px the radius keeps within `min` and `max`. */
const DOT = { r: 4, ring: 1, min: 2, max: 6 };
/** The nearest corner of a training room's screen tag ("self-made · d4", rooms.ts): this far in from the right wall and down from the top one. */
const TAG = { in: 10, down: 1 };

const on = new Map<string, boolean>(), since = new Map<string, number>();
let of: State | null = null, asked = 0;
/** Follows which rooms have an offer. A room seen for the first time, and every room of a lab just loaded, is right at once. */
export function stepDots(st: State, ids: string[], now: number, has: (id: string) => boolean): void {
  if (st !== of || now < asked) { of = st; on.clear(); since.clear(); } else if (now - asked < DOT_EVERY) return;
  asked = now;
  for (const id of ids) {
    const want = has(id), was = on.get(id);
    if (was === undefined) on.set(id, want);
    else if (was === want) since.delete(id);
    else if (!since.has(id)) since.set(id, now);
    else if (now - since.get(id)! >= DOT_HOLD) { on.set(id, want); since.delete(id); }
  }
}
export const dotOn = (id: string): boolean => !!on.get(id);

/** The point of room `id` its dot is centred on, in the lab's px: on the wall at its top right corner, the quietest one
 *  (names are bottom left, levels top left). The one place that knows a room's shape: a room without that corner changes
 *  only this. */
function spot(id: string): { x: number; y: number } { const p = LAY[id]; return { x: (p.x + p.w) * TS - 2.7, y: p.y * TS }; }
/** Where room `id`'s dot sits at camera scale z, and its size. As it grows on a map zoomed out it rises clear of the tag. */
export function dotAt(id: string, z: number): { x: number; y: number; r: number; ring: number } {
  const p = LAY[id], r = Math.max(DOT.min, Math.min(DOT.max, DOT.r / z)), ring = DOT.ring / z, R = r + ring, { x, y } = spot(id), dx = TAG.in + x - (p.x + p.w) * TS;
  return { x, y: Math.min(y, p.y * TS + TAG.down - Math.sqrt(Math.max(0, R * R - dx * dx))), r, ring };
}
/** A corner just under the note line or a bar's edge: the dot comes down the wall by up to this many CSS px to show whole. */
const SLIDE = 8;
/** The labels' free window starts this many CSS px under the note line (measureFree, world.ts); a dot may use them. */
const SPARE = 4;
/** Under test, the dots drawn last, in the lab's px. */
const T = window as unknown as Record<string, unknown>, drawn: { id: string; x: number; y: number; r: number; ring: number }[] | null = T.__test ? [] : null;
if (drawn) T.__dots = () => ({ on: [...on].filter(([, v]) => v).map(([id]) => id), drawn: drawn.slice() });
const RING = alpha('void', 1);
export function drawDots(c: Ctx, V: Visible[], G: Derived, now: number, z: number): void {
  stepDots(s, V.filter(v => !v.site).map(v => v.id), now, id => anyOffer(s, id, G));
  if (drawn) drawn.length = 0;
  for (const v of V) {
    if (v.site || !dotOn(v.id)) continue;
    const d = dotAt(v.id, z), R = d.r + d.ring, p = LAY[v.id], room = d.x - R >= (p.x + p.w) * TS - TAG.in - .5 ? SLIDE : 0; // it only slides where it stays beside the tag
    let n = 0; while (n <= room && !LABEL.clear(d.y - R + SPARE / z, d.y + R)) { d.y += 1 / z; n++; }
    if (n > room) continue; // the corner is off the map's window
    c.fillStyle = RING; c.beginPath(); c.arc(d.x, d.y, R, 0, 7); c.fill();
    c.fillStyle = OR; c.beginPath(); c.arc(d.x, d.y, d.r, 0, 7); c.fill();
    if (drawn) drawn.push({ id: v.id, ...d });
  }
}
