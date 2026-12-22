// The campus's grounds, painted into one still picture: the lawn, the paths people use, the trees, the places to sit, and
// the ground being made ready for what opens next. Nothing here moves (docs/ART.md); who sits there is people.ts's.
import { RESERVED } from '../data/rooms.ts';
import { NS, OPEN_AFTER } from '../sim/logic.ts';
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { drawTree, lawnFill } from './grounds.ts';
import { BUILDINGS, DROP, LAY, TS, siteId } from './layout.ts';
import { alpha, hash } from './paint.ts';
import { block } from './setdress.ts';
import { s } from './state.ts';
import { outline } from './theme.ts';
import { pathsFor } from './walks.ts';

/** The grounds (tiles): how far the lawn's picture and the player's drag reach. */
export const GROUNDS = { x0: -19, y0: -12.6, x1: 39.5, y1: 46.6 + DROP };
/** Places to be outdoors, [x, y] in tiles, each with the seats it has: what stands there, and from when. */
export interface Place { id: string; x: number; y: number; seats: [number, number][]; open: (shown: (id: string) => boolean) => boolean }
export const PLACES: Place[] = [
  { id: 'table', x: 12.6, y: 13.1, seats: [[-.5, -.35], [.5, -.35], [-.5, .75], [.5, .75]], open: () => true },
  { id: 'pond', x: 16.6, y: 16.9, seats: [[-.6, 1.75], [.1, 1.75], [2.9, .2]], open: () => true },
  { id: 'cart', x: 12.2, y: 18.6, seats: [[1.2, .5], [1.9, .2], [-1.1, .6]], open: f => f('break') },
  { id: 'steps', x: 27.2, y: 17.1, seats: [[-1.4, -.25], [1.3, -.25], [2, -.2]], open: f => f('data') },
  { id: 'court', x: 19.4, y: 13.6, seats: [[-.7, .2], [.9, .6], [.1, 1.4]], open: f => f(siteId(4)) },
];
/** The training room whose plot opens next: the first not built whose opener stands. */
function nextK() { for (let k = 0; k < NS; k++) if (!s.st[k].built && (OPEN_AFTER[k] < 0 || s.st[OPEN_AFTER[k]].built)) return k; return -1; }

/** A bench seen from the south, `w` long: also where tired staff sit until the break room stands (people.ts). */
function bench(c: Ctx, x: number, y: number, w: number) { block(c, x, y, w, 1.6, 3.4, 'deskTop', 'deskEdge'); block(c, x, y + 4, w, 3, 2, 'deskTop', 'deskEdge'); }
function pallet(c: Ctx, x: number, y: number, n: number) { for (let i = 0; i < n; i++) block(c, x, y - i * 4, 15, 5, 3, i % 2 ? 'tan' : 'brown', 'walnut'); }
/** String on pegs round where a room will stand. */
function pegs(c: Ctx, id: string) {
  c.strokeStyle = alpha('paper', .3); c.lineWidth = .8; c.beginPath(); c.save(); outline(c, id); c.restore(); c.stroke();
  const r = LAY[id], x0 = r.x * TS, y0 = r.y * TS, x1 = x0 + r.w * TS, y1 = y0 + r.h * TS; c.fillStyle = COL.tan; for (const [x, y] of [[(x0 + x1) / 2, y0], [(x0 + x1) / 2, y1], [x0, (y0 + y1) / 2], [x1, (y0 + y1) / 2]]) c.fillRect(x - 1, y - 4, 2, 5);
}
/** The Machine's groundworks, on its plot once the first room works by itself: a ring of footings, and the crates that came for it. */
function works(c: Ctx) {
  const r = LAY.hall, X = r.x * TS, Y = r.y * TS, W = r.w * TS, H = r.h * TS, cx = X + W / 2, my = Y + H / 2, R = Math.min(W, H) * .3;
  c.fillStyle = alpha('void', .4); c.beginPath(); c.arc(cx, my + 2, R + 9, 0, 7); c.fill(); c.fillStyle = COL.floorPower2; c.beginPath(); c.arc(cx, my, R + 7, 0, 7); c.fill();
  c.fillStyle = COL.foundation; c.beginPath(); c.arc(cx, my, R - 3, 0, 7); c.fill(); c.strokeStyle = alpha('or2', .35); c.lineWidth = 1; c.setLineDash([3, 3]); c.beginPath(); c.arc(cx, my, R * .45, 0, 7); c.stroke(); c.setLineDash([]);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; block(c, cx + Math.cos(a) * (R + 2) - 3, my + Math.sin(a) * (R + 2) - 3, 6, 4, 3, 'wallCap', 'wallFoot'); }
  pallet(c, X + 14, Y + 28, 2); pallet(c, X + W - 30, Y + H - 24, 3);
}
/** The next training room's ground, pegged out before its plot opens. */
function pegged(c: Ctx, id: string) { const r = LAY[id], cx = (r.x + r.w / 2) * TS, cy = (r.y + r.h / 2) * TS; pegs(c, id); pallet(c, cx - 26, cy + 2, 3); pallet(c, cx - 7, cy + 5, 2); block(c, cx + 14, cy - 3, 20, 7, 3, 'wallCap', 'wallFace'); }
function place(c: Ctx, p: Place) { const x = p.x * TS, y = p.y * TS;
  if (p.id === 'table') { bench(c, x - 15, y - 11, 30); block(c, x - 16, y - 1, 32, 8, 4, 'deskTop', 'deskEdge'); bench(c, x - 15, y + 12, 30); }
  else if (p.id === 'pond') { const e = (rx: number, ry: number, col: string, dx = 0, dy = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x + dx, y + dy, rx, ry, -.12, 0, 7); c.fill(); };
    e(54, 30, alpha('steel', .4)); e(49, 25.5, COL.solar, 0, 1); e(26, 9, alpha('water', .2), -10, -6); for (const [dx, dy] of [[20, 7], [27, 2], [-26, 9], [-20, 13]]) e(3.6, 2.2, COL.leafLight, dx, dy); bench(c, x - 20, y + 32, 24); }
  else if (p.id === 'cart') { block(c, x - 13, y - 9, 26, 9, 8, 'orDeep', 'card2'); c.fillStyle = COL.paper2; for (let i = 0; i < 4; i++) c.fillRect(x - 13 + i * 7, y - 9, 3.5, 9); c.fillStyle = COL.ink; for (const dx of [-8, 8]) { c.beginPath(); c.arc(x + dx, y + 9, 3, 0, 7); c.fill(); } c.fillStyle = COL.steel; c.fillRect(x - 4, y + 1, 8, 4); }
  else if (p.id === 'steps') { for (let i = 0; i < 3; i++) block(c, x - 44 + i * 3, y - 11 + i * 3.4, 88 - i * 6, 2, 1.6, 'metal', 'gate'); }
  else if (p.id === 'court') { c.strokeStyle = alpha('paper', .28); c.lineWidth = 1.2; c.strokeRect(x - 30, y - 14, 60, 54); c.beginPath(); c.arc(x, y + 13, 9, 0, 7); c.moveTo(x - 30, y + 13); c.lineTo(x + 30, y + 13); c.stroke(); c.strokeStyle = COL.paper2; c.lineWidth = 1.6; c.strokeRect(x - 9, y - 18, 18, 5); c.strokeRect(x - 9, y + 39, 18, 5); c.fillStyle = COL.paper; c.beginPath(); c.arc(x + 11, y + 20, 2, 0, 7); c.fill(); }
}
/* The trees: scattered once over the grounds, clear of every path, place and yard. One on ground a room or a building will
   take stands until it does. */
interface Tree { x: number; y: number; r: number; seed: number; on: string }
let trees: Tree[] | null = null;
function forest(): Tree[] {
  const out: Tree[] = [], walks = pathsFor(Object.keys(LAY)).flat(), keep: [number, number, number, number][] = [[-.5, -3, 20, 2.6], [-19, -5, 60, 3], [-3.6, 35, 23.5, 13.6], [-19, 48, 60, 3], [19.8, 23, 5, 7.5], [24, 22.4, 9, 6], [-9, 40, 6, 5], [1.5, 32, 11, 4]];
  for (const p of PLACES) keep.push([p.x - 2.7, p.y - 1.6, 5.4, 4]);
  for (const id in RESERVED) { const q = RESERVED[id]; keep.push([q.x, q.y, q.w, q.h]); }
  for (let i = 0; i < 1500 && out.length < 170; i++) { const x = GROUNDS.x0 + hash(i * 3 + 9000) * (GROUNDS.x1 - GROUNDS.x0), y = GROUNDS.y0 + hash(i * 3 + 9001) * (GROUNDS.y1 - GROUNDS.y0), r = .4 + .55 * hash(i * 3 + 9002) ** 2;
    if (keep.some(k => x > k[0] - r && x < k[0] + k[2] + r && y > k[1] - r && y < k[1] + k[3] + r) || walks.some(w => Math.hypot(w[0] - x, w[1] - y) < r + .75) || out.some(t => Math.hypot(t.x - x, t.y - y) < (t.r + r) * 1.25)) continue;
    let on = ''; for (const id in LAY) { const q = LAY[id]; if (x > q.x - .6 - r && x < q.x + q.w + .6 + r && y > q.y - .6 - r && y < q.y + q.h + .8 + r) on = id; }
    for (const b of BUILDINGS) if (b.hall && !on && Math.abs(y - b.hall.y) < 1 + r && x > Math.min(b.hall.door, b.hall.far) - r && x < Math.max(b.hall.door, b.hall.far) + r) on = b.rooms[0];
    out.push({ x, y, r, seed: i, on }); }
  return out.sort((a, b) => a.y - b.y);
}
/** Everything the grounds' picture depends on besides the camera. */
export const groundKey = (ids: string[], night: boolean) => (night ? 'n' : 'd') + ids.join() + nextK() + (s.firstAuto != null);
/** The grounds, whole: lawn, paths, places, groundworks and trees. `ids`: the plots shown as rooms or for sale. */
export function drawGrounds(c: Ctx, ids: string[], night: boolean) {
  const shown = (id: string) => ids.includes(id), G = GROUNDS; c.beginPath(); c.rect(G.x0 * TS, G.y0 * TS, (G.x1 - G.x0) * TS, (G.y1 - G.y0) * TS); lawnFill(c, night);
  for (let i = 0; i < 90; i++) { const x = G.x0 + hash(i * 3 + 70) * (G.x1 - G.x0), y = G.y0 + hash(i * 3 + 71) * (G.y1 - G.y0), r = 1.5 + 3.5 * hash(i * 3 + 72); c.fillStyle = i % 3 ? alpha('leaf', night ? .05 : .1) : alpha('void', .12); c.beginPath(); c.ellipse(x * TS, y * TS, r * TS, r * .55 * TS, hash(i) * .8 - .4, 0, 7); c.fill(); } // long and short grass, in soft patches
  c.lineCap = c.lineJoin = 'round'; const P = pathsFor(ids.concat('grading')); for (const [w, col] of [[1.12, alpha('void', .3)], [1.02, COL.pathEdge], [.86, COL.path]] as [number, string][]) { c.strokeStyle = col; c.lineWidth = w * TS; c.beginPath(); for (const p of P) p.forEach(([x, y], i) => i ? c.lineTo(x * TS, y * TS) : c.moveTo(x * TS, y * TS)); c.stroke(); }
  c.strokeStyle = alpha('wallCap', .13); c.lineWidth = .8; c.beginPath(); for (const p of P) p.forEach(([x, y], i) => { if (i % 2 && i < p.length - 1) { const [qx, qy] = p[i - 1], l = Math.hypot(x - qx, y - qy) || 1, nx = (y - qy) / l * .42, ny = -(x - qx) / l * .42; c.moveTo((x - nx) * TS, (y - ny) * TS); c.lineTo((x + nx) * TS, (y + ny) * TS); } }); c.stroke(); c.lineCap = 'butt'; // slabs across the path
  for (const p of PLACES) if (p.open(shown)) place(c, p);
  if (!shown('hall') && s.firstAuto != null) works(c);
  const n = nextK(); if (n > 0 && !shown(siteId(n)) && !(siteId(n) === 'hall')) pegged(c, siteId(n));
  for (const t of trees ||= forest()) if (!t.on || !shown(t.on) && !(t.on === 'hall' && s.firstAuto != null) && t.on !== siteId(n)) drawTree(c, t.x * TS, t.y * TS, t.r * TS, t.seed, 0, night);
}
