// The fibre line for licensed data. The first licensed dataset lays a fibre from the far west along the railway and
// up the west lawn into the data archive, and grows thicker with more licences.
import type { Ctx } from './canvas.ts';
import { DROP, LAY, TS } from './layout.ts';
import { alpha } from './paint.ts';
import { SOUTH3 } from './campus.ts';
import { s } from './state.ts';

const X = LAY.data.x - .8, Y0 = 44.6 + DROP, X0 = -14;                 // up the west lawn from the rail corridor (tiles)
const Y1 = LAY.data.y + 1.2, WALL = LAY.data.x;  // into the archive's west wall

export function licensed() { return s.rooms.data ? s.licenses || 0 : 0; }
export function drawFibre(c: Ctx) {
  const n = licensed(); if (!n || SOUTH3.campus) return; // the 3D look: the fibre is in the ground
  c.strokeStyle = alpha('data', 0.4); c.lineWidth = 1 + Math.min(2, n / 20);
  c.beginPath(); c.moveTo(X0 * TS, Y0 * TS); c.lineTo(X * TS, Y0 * TS); c.lineTo(X * TS, Y1 * TS); c.lineTo(WALL * TS, Y1 * TS); c.stroke();
}
/** For checks: whether the line is laid. */
export function fibreState() { return { laid: licensed() > 0 }; }
