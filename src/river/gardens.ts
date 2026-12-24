// What people put round their houses, painted into the river's ground: nothing in the first days, then flowers, a fence, a bed of
// vegetables, washing on a line, a bench. The longer a house has been lived in, the more there is (`lived`, village.ts), so the
// oldest houses have the fullest gardens and the newest street is still bare. All of it stands still and costs a frame nothing.
import type { Ctx } from '../ui/canvas.ts';
import { COL, LOOK } from '../ui/colours.ts';
import { TS } from '../ui/layout.ts';
import { alpha, hash } from '../ui/paint.ts';
import { into, pic, ready } from '../study/folk.ts';
import { lived, yardOf } from './village.ts';
import type { House } from './village.ts';

const L = LOOK.river, box = (c: Ctx, col: string, x: number, y: number, w: number, h: number) => { c.fillStyle = col; c.fillRect(x * TS, y * TS, w * TS, h * TS); };
const dot = (c: Ctx, col: string, x: number, y: number, r: number) => { c.fillStyle = col; c.beginPath(); c.arc(x * TS, y * TS, r * TS, 0, 7); c.fill(); };
/** Flowers and washing: never red, which is a cheat's, and never orange, which is what can be bought. */
const PETALS = [COL.cream, COL.gold, COL.slate, COL.blueLine], LINEN = [COL.cream, COL.blueLine, COL.data, COL.paper2];
function flowers(c: Ctx, x: number, y: number, w: number, k: number) { for (let i = 0; i < w / .17; i++) { const X = x + .08 + i * .17, Y = y - .03 - .07 * hash(k + i * 3); dot(c, i % 2 ? COL.leaf : COL.plant, X, Y + .03, .095); dot(c, PETALS[Math.floor(hash(k + i * 7) * 4)], X + .02, Y - .04, .05); } }
/** Flower boxes at the foot of the wall, on both sides of the door. */
function boxes(c: Ctx, h: House, k: number) { const w = h.model === 2 ? .5 : h.model === 1 ? .6 : .8, y = h.y + 1.56, l = h.x - (h.model === 2 ? .72 : h.model === 1 ? .85 : 1.05); box(c, L.post, l, y - .05, w, .11); flowers(c, l, y - .04, w, k); if (hash(k + 1) > .4) { const r = h.x + (h.model === 3 ? .55 : .42); box(c, L.post, r, y - .05, w * .8, .11); flowers(c, r, y - .04, w * .8, k + 40); } }
/** A bicycle leaning on the wall. */
function bicycle(c: Ctx, x: number, y: number, k: number) { c.lineWidth = .05 * TS; c.strokeStyle = COL.black; for (const d of [-.19, .19]) { c.beginPath(); c.arc((x + d) * TS, y * TS, .14 * TS, 0, 7); c.stroke(); } c.strokeStyle = [COL.data, COL.slate, COL.cream][k % 3]; c.lineWidth = .055 * TS; c.beginPath(); for (const [a, b, i] of [[-.19, 0, 0], [-.07, -.2, 1], [.13, -.2, 1], [0, 0, 1], [-.19, 0, 1], [-.07, -.2, 0], [0, 0, 1], [.19, 0, 0], [.12, -.28, 1], [.06, -.3, 1]]) i ? c.lineTo((x + a) * TS, (y + b) * TS) : c.moveTo((x + a) * TS, (y + b) * TS); c.stroke(); box(c, COL.black, x - .13, y - .24, .12, .045); }
function fence(c: Ctx, x: number, y: number, w: number, h: number, gap: boolean) { const rail = (a: number, b: number, d: number) => { box(c, alpha('void', .3), a, b + .05, d, .05); box(c, L.rail, a, b - .16, d, .045); box(c, L.rail, a, b - .06, d, .045); for (let i = 0; i <= d + .01; i += .3) box(c, L.rail, a + Math.min(i, d - .05), b - .23, .055, .27); };
  c.fillStyle = L.rail; for (const X of [x, x + w - .05]) { box(c, alpha('void', .25), X + .05, y, .04, h); box(c, L.rail, X, y - .1, .05, h); } if (gap) { rail(x, y + h, w / 2 - .3); rail(x + w / 2 + .3, y + h, w / 2 - .3); } else rail(x, y, w); }
/** A bed of vegetables: rows of green on dug earth. */
function bed(c: Ctx, x: number, y: number, w: number, h: number, k: number) { c.fillStyle = L.soil; c.beginPath(); c.roundRect(x * TS, y * TS, w * TS, h * TS, 2); c.fill(); for (let j = .15; j < h; j += .26) for (let i = .14; i < w; i += .24) if (hash(k + i * 50 + j * 170) > .12) { dot(c, alpha('void', .4), x + i + .03, y + j + .04, .09); dot(c, Math.round(j * 10) % 2 ? COL.plant : COL.leafLight, x + i, y + j, .085); } }
/** Washing on a line between two posts. */
function washing(c: Ctx, x: number, y: number, w: number, k: number) { for (const X of [x, x + w]) { box(c, alpha('void', .3), X + .04, y, .3, .05); box(c, L.post, X, y - .62, .06, .64); } c.strokeStyle = COL.paper2; c.lineWidth = .8; c.beginPath(); c.moveTo((x + .03) * TS, (y - .58) * TS); c.quadraticCurveTo((x + w / 2) * TS, (y - .5) * TS, (x + w + .03) * TS, (y - .58) * TS); c.stroke();
  for (let i = 0, X = x + .14; X < x + w - .25; i++) { const d = .17 + .13 * hash(k + i), t = .22 + .16 * hash(k + i + 9); box(c, alpha('void', .25), X + .1, y - .05, d, .06); box(c, LINEN[Math.floor(hash(k + i * 5 + 2) * 4)], X, y - .54, d, t); X += d + .07; } }

/** Everything round one house. `i`: its place in the order they fill. */
export function garden(c: Ctx, h: House, i: number): void { const n = lived(i), k = i * 37 + 5; if (n < 1) return; boxes(c, h, k); if (n >= 3 && hash(k * 3 + 1) > .55) bicycle(c, h.x + (h.model === 2 ? .98 : h.model === 1 ? 1.16 : 1.38), h.y + 1.5, i);
  const Y = yardOf(h); if (!Y) return; const [x, y, w, d] = Y, back = y < h.y, wash = hash(k + 6) > .5;
  if (n >= 2) { if (back) fence(c, x, y, w, d, false); }
  const low = d < 1.15; // a strip too narrow for both has one of them
  if (n >= 3) { if (wash) washing(c, x + .25, y + Math.min(d - .1, .95), w * .55, k); else bed(c, x + .2, y + .2, w * .5, Math.min(.85, d - .3), k); }
  if (n >= 4 && !low) { if (wash) bed(c, x + .2, y + 1.1, w * .5, Math.max(.3, d - 1.25), k); else washing(c, x + .25, y + d - .08, w * .55, k); }
  if (!back && n >= 2) fence(c, x, y, w, d, true);
  if (ready && n >= 3) into(c, () => pic(c, hash(k + 8) > .5 ? 'bush' : 'bush2', x + w - .38, y + d - .12, false, .62)); }
