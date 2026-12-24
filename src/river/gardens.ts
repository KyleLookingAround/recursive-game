// What people put round their houses, painted into the river's ground: nothing in the first days, then flowers and a yard behind the
// house, each household's its own: vegetables, washing, a flower garden, fruit trees, a shed. The longer a house has been lived in, the more there is (`lived`, village.ts), so the
// oldest houses have the fullest gardens and the newest street is still bare. All of it stands still and costs a frame nothing.
import type { Ctx } from '../ui/canvas.ts';
import { COL, LOOK } from '../ui/colours.ts';
import { TS } from '../ui/layout.ts';
import { alpha, hash } from '../ui/paint.ts';
import { into, pic, ready } from '../study/folk.ts';
import { HOMES, lived, yardOf } from './village.ts';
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

/** A hedge, clipped low, where others have a fence. */
function hedge(c: Ctx, x: number, y: number, w: number, k: number) { for (const [dy, col, r] of [[.06, alpha('void', .4), .15], [0, COL.plant, .145], [-.05, COL.leaf, .1]] as [number, string, number][]) for (let i = .1; i < w; i += .17) dot(c, col, x + i, y + dy + .02 * hash(k + i * 60), r); }
/** A shed of planks, with a pitched roof. */
function shed(c: Ctx, x: number, y: number) { box(c, alpha('void', .4), x + .1, y - .1, .95, .2); box(c, L.rail, x, y - .42, .85, .46); for (let i = .16; i < .8; i += .17) box(c, L.post, x + i, y - .42, .025, .46); box(c, L.post, x + .3, y - .32, .26, .36); box(c, LOOK.river.roof[1], x - .06, y - .74, .97, .2); box(c, LOOK.river.roof[2], x - .06, y - .56, .97, .17); }
/** Logs, stacked for the winter. */
function logs(c: Ctx, x: number, y: number) { box(c, alpha('void', .35), x + .04, y, .62, .07); for (let j = 0; j < 3; j++) for (let i = 0; i < 5 - j; i++) { dot(c, COL.walnut, x + .07 + i * .125 + j * .06, y - .05 - j * .105, .065); dot(c, COL.tan, x + .07 + i * .125 + j * .06, y - .05 - j * .105, .04); } }

/** What each household likes: vegetables, washing on a lawn, flowers and a bench, fruit trees and a table, a shed and its logs. No two neighbours the same. */
const KINDS = 5, kindOf = (h: House) => kinds.get(h.x + ',' + h.y) ?? 0;
const kinds = (() => { const m = new Map<string, number>(); let was = -1; for (const h of [...HOMES].sort((a, b) => a.x - b.x)) { let k = Math.floor(hash(h.x * 13 + h.y * 7) * KINDS); if (k === was) k = (k + 1 + Math.floor(hash(h.x * 5) * (KINDS - 1))) % KINDS; m.set(h.x + ',' + h.y, k); was = k; } return m; })();

/** Everything round one house. `i`: its place in the order they fill. */
export function garden(c: Ctx, h: House, i: number): void { const n = lived(i), k = i * 37 + 5; if (n < 1) return; if (hash(k * 5) > .25 || n > 3) boxes(c, h, k); if (n >= 3 && hash(k * 3 + 1) > .6) bicycle(c, h.x + (h.model === 2 ? .98 : h.model === 1 ? 1.16 : 1.38), h.y + 1.5, i);
  const Y = yardOf(h); if (!Y || n < 2) return; const [x, y, w, d] = Y, back = y < h.y, kind = kindOf(h), deep = d >= 1.15, foot = y + d - .08, P = (name: string, px: number, py: number, s: number) => { if (ready) into(c, () => pic(c, name, px, py, false, s)); };
  if (back && kind !== 2 && kind !== 3) fence(c, x, y, w, d, false); else if (back && kind === 2) hedge(c, x, y + .05, w, k);
  if (kind === 0) { bed(c, x + .15, y + .22, w - (n >= 4 ? .9 : .3), Math.min(deep ? .85 : .5, d - .35), k); if (n >= 4) P('bush', x + w - .38, foot, .62); }
  else if (kind === 1) { washing(c, x + .2, y + Math.min(d - .1, .98), w * (n >= 3 ? .72 : .5), k); if (n >= 4 && deep) flowers(c, x + .2, foot, w * .5, k + 9); }
  else if (kind === 2) { flowers(c, x + .1, y + .42, w * .8, k); if (n >= 3) { flowers(c, x + .3, y + .62, w * .55, k + 20); P('bench', x + w * .5, foot, .62); } if (n >= 4) P('bush2', x + w - .2, foot - .1, .7); }
  else if (kind === 3) { P('tree' + (1 + i % 4), x + .4, foot - .35, .52); if (n >= 3) P('tree' + (1 + (i + 2) % 4), x + w - .35, foot - .5, .46); if (n >= 4 && deep) P('picnic', x + w * .52, foot + .1, .5); }
  else { shed(c, x + .18, y + Math.min(d - .15, 1)); if (n >= 3) logs(c, x + w - .85, foot); if (n >= 4 && deep) bed(c, x + 1.25, y + .22, w - 1.45, .5, k); }
  if (!back && kind !== 3) fence(c, x, y, w, d, true); }
