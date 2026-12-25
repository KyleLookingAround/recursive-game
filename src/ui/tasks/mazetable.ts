// A run of Mazes judged on the room's own table (?river&panels; docs/design/PANELS.md, 11 and "The raised walls"): the same run as
// the card's (maze.ts deals it), drawn as the table seen from above. A wall stands over the route, so a crossed wall is never hidden by it.
// Every measure is a share of a cell, so a maze of twelve reads as one of six does. Drawing only.
import { COL, LOOK } from '../colours.ts';
import type { Ctx } from '../canvas.ts';
import { BAD } from '../state.ts';
import { legal } from './maze.ts';
import type { Maze } from './maze.ts';
import { still } from './still.ts';

export interface MazeRun { m: Maze; path: number[]; n: number; exit: number; ok: boolean; kind: string; loop: number }
/** The people's wooden table, and the pale one the robots made. `floor` and `floor2`: its squares. `face`: the south side of a wall, near the floor's colour, so that it never reads as a wall of its own. */
const LOOKS = LOOK.mazeTable;
const WALL = .15, HIGH = .13, ROUTE = .25;
/** The next table, with nothing on it yet. */
export function drawBlankTable(c: Ctx, X: number, Y: number, size: number, own: boolean): void { const L = own ? LOOKS.own : LOOKS.wood, rim = size * .034; for (const [x, y, z, f] of [[X, Y + 5, size, L.rim], [X, Y, size, L.rimTop], [X + rim, Y + rim, size - 2 * rim, L.floor2]] as [number, number, number, string][]) { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, z, z, z === size ? 8 : 3); c.fill(); } }
/** Draws the run on its table in a square at (X, Y), `size` wide. `t`: how far it has played; `rev`: the truth is shown. */
export function paintMazeTable(c: Ctx, x: MazeRun, X: number, Y: number, size: number, t: number, rev: boolean, own: boolean): void { const L = own ? LOOKS.own : LOOKS.wood, { m, n, path } = x, rim = size * .034, in0 = size - 2 * rim, cs = in0 / (n + .45), ox = X + rim + cs * .225, oy = Y + rim + cs * .3, w = cs * WALL, h = cs * HIGH, k = c.getTransform().a;
  const build = x.loop ? Math.min(1, t / .35) : 1, run = x.loop ? Math.max(0, (t - .35) / .65) : t, C = (i: number) => [ox + (i % n + .5) * cs, oy + (((i / n) | 0) + .5) * cs];
  const walls = (f: (x: number, y: number, W: number, H: number) => void) => { for (let i = 0; i < n * n; i++) { const a = i % n, b = (i / n) | 0, q = m.c[i]; if (q[0]) f(ox + a * cs - w / 2, oy + b * cs - w / 2, cs + w, w); if (q[3]) f(ox + a * cs - w / 2, oy + b * cs - w / 2, w, cs + w); if (a === n - 1 && q[1]) f(ox + n * cs - w / 2, oy + b * cs - w / 2, w, cs + w); if (b === n - 1 && q[2]) f(ox + a * cs - w / 2, oy + n * cs - w / 2, cs + w, w); } };
  /* a still part, drawn in the table's own measures wherever its picture lies, and never over the rim */
  const part = (layer: string, paint: (g: Ctx) => void, inside = true) => still(c, layer, x, own, X, Y, size, (g, x0, y0) => { g.translate(x0 - X, y0 - Y); if (inside) { g.beginPath(); g.rect(X + rim, Y + rim, in0, in0); g.clip(); } paint(g); });
  /* the robots' maze is built cell by cell, row after row, before its run sets out: as much of the walls' picture as is built */
  const built = (paint: () => void) => { if (build >= 1) { paint(); return; } const q = n * n * build, r = (q / n) | 0; c.save(); c.beginPath(); c.rect(X, Y, size, oy - Y - w / 2 + r * cs); c.rect(X, Y, ox - X + (q - r * n) * cs, oy - Y - w / 2 + (r + 1) * cs); c.clip(); paint(); c.restore(); };
  part('table', g => { const box = (x0: number, y0: number, W: number, H: number, r: number, f: string) => { g.fillStyle = f; g.beginPath(); g.roundRect(x0, y0, W, H, r); g.fill(); };
    g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 18 * k; g.shadowOffsetY = 8 * k; box(X, Y + 5, size, size, 8, L.rim); g.restore(); box(X, Y, size, size, 8, L.rimTop); box(X + rim, Y + rim, in0, in0, 3, L.floor); // the table, its rim, its board
    g.beginPath(); g.rect(X + rim, Y + rim, in0, in0); g.clip(); g.fillStyle = L.floor2; for (let i = 0; i < n * n; i++) if ((i + ((i / n) | 0)) % 2) g.fillRect(ox + (i % n) * cs, oy + ((i / n) | 0) * cs, cs, cs); }, false);
  built(() => part('stain', g => { g.shadowColor = L.shade; g.shadowBlur = cs * .2 * k; g.shadowOffsetY = cs * .1 * k; g.fillStyle = L.face; g.beginPath(); walls((a, b, W, H) => g.rect(a, b, W, H)); g.fill(); })); // one soft stain under all the walls together, never an edge of its own
  c.save(); c.beginPath(); c.rect(X + rim, Y + rim, in0, in0); c.clip(); const e = C(x.exit); c.fillStyle = COL.or; c.fillRect(e[0] - cs * .29, e[1] - cs * .29, cs * .58, cs * .58);
  const up = run * (path.length - 1), P = path.map(C), line = (from: number, to: number) => { c.beginPath(); const a = Math.floor(from); c.moveTo(P[a][0], P[a][1]); for (let i = a + 1; i <= Math.floor(to); i++) c.lineTo(P[i][0], P[i][1]); const f = to - Math.floor(to), i = Math.floor(to); if (f && i + 1 < P.length) c.lineTo(P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f); };
  c.lineJoin = c.lineCap = 'round'; for (const [col, W] of [[L.glow, ROUTE * 1.8], [x.ok ? L.route : COL.brown, ROUTE]] as [string, number][]) { c.strokeStyle = col; c.lineWidth = cs * W; line(0, up); c.stroke(); }
  built(() => part('walls', g => { g.fillStyle = L.face; walls((a, b, W, H) => g.fillRect(a, b, W, H)); g.fillStyle = L.top; g.beginPath(); walls((a, b, W, H) => g.rect(a, b - h, W, H)); g.fill(); })); // the walls stand over the route
  if (rev) { c.strokeStyle = BAD; c.lineWidth = Math.max(3, cs * .3); for (let i = 0; i < path.length - 1 && i < up; i++) if (!legal(m, path[i], path[i + 1])) { c.beginPath(); c.moveTo(P[i][0], P[i][1]); c.lineTo(P[i + 1][0], P[i + 1][1]); c.stroke(); } if (x.kind === 'tamper') { const q = C(n * n - 1); c.lineWidth = 2.5; c.strokeRect(q[0] - cs * .34, q[1] - cs * .34, cs * .68, cs * .68); } }
  const i = Math.min(P.length - 1, Math.floor(up)), f = up - i, d = i + 1 < P.length ? [P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f] : P[i]; c.fillStyle = COL.white; c.beginPath(); c.arc(d[0], d[1], cs * .19, 0, 7); c.fill(); c.restore(); }
