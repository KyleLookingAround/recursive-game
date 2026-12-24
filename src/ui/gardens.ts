// The campus's grounds, painted into one still picture: the lawn, the paths people use, the trees, the places to sit, and
// the ground being made ready for what opens next. Nothing here moves (docs/ART.md); who sits there is people.ts's.
import { RESERVED } from '../data/rooms.ts';
import { NS, OPEN_AFTER } from '../sim/logic.ts';
import type { Ctx } from './canvas.ts';
import { COL, LOOK } from './colours.ts';
import { drawTree, lawnFill, sun } from './grounds.ts';
import { BUILDINGS, DROP, EXAM_ROOM, LAY, TS, siteId, walkOf } from './layout.ts';
import { alpha, hash, mix } from './paint.ts';
import { block } from './setdress.ts';
import { s } from './state.ts';
import { outline } from './theme.ts';
import { HALT_Y, WALK_W, WALK_X, kindOf, pathEnds, pathsFor } from './walks.ts';
import { LAMPS } from './grounds.ts';
import { BOUNDS, RIVER, SEATS } from '../river/plan.ts';
import { hallsUp, worksOpen } from './campus.ts';
import { doorOf, isBuilt, partsOf } from './layout.ts';
import { floorOf } from './shell.ts';

/** The grounds (tiles): how far the lawn's picture and the player's drag reach. */
export const GROUNDS = RIVER ? BOUNDS : { x0: -31, y0: -12.6, x1: 41.5, y1: 59 }; // seven tiles wider to the west since the works stand there (docs/design/CAMPUS.md, step 3)
const WEST = 4; // the woods' columns added on the west side: every tree east of them is sown where it was
const SOWN_Y = 46.6 + DROP - GROUNDS.y0; // trees and the lawn's patches were sown down to the first railway line: the strip added south of it (the through line, and room for the town) moves none of them
/** Places to be outdoors, [x, y] in tiles, each with the ground it takes ([left, top, right, bottom] of x, y) and the seats it has: what stands there, and from when. */
export interface Place { id: string; x: number; y: number; box: [number, number, number, number]; seats: [number, number][]; open: (shown: (id: string) => boolean) => boolean;
  /** The way to seat i from a room's door (null: the gate), for a place nobody can cross the grass to: over a jetty, through a maze. */ road?: (from: string | null, i: number) => [number, number][] }
/** What the workshop adds to the ground (workshop.ts): its paths, ground it keeps clear of trees, [x, y, w, h], and what the picture then depends on. */
export const WORKS_G: { key: () => string; paths: () => [number, number][][]; clear: () => number[][] } = { key: () => '', paths: () => [], clear: () => [] };
/** The ball that lies on the court. `out`: a woken robot has it (habits.ts), so the ground's picture has none. */
export const COURT_BALL = { out: false };
export const PLACES: Place[] = RIVER ? SEATS : [
  { id: 'table', x: 14.63, y: 18.1, box: [-.75, -.55, .75, .9], seats: [[-.5, -.35], [.5, -.35], [-.5, .75], [.5, .75]], open: f => f('servers') },
  { id: 'pond', x: 17.1, y: 21.1, box: [-2.5, -1.4, 2.5, 1.9], seats: [[-.6, 1.75], [.1, 1.75], [2.9, .2], [-2.9, .2], [-2.3, 1.3], [2.4, 1.4], [-1.9, -1.3]], open: f => f('servers') },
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
  else if (p.id === 'court') { c.strokeStyle = alpha('paper', .28); c.lineWidth = 1.2; c.strokeRect(x - 30, y - 13, 60, 44); c.beginPath(); c.arc(x, y + 9, 8, 0, 7); c.moveTo(x - 30, y + 9); c.lineTo(x + 30, y + 9); c.stroke(); c.strokeStyle = COL.paper2; c.lineWidth = 1.6; c.strokeRect(x - 9, y - 17, 18, 4); c.strokeRect(x - 9, y + 31, 18, 4); if (!COURT_BALL.out) { c.fillStyle = COL.paper; c.beginPath(); c.arc(x + 11, y + 15, 2, 0, 7); c.fill(); } }
}
/* The trees: scattered once over the grounds, clear of every path, place and yard. One on ground a room or a building will
   take stands until it does. */
interface Tree { x: number; y: number; r: number; seed: number }
/** The green: the lawn beside the Machine hall (tiles). It is a glade from the first minute and never grows over. */
export const GREEN_BOX = [10.1, 15.75, 12.3, 8.9];
/** Trees by rule: woods stand wherever nothing is built, mown or walked, and come close; none stands where its crown would hide a room, a path or a place.
    `clear`: boxes kept open, [x, y, w, h] in tiles, each with room for a crown north of it. */
/** Open ground from the first day: the first house, the road and the walk. A tree's size and the woods' thinning are measured from these and the green, never from what is built later, so no tree changes when a room goes up: it stands as it stood, or it is felled. */
const OPEN: number[][] = [[-.6, 0, 22, 9.5], [GROUNDS.x0, -5.6, GROUNDS.x1 - GROUNDS.x0, 4.6], [WALK_X - .7, -3, 1.4, 60]];
function forest(clear: number[][], lines: [number, number][]): Tree[] {
  const out: Tree[] = [], G = GROUNDS, step = 1.75, gap = (q: number[], x: number, y: number) => Math.hypot(Math.max(q[0] - x, 0, x - q[0] - q[2]), Math.max(q[1] - y, 0, y - q[1] - q[3]));
  for (let j = 0; G.y0 + j * step < G.y1; j++) for (let i = 0; G.x0 + i * step < G.x1; i++) { const i0 = i - WEST, k = i0 * 131 + j * 977 + (i0 < 0 ? 7001 : 0), x = G.x0 + (i + .05 + .9 * hash(k)) * step, y = G.y0 + (j + .05 + .9 * hash(k + 1)) * step, v = hash(k + 2);
    const thin = hash(Math.floor(i0 / 4) * 31 + ((j / 4) | 0) * 57 + 5), glade = hash(Math.floor((i0 + 2) / 5) * 73 + (((j + 1) / 5) | 0) * 41 + 9); // woods with gaps, never an even sprinkle: thick and thin by the stand, and a clearing in about one stand in five
    if (glade < .2 && hash(k + 7) > .12) continue;
    if (clear.some(q => x > q[0] - 1.5 && x < q[0] + q[2] + 1.5 && y > q[1] - .9 && y < q[1] + q[3] + 3.3)) continue;
    if (lines.some(w => x > w[0] - 2.5 && x < w[0] + 1.5 && y > w[1] - 1.9 && y < w[1] + 2.9)) continue; // nor where its shadow, which falls to the south-east, would lie across a path
    let e = gap(GREEN_BOX, x, y) * .6; for (const q of OPEN) e = Math.min(e, gap(q, x, y)); const edge = Math.min(1, Math.max(0, (e - 1.2) / 4.5)); // how deep in the woods it stands: 0 at the edge of open ground (the green's edge reaches further), 1 well inside
    if (v > (.58 + thin * .4) * (.45 + .55 * edge)) continue; // the edge is thinner than the middle
    out.push({ x, y, r: (.42 + .5 * hash(k + 3)) * (.68 + .32 * edge), seed: k }); } // and its trees smaller, so the woods rise away from the lawn
  return out.sort((a, b) => a.y - b.y);
}
/** The 3D look paints the paths and the trees itself, where the game's rules put them. */
/** The pond as the 3D look sets it down, from the place's own point (tiles): its middle, its half widths, and the bench on its south bank. People and benches keep out of the water (tests/ui_check.py, keeps_to_ways). */
export const POND3 = { dy: .2, rx: 2.2, ry: 1.25, k: .92, bench: [-.25, 2.05] as [number, number] };
export const GROUND3: { paths: ((c: Ctx, P: [number, number][][]) => void) | null; tree: ((c: Ctx, x: number, y: number, r: number, seed: number) => void) | null; place: ((c: Ctx, id: string, x: number, y: number) => boolean) | null; works: ((c: Ctx) => void) | null } = { paths: null, tree: null, place: null, works: null };
/** Everything the grounds' picture depends on besides the camera. */
/** The grounds have no hard edge: before each side the ground, the road and the railway go over into plain meadow, which goes on for ever, and nothing shows cut in half
 *  (docs/design/CAMPUS.md; the town and the city stand there in a later step). One flat colour, by day `edgeDay`, by night `edgeNight`: `night` 0 to 1. Laid last, over the night. `view`: the screen in world px, so that only the sides in sight are painted. */
export function drawEdges(c: Ctx, vx0: number, vy0: number, vx1: number, vy1: number, night: number) { const G = GROUNDS, x0 = G.x0 * TS, x1 = G.x1 * TS, y0 = G.y0 * TS, y1 = G.y1 * TS, W = 4.2 * TS, N = 2.8 * TS, n = Math.round(night * 20) / 20, D = mix('edgeDay', 'edgeNight', n, 1), D0 = mix('edgeDay', 'edgeNight', n, 0);
  if (vx0 > x0 + W && vx1 < x1 - W && vy0 > y0 + N && vy1 < y1 - W) return; // no side is in sight: the home view pays nothing
  const band = (ax: number, ay: number, bx: number, by: number, x: number, y: number, w: number, h: number) => { const g = c.createLinearGradient(ax, ay, bx, by); g.addColorStop(0, D); g.addColorStop(1, D0); c.fillStyle = g; c.fillRect(x, y, w, h); };
  c.fillStyle = D; if (vx0 < x0) c.fillRect(vx0 - 2, vy0 - 2, x0 - vx0 + 3, vy1 - vy0 + 4); if (vx1 > x1) c.fillRect(x1 - 1, vy0 - 2, vx1 - x1 + 3, vy1 - vy0 + 4); if (vy0 < y0) c.fillRect(x0, vy0 - 2, x1 - x0, y0 - vy0 + 3); if (vy1 > y1) c.fillRect(x0, y1 - 1, x1 - x0, vy1 - y1 + 3);
  band(x0, 0, x0 + W, 0, x0, y0, W, y1 - y0); band(x1, 0, x1 - W, 0, x1 - W, y0, W, y1 - y0); band(0, y0, 0, y0 + N, x0, y0, x1 - x0, N); band(0, y1, 0, y1 - W, x0, y1 - W, x1 - x0, W); }
/** For checks: what the ground last laid. `ends`: path ends that are no door, road or junction; `lamps`: each with its distance to the nearest laid path or door (tiles). */
export const SPY: { trees: number[][]; ends: number[][]; paths: number[][][]; lamps: number[][]; paved: boolean } | null = (window as unknown as { __test?: boolean }).__test ? { trees: [], ends: [], paths: [], lamps: [], paved: false } : null;
/** Whether the Machine's building ground lies open: from the first room that runs itself until its hall stands. */
export const hallGround = (ids: string[]) => !ids.includes('hall') && s.firstAuto != null;
/** Where the 3D look's building ground and its crane reach (world px). Kept apart from the ground's picture, which takes far longer to make: its pictures come after the page. */
export const HALL_GROUND = { x: .5 * TS, y: 16.6 * TS, w: 11.8 * TS, h: 6.8 * TS };
export const groundKey = (ids: string[], night: boolean) => (night ? 'n' : 'd' + sun()) + ids.join() + nextK() + (s.firstAuto != null) + hallsUp() + worksOpen().length + WORKS_G.key() + (COURT_BALL.out ? 'b' : '');
/** The grounds, whole. Ground in three kinds, by rule (docs/design/CAMPUS.md): wild meadow under the woods wherever nothing stands; mown lawn only round what
    stands, and on the green; stone where people walk, and as an apron under every building. `ids`: the plots shown as rooms or for sale. */
export function drawGrounds(c: Ctx, ids: string[], night: boolean) {
  const shown = (id: string) => ids.includes(id), G = GROUNDS, R = (x: number, y: number, w: number, h: number, r: number) => c.roundRect(x * TS, y * TS, w * TS, h * TS, r * TS);
  c.beginPath(); c.rect(G.x0 * TS, G.y0 * TS, (G.x1 - G.x0) * TS, (G.y1 - G.y0) * TS); lawnFill(c, night);
  // what stands: each building's parts, and the single rooms
  const up = ids.filter(id => LAY[id]), parts: number[][] = []; for (const b of BUILDINGS) parts.push(...partsOf(b, shown)); for (const id of up) if (!BUILDINGS.some(b => b.hall && b.rooms.includes(id))) { const r = LAY[id]; parts.push([r.x - .42, r.y - .42, r.w + .84, r.h + .84]); }
  const east = shown('servers') || shown(siteId(1)), n = nextK(), hallSite = hallGround(ids);
  // mown lawn: round what stands, and the green once the east house stands beside it. Everywhere else is meadow: the same turf, longer and darker, and the mown grass ends softly in it
  const mown: number[][] = parts.map(([x, y, w, h]) => [x - 1.9, y - 2.2, w + 3.8, h + 4.2]); if (east) mown.push(GREEN_BOX); mown.push([WALK_X - 1.6, -2.9, 3.4, 3.6]);
  { const el = meadow(mown, night); c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(el, G.x0 * TS, G.y0 * TS, (G.x1 - G.x0) * TS, (G.y1 - G.y0) * TS); c.restore(); }
  if (east) { c.save(); c.beginPath(); R(GREEN_BOX[0] + .5, GREEN_BOX[1] + .5, GREEN_BOX[2] - 1, GREEN_BOX[3] - 1, 1.6); c.clip(); c.fillStyle = alpha('leafLight', .03); for (let i = -14; i < 16; i += 2) { c.beginPath(); c.moveTo((10 + i) * TS, 25 * TS); c.lineTo((11 + i) * TS, 25 * TS); c.lineTo((21 + i) * TS, 15 * TS); c.lineTo((20 + i) * TS, 15 * TS); c.fill(); } c.restore(); } // the green is mown in stripes
  // the track: older than the lab, worn through the grass from the road to the railway. Two ruts that come and go, grass between them, no edge
  const paved = up.some(id => isBuilt(id) && !BUILDINGS[0].rooms.includes(id)), halls = hallsUp() > 0, ty0 = -2.9, ty1 = HALT_Y, k = c.getTransform().a; // the track runs straight on to the halt by the railway
  { c.save(); c.lineCap = 'round'; const wob = (y: number, d: number) => (Math.sin(y * .43 + d * 5) * .1 + Math.sin(y * 1.31 + d * 2.3) * .045 + Math.sin(y * .17 + 1) * .12) * (1 - Math.max(0, 1 - Math.abs(y - 6.5) / 9)), X = (y: number, d: number) => (WALK_X + d + wob(y, d)) * TS; // straight where it passes the house
    c.shadowColor = 'rgba(96,86,54,.3)'; c.shadowBlur = .45 * TS * k; c.strokeStyle = 'rgba(96,86,54,.14)'; c.lineWidth = .7 * TS; c.beginPath(); for (let y = ty0; y <= ty1; y += .5) c.lineTo(X(y, 0), y * TS); c.stroke(); c.shadowColor = 'transparent'; // the grass between is shorter and drier
    for (const d of [-.3, .3]) { const rut = (col: string, wd: number, dash: number[], off: number) => { c.strokeStyle = col; c.lineWidth = wd * TS; c.setLineDash(dash.map(v => v * TS)); c.lineDashOffset = off * TS; c.beginPath(); for (let y = ty0; y <= ty1; y += .5) c.lineTo(X(y, d), y * TS); c.stroke(); }, o = d > 0 ? 2.3 : 0;
      rut('rgba(80,64,45,.22)', .34, [], 0); rut('rgba(80,64,45,.2)', .3, [4.1, 2.3], o); rut('rgba(58,44,32,.3)', .15, [6.3, 1.1], o * 2); rut('rgba(50,38,28,.34)', .13, [2.2, 3.4], o + 1); rut('rgba(44,34,26,.3)', .2, [1.2, 6.7], o * 3 + .7); } // worn deeper in places, almost grown over in others
    c.restore(); }
  // stone: one floor for the walk, the apron under every building, the doorsteps and the Machine's terrace, so that they join with no line between them
  const P: [number, number][][] = pathsFor(ids.concat('grading'), isBuilt, halls).filter(p => paved || kindOf(p) !== 'main'), B = BUILDINGS.find(b => b.id === 'block')!, on = B.rooms.filter(shown);
  if (on.length && B.hall && P.some(p => p.some(q => Math.hypot(q[0] - B.hall!.far - .4, q[1] - walkOf(B)) < .1))) P.push([[B.hall.far + .4, walkOf(B)], [Math.max(...on.map(id => LAY[id].x + LAY[id].w)) + .2, walkOf(B)]]); // the path goes on to the training block's wall until the block has grown out to it
  P.push(...WORKS_G.paths());
  const S: number[][] = [], AP = .5, terrace = shown('hall') && isBuilt('hall'); for (const id of up) { const r = LAY[id]; S.push([r.x - AP, r.y - AP, r.w + 2 * AP, r.h + 2 * AP, .45]); }
  for (const b of BUILDINGS) for (const q of floorOf(b, shown)) S.push([q[0] - .06, q[1] - .1, q[2] + .12, q[3] + .2, .08]);
  if (paved) S.push([WALK_X - WALK_W / 2, -2.92, WALK_W, 2, .04]); for (const p of P) if (kindOf(p) === 'main') S.push([WALK_X - WALK_W / 2, Math.min(p[0][1], p[1][1]) - .02, WALK_W, Math.abs(p[1][1] - p[0][1]) + .04, .04]);
  const steps: number[] = []; for (const b of BUILDINGS) if (b.hall && Math.abs(b.hall.door + .51) < .01 && b.rooms.some(shown)) steps.push(walkOf(b));
  for (const y of steps) S.push(paved ? [WALK_X - WALK_W / 2 - .34, y - 1.15, WALK_W + .9, 2.3, .16] : [-1.02, y - .66, .6, 1.32, .1]); // a doorstep: the walk widens where a building's front door opens on it; until the walk is paved it is one step at the door
  if (terrace) S.push([LAY.hall.x + LAY.hall.w - .2, 17.3, TERRACE.x1 - LAY.hall.x - LAY.hall.w + .2, 5.6, .2]); // the Machine's terrace, facing the green
  const shapes = (g: number, dy = 0) => { c.beginPath(); for (const [x, y, w, h, r] of S) R(x - g, y - g + dy, w + 2 * g, h + 2 * g, r + g); };
  c.save(); c.shadowColor = alpha('void', .55); c.shadowBlur = .32 * TS * k; c.shadowOffsetY = .1 * TS * k; c.fillStyle = APRON.kerb; shapes(.07); c.fill(); c.restore(); // it lies on the ground: a soft shade, then the kerb
  c.fillStyle = APRON.kerb; shapes(.07); c.fill(); c.fillStyle = APRON.edge; shapes(.035); c.fill();
  c.lineCap = c.lineJoin = 'round'; if (GROUND3.paths) GROUND3.paths(c, P.filter(p => kindOf(p) !== 'main')); else for (const [w, col] of [[1.12, alpha('void', .3)], [1.02, COL.pathEdge], [.86, COL.path]] as [number, string][]) { c.strokeStyle = col; c.lineWidth = w * TS; c.beginPath(); for (const p of P) p.forEach(([x, y], i) => i ? c.lineTo(x * TS, y * TS) : c.moveTo(x * TS, y * TS)); c.stroke(); }
  c.lineCap = 'butt'; c.fillStyle = APRON.stone; shapes(0); c.fill();
  // its slabs: courses that run with the walk, their cross joints staggered, a slab here and there paler or darker. Quiet: nothing reads as a plank
  { c.save(); shapes(0); c.clip(); const cw = WALK_W / 3, len = .93, x0 = Math.min(...S.map(q => q[0])), x1 = Math.max(...S.map(q => q[0] + q[2])), y0 = Math.min(...S.map(q => q[1])), y1 = Math.max(...S.map(q => q[1] + q[3])), j0 = Math.floor((x0 - WALK_X + WALK_W / 2) / cw), j1 = Math.ceil((x1 - WALK_X + WALK_W / 2) / cw), near = (x: number, y: number) => S.some(q => x > q[0] - cw && x < q[0] + q[2] && y > q[1] - len && y < q[1] + q[3]);
    for (let j = j0; j < j1; j++) { const x = WALK_X - WALK_W / 2 + j * cw, ph = hash(j * 53 + 7) * len; for (let y = Math.floor((y0 - ph) / len) * len + ph, i = Math.round((y - ph) / len); y < y1; y += len, i++) { if (!near(x, y)) continue; const h = hash(j * 131 + i * 17 + 5);
        if (h > .7) { c.fillStyle = alpha('white', .028); c.fillRect(x * TS, y * TS, cw * TS, len * TS); } else if (h < .22) { c.fillStyle = alpha('void', .075); c.fillRect(x * TS, y * TS, cw * TS, len * TS); }
        c.fillStyle = alpha('void', .2); c.fillRect(x * TS, y * TS, cw * TS, .035 * TS); c.fillRect(x * TS, y * TS, .03 * TS, len * TS); } }
    c.restore(); }
  for (const y of steps) { c.fillStyle = alpha('void', .25); c.fillRect(-.99 * TS, (y - .52) * TS, .5 * TS, 1.04 * TS); c.fillStyle = APRON.mat; c.fillRect(-.97 * TS, (y - .5) * TS, .46 * TS, TS); } // a mat at the door
  if (terrace) { const q = LAY.hall, dx = (q.x + q.w) * TS, dy = (q.y + q.h / 2 + .2) * TS, g = c.createRadialGradient(dx, dy, 0, dx, dy, 2.2 * TS); g.addColorStop(0, alpha('or', .22)); g.addColorStop(.5, alpha('or', .07)); g.addColorStop(1, alpha('or', 0)); c.fillStyle = g; c.fillRect(dx, dy - 2.2 * TS, 1.3 * TS, 4.4 * TS); c.fillStyle = APRON.mat; c.fillRect(dx + .12 * TS, dy - .6 * TS, .4 * TS, 1.2 * TS); } // the Machine's light falls out of its door
  if (terrace) { const x = TERRACE.x1, y = 17.5, h = 5.2; for (let i = 0; i < 3; i++) { c.fillStyle = APRON.kerb; c.fillRect((x + i * .17 - .02) * TS, (y + i * .12 - .02) * TS, .21 * TS, (h - i * .24 + .04) * TS); c.fillStyle = LOOK.walk.step[i]; c.fillRect((x + i * .17) * TS, (y + i * .12) * TS, .17 * TS, (h - i * .24) * TS); } } // three steps down to the green
  // lamps only on the walk, at doors and round the green: at night they trace the place
  LAMPS.length = 0; for (const y of steps) LAMPS.push([-.3, y - 1.75], [-.3, y + 1.95]); // on the apron by the wall, clear of the doorstep's corners
  const doorsEver = BUILDINGS.filter(b => b.hall && Math.abs(b.hall.door + .51) < .01).map(walkOf); // every door the walk will ever pass: the lamps and the trees keep clear of them all from the start, so none moves when a building goes up
  const foot = Math.max(-9, ...P.filter(p => kindOf(p) === 'main').map(p => Math.max(p[0][1], p[1][1]))); // how far down the walk is paved
  if (paved) for (let y = -1.4; y < foot - .3; y += 4.15) if (!doorsEver.some(d => Math.abs(d - y) < 3)) LAMPS.push([-.64, y]); // and evenly down the walk as far as it is paved
  for (const l of [[11.5, 16.1], [22.1, 16.3], [11.2, 24.9], [21.3, 23.4], [24.3, 22.6], [22.9, 31.2]]) if (P.some(p => kindOf(p) !== 'main' && p.some(q => Math.hypot(q[0] - l[0], q[1] - l[1]) < 1.4))) LAMPS.push(l); // round the green and down the east path: a lamp stands only by a path that is laid
  for (const p of PLACES) if (p.open(shown)) place(c, p);
  if (!shown(EXAM_ROOM)) shut(c, night);
  if (hallSite && !GROUND3.works) works(c); // in the 3D look it is a picture of its own (drawOutside, world.ts)
  if (n > 0 && !shown(siteId(n)) && !(siteId(n) === 'hall')) pegged(c, siteId(n));
  // the woods: everywhere else. Kept open: what stands and its lawn to the south, the plot pegged out next, the green, the road, the south grounds, kept ground
  const clear: number[][] = parts.map(([x, y, w, h]) => [x - .6, y - 1.2, w + 1.2, h + 2.4]); clear.push([G.x0, -5.6, G.x1 - G.x0, 4.6], [G.x0, 55, G.x1 - G.x0, 4], [WALK_X - 2.6, HALT_Y - 1.4, 5.2, 2]); for (const [x, y, w, h] of worksOpen()) clear.push([x - .8, y - 1.6, w + 1.6, h + 3.2]); /* the works: only what stands or is marked out there is clear of trees; the halls' old ground east of the walk is lawn and trees */ clear.push([GREEN_BOX[0], GREEN_BOX[1], GREEN_BOX[2], GREEN_BOX[3] - 2.4]);
  { const q = LAY[EXAM_ROOM]; clear.push([q.x - .6, q.y - 1.6, q.w + 1.2, q.h + 2.6]); } // the building over the road stands from the first day
  if (n > 0) { const q = LAY[siteId(n)]; clear.push([q.x - .5, q.y - 1.2, q.w + 1, q.h + 2]); } if (hallSite) { const q = LAY.hall; clear.push([q.x - .5, q.y - 1.2, q.w + 1.4, q.h + 2]); }
  for (const p of PLACES) if (p.open(shown)) clear.push([p.x - 2.2, p.y - 1.4, 4.4, 2.4]);
  clear.push(...WORKS_G.clear()); const lines: [number, number][] = P.flat(); for (let y = ty0; y <= ty1; y += 1) lines.push([WALK_X, y]);
  const wood = forest(clear, lines); if (SPY) { SPY.trees = wood.map(t => [t.x, t.y, t.r]); SPY.ends = pathEnds(ids.concat('grading'), isBuilt, halls).filter(e => !e.ok).map(e => [e.at[0], e.at[1]]); SPY.paths = P.map(p => p.map(q => [q[0], q[1]])); SPY.paved = paved;
    const doors = up.filter(isBuilt).map(id => { const d = doorOf(id); return [d.x, d.yCor]; }).concat(steps.map(y => [-.9, y])), seg = (l: number[], a: number[], b: number[]) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((l[0] - a[0]) * dx + (l[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + dx * t - l[0], a[1] + dy * t - l[1]); };
    SPY.lamps = LAMPS.map(l => { let d = 1e9; for (const q of doors) d = Math.min(d, Math.hypot(q[0] - l[0], q[1] - l[1])); for (const p of P) for (let i = 1; i < p.length; i++) d = Math.min(d, seg(l, p[i - 1], p[i])); return [l[0], l[1], d]; }); } if (paved) for (let y = 1.2; y < foot - 1; y += 3.4) if (!clear.some(q => -2.55 > q[0] - .4 && -2.55 < q[0] + q[2] + .4 && y > q[1] - .2 && y < q[1] + q[3] + 2.2) && !doorsEver.some(d => d - y > -1.4 && d - y < 4.6)) wood.push({ x: -2.7, y, r: .7, seed: 3 + Math.round(y) * 2 }); wood.sort((a, b) => a.y - b.y); // a row of trees down the walk's west side, as far as it is paved
  for (const t of wood) { if (GROUND3.tree) GROUND3.tree(c, t.x, t.y, t.r, t.seed); else drawTree(c, t.x * TS, t.y * TS, t.r * TS, t.seed, 0, night); }
}
/** The apron's stone, the doorstep's and its mat. */
const APRON = LOOK.walk;
/** The Machine's terrace: where its east edge is (tile x). */
export const TERRACE = { x1: 10.9 };
/** The meadow's shade: the grass darker wherever it is not mown, in soft patches, its edge to the mown lawn feathered. Painted small and laid over the turf stretched: nothing in it has an edge to lose. */
const MEADOW: { key: string; el: HTMLCanvasElement | null } = { key: '', el: null };
function meadow(mown: number[][], night: boolean): HTMLCanvasElement { const G = GROUNDS, q = 5, key = mown.join() + night; if (MEADOW.el && MEADOW.key === key) return MEADOW.el; const el = MEADOW.el || document.createElement('canvas'); el.width = Math.ceil((G.x1 - G.x0) * q); el.height = Math.ceil((G.y1 - G.y0) * q); const g = el.getContext('2d')!, FAR = 4096;
  g.fillStyle = alpha('void', .34); g.fillRect(0, 0, el.width, el.height);
  for (let i = 0; i < 220; i++) { const x = hash(i * 3 + 70) * el.width, y = hash(i * 3 + 71) * el.height, r = (1.5 + 3.5 * hash(i * 3 + 72)) * q, gr = g.createRadialGradient(x, y, 0, x, y, r), col = i % 3 ? 'leaf' : 'void', a = i % 3 ? (night ? .05 : .09) : .2; gr.addColorStop(0, alpha(col, a)); gr.addColorStop(1, alpha(col, 0)); g.fillStyle = gr; g.save(); g.translate(x, y); g.scale(1, .55); g.translate(-x, -y); g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); }
  g.globalCompositeOperation = 'destination-out'; g.shadowColor = COL.void; g.shadowBlur = 1.1 * q; g.shadowOffsetX = FAR; g.fillStyle = COL.void; g.beginPath(); for (const [x, y, w, h] of mown) g.roundRect((x - G.x0) * q - FAR, (y - G.y0) * q, w * q, h * q, 1.6 * q); g.fill();
  MEADOW.key = key; return MEADOW.el = el; }
