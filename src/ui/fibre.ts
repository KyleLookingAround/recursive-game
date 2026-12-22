// The fibre line for licensed data. The first licensed dataset lays a fibre from the far west along the railway and
// up the west lawn into the data archive; pulses run up it as often as the licences supply data (log scale), and
// the line grows thicker with more licences. Fixed pool, no per-frame allocation.
import type { Derived } from '../sim/logic.ts';
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { DROP, LAY, TS } from './layout.ts';
import { alpha } from './paint.ts';
import { s } from './state.ts';

const X = LAY.data.x - .8, Y0 = 44.6 + DROP, X0 = -14;                 // up the west lawn from the rail corridor (tiles)
const Y1 = LAY.data.y + 1.2, WALL = LAY.data.x;  // into the archive's west wall
const L1 = X - X0, L = L1 + (Y0 - Y1);               // the route's length (tiles)
const MAXF = 16, fd = new Float32Array(MAXF).fill(-1); // distance along the route of each pulse
let acc = 0;

export function licensed() { return s.rooms.data ? s.licenses || 0 : 0; }
export function stepFibre(dt: number, G: Derived) {
  if (licensed() > 0) { acc += (0.5 + Math.min(2.5, 0.3 * Math.log10(1 + G.licTB / 16))) * dt; while (acc >= 1) { acc -= 1; for (let i = 0; i < MAXF; i++) if (fd[i] < 0) { fd[i] = 0; break; } } }
  else { acc = 0; fd.fill(-1); }
  for (let i = 0; i < MAXF; i++) if (fd[i] >= 0) { fd[i] += 7 * dt; if (fd[i] > L) fd[i] = -1; }
}
export function drawFibre(c: Ctx) {
  const n = licensed(); if (!n) return;
  c.strokeStyle = alpha('data', 0.4); c.lineWidth = 1 + Math.min(2, n / 20);
  c.beginPath(); c.moveTo(X0 * TS, Y0 * TS); c.lineTo(X * TS, Y0 * TS); c.lineTo(X * TS, Y1 * TS); c.lineTo(WALL * TS, Y1 * TS); c.stroke();
  c.fillStyle = COL.data;
  for (let i = 0; i < MAXF; i++) { const d = fd[i]; if (d < 0) continue; const x = d < L1 ? X0 + d : X, y = d < L1 ? Y0 : Y0 - (d - L1); c.fillRect(x * TS - 1.5, y * TS - 1.5, 3, 3); }
}
/** For checks: whether the line is laid and how many pulses are on it. */
export function fibreState() { let p = 0; for (let i = 0; i < MAXF; i++) if (fd[i] >= 0) p++; return { laid: licensed() > 0, pulses: p }; }
