// The ground no room stands on yet, plot by plot (docs/ART.md): a courtyard inside the building, garden outside it. Each
// has something the lab's people would use or that says what comes next, and it makes way when the plot opens. All still.
import { NS, OPEN_AFTER } from '../sim/logic.ts';
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { drawTree, lawnFill } from './grounds.ts';
import { LAY, SHELL, TS, doorOf, indoors, siteId } from './layout.ts';
import { alpha, hash } from './paint.ts';
import { block, plant } from './setdress.ts';
import { s } from './state.ts';
import { outline } from './theme.ts';

type Tree = (x: number, y: number, r: number, seed: number) => void; // world px
/** What a plot's ground holds: the Machine's groundworks, the next room's foundations, or a place to be outdoors. */
type Yard = 'works' | 'next' | 'bikes' | 'bench' | 'table' | 'beds' | 'pond' | 'trees';
const KIND: Record<string, Yard> = { hall: 'works', break: 'bench', power: 'bikes', lounge: 'table', data: 'beds', cooling: 'pond', servers: 'table' };
const ROTA: Yard[] = ['trees', 'table', 'beds', 'trees', 'bench', 'pond'];
/** The training room whose plot opens next: the first not built whose opener stands, or is itself the next. */
function nextK() { for (let k = 0; k < NS; k++) if (!s.st[k].built && (OPEN_AFTER[k] < 0 || s.st[OPEN_AFTER[k]].built)) return k; return -1; }
const yardOf = (id: string): Yard => KIND[id] || (id === siteId(nextK()) ? 'next' : ROTA[+id.slice(1) % ROTA.length] || 'trees');
/** What the yards look like now, for the building's cached picture. */
export const yardKey = () => 'y' + nextK();

/** A bench seen from the south, `w` long: also where tired staff sit until the break room stands (people.ts). */
function bench(c: Ctx, x: number, y: number, w: number) { block(c, x, y, w, 1.6, 3.4, 'deskTop', 'deskEdge'); block(c, x, y + 4, w, 3, 2, 'deskTop', 'deskEdge'); }
function pallet(c: Ctx, x: number, y: number, n: number) { for (let i = 0; i < n; i++) block(c, x, y - i * 4, 15, 5, 3, i % 2 ? 'tan' : 'brown', 'walnut'); }
function stones(c: Ctx, x0: number, y0: number, x1: number, y1: number, sd: number) { // a stepping-stone path
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 7)); c.fillStyle = alpha('steel', .38); c.beginPath();
  for (let i = 0; i <= n; i++) { const f = i / n, x = x0 + (x1 - x0) * f + (hash(sd + i) - .5) * 3, y = y0 + (y1 - y0) * f + (hash(sd + i + 50) - .5) * 2; c.moveTo(x + 3, y); c.ellipse(x, y, 3, 2, 0, 0, 7); } c.fill();
}
/** String on pegs round where a room will stand. */
function pegs(c: Ctx, id: string) {
  c.strokeStyle = alpha('paper', .3); c.lineWidth = .8; c.beginPath(); c.save(); outline(c, id); c.restore(); c.stroke();
  const r = LAY[id], x0 = r.x * TS, y0 = r.y * TS, x1 = x0 + r.w * TS, y1 = y0 + r.h * TS; c.fillStyle = COL.tan; for (const [x, y] of [[(x0 + x1) / 2, y0], [(x0 + x1) / 2, y1], [x0, (y0 + y1) / 2], [x1, (y0 + y1) / 2]]) c.fillRect(x - 1, y - 4, 2, 5);
}
/** Draws plot `id`'s ground: its things and its trees. `inside`: as a courtyard of the building. */
function ground(c: Ctx, id: string, inside: boolean, tree: Tree) {
  const r = LAY[id], X = r.x * TS, Y = r.y * TS, W = Math.min(r.w * TS, inside ? (SHELL.x1 - r.x) * TS - 6 : 1e9), H = Math.min(r.h * TS, inside ? (SHELL.y1 - r.y) * TS - 12 : 1e9), cx = X + W / 2, cy = Y + H / 2, sd = Math.round(r.x * 7 + r.y * 13), k = yardOf(id);
  const door = doorOf(id), gate = r.door === 'top' ? Y + 6 : Y + H - 6; // paths come in where the door will be
  if (inside) { const m = 5; c.fillStyle = COL.wallFoot; c.beginPath(); c.roundRect(X + m - 2.5, Y + m - 2.5, W - 2 * m + 5, H - 2 * m + 5, 9); c.fill();
    c.beginPath(); c.roundRect(X + m, Y + m, W - 2 * m, H - 2 * m, 7); lawnFill(c); c.strokeStyle = alpha('steel', .28); c.lineWidth = 1; c.stroke(); }
  if (k === 'works') { // the Machine's groundworks, years early: a ring of footings on the centre line, and the crates that came for it
    const R = Math.min(W, H) * .33, my = Y + Math.min(H / 2, r.h * TS / 2); if (H < 60) { tree(cx, cy, 11, sd); return; }
    c.fillStyle = alpha('void', .4); c.beginPath(); c.ellipse(cx, my + 2, R + 9, R + 9, 0, 0, 7); c.fill(); c.fillStyle = COL.floorPower2; c.beginPath(); c.arc(cx, my, R + 7, 0, 7); c.fill();
    c.fillStyle = COL.foundation; c.beginPath(); c.arc(cx, my, R - 3, 0, 7); c.fill(); c.strokeStyle = alpha('or2', .35); c.lineWidth = 1; c.setLineDash([3, 3]); c.beginPath(); c.arc(cx, my, R * .45, 0, 7); c.stroke(); c.setLineDash([]);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; block(c, cx + Math.cos(a) * (R + 2) - 3, my + Math.sin(a) * (R + 2) - 3, 6, 4, 3, 'wallCap', 'wallFoot'); }
    if (H > 150) { pallet(c, X + 14, Y + 26, 2); pallet(c, X + W - 30, Y + H - 22, 3); stones(c, cx, Y + 8, cx, my - R - 10, sd); tree(X + W - 22, Y + 28, 10, sd); tree(X + 22, Y + H - 26, 12, sd + 1); }
    return; }
  if (k === 'next') { if (!inside) pegs(c, id); pallet(c, cx - 26, cy + 2, 3); pallet(c, cx - 7, cy + 5, 2); block(c, cx + 14, cy - 3, 20, 7, 3, 'wallCap', 'wallFace'); stones(c, door.x * TS, gate, cx, cy + 14, sd); tree(X + W - 18, Y + 20, 9, sd); return; }
  stones(c, Math.min(door.x * TS, X + W - 10), gate, cx, cy + (r.door === 'top' ? -8 : 10), sd);
  if (k === 'bikes') { const n = 4, x0 = cx - 24; c.strokeStyle = COL.steel; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x0 - 3, cy - 5); c.lineTo(x0 + n * 13, cy - 5); c.stroke();
    for (let i = 0; i < n; i++) { const x = x0 + i * 13 + 3, col = [COL.or2, COL.slate, COL.data, COL.gold][i]; c.strokeStyle = COL.ink; c.lineWidth = 1.1; c.beginPath(); c.arc(x, cy - 3, 3, 0, 7); c.moveTo(x + 3, cy + 7); c.arc(x, cy + 7, 3, 0, 7); c.stroke(); c.strokeStyle = col; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, cy - 3); c.lineTo(x, cy + 7); c.moveTo(x - 2.5, cy + 4); c.lineTo(x + 2.5, cy + 4); c.stroke(); }
    tree(X + W - 18, Y + 20, 9, sd); }
  else if (k === 'bench') { bench(c, cx - 30, cy, 26); bench(c, cx + 4, cy, 26); plant(c, cx, cy + 6, 4.5, sd); tree(cx - 20, cy - 16, 12, sd); tree(cx + 24, cy - 18, 9, sd + 1); }
  else if (k === 'table') { bench(c, cx - 13, cy - 12, 26); block(c, cx - 14, cy - 3, 28, 7, 4, 'deskTop', 'deskEdge'); bench(c, cx - 13, cy + 9, 26); tree(X + 20, Y + 22, 11, sd); tree(X + W - 20, Y + H - 24, 8, sd + 1); }
  else if (k === 'beds') { for (let i = 0; i < 3; i++) { const x = cx - 38 + i * 27, y = cy - 10; block(c, x, y, 22, 17, 3, 'walnut', 'hairDark'); c.fillStyle = COL.hairDark; c.fillRect(x + 1.5, y + 1.5, 19, 14); for (let j = 0; j < 8; j++) { c.fillStyle = (j + i) % 3 ? COL.plant : COL.leafLight; c.beginPath(); c.arc(x + 4 + (j % 4) * 4.7, y + 5 + ((j / 4) | 0) * 7, 1.7 + hash(sd + i * 9 + j), 0, 7); c.fill(); } } tree(X + W - 18, Y + H - 22, 8, sd); }
  else if (k === 'pond') { c.fillStyle = alpha('steel', .45); c.beginPath(); c.ellipse(cx, cy, 27, 14, 0, 0, 7); c.fill(); c.fillStyle = COL.solar; c.beginPath(); c.ellipse(cx, cy + .5, 24, 11.5, 0, 0, 7); c.fill(); c.fillStyle = alpha('water', .22); c.beginPath(); c.ellipse(cx - 5, cy - 3, 13, 4, 0, 0, 7); c.fill();
    for (const [dx, dy] of [[9, 3], [13, 0], [-12, 4]]) { c.fillStyle = COL.leafLight; c.beginPath(); c.ellipse(cx + dx, cy + dy, 2.4, 1.5, 0, 0, 7); c.fill(); } bench(c, cx - 12, cy + 20, 24); tree(X + 18, Y + 22, 10, sd); }
  else for (let i = 0; i < 3; i++) tree(X + 18 + (W - 36) * (i + .5) / 3, Y + 20 + (H - 40) * hash(sd + i * 3 + 1), 8 + 6 * hash(sd + i * 3 + 2), sd + i);
}
/** The courtyards inside the building, for its standing picture. */
export function drawCourts(c: Ctx, shown: (id: string) => boolean) {
  for (const id in LAY) if (LAY[id].y >= 0 && !shown(id) && indoors(id)) ground(c, id, true, (x, y, r, sd) => drawTree(c, x, y, r, sd, 0, false));
}
/** The gardens on the ground the building hasn't reached, under the night like all the grounds. */
export function drawYards(c: Ctx, shown: (id: string) => boolean, sway: (i: number) => number, night: boolean, seen: (x: number, y: number, r: number) => boolean) {
  for (const id in LAY) { const r = LAY[id]; if (r.y < 0 || shown(id) || indoors(id) || !seen((r.x + r.w / 2) * TS, (r.y + r.h / 2) * TS, r.w * TS * .7)) continue; ground(c, id, false, (x, y, R, sd) => drawTree(c, x, y, R, sd, sway(sd), night)); }
}
/** A plain lawn court (the second building's reserved plots). (x, y, w, h) in world px. */
export function court(c: Ctx, x: number, y: number, w: number, h: number, sd: number) {
  c.fillStyle = COL.wallFoot; c.beginPath(); c.roundRect(x + 2.5, y + 2.5, w - 5, h - 5, 9); c.fill(); c.beginPath(); c.roundRect(x + 5, y + 5, w - 10, h - 10, 7); lawnFill(c); c.strokeStyle = alpha('steel', .28); c.lineWidth = 1; c.stroke();
  bench(c, x + w / 2 - 13, y + h / 2 + 4, 26); drawTree(c, x + w * .28, y + h * .36, 11, sd, 0, false); drawTree(c, x + w * .74, y + h * .34, 9, sd + 1, 0, false);
}
