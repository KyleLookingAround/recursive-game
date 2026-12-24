// The buildings: each one's walls, hallway floor and shadow round the rooms that stand in it (layout.ts lists them), and
// the plots for sale. A building of one room is that room: its own walls are its outline.
import type { Ctx } from './canvas.ts';
import { COL, LOOK } from './colours.ts';
import { LAY, TS, doorOf, partsOf, walkOf } from './layout.ts';
import { RIVER } from '../river/plan.ts';
import type { Building } from './layout.ts';
import { alpha, hash } from './paint.ts';
import { LIGHT, outline } from './theme.ts';

const rects = (c: Ctx, P: number[][], g: number, oy = 0) => { c.beginPath(); for (const [x, y, w, h] of P) c.rect((x - g) * TS, (y - g) * TS + oy, (w + 2 * g) * TS, (h + 2 * g) * TS); c.fill(); };
/** The box a building's picture needs, in world px: its parts, its shadow and the light from its doors. */
/** How far above its top a building's picture reaches, in tiles: the 3D look's back walls stand a tile high. */
export const PAD = { top: .7 };
export function boxOf(b: Building, shown: (id: string) => boolean) { const P = partsOf(b, shown), x0 = Math.min(...P.map(p => p[0])) - .7, y0 = Math.min(...P.map(p => p[1])) - PAD.top, x1 = Math.max(...P.map(p => p[0] + p[2])) + .7, y1 = Math.max(...P.map(p => p[1] + p[3])) + .8;
  return { x: x0 * TS, y: y0 * TS, w: (x1 - x0) * TS, h: (y1 - y0) * TS }; }
/** A building of several rooms: shadow, south fronts, walls and the hallway's worn tiles, as one outline however its
   rooms lie. The doors at the hallway's ends stand open and lit. */
/** The 3D look dresses a building's hallway: light from the doors and the lamps, and a few things standing in it (docs/ART.md). Drawn into the building's picture after its rooms: what stands at the hallway's north edge is in front of the room behind it. */
export const HALL3: { draw: ((c: Ctx, b: Building, shown: (id: string) => boolean) => void) | null } = { draw: null };
/** A hallway's own floor (tiles, [x, y, w, h] each): a strip along the fronts of the rooms above it, as long as the rooms that stand on it, and from there down to the door of each room below. Nowhere wider than the rooms need: bare floor beside a building reads as a hole. */
export function floorOf(b: Building, shown: (id: string) => boolean): number[][] { const on = b.rooms.filter(shown); if (!b.hall || !on.length) return []; const P = partsOf(b, shown), h = P[P.length - 1], up = on.filter(id => LAY[id].door !== 'top'), y = walkOf(b);
  const top = up.length ? Math.max(...up.map(id => LAY[id].y + LAY[id].h)) : y - .75, F = [[h[0], top, h[2], y + .62 - top]]; for (const id of on) if (LAY[id].door === 'top') { const r = LAY[id], x0 = Math.max(h[0], r.x - .3), x1 = Math.min(h[0] + h[2], r.x + r.w + .3); F.push([x0, top, x1 - x0, r.y - top]); } return F; }
export function drawBuilding(c: Ctx, b: Building, shown: (id: string) => boolean) {
  if (!b.hall) return; const w = LIGHT.cap / TS, f3 = HALL3.draw ? floorOf(b, shown) : null, P = f3 || partsOf(b, shown);
  if (f3) { c.fillStyle = COL.shellEdge; rects(c, P, w * .6); c.fillStyle = COL.corridor; rects(c, P, 0); } else {
  c.fillStyle = alpha('void', .16); for (let i = 3; i > 0; i--) rects(c, P, w + i * .07, 6); c.fillStyle = COL.wallFoot; rects(c, P, w, 6); // its front, seen from the south
  c.fillStyle = COL.shellEdge; rects(c, P, w); c.fillStyle = COL.corridor; rects(c, P, 0); }
  c.save(); c.beginPath(); for (const [x, y, W, H] of P) c.rect(x * TS, y * TS, W * TS, H * TS); c.clip(); c.fillStyle = alpha('corridorDash', .3);
  const B = boxOf(b, shown); for (let j = 0; j < B.h / 22; j++) for (let i = j % 2; i < B.w / 22; i += 2) if (hash(i * 5 + j * 11) >= .35) c.fillRect(B.x + i * 22, B.y + j * 22, 22, 22); c.restore();
  const hall = f3 ? P[0] : P[P.length - 1], y = (walkOf(b) - .42) * TS, h = .84 * TS; for (const x of [hall[0], hall[0] + hall[2]]) if (x === b.hall.door || b.id !== 'west' && b.id !== 'games') { const s = x === hall[0] ? -1 : 1;
    c.fillStyle = COL.corridor; c.fillRect(x * TS - 4, y, 8, h); const g = c.createLinearGradient(x * TS, 0, x * TS + s * 13, 0); g.addColorStop(0, alpha('lamp', .2)); g.addColorStop(1, alpha('lamp', 0)); c.fillStyle = g; c.beginPath(); c.moveTo(x * TS, y); c.lineTo(x * TS + s * 13, y - 5); c.lineTo(x * TS + s * 13, y + h + 5); c.lineTo(x * TS, y + h); c.fill(); }
}
/** Night in a building's hallway, under its rooms (strength 0..1). */
export function duskIn(c: Ctx, b: Building, shown: (id: string) => boolean, a: number) { if (b.hall && a > 0) { c.fillStyle = alpha('void', a); c.beginPath(); for (const [x, y, w, h] of partsOf(b, shown)) c.rect(x * TS, y * TS, w * TS, h * TS); c.fill(); } }
/** The river's plots (docs/design/PANELS.md): the next room as a blueprint on the ground, its true outline and door in pale blue. The outline turns orange once there is money for it: press this now. */
function blueprint(c: Ctx, id: string, ready: boolean) { const r = LAY[id], x = r.x * TS, y = r.y * TS, w = r.w * TS, h = r.h * TS, d = doorOf(id), B = LOOK.river.blue; c.save(); c.beginPath(); outline(c, id); c.clip(); c.fillStyle = B[0]; c.fillRect(x, y, w, h); c.strokeStyle = B[1]; c.lineWidth = .6; c.beginPath(); for (let i = 11; i < w; i += 11) { c.moveTo(x + i, y); c.lineTo(x + i, y + h); } for (let j = 11; j < h; j += 11) { c.moveTo(x, y + j); c.lineTo(x + w, y + j); } c.stroke(); c.restore();
  c.strokeStyle = ready ? COL.or : B[2]; c.lineWidth = ready ? 2 : 1.5; c.beginPath(); outline(c, id); c.stroke(); c.strokeStyle = B[2]; c.lineWidth = .8; c.beginPath(); c.save(); c.translate(x + w / 2, y + h / 2); c.scale(.86, .86); c.translate(-x - w / 2, -y - h / 2); outline(c, id); c.restore(); c.stroke(); const X = d.x * TS, Y = (r.door === 'top' ? r.y : r.door ? d.yCor : r.y + r.h) * TS; c.fillStyle = B[0]; if (r.door === 'east' || r.door === 'west') c.fillRect(X - 2, Y - 14, 4, 28); else c.fillRect(X - 14, Y - 2, 28, 4); }
/** A plot that can be built: its outline in chalk over a faint blueprint, orange once you can pay. `soon`: a plot that
   opens later, its drawing in grey, with nothing to buy yet. */
export function drawSite(c: Ctx, id: string, ready: boolean, soon = false) {
  if (RIVER) { blueprint(c, id, ready); return; }
  const ink = soon ? 'steel' : 'or';
  const r = LAY[id], x = r.x * TS, y = r.y * TS, w = r.w * TS, h = r.h * TS;
  c.save(); c.beginPath(); outline(c, id); c.clip(); c.fillStyle = COL.foundation; c.fillRect(x, y, w, h); c.fillStyle = alpha(ink, ready ? .07 : .03); c.fillRect(x, y, w, h);
  c.strokeStyle = alpha(ink, ready ? .1 : soon ? .08 : .05); c.lineWidth = .6; c.beginPath(); for (let i = 11; i < w; i += 11) { c.moveTo(x + i, y); c.lineTo(x + i, y + h); } for (let j = 11; j < h; j += 11) { c.moveTo(x, y + j); c.lineTo(x + w, y + j); } c.stroke(); c.restore();
  c.setLineDash([5, 4]); c.strokeStyle = ready ? COL.or : COL.rule; c.lineWidth = 1.4; c.beginPath(); outline(c, id, true); c.stroke(); c.setLineDash([]);
}
