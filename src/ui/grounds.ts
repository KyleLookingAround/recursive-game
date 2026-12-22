// The grounds round the lab: the lawn (one mown, tufted tile repeated), the trees, and the lamps that come on at dusk.
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { DROP, LAB_Y1, LAY, SHELL, SPINE, TS } from './layout.ts';
import { alpha, hash } from './paint.ts';
import { inView } from './still.ts';

const T = 132, Q = 2; // the lawn tile (world px) and its canvas px per world px
const tiles: (CanvasPattern | null)[] = [null, null];
function lawnTile(c: Ctx, dark: boolean): CanvasPattern {
  const el = document.createElement('canvas'); el.width = el.height = T * Q; const g = el.getContext('2d')!; g.scale(Q, Q);
  g.fillStyle = dark ? COL.grassNight : COL.grass; g.fillRect(0, 0, T, T);
  g.fillStyle = alpha('leaf', dark ? .06 : .13); g.fillRect(0, 0, T, T / 4); g.fillRect(0, T / 2, T, T / 4); // the mower's bands
  for (let i = 0; i < 260; i++) { const x = hash(i * 2 + 700) * T, y = hash(i * 2 + 701) * (T - 4), v = hash(i + 1700); g.fillStyle = v > .45 ? alpha('leaf', dark ? .22 : .42) : alpha('void', .35); g.fillRect(x, y, .9, 1.5 + v * 1.8); if (v > .8) g.fillRect(x + 1.6, y + .8, .9, 1.6); }
  const p = c.createPattern(el, 'repeat')!; p.setTransform(new DOMMatrix([1 / Q, 0, 0, 1 / Q, 0, 0])); return p;
}
/** The lawn over a box in world px, darker at night: only round the lab, which covers the rest (a pattern is dear to paint). */
export function drawLawn(c: Ctx, x: number, y: number, w: number, h: number, night: boolean) {
  const i = night ? 1 : 0, X0 = SHELL.x0 * TS + 2, X1 = SHELL.x1 * TS - 2, Y0 = SHELL.y0 * TS + 2, Y1 = SHELL.y1 * TS - 2; c.fillStyle = tiles[i] || (tiles[i] = lawnTile(c, night));
  c.fillRect(x, y, w, Y0 - y); c.fillRect(x, Y0, X0 - x, Y1 - Y0); c.fillRect(X1, Y0, x + w - X1, Y1 - Y0); c.fillRect(x, Y1, w, y + h - Y1);
}

/** Fills the current path with lawn (a courtyard inside the building). */
export function lawnFill(c: Ctx) { c.fillStyle = tiles[0] || (tiles[0] = lawnTile(c, false)); c.fill(); }
/** The trees that stand on a plot until it opens: a few, never the same twice. (x, y, w, h) in tiles; calls f(x, y, r, seed). */
export function grove(id: string, f: (x: number, y: number, r: number, seed: number) => void) {
  const p = LAY[id], n = Math.max(2, Math.round(p.w * p.h / 11)), sd = Math.round(p.x * 7 + p.y * 13);
  for (let i = 0; i < n; i++) f(p.x + .9 + (p.w - 1.8) * ((i + .5) / n * .8 + .2 * hash(sd + i * 3)), p.y + .9 + (p.h - 1.8) * hash(sd + i * 3 + 1), .42 + .4 * hash(sd + i * 3 + 2), sd + i);
}
/** One tree from above: a shadow on the lawn, a dark skirt, the crown in clumps, and light on its upper left. sw: its sway (px). */
export function drawTree(c: Ctx, x: number, y: number, r: number, seed: number, sw: number, night: boolean) {
  c.fillStyle = alpha('void', .4); c.beginPath(); c.ellipse(x + r * .25, y + r * .4, r * 1.05, r * .8, 0, 0, 7); c.fill();
  for (let k = 0; k < 3; k++) { c.fillStyle = k === 0 ? (night ? COL.treeNight : COL.tree) : k === 1 ? (night ? COL.leafNight : COL.leaf) : alpha(night ? 'leaf' : 'leafLight', night ? .35 : .55);
    const n = 6 - k, d = r * (.5 - k * .1), q = r * (.55 - k * .14), ox = sw * (.6 + k * .3) - k * r * .14, oy = -k * r * .16; c.beginPath();
    for (let i = 0; i < n; i++) { const a = i * 6.283 / n + hash(seed * 7 + k) * 6, X = x + ox + Math.cos(a) * d, Y = y + oy + Math.sin(a) * d; c.moveTo(X + q, Y); c.arc(X, Y, q * (.85 + .3 * hash(seed + i * 3 + k)), 0, 7); } c.fill(); }
}

/** The lamps along the street, the entrance path and the lab's south wall (tiles). */
const LAMPS = [[1.4, -2.7], [6, -2.7], [10.6, -2.7], [15.2, -2.7], [SPINE[0] - 1, -1.5], [SPINE[1] + 1.6, -1.5], [2, LAB_Y1 + 1.6], [11.6, LAB_Y1 + 1.6], [6, 38.6 + DROP], [18.8, 38.6 + DROP]];
/** Lamps, drawn over the night so they light it: a post by day, a pool of light on the ground from dusk (night 0..1). */
export function drawLamps(c: Ctx, night: number) {
  for (const [tx, ty] of LAMPS) { const x = tx * TS, y = ty * TS; if (!inView(x, y, 32)) continue;
    if (night > .05) for (const [r, a] of [[30, .05], [20, .07], [10, .12]]) { c.fillStyle = alpha('lamp', a * night + .012); c.beginPath(); c.ellipse(x, y + 2, r, r * .7, 0, 0, 7); c.fill(); }
    c.fillStyle = COL.gate; c.fillRect(x - .6, y - 7, 1.2, 9); c.fillStyle = night > .3 ? COL.lamp : COL.metal; c.fillRect(x - 2.2, y - 8.6, 4.4, 2); }
}
