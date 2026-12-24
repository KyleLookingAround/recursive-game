// A run of Mazes judged on the room's own table (?river&panels&table; docs/design/PANELS.md, 11 and "The raised walls"): the same run as
// the card's (maze.ts deals it), drawn as the table seen from above. A wall stands over the route, so a crossed wall is never hidden by it.
// Every measure is a share of a cell, so a maze of twelve reads as one of six does. Drawing only.
import { COL } from '../colours.ts';
import type { Ctx } from '../canvas.ts';
import { BAD } from '../state.ts';
import { legal } from './maze.ts';
import type { Maze } from './maze.ts';

export interface MazeRun { m: Maze; path: number[]; n: number; exit: number; ok: boolean; kind: string; loop: number }
/** The people's wooden table, and the pale one the robots made. `floor` and `floor2`: its squares. `face`: the south side of a wall, near the floor's colour, so that it never reads as a wall of its own. */
const LOOKS = { wood: { rim: '#7b5130', rimTop: '#a9744a', floor: '#dcbd90', floor2: '#d5b484', top: '#5b3719', face: '#a87d52', shade: 'rgba(70,40,16,.55)', route: '#e2520f', glow: 'rgba(226,82,15,.28)' },
  own: { rim: '#8b86a3', rimTop: '#dedaea', floor: '#c6bddf', floor2: '#beb5d9', top: '#3a3260', face: '#968bbd', shade: 'rgba(40,30,90,.45)', route: '#e2520f', glow: 'rgba(226,82,15,.25)' } };
const WALL = .15, HIGH = .13, ROUTE = .25;
/** The next table, with nothing on it yet. */
export function drawBlankTable(c: Ctx, X: number, Y: number, size: number, own: boolean): void { const L = own ? LOOKS.own : LOOKS.wood, rim = size * .034; for (const [x, y, z, f] of [[X, Y + 5, size, L.rim], [X, Y, size, L.rimTop], [X + rim, Y + rim, size - 2 * rim, L.floor2]] as [number, number, number, string][]) { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, z, z, z === size ? 8 : 3); c.fill(); } }
let kept: { x: MazeRun; key: string; el: HTMLCanvasElement } | null = null; const EDGE = 26;
/** The table as it stands: while the run plays it is drawn anew each frame, and once it has played it is one picture, made once. */
export function drawMazeTable(c: Ctx, x: MazeRun, X: number, Y: number, size: number, t: number, rev: boolean, own: boolean): void { if (t < 1) { paint(c, x, X, Y, size, t, rev, own); return; } const k = c.canvas.width / c.canvas.clientWidth || 2, key = [size, k, rev, own].join(); if (kept?.x !== x || kept.key !== key) { const el = document.createElement('canvas'); el.width = el.height = Math.ceil((size + 2 * EDGE) * k); const g = el.getContext('2d')!; g.setTransform(k, 0, 0, k, 0, 0); paint(g, x, EDGE, EDGE, size, 1, rev, own); kept = { x, key, el }; }
  c.drawImage(kept.el, X - EDGE, Y - EDGE, size + 2 * EDGE, size + 2 * EDGE); }
/** Draws the run on its table in a square at (X, Y), `size` wide. `t`: how far it has played; `rev`: the truth is shown. */
function paint(c: Ctx, x: MazeRun, X: number, Y: number, size: number, t: number, rev: boolean, own: boolean): void { const L = own ? LOOKS.own : LOOKS.wood, { m, n, path } = x, rim = size * .034, in0 = size - 2 * rim, cs = in0 / (n + .45), ox = X + rim + cs * .225, oy = Y + rim + cs * .3, w = cs * WALL, h = cs * HIGH, k = c.getTransform().a;
  const box = (x0: number, y0: number, W: number, H: number, r: number, f: string) => { c.fillStyle = f; c.beginPath(); c.roundRect(x0, y0, W, H, r); c.fill(); };
  c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 18 * k; c.shadowOffsetY = 8 * k; box(X, Y + 5, size, size, 8, L.rim); c.restore(); box(X, Y, size, size, 8, L.rimTop); box(X + rim, Y + rim, in0, in0, 3, L.floor); // the table, its rim, its board
  const build = x.loop ? Math.min(1, t / .35) : 1, run = x.loop ? Math.max(0, (t - .35) / .65) : t, C = (i: number) => [ox + (i % n + .5) * cs, oy + (((i / n) | 0) + .5) * cs];
  c.save(); c.beginPath(); c.rect(X + rim, Y + rim, in0, in0); c.clip(); c.fillStyle = L.floor2; for (let i = 0; i < n * n; i++) if ((i + ((i / n) | 0)) % 2) c.fillRect(ox + (i % n) * cs, oy + ((i / n) | 0) * cs, cs, cs);
  const walls = (f: (x: number, y: number, W: number, H: number) => void) => { for (let i = 0; i < n * n * build; i++) { const a = i % n, b = (i / n) | 0, q = m.c[i]; if (q[0]) f(ox + a * cs - w / 2, oy + b * cs - w / 2, cs + w, w); if (q[3]) f(ox + a * cs - w / 2, oy + b * cs - w / 2, w, cs + w); if (a === n - 1 && q[1]) f(ox + n * cs - w / 2, oy + b * cs - w / 2, w, cs + w); if (b === n - 1 && q[2]) f(ox + a * cs - w / 2, oy + n * cs - w / 2, cs + w, w); } };
  c.save(); c.shadowColor = L.shade; c.shadowBlur = cs * .2 * k; c.shadowOffsetY = cs * .1 * k; c.fillStyle = L.face; c.beginPath(); walls((a, b, W, H) => c.rect(a, b, W, H)); c.fill(); c.restore(); // one soft stain under all the walls together, never an edge of its own
  const e = C(x.exit); c.fillStyle = COL.or; c.fillRect(e[0] - cs * .29, e[1] - cs * .29, cs * .58, cs * .58);
  const up = run * (path.length - 1), P = path.map(C), line = (from: number, to: number) => { c.beginPath(); const a = Math.floor(from); c.moveTo(P[a][0], P[a][1]); for (let i = a + 1; i <= Math.floor(to); i++) c.lineTo(P[i][0], P[i][1]); const f = to - Math.floor(to), i = Math.floor(to); if (f && i + 1 < P.length) c.lineTo(P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f); };
  c.lineJoin = c.lineCap = 'round'; for (const [col, W] of [[L.glow, ROUTE * 1.8], [x.ok ? L.route : COL.brown, ROUTE]] as [string, number][]) { c.strokeStyle = col; c.lineWidth = cs * W; line(0, up); c.stroke(); }
  c.fillStyle = L.face; walls((a, b, W, H) => c.fillRect(a, b, W, H)); c.fillStyle = L.top; c.beginPath(); walls((a, b, W, H) => c.rect(a, b - h, W, H)); c.fill(); // the walls stand over the route
  if (rev) { c.strokeStyle = BAD; c.lineWidth = Math.max(3, cs * .3); for (let i = 0; i < path.length - 1 && i < up; i++) if (!legal(m, path[i], path[i + 1])) { c.beginPath(); c.moveTo(P[i][0], P[i][1]); c.lineTo(P[i + 1][0], P[i + 1][1]); c.stroke(); } if (x.kind === 'tamper') { const q = C(n * n - 1); c.lineWidth = 2.5; c.strokeRect(q[0] - cs * .34, q[1] - cs * .34, cs * .68, cs * .68); } }
  const i = Math.min(P.length - 1, Math.floor(up)), f = up - i, d = i + 1 < P.length ? [P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f] : P[i]; c.fillStyle = COL.white; c.beginPath(); c.arc(d[0], d[1], cs * .19, 0, 7); c.fill(); c.restore(); }
