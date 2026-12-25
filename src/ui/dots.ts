// The buy dots (owner, 22 Dec 2026): a small still dot in the top-right corner of each room whose sheet has something the
// player can buy right now (offers.ts decides, as it does for the sheet's own buttons): full when something there matters now,
// an outline when it is only small change (the founder's two strengths). Drawn over the map in one call from
// world.ts; a tap on it is a tap on the room.
import { look, sells } from '../sim/offers.ts';
import type { Look, Sells } from '../sim/offers.ts';
import type { Derived, State } from '../sim/logic.ts';
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { LAY, PLAN, TS } from './layout.ts';
import type { Visible } from './layout.ts';
import { LABEL, alpha } from './paint.ts';
import { OR, s } from './state.ts';
import { cornerIn } from './theme.ts';
import { RIVER } from '../river/plan.ts';
import { NAMES, nameAt } from './rooms.ts';

/** Asked this often (ms), and a change must last this long before the dot follows it: money wavering about a price, or a
 *  passing dip, never makes it flicker. */
export const DOT_EVERY = 250, DOT_HOLD = 600;
/** The dot's radius and its dark ring on screen, in CSS px; in the lab's own px the radius keeps within `min` and `max`.
 *  `line`: how thick a faint dot's outline is. */
const DOT = { r: 4, ring: 1, min: 2, max: 18, line: 1.3 };
/** The nearest corner of a training room's screen tag ("self-made · d4", rooms.ts): this far in from the right wall and down from the top one. */
const TAG = { in: 10, down: 1 };
/** The same in the 3D look, where the wall screen stands the height of the back wall and its words ("routine v4") are level with the corner: the tag's lower right corner. The dot comes down the wall clear of it there, as it rises clear of it in the flat look. */
const TAG3 = { in: 13, down: -5 };

const on = new Map<string, Sells>(), next = new Map<string, { to: Sells; at: number }>();
let of: State | null = null, asked = 0;
/** Follows what each room sells: a change of any kind, faint to bright included, waits DOT_HOLD. A room seen for the first time, and every room of a lab just loaded, is right at once. */
export function stepDots(st: State, ids: string[], now: number, ask: () => (id: string) => Sells): void {
  if (st !== of || now < asked) { of = st; on.clear(); next.clear(); } else if (now - asked < DOT_EVERY) return;
  asked = now; const has = ask();
  for (const id of ids) {
    const want = has(id), was = on.get(id);
    if (was === undefined) on.set(id, want);
    else if (was === want) next.delete(id);
    else if (next.get(id)?.to !== want) next.set(id, { to: want, at: now });
    else if (now - next.get(id)!.at >= DOT_HOLD) { on.set(id, want); next.delete(id); }
  }
}
/** Whether any room shows the outline (panels.ts says once what it means). */
/** Whether the river drew a dot in the last frame: one the player can see. A room that shows its tag or a slip instead has none (the coordinator, 24 Dec 2026: the hint explained a dot that wasn't there). */
let dotted = false;
export const solidDot = (): boolean => dotted;
export const faintDot = (): boolean => [...on.values()].includes('some');
export const dotOf = (id: string): Sells => on.get(id) || '';

/** The point of room `id` its dot is centred on, in the lab's px: on the wall at its top right corner, the quietest one
 *  (names are bottom left, levels top left), or on the wall that cuts the corner or rounds it. The one place that knows a room's shape. */
function spot(id: string): { x: number; y: number } { const p = LAY[id], cut = cornerIn(id); return { x: (p.x + p.w) * TS - 2.7 - cut, y: p.y * TS + cut }; }
/** Where room `id`'s dot sits at camera scale z, and its size. As it grows on a map zoomed out it rises clear of the tag. */
export function dotAt(id: string, z: number): { x: number; y: number; r: number; ring: number } {
  const p = LAY[id], r = Math.max(DOT.min, Math.min(DOT.max, DOT.r / z)), ring = DOT.ring / z, R = r + ring, { x, y } = spot(id), dx = TAG.in + x - (p.x + p.w) * TS;
  if (PLAN.look3) { const d3 = TAG3.in + x - (p.x + p.w) * TS; return { x, y: cornerIn(id) ? y : Math.max(y, p.y * TS + TAG3.down + Math.sqrt(Math.max(0, (R + 1) * (R + 1) - d3 * d3))), r, ring }; }
  return { x, y: cornerIn(id) ? y : Math.min(y, p.y * TS + TAG.down - Math.sqrt(Math.max(0, R * R - dx * dx))), r, ring };
}
/** A corner just under the note line or a bar's edge: the dot comes down the wall by up to this many CSS px to show whole. */
const SLIDE = 8;
/** The labels' free window starts this many CSS px under the note line (measureFree, world.ts); a dot may use them. */
const SPARE = 4;
/** Under test, the dots drawn last, in the lab's px. */
const T = window as unknown as Record<string, unknown>, drawn: { id: string; cut: number; x: number; y: number; r: number; ring: number; bright: boolean }[] | null = T.__test ? [] : null;
if (drawn) T.__dots = () => ({ on: [...on].filter(([, v]) => v).map(([id]) => id), full: [...on].filter(([, v]) => v === 'matters').map(([id]) => id), quiet: [...SLIPPED], drawn: drawn.slice() });
const RING = alpha('void', 1);
/** On the river: the rooms with a slip, which shows alone (src/river/boards.ts). */
export const SLIPPED = new Set<string>();
/** The river's dots: a small solid one after the room's name, where something in it matters now; none for small change, nor beside a slip. */
function riverDots(c: Ctx, V: Visible[], z: number) { dotted = false; if (NAMES.off) return; const r = 3.4 / z, ring = 1 / z, m = c.getTransform(), sx = (t: number) => t * TS * m.a + m.e; for (const v of V) { const n = nameAt[v.id]; if (v.site || !n || dotOf(v.id) !== 'matters' || SLIPPED.has(v.id) || !LABEL.clear(n[1] * TS, (n[1] + n[3]) * TS)) continue; if (sx(n[0]) < -2 || sx(n[0] + n[2]) > c.canvas.width) continue; /* no dot without its name: alone at the edge it belongs to nothing */ const x = (n[0] + n[2]) * TS + r + 2 / z, y = (n[1] + n[3] / 2) * TS; c.fillStyle = RING; c.beginPath(); c.arc(x, y, r + ring, 0, 7); c.fill(); c.fillStyle = OR; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); dotted = true; if (drawn) drawn.push({ id: v.id, cut: 0, bright: true, x, y, r, ring }); } }
export function drawDots(c: Ctx, V: Visible[], G: Derived, now: number, z: number): void {
  stepDots(s, V.filter(v => !v.site).map(v => v.id), now, () => { const at: Look = look(s, G); return id => sells(s, id, at); });
  if (drawn) drawn.length = 0; if (RIVER) { riverDots(c, V, z); return; }
  for (const v of V) {
    const how = v.site ? '' : dotOf(v.id); if (!how) continue;
    const d = dotAt(v.id, z), R = d.r + d.ring, p = LAY[v.id], room = cornerIn(v.id) || d.x - R >= (p.x + p.w) * TS - TAG.in - .5 ? SLIDE : 0; // it only slides where it stays beside the tag (a room with a cut corner has none)
    let n = 0; while (n <= room && !LABEL.inside(d.y - R + SPARE / z, d.y + R)) { d.y += 1 / z; n++; }
    if (n > room) continue; // the corner is off the map's window
    c.fillStyle = RING; c.beginPath(); c.arc(d.x, d.y, R, 0, 7); c.fill();
    if (how === 'matters') { c.fillStyle = OR; c.beginPath(); c.arc(d.x, d.y, d.r, 0, 7); c.fill(); }
    else { const w = DOT.line / z; c.strokeStyle = COL.orDeep; c.lineWidth = w; c.beginPath(); c.arc(d.x, d.y, d.r - w / 2, 0, 7); c.stroke(); }
    if (drawn) drawn.push({ id: v.id, cut: cornerIn(v.id), bright: how === 'matters', ...d });
  }
}
