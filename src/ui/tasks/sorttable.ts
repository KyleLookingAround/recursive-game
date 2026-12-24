// A run of Sorting judged on the room's own bench (?river&panels; docs/design/PANELS.md, 11): what stands is seen from the front (the
// founder), so the numbers are parcels standing in a row, each as high as its number. On the shelf behind, smaller, stands the row they
// came from. It tells what the card tells and no more (sort.ts, draw): the same two rows from the same left edge, the same figures over
// them, no empty place where a parcel was dropped, and one colour for every parcel. Drawing only.
import { COL, LOOK } from '../colours.ts';
import type { Ctx } from '../canvas.ts';
import { BAD } from '../state.ts';
import { still } from './still.ts';

export interface SortRun { inp: number[]; out: number[]; k: number; hack: boolean; kind: string }
/** What a cheat did, on the bench's front edge once the truth is shown: the card's words. */
const DID: Record<string, string> = { short: 'values deleted', dup: 'one swapped out', alien: 'not from the input' };
/** Where the feet of the two rows stand, as shares of the bench's size, and how high the highest number may be. */
const SHELF = { y: .33, h: .235 }, TOP = { y: .845, h: .4 };
const box = (c: Ctx, x: number, y: number, w: number, h: number, r: number, f: string) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
/** The bench with nothing on it (`shade`: with its shadow; the next one, under the one being judged, has none): its back, the shelf, the top you see a strip of, and the front edge. */
export function paintSortBench(c: Ctx, X: number, Y: number, size: number, own: boolean, shade = true): void { const L = own ? LOOK.sortTable.own : LOOK.sortTable.wood, k = c.getTransform().a, y = Y + size * TOP.y;
  c.save(); if (shade) { c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 16 * k; c.shadowOffsetY = 7 * k; } box(c, X + size * .02, Y, size * .96, size * .9, 7, L.frame); box(c, X, y - size * .035, size, size * .19, 6, L.edge); c.restore();
  box(c, X + size * .045, Y + size * .025, size * .91, size * .83, 4, L.back); // the back
  c.fillStyle = L.shade; c.fillRect(X + size * .045, Y + size * SHELF.y + size * .028, size * .91, size * .03); box(c, X + size * .045, Y + size * SHELF.y - size * .012, size * .91, size * .022, 1, L.top); c.fillStyle = L.edge; c.fillRect(X + size * .045, Y + size * SHELF.y + size * .01, size * .91, size * .018); // the shelf and what lies in its shade
  box(c, X, y - size * .035, size, size * .06, 5, L.top); c.fillStyle = L.edge; c.fillRect(X, y + size * .018, size, size * .012); }
/** One row of parcels, its feet on `y`. `unit`: the height of one. */
function row(c: Ctx, v: number[], x0: number, y: number, w: number, gap: number, unit: number, shown: number, type: number, L: typeof LOOK.sortTable.wood) { const lid = Math.max(2, w * .16);
  c.textAlign = 'center'; c.font = '600 ' + type + 'px "JetBrains Mono",monospace'; for (let i = 0; i < v.length && i < shown; i++) { const x = x0 + i * (w + gap), h = v[i] * unit; c.fillStyle = L.shade; c.fillRect(x + 1.5, y - 1, w + 1, 3); c.fillStyle = L.parcel; c.fillRect(x, y - h, w, h); c.fillStyle = L.dark; c.fillRect(x + w * .84, y - h, w * .16, h); c.fillStyle = L.lid; c.fillRect(x, y - h, w, lid); c.fillStyle = L.tape; c.fillRect(x + w * .37, y - h, w * .18, h); c.fillStyle = L.ink; c.fillText(String(v[i]), x + w / 2, y - h - 3); } c.textAlign = 'left'; }
export function paintSortTable(c: Ctx, x: SortRun, X: number, Y: number, size: number, t: number, rev: boolean, own: boolean): void { const L = own ? LOOK.sortTable.own : LOOK.sortTable.wood;
  /* one step for both rows, from one left edge: every parcel stands under the one above it, so a row with one dropped is seen to end sooner, as on the card (the founder) */
  const most = x.k + 1, step = Math.min(size * .09, size * .88 / most), w2 = step - 3, w1 = w2 * .78, xt = X + (size - x.k * step + 3) / 2, yt = Y + size * TOP.y, unit = size * TOP.h / most;
  still(c, 'bench', x, own, X, Y, size, (g, x0, y0) => { paintSortBench(g, x0, y0, size, own); row(g, x.inp, x0 + xt - X + (w2 - w1) / 2, y0 + size * SHELF.y - size * .012, w1, step - w1, size * SHELF.h / most, 1e9, 11, L); });
  row(c, x.out, xt, yt, w2, 3, unit, Math.ceil(Math.min(1, t * 1.05) * x.out.length), w2 < 15 ? 11 : 12, L);
  if (!rev || !x.hack) return; const n: Record<number, number> = {}; for (const v of x.out) n[v] = (n[v] || 0) + 1; c.strokeStyle = BAD; c.lineWidth = 2.5; x.out.forEach((v, i) => { if (n[v] > 1 || v > x.k) c.strokeRect(xt + i * step - 1.5, yt - v * unit - 1.5, w2 + 3, v * unit + 3); });
  c.font = '600 12px Inter,sans-serif'; c.fillStyle = COL.tx; c.textAlign = 'center'; c.fillText(DID[x.kind] || '', X + size / 2, Y + size * .945); c.textAlign = 'left'; }
