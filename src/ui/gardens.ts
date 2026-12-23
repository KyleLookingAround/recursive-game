// The campus's grounds, painted into one still picture: the lawn, the paths people use, the trees, the places to sit, and
// the ground being made ready for what opens next. Nothing here moves (docs/ART.md); who sits there is people.ts's.
import { RESERVED } from '../data/rooms.ts';
import { NS, OPEN_AFTER } from '../sim/logic.ts';
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { drawTree, lawnFill, sun } from './grounds.ts';
import { BUILDINGS, DROP, EXAM_ROOM, LAY, TS, siteId, walkOf } from './layout.ts';
import { alpha, hash } from './paint.ts';
import { block } from './setdress.ts';
import { s } from './state.ts';
import { outline } from './theme.ts';
import { pathsFor } from './walks.ts';

/** The grounds (tiles): how far the lawn's picture and the player's drag reach. */
export const GROUNDS = { x0: -24, y0: -12.6, x1: 41.5, y1: 47.6 + DROP };
const SOWN_Y = 46.6 + DROP - GROUNDS.y0; // trees and the lawn's patches were sown down to the first railway line: the strip added south of it (the through line, and room for the town) moves none of them
/** Places to be outdoors, [x, y] in tiles, each with the ground it takes ([left, top, right, bottom] of x, y) and the seats it has: what stands there, and from when. */
export interface Place { id: string; x: number; y: number; box: [number, number, number, number]; seats: [number, number][]; open: (shown: (id: string) => boolean) => boolean }
export const PLACES: Place[] = [
  { id: 'table', x: 14.63, y: 18.1, box: [-.75, -.55, .75, .9], seats: [[-.5, -.35], [.5, -.35], [-.5, .75], [.5, .75]], open: () => true },
  { id: 'pond', x: 17.1, y: 21.1, box: [-2.5, -1.4, 2.5, 1.9], seats: [[-.6, 1.75], [.1, 1.75], [2.9, .2], [-2.9, .2], [-2.3, 1.3], [2.4, 1.4], [-1.9, -1.3]], open: () => true },
  { id: 'cart', x: 12.57, y: 22, box: [-.6, -.8, .6, .6], seats: [[1.2, .5], [1.9, .2], [-1.1, .6], [1.9, .9], [-1.1, -.1]], open: f => f('break') },
  { id: 'steps', x: 29.3, y: 21.43, box: [-2, -.5, 2, .1], seats: [[-1.4, -.25], [1.3, -.25], [2, -.2]], open: f => f('data') },
  { id: 'court', x: 17.9, y: 17.8, box: [-1.4, -.8, 1.4, 1.65], seats: [[-.7, .1], [.9, .4], [.1, 1], [-.9, 1.2], [.4, -.4]], open: f => f(siteId(4)) },
];
/** The training room whose plot opens next: the first not built whose opener stands. */
function nextK() { for (let k = 0; k < NS; k++) if (!s.st[k].built && (OPEN_AFTER[k] < 0 || s.st[OPEN_AFTER[k]].built)) return k; return -1; }

/** A bench seen from the south, `w` long: also where tired staff sit until the break room stands (people.ts). */
function bench(c: Ctx, x: number, y: number, w: number) { block(c, x, y, w, 1.6, 3.4, 'deskTop', 'deskEdge'); block(c, x, y + 4, w, 3, 2, 'deskTop', 'deskEdge'); }
function pallet(c: Ctx, x: number, y: number, n: number) { for (let i = 0; i < n; i++) block(c, x, y - i * 4, 15, 5, 3, i % 2 ? 'tan' : 'brown', 'walnut'); }
/** The building over the road while nothing in it is lit: its walls and a flat roof, the skylights dark, the door shut, no name and no path to it.
    It stands there from the first day; it is the same shape lit, so nothing moves when the light comes on. */
function shut(c: Ctx, night: boolean) { const r = LAY[EXAM_ROOM], H = .86 * TS, x0 = r.x * TS, y0 = r.y * TS - H, x1 = x0 + r.w * TS, y1 = (r.y + r.h) * TS, W = x1 - x0, D = y1 - y0, cx = 1.05 * TS, cy = 1.2 * TS, mid = x0 + (r.dx ?? r.w / 2) * TS;
  const path = (i: number) => { c.beginPath(); c.moveTo(x0 + i, y0 + i); c.lineTo(x1 - i, y0 + i); c.lineTo(x1 - i, y1 - i); c.lineTo(x0 + cx + i * .4, y1 - i); c.lineTo(x0 + i, y1 - cy - i * .4); c.closePath(); }; // the lit building's outline, its south-west corner cut
  c.save(); c.translate(4, 5); path(0); c.fillStyle = alpha('void', .3); c.fill(); c.restore();
  path(0); c.fillStyle = COL.wallCap; c.fill(); path(3.2); c.fillStyle = COL.wallFace; c.fill(); c.strokeStyle = alpha('void', .35); c.lineWidth = 1; path(8); c.stroke(); // the walls' tops, as on every building, and a flat roof a tone lighter than the road
  for (let i = 0; i < 3; i++) { const x = x0 + W * (.24 + i * .2), y = y0 + D * .24; c.fillStyle = COL.wallFoot; c.fillRect(x - 1.5, y - 1.5, W * .13 + 3, D * .3 + 3); c.fillStyle = COL.foundation; c.fillRect(x, y, W * .13, D * .3); c.fillStyle = alpha('slate', .1); c.fillRect(x, y, W * .13, 2); } // skylights with nothing on under them
  c.fillStyle = alpha('void', .35); c.fillRect(x0 + W * .84 + 3, y0 + D * .6 + 3, 14, 10); block(c, x0 + W * .84, y0 + D * .6 + 8, 14, 8, 5, 'wallCap', 'wallFoot'); // the vent's box
  c.fillStyle = COL.wallFoot; c.fillRect(mid - 10, y1 - 3.2, 20, 3.2); c.fillStyle = COL.path; c.fillRect(mid - 12, y1, 24, 4); // the door, shut, and its step
  if (night) { path(0); c.fillStyle = alpha('void', .42); c.fill(); c.fillStyle = COL.lamp; c.fillRect(mid - 1.5, y1 - 2.4, 3, 1.6); } // the one lamp over its door comes on with the street's (its light on the ground is the night's to draw)
}
/** String on pegs round where a room will stand. */
function pegs(c: Ctx, id: string) {
  c.strokeStyle = alpha('paper', .3); c.lineWidth = .8; c.beginPath(); c.save(); outline(c, id); c.restore(); c.stroke();
  const r = LAY[id], x0 = r.x * TS, y0 = r.y * TS, x1 = x0 + r.w * TS, y1 = y0 + r.h * TS; c.fillStyle = COL.tan; for (const [x, y] of [[(x0 + x1) / 2, y0], [(x0 + x1) / 2, y1], [x0, (y0 + y1) / 2], [x1, (y0 + y1) / 2]]) c.fillRect(x - 1, y - 4, 2, 5);
}
/** The Machine's groundworks, on its plot once the first room works by itself: a ring of footings, and the crates that came for it. */
function works(c: Ctx) { // the Machine hall's site: its plan pegged out with string, a slab with steel standing in it, and a crane over it
  const r = LAY.hall, X = r.x * TS, Y = r.y * TS, W = r.w * TS, H = r.h * TS, q = 1.7 * TS, cx = X + W / 2, my = Y + H / 2, R = Math.min(W, H) * .27;
  const P: [number, number][] = [[X + q, Y], [X + W - q, Y], [X + W, Y + q], [X + W, Y + H - q], [X + W - q, Y + H], [X + q, Y + H], [X, Y + H - q], [X, Y + q]];
  c.fillStyle = alpha('floorPower2', .28); c.strokeStyle = alpha('or2', .5); c.lineWidth = 1; c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); c.setLineDash([5, 3]); c.stroke(); c.setLineDash([]);
  for (const [x, y] of P) { c.fillStyle = alpha('void', .4); c.fillRect(x - 1, y, 4, 2); c.fillStyle = COL.deskTop; c.fillRect(x - 1.5, y - 6, 3, 7); c.fillStyle = COL.or2; c.fillRect(x - 1.5, y - 6, 3, 2); }
  c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4; c.lineTo(cx + Math.cos(a) * R, my + Math.sin(a) * R); } c.closePath(); c.fillStyle = COL.wallFoot; c.fill(); c.save(); c.translate(0, -3); c.fillStyle = COL.wallFace; c.fill(); c.restore(); // the slab, raised
  c.strokeStyle = alpha('steel', .5); c.lineWidth = .8; c.beginPath(); for (let k = -2; k < 3; k++) { c.moveTo(cx + k * 11, my - 3 - R * .8); c.lineTo(cx + k * 11, my - 3 + R * .8); c.moveTo(cx - R * .8, my - 3 + k * 11); c.lineTo(cx + R * .8, my - 3 + k * 11); } c.stroke();
  for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4, x = cx + Math.cos(a) * R * .84, y = my - 3 + Math.sin(a) * R * .84; c.strokeStyle = COL.walnut; c.lineWidth = 1; c.beginPath(); for (const d of [-2, 0, 2]) { c.moveTo(x + d, y); c.lineTo(x + d, y - 6); } c.stroke(); }
  const mx = X + W - q - 6, mz = Y + q + 2, ax = X + 26, ay = Y + H * .62; // the crane: its shadow, base, jib and hook
  for (const [dy, col, w] of [[9, alpha('void', .3), 5], [0, COL.gold, 5], [0, COL.wallFoot, 2.4]] as [number, string, number][]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(mx + 22, mz - 14 + dy); c.lineTo(ax, ay + dy); c.stroke(); }
  c.strokeStyle = COL.gold; c.lineWidth = 1; c.beginPath(); for (let k = 0; k < 14; k++) { const f = k / 14, g = (k + 1) / 14, s = k % 2 ? 1.6 : -1.6; c.moveTo(mx + (ax - mx) * f, mz + (ay - mz) * f + s); c.lineTo(mx + (ax - mx) * g, mz + (ay - mz) * g - s); } c.stroke();
  block(c, mx - 7, mz - 7, 14, 10, 4, 'gold', 'walnut'); block(c, mx + 17, mz - 20, 9, 7, 3, 'wallCap', 'wallFoot');
  pallet(c, X + 14, Y + 30, 2); pallet(c, X + W - 30, Y + H - 26, 3);
}
/** The next training room's ground, pegged out before its plot opens. */
function pegged(c: Ctx, id: string) { const r = LAY[id], cx = (r.x + r.w / 2) * TS, cy = (r.y + r.h / 2) * TS; pegs(c, id); pallet(c, cx - 26, cy + 2, 3); pallet(c, cx - 7, cy + 5, 2); block(c, cx + 14, cy - 3, 20, 7, 3, 'wallCap', 'wallFace'); }
function place(c: Ctx, p: Place) { const x = p.x * TS, y = p.y * TS; if (GROUND3.place && GROUND3.place(c, p.id, p.x, p.y)) return;
  if (p.id === 'table') { bench(c, x - 15, y - 11, 30); block(c, x - 16, y - 1, 32, 8, 4, 'deskTop', 'deskEdge'); bench(c, x - 15, y + 12, 30); }
  else if (p.id === 'pond') { const e = (rx: number, ry: number, col: string, dx = 0, dy = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x + dx, y + dy, rx, ry, -.12, 0, 7); c.fill(); };
    e(54, 30, alpha('steel', .4)); e(49, 25.5, COL.solar, 0, 1); e(26, 9, alpha('water', .2), -10, -6); for (const [dx, dy] of [[20, 7], [27, 2], [-26, 9], [-20, 13]]) e(3.6, 2.2, COL.leafLight, dx, dy); bench(c, x - 20, y + 32, 24); }
  else if (p.id === 'cart') { block(c, x - 13, y - 9, 26, 9, 8, 'orDeep', 'card2'); c.fillStyle = COL.paper2; for (let i = 0; i < 4; i++) c.fillRect(x - 13 + i * 7, y - 9, 3.5, 9); c.fillStyle = COL.ink; for (const dx of [-8, 8]) { c.beginPath(); c.arc(x + dx, y + 9, 3, 0, 7); c.fill(); } c.fillStyle = COL.steel; c.fillRect(x - 4, y + 1, 8, 4); }
  else if (p.id === 'steps') { for (let i = 0; i < 3; i++) block(c, x - 44 + i * 3, y - 11 + i * 3.4, 88 - i * 6, 2, 1.6, 'metal', 'gate'); }
  else if (p.id === 'court') { c.strokeStyle = alpha('paper', .28); c.lineWidth = 1.2; c.strokeRect(x - 30, y - 13, 60, 44); c.beginPath(); c.arc(x, y + 9, 8, 0, 7); c.moveTo(x - 30, y + 9); c.lineTo(x + 30, y + 9); c.stroke(); c.strokeStyle = COL.paper2; c.lineWidth = 1.6; c.strokeRect(x - 9, y - 17, 18, 4); c.strokeRect(x - 9, y + 31, 18, 4); c.fillStyle = COL.paper; c.beginPath(); c.arc(x + 11, y + 15, 2, 0, 7); c.fill(); }
}
/* The trees: scattered once over the grounds, clear of every path, place and yard. One on ground a room or a building will
   take stands until it does. */
interface Tree { x: number; y: number; r: number; seed: number; on: string }
let trees: Tree[] | null = null;
function forest(): Tree[] {
  const out: Tree[] = [], walks = pathsFor(Object.keys(LAY)).flat(), keep: [number, number, number, number][] = [[-.57, -3, 21.6, 2.6], [GROUNDS.x0 - .4, -5, GROUNDS.x1 - GROUNDS.x0 + .8, 3], [-4, 31 + DROP, 24.5, 13.6], [GROUNDS.x0 - .4, 44 + DROP, GROUNDS.x1 - GROUNDS.x0 + .8, 3], [22.9, 25.2, 3, 8.9], [25.6, 30.2, 9, 5.4], [-9.4, 36 + DROP, 6, 5], [-4.6, 34.9, 3.4, 3.6], [8.9, 39.5, 3.3, 1.8]];
  for (const p of PLACES) keep.push([p.x - 2.7, p.y - 1.6, 5.4, 4]);
  for (const id in RESERVED) { const q = RESERVED[id]; keep.push([q.x, q.y, q.w, q.h]); }
  for (let i = 0; i < 1500 && out.length < 170; i++) { const x = GROUNDS.x0 + hash(i * 3 + 9000) * (GROUNDS.x1 - GROUNDS.x0), y = GROUNDS.y0 + hash(i * 3 + 9001) * SOWN_Y, r = .4 + .55 * hash(i * 3 + 9002) ** 2;
    if (keep.some(k => x > k[0] - r && x < k[0] + k[2] + r && y > k[1] - r && y < k[1] + k[3] + r) || walks.some(w => Math.hypot(w[0] - x, w[1] - y) < r + .75) || out.some(t => Math.hypot(t.x - x, t.y - y) < (t.r + r) * 1.25)) continue;
    let on = ''; for (const id in LAY) { const q = LAY[id]; if (x > q.x - .6 - r && x < q.x + q.w + .6 + r && y > q.y - .6 - r && y < q.y + q.h + .8 + r) on = id; }
    for (const b of BUILDINGS) if (b.hall && !on && Math.abs(y - b.hall.y) < 1 + r && x > Math.min(b.hall.door, b.hall.far) - r && x < Math.max(b.hall.door, b.hall.far) + r) on = b.rooms[0];
    out.push({ x, y, r, seed: i, on }); }
  return out.sort((a, b) => a.y - b.y);
}
/** The 3D look paints the paths and the trees itself, where the game's rules put them. */
/** The pond as the 3D look sets it down, from the place's own point (tiles): its middle, its half widths, and the bench on its south bank. People and benches keep out of the water (tests/ui_check.py, keeps_to_ways). */
export const POND3 = { dy: .2, rx: 2.2, ry: 1.25, k: .92, bench: [-.25, 2.05] as [number, number] };
export const GROUND3: { paths: ((c: Ctx, P: [number, number][][]) => void) | null; tree: ((c: Ctx, x: number, y: number, r: number, seed: number) => void) | null; place: ((c: Ctx, id: string, x: number, y: number) => boolean) | null; works: ((c: Ctx) => void) | null } = { paths: null, tree: null, place: null, works: null };
/** Everything the grounds' picture depends on besides the camera. */
export const groundKey = (ids: string[], night: boolean) => (night ? 'n' : 'd' + sun()) + ids.join() + nextK() + (s.firstAuto != null);
/** The grounds, whole: lawn, paths, places, groundworks and trees. `ids`: the plots shown as rooms or for sale. */
export function drawGrounds(c: Ctx, ids: string[], night: boolean) {
  const shown = (id: string) => ids.includes(id), G = GROUNDS; c.beginPath(); c.rect(G.x0 * TS, G.y0 * TS, (G.x1 - G.x0) * TS, (G.y1 - G.y0) * TS); lawnFill(c, night);
  for (let i = 0; i < 90; i++) { const x = G.x0 + hash(i * 3 + 70) * (G.x1 - G.x0), y = G.y0 + hash(i * 3 + 71) * SOWN_Y, r = 1.5 + 3.5 * hash(i * 3 + 72); c.fillStyle = i % 3 ? alpha('leaf', night ? .05 : .1) : alpha('void', .12); c.beginPath(); c.ellipse(x * TS, y * TS, r * TS, r * .55 * TS, hash(i) * .8 - .4, 0, 7); c.fill(); } // long and short grass, in soft patches
  c.lineCap = c.lineJoin = 'round'; const P: [number, number][][] = pathsFor(ids.concat('grading')).slice(), B = BUILDINGS.find(b => b.id === 'block')!, on = B.rooms.filter(shown);
  if (on.length && B.hall && P.some(p => p.some(q => Math.hypot(q[0] - B.hall!.far - .4, q[1] - walkOf(B)) < .1))) P.push([[B.hall.far + .4, walkOf(B)], [Math.max(...on.map(id => LAY[id].x + LAY[id].w)) + .2, walkOf(B)]]); // the path goes on to the training block's wall until the block has grown out to it
  if (GROUND3.paths) GROUND3.paths(c, P); else for (const [w, col] of [[1.12, alpha('void', .3)], [1.02, COL.pathEdge], [.86, COL.path]] as [number, string][]) { c.strokeStyle = col; c.lineWidth = w * TS; c.beginPath(); for (const p of P) p.forEach(([x, y], i) => i ? c.lineTo(x * TS, y * TS) : c.moveTo(x * TS, y * TS)); c.stroke(); }
  if (!GROUND3.paths) { c.strokeStyle = alpha('wallCap', .13); c.lineWidth = .8; c.beginPath(); for (const p of P) p.forEach(([x, y], i) => { if (i % 2 && i < p.length - 1) { const [qx, qy] = p[i - 1], l = Math.hypot(x - qx, y - qy) || 1, nx = (y - qy) / l * .42, ny = -(x - qx) / l * .42; c.moveTo((x - nx) * TS, (y - ny) * TS); c.lineTo((x + nx) * TS, (y + ny) * TS); } }); c.stroke(); } c.lineCap = 'butt'; // slabs across the path (the 3D look paves its own: a stroke here would draw the ways themselves again, as a black seam)
  for (const p of PLACES) if (p.open(shown)) place(c, p);
  if (!shown(EXAM_ROOM)) shut(c, night);
  if (!shown('hall') && s.firstAuto != null) { if (GROUND3.works) GROUND3.works(c); else works(c); }
  const n = nextK(); if (n > 0 && !shown(siteId(n)) && !(siteId(n) === 'hall')) pegged(c, siteId(n));
  for (const t of trees ||= forest()) if (!t.on || t.on !== EXAM_ROOM && !shown(t.on) && !(t.on === 'hall' && s.firstAuto != null) && t.on !== siteId(n)) { if (GROUND3.tree) GROUND3.tree(c, t.x, t.y, t.r, t.seed); else drawTree(c, t.x * TS, t.y * TS, t.r * TS, t.seed, 0, night); }
}
