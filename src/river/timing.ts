// GPU kernels on the river: one tall rack whose cells light row by row, and the big clock beside it. Both follow the run on the
// room's sign, so each run is one sweep of the hand: the same thing made faster, again and again, and timed (the founder, 24 Dec
// 2026). One pink for every cell, and no chip: a chip is Circuits', and two colours in a grid are Abstraction's. The rack and the
// clock's face are a picture (`r_kern`, tools/art/models.py); this draws only the light and the hand.
import type { Ctx } from '../ui/canvas.ts';
import { COL, LOOK } from '../ui/colours.ts';
import { TS } from '../ui/layout.ts';

/** A tile of height shows as 0.71 of a tile. */
const UP = .7071, ROWS = 6;
/** `x`, `y`: the picture's foot in tiles; `k`: its size; `t`: how far the run is, 0 to 1. */
export function timing(c: Ctx, x: number, y: number, k: number, t: number): void { const X = (d: number) => (x + d * k) * TS, Y = (south: number, z: number) => (y + (south - z * UP) * k) * TS, u = k * TS, n = t * ROWS;
  c.fillStyle = LOOK.river.pink; for (let r = 0; r < ROWS; r++) { const a = Math.max(0, Math.min(1, n - r)); if (!a) break; c.globalAlpha = .25 + .75 * a; for (let i = 0; i < ROWS; i++) c.fillRect(X(-1.3 + i * .3 - .115), Y(.34, .46 + r * .3 - .01), .23 * u, .22 * UP * u); } c.globalAlpha = 1;
  const a = t * Math.PI * 2, cx = X(1.15), cy = Y(.23, 1.45), l = .36 * u; c.strokeStyle = COL.black; c.lineCap = 'round'; c.lineWidth = .07 * u; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.sin(a) * l, cy - Math.cos(a) * l * UP); c.stroke(); c.fillStyle = COL.black; c.beginPath(); c.arc(cx, cy, .055 * u, 0, 7); c.fill(); }
