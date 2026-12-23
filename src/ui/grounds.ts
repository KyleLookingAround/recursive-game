// The grounds round the lab: the lawn (one tufted tile repeated), the trees, and the lamps that come on at dusk.
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { DROP, GATE_X, TS } from './layout.ts';
import { alpha, hash } from './paint.ts';
import { inView } from './still.ts';

const T = 132, Q = 2; // the lawn tile (world px) and its canvas px per world px
const tiles: (CanvasPattern | null)[] = [];
/** How high the sun is by the lab's clock, 0 (morning, evening) to 3 (midday): the grass brightens with it. */
export function sun(): number { const d = new Date(), h = d.getHours() + d.getMinutes() / 60; return Math.round(3 * Math.max(0, Math.sin((h - 6) / 12 * Math.PI))); }
function lawnTile(c: Ctx, dark: boolean, lit: number): CanvasPattern {
  const el = document.createElement('canvas'); el.width = el.height = T * Q; const g = el.getContext('2d')!; g.scale(Q, Q);
  g.fillStyle = dark ? COL.grassNight : COL.grass; g.fillRect(0, 0, T, T); if (lit) { g.fillStyle = alpha('leafLight', .06 * lit); g.fillRect(0, 0, T, T); }
  for (let i = 0; i < 260; i++) { const x = hash(i * 2 + 700) * T, y = hash(i * 2 + 701) * (T - 4), v = hash(i + 1700); g.fillStyle = v > .45 ? alpha('leaf', dark ? .22 : .42) : alpha('void', .35); g.fillRect(x, y, .9, 1.5 + v * 1.8); if (v > .8) g.fillRect(x + 1.6, y + .8, .9, 1.6); }
  const p = c.createPattern(el, 'repeat')!; p.setTransform(new DOMMatrix([1 / Q, 0, 0, 1 / Q, 0, 0])); return p;
}
/** The lawn beyond the grounds' picture: only round it (a pattern is dear to paint). (x, y, w, h) the whole view, (X0..Y1) the picture, world px. */
export function drawLawn(c: Ctx, x: number, y: number, w: number, h: number, X0: number, Y0: number, X1: number, Y1: number, night: boolean) {
  c.beginPath(); for (const [a, b, p, q] of [[x, y, w, Y0 - y], [x, Y0, X0 - x, Y1 - Y0], [X1, Y0, x + w - X1, Y1 - Y0], [x, Y1, w, y + h - Y1]]) c.rect(a, b, p, q); lawnFill(c, night);
}
/** Fills the current path with lawn, darker at night. */
export function lawnFill(c: Ctx, night: boolean) { const lit = night ? 0 : sun(), i = night ? 4 : lit; c.fillStyle = tiles[i] || (tiles[i] = lawnTile(c, night, lit)); c.fill(); }
/** One tree from above: a shadow on the lawn, a dark skirt, the crown in clumps, and light on its upper left. sw: its sway (px). */
export function drawTree(c: Ctx, x: number, y: number, r: number, seed: number, sw: number, night: boolean) {
  c.fillStyle = alpha('void', .4); c.beginPath(); c.ellipse(x + r * .25, y + r * .4, r * 1.05, r * .8, 0, 0, 7); c.fill();
  for (let k = 0; k < 3; k++) { c.fillStyle = k === 0 ? (night ? COL.treeNight : COL.tree) : k === 1 ? (night ? COL.leafNight : COL.leaf) : alpha(night ? 'leaf' : 'leafLight', night ? .35 : .55);
    const n = 6 - k, d = r * (.5 - k * .1), q = r * (.55 - k * .14), ox = sw * (.6 + k * .3) - k * r * .14, oy = -k * r * .16; c.beginPath();
    for (let i = 0; i < n; i++) { const a = i * 6.283 / n + hash(seed * 7 + k) * 6, X = x + ox + Math.cos(a) * d, Y = y + oy + Math.sin(a) * d; c.moveTo(X + q, Y); c.arc(X, Y, q * (.85 + .3 * hash(seed + i * 3 + k)), 0, 7); } c.fill(); }
}

/** The lamps along the street and the paths (tiles). */
export const LAMPS = [[1.44, -2.7], [6.18, -2.7], [10.92, -2.7], [15.66, -2.7], [GATE_X - 1, -1.5], [11.95, 14.02], [14.11, 17.84], [19.16, 20.21], [-2.49, 14.45], [-2.95, 21.23], [21.2, 29], [21.8, 19.03], [-5, 8.77], [7.55, 31.5 + DROP], [14.55, 38.6 + DROP]];
/** Lamps, drawn over the night so they light it: a post by day, a pool of light on the ground from dusk (night 0..1). */
/** The 3D look stands its own posts, and lights the night itself. */
export const LAMP3: { draw: ((c: Ctx, x: number, y: number) => void) | null } = { draw: null };
export function drawLamps(c: Ctx, night: number) {
  for (const [tx, ty] of LAMPS) { const x = tx * TS, y = ty * TS; if (!inView(x, y, 32)) continue; if (LAMP3.draw) { LAMP3.draw(c, tx, ty); continue; }
    if (night > .05) for (const [r, a] of [[30, .05], [20, .07], [10, .12]]) { c.fillStyle = alpha('lamp', a * night + .012); c.beginPath(); c.ellipse(x, y + 2, r, r * .7, 0, 0, 7); c.fill(); }
    c.fillStyle = COL.gate; c.fillRect(x - .6, y - 7, 1.2, 9); c.fillStyle = night > .3 ? COL.lamp : COL.metal; c.fillRect(x - 2.2, y - 8.6, 4.4, 2); }
}
