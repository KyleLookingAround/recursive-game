// The look of the lab in one place (docs/ART.md): the light, the walls' heights, and each room's floor, tones and
// outline. Drawing code asks here instead of carrying its own numbers; colours are the tokens in colours.ts.
import { ROOM_DEFS, roomAct } from '../data/rooms.ts';
import type { Colour } from './colours.ts';
import type { Ctx } from './canvas.ts';
import { LAY, TS, siteK } from './layout.ts';
import { RIVER, inside, shapeOf } from '../river/plan.ts';

/** The one light: ceiling lamps, seen from the south, so every upright thing shows a top and a front, and its shadow
   falls below it. World px and opacities. */
export const LIGHT = {
  cap: 3,        // a wall's top edge
  face: 6,       // the back wall's face under its cap, inside the room (wall screens hang on it)
  foot: 3,       // the front wall's face, outside the room
  shadow: .42,   // opacity of a shadow where it touches
  pool: .11,     // the lamp pool on a lit floor
  corner: .34,   // how far a room's corners fall into shade
  spill: .2,     // the light a doorway throws on the corridor
} as const;

export type Floor = 'boards' | 'carpet' | 'checker' | 'raised' | 'concrete' | 'slate' | 'rings' | 'lab';
export type Corner = 'tl' | 'tr' | 'br' | 'bl';
/** How a room is finished: its floor and the floor's two tones, and the corners taken off its outline (tiles), cut
   straight or rounded. */
export interface Look { floor: Floor; a: Colour; b: Colour; corners?: Partial<Record<Corner, number>>; round?: boolean }
const LOOKS: Record<string, Look> = {
  office: { floor: 'boards', a: 'floorOffice', b: 'floorOffice2', corners: { tl: .8, br: .9 }, round: true },
  lounge: { floor: 'carpet', a: 'floorLounge', b: 'floorLounge2', corners: { tl: 1, tr: 1 }, round: true },
  break: { floor: 'checker', a: 'floorBreak', b: 'floorBreak2', corners: { tr: 1.7, br: 1.7 }, round: true },
  servers: { floor: 'raised', a: 'floorServers', b: 'floorServers2', corners: { tl: .6, tr: .6 } },
  power: { floor: 'concrete', a: 'floorPower', b: 'floorPower2' },
  cooling: { floor: 'checker', a: 'floorCooling', b: 'floorCooling2' },
  data: { floor: 'carpet', a: 'floorData', b: 'floorData2' },
  grading: { floor: 'slate', a: 'coal', b: 'coal2' },
  evals: { floor: 'slate', a: 'coal', b: 'coal2' },
  hall: { floor: 'rings', a: 'floorHall', b: 'floorHall2', corners: { tl: 1.7, tr: 1.7, br: 1.7, bl: 1.7 } },
};
/* Training rooms by act: Act I's are plain boxes, Act II's lose a back corner, Act III's a front one too, and from Act IV
   on they are rounded, so the age of the lab shows in its plan. The north-east corner always stays square (markAt). */
const LAB = (act: number): Look => ({ floor: 'lab', a: 'floor', b: 'floor2', corners: act < 2 ? undefined : act < 3 ? { tl: .5 } : act < 4 ? { tl: .5, br: .5 } : { tl: .55, br: .5 }, round: act > 3 });
const looks: Record<string, Look> = {};
export const lookOf = (id: string): Look => LOOKS[id] || (looks[id] ||= LAB(siteK(id) >= 0 ? roomAct(siteK(id)) : 1));
/** The task a training room's floor is inlaid with ('' for any other room). */
export const inlayOf = (id: string) => { const k = siteK(id); return k >= 0 ? ROOM_DEFS[k].task : ''; };

/** A door's half width (world px). */
export const DOOR = 10;
/** Where a room's name sits in its south-west corner, in world px from it: raised above a cut corner, and in from the
   wall by what is left of the cut there, so the name stays inside the outline. */
export const nameUp = (id: string) => (lookOf(id).corners?.bl || 0) * TS * .72;
export const nameIn = (id: string) => (lookOf(id).corners?.bl || 0) * TS * .3;
/** A clear spot in a room's north-east corner (world px), on the back wall, for a mark no bigger than 3 px across the
   middle: nothing else is drawn there. */
/** How far in and down from its plot's north-east corner a room's wall stands, where the corner is cut or rounded (world px). */
export const cornerIn = (id: string) => { if (RIVER) { const r = LAY[id], o = shapeOf(id)?.poly; let d = 0; if (o) while (d < 2.5 && !inside(o, r.x + r.w - .12 - d, r.y + .05 + d)) d += .05; return d < .06 ? 0 : d * TS; } const L = lookOf(id); return (L.corners?.tr || 0) * TS * (L.round ? .3 : .5); };
export function markAt(id: string): { x: number; y: number } {
  const r = LAY[id], d = 5 + cornerIn(id); return { x: (r.x + r.w) * TS - d, y: r.y * TS + d };
}
/** Traces a room's outline in world px, moved by (ox, oy). `gap`: from one side of the door round to the other (to
   stroke the walls); else the closed shape (to fill or clip). The caller begins the path. Everything that draws, lights
   or shades a room goes through here; its plot stays a rectangle, so taps, doors and paths don't care. */
export function outline(c: Ctx, id: string, gap = false, ox = 0, oy = 0) {
  if (RIVER && shapeOf(id)) { shapeOf(id).poly.forEach(([x, y], i) => i ? c.lineTo(x * TS + ox, y * TS + oy) : c.moveTo(x * TS + ox, y * TS + oy)); c.closePath(); return; }
  const r = LAY[id], L = lookOf(id), k = L.corners || {}, x0 = r.x * TS + ox, y0 = r.y * TS + oy, x1 = x0 + r.w * TS, y1 = y0 + r.h * TS;
  const mid = x0 + (r.dx ?? r.w / 2) * TS, top = r.door === 'top';
  const P: [number, number, number][] = [[x1, y1, k.br || 0], [x1, y0, k.tr || 0], [x0, y0, k.tl || 0], [x0, y1, k.bl || 0]]; // from a south door, anticlockwise
  const seq = top ? [P[2], P[3], P[0], P[1]] : P, y = top ? y0 : y1, d = top ? -DOOR : DOOR, sx = mid + (gap ? d : 0), ex = mid - (gap ? d : 0);
  c.moveTo(sx, y); let px = sx, py = y;
  for (let i = 0; i < 4; i++) {
    const [cx, cy, t] = seq[i], n = i < 3 ? seq[i + 1] : [ex, y], q = t * TS;
    if (!q) c.lineTo(cx, cy);
    else if (L.round) c.arcTo(cx, cy, n[0], n[1], q);
    else { c.lineTo(cx - Math.sign(cx - px) * q, cy - Math.sign(cy - py) * q); c.lineTo(cx + Math.sign(n[0] - cx) * q, cy + Math.sign(n[1] - cy) * q); }
    px = cx; py = cy;
  }
  if (gap) c.lineTo(ex, y); else c.closePath();
}
