// The look of the lab in one place (docs/ART.md): the light, the walls' heights, and each room's floor, tones and
// outline. Drawing code asks here instead of carrying its own numbers; colours are the tokens in colours.ts.
import { ROOM_DEFS } from '../data/rooms.ts';
import type { Colour } from './colours.ts';
import type { Ctx } from './canvas.ts';
import { LAY, TS, siteK } from './layout.ts';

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
/** How a room is finished: its floor and the floor's two tones. */
export interface Look { floor: Floor; a: Colour; b: Colour }
const LOOKS: Record<string, Look> = {
  office: { floor: 'boards', a: 'floorOffice', b: 'floorOffice2' },
  lounge: { floor: 'carpet', a: 'floorLounge', b: 'floorLounge2' },
  break: { floor: 'checker', a: 'floorBreak', b: 'floorBreak2' },
  servers: { floor: 'raised', a: 'floorServers', b: 'floorServers2' },
  power: { floor: 'concrete', a: 'floorPower', b: 'floorPower2' },
  cooling: { floor: 'checker', a: 'floorCooling', b: 'floorCooling2' },
  data: { floor: 'carpet', a: 'floorData', b: 'floorData2' },
  grading: { floor: 'slate', a: 'coal', b: 'coal2' },
  evals: { floor: 'slate', a: 'coal', b: 'coal2' },
  hall: { floor: 'rings', a: 'floorHall', b: 'floorHall2' },
};
const LAB: Look = { floor: 'lab', a: 'floor', b: 'floor2' };
export const lookOf = (id: string): Look => LOOKS[id] || LAB;
/** The task a training room's floor is inlaid with ('' for any other room). */
export const inlayOf = (id: string) => { const k = siteK(id); return k >= 0 ? ROOM_DEFS[k].task : ''; };

/** A door's half width (world px). */
export const DOOR = 10;
/** Traces a room's outline in world px, moved by (ox, oy). `gap`: from one side of the door round to the other (to
   stroke the walls); else the closed shape (to fill or clip). The caller begins the path. Everything that draws, lights
   or shades a room goes through here, so a room's shape can change in one place (docs/ART.md, milestone 2). */
export function outline(c: Ctx, id: string, gap = false, ox = 0, oy = 0) {
  const r = LAY[id], x0 = r.x * TS + ox, y0 = r.y * TS + oy, x1 = x0 + r.w * TS, y1 = y0 + r.h * TS, mid = (x0 + x1) / 2;
  if (!gap) { c.moveTo(x0, y0); c.lineTo(x1, y0); c.lineTo(x1, y1); c.lineTo(x0, y1); c.closePath(); return; }
  const top = r.door === 'top', y = top ? y0 : y1, z = top ? y1 : y0, d = top ? -DOOR : DOOR, far = top ? x0 : x1, near = top ? x1 : x0;
  c.moveTo(mid + d, y); c.lineTo(far, y); c.lineTo(far, z); c.lineTo(near, z); c.lineTo(near, y); c.lineTo(mid - d, y);
}
