// The campus's ways: hallways inside buildings and paths that curve across the lawns between them, as one network. People,
// run carts, data, the couriers' envelopes and Sorting's conveyor all follow it, the shortest way from door to door. The
// paths drawn on the lawn are the ones somebody uses: a path appears with the building it leads to.
import { BUILDINGS, GATE_X, LAY, doorOf, walkOf } from './layout.ts';

/** A point in tiles. */
export type P = [number, number];
interface Edge { a: string; b: string; pts: P[]; len: number; out: boolean }
const W = (id: string) => walkOf(BUILDINGS.find(b => b.id === id)!); // a hallway's walking line
const node: Record<string, P> = {
  road: [GATE_X, -2.8], /* under the road's kerb, so the entrance path joins the road and does not end in a round stub short of it */ gate: [GATE_X, -1], hw: [-.85, W('house')], he: [13.05, W('house')], ew: [13.06, W('east')], ee: [21.7, W('east')],
  terrace: [5.36, 13.1], ne: [10.92, 13.5], green: [12.98, 16.99], lawn: [16.89, 21.06], bw: [-.91, W('block')], be: [19.47, W('block')], wd: [-2.72, W('west')], south: [19.16, 36.4],
  lib: [23.6, 18.52], libe: [32, 18.6], gd: [24.3, W('games')], works: [-3.4, 7.28], north: [GATE_X, -5.4],
};
const edges: Edge[] = [];
const dist = (p: P, q: P) => Math.hypot(p[0] - q[0], p[1] - q[1]);
/** A smooth line through the points (Catmull-Rom), a point about every half tile. */
function smooth(c: P[]): P[] {
  if (c.length < 3) return c; const out: P[] = [c[0]];
  for (let i = 0; i < c.length - 1; i++) { const p0 = c[Math.max(0, i - 1)], p1 = c[i], p2 = c[i + 1], p3 = c[Math.min(c.length - 1, i + 2)], n = Math.max(2, Math.round(dist(p1, p2) / .55));
    for (let j = 1; j <= n; j++) { const t = j / n, f = (k: 0 | 1) => .5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t); out.push([f(0), f(1)]); } }
  return out;
}
function link(a: string, b: string, via: P[] = [], out = true, far = 1) { const pts = smooth([node[a], ...via, node[b]]); let len = 0; for (let i = 1; i < pts.length; i++) len += dist(pts[i - 1], pts[i]); edges.push({ a, b, pts, len: len * far, out }); }
/** A room's door, as a point of the network. */
const D = (id: string) => 'd:' + id;
// the hallways: from the building's front door past every room's door (and out of the other end where there is one)
const ENDS: Record<string, [string, string?]> = { house: ['hw', 'he'], east: ['ew', 'ee'], block: ['bw', 'be'], west: ['wd'], games: ['gd'] };
for (const id in LAY) { const d = doorOf(id); node[D(id)] = [d.x, d.yCor]; }
for (const b of BUILDINGS) { const e = ENDS[b.id]; if (!e) continue; const sg = node[e[0]][0] < node[D(b.rooms[0])][0] ? 1 : -1, ds = b.rooms.slice().sort((p, q) => (node[D(p)][0] - node[D(q)][0]) * sg);
  let at = e[0]; for (const id of ds) { link(at, D(id), [], false); at = D(id); } if (e[1]) link(at, e[1], [], false); }
// the paths: curving round the lawn, never quite straight
link('road', 'gate'); link('gate', 'hw', [[-1.25, 1.72], [-1.02, 4.09]]); link('north', 'road'); link('north', D('evals')); link('he', 'ew', [], false);
link('hw', D('hall'), [[-1.7, 10.2], [-.68, 12.8], [2.27, 12.95]], true, 4); link(D('hall'), 'ne', [[8.24, 13.1]], true, 4); /* the Machine hall's door is behind its back wall, hard against the first house: these two count four times their length, so that only who goes to the hall takes them, and nobody passes through out of sight */ link('he', 'ne', [[13.05, 8.4], [13.05, 12.3], [12.5, 13.2]]); // between the two houses: a passage a tile wide
link('ne', 'green', [[11.54, 15.13]]); link('green', 'lawn', [[13.8, 19.2]]); link('lawn', 'be', [[19.36, 24.23], [20.19, 26.75]]); link('green', 'bw', [[10.71, 20.21], [6.18, 21.8], [.62, 21.75], [-1.47, 25.07]]);
link('hw', 'wd', [[-2.15, 10.42], [-1.36, 13.77], [-1.81, 16.14]]); link('wd', 'bw', [[-1.59, 18.69], [-2.15, 22.8], [-1.7, 26.54]]);
link('ne', 'lib', [[15.04, 14.19], [19.16, 14.62], [22, 16.14]]); link('lawn', 'lib', [[20.19, 20.38]]); link('ee', 'lib', [[22.8, 9.98], [22.5, 14.45]]); link('ee', 'gd', [[23.2, 6.08]]); link('lib', D('data'), [[25.6, 18.43]]); link(D('data'), 'libe', [[30.2, 18.43]]);
link('hw', 'works', [[-1.9, 5.5]]); link('works', D('power')); link(D('power'), D('cooling'), [[-8.8, 6.2]]); link('be', 'south', [[19.9, 29], [18.9, 31.6]]);
if (dist(node[D('data')], node[D('lounge')]) > .01) link(D('data'), D('lounge'));
// a room added since: its door joins the nearest point
for (const id in LAY) if (!edges.some(e => e.a === D(id) || e.b === D(id))) { const p = node[D(id)]; let best = '', bd = 1e9; for (const n in node) if (n !== D(id) && !n.startsWith('d:') && dist(node[n], p) < bd) { bd = dist(node[n], p); best = n; } link(best, D(id)); }

/* ---- the shortest way ---- */
const near: Record<string, { e: Edge; to: string }[]> = {};
for (const e of edges) { (near[e.a] ||= []).push({ e, to: e.b }); (near[e.b] ||= []).push({ e, to: e.a }); }
const trees: Record<string, Record<string, Edge>> = {}; // from each start: the edge each point is reached by
function tree(from: string) {
  if (trees[from]) return trees[from]; const by: Record<string, Edge> = {}, d: Record<string, number> = { [from]: 0 }, open = new Set([from]);
  while (open.size) { let u = '', m = 1e9; for (const n of open) if (d[n] < m) { m = d[n]; u = n; } open.delete(u);
    for (const { e, to } of near[u] || []) if (m + e.len < (d[to] ?? 1e9)) { d[to] = m + e.len; by[to] = e; open.add(to); } }
  return trees[from] = by;
}
function edgesTo(from: string, to: string): Edge[] { const by = tree(from), out: Edge[] = []; let at = to; while (at !== from) { const e = by[at]; if (!e) break; out.push(e); at = e.a === at ? e.b : e.a; } return out.reverse(); }
function between(from: string, to: string): P[] { let at = from; const out: P[] = [node[from]]; for (const e of edgesTo(from, to)) { const fwd = e.a === at; out.push(...(fwd ? e.pts : e.pts.slice().reverse()).slice(1)); at = fwd ? e.b : e.a; } return out; }
const cache: Record<string, P[]> = {};
/** A line moved `by` tiles to the right of the way it runs: a lane of its own beside whatever else uses the way. */
export function lane(l: P[], by: number): P[] { return l.map((q, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], d = dist(a, b) || 1; return [q[0] - (b[1] - a[1]) / d * by, q[1] + (b[0] - a[0]) / d * by] as P; }); }
/** The way from inside one room's door to inside another's. */
export function wayIn(from: string, to: string): P[] { const a = doorOf(from), b = doorOf(to); return [[a.x, a.yIn], ...way(from, to), [b.x, b.yIn]]; }
/** The way from one door to another, along hallways and paths: points in tiles, both doors included. null: the entrance gate. */
export function way(from: string | null, to: string | null): P[] { const a = from ? D(from) : 'gate', b = to ? D(to) : 'gate'; return cache[a + b] ||= between(a, b); }
/** The way to a door for someone who is out on the campus at (x, y): onto the nearest point of the nearest path or hallway, then along
 *  it whichever way round is shorter; a hallway only for one who is walking in it, and out by the door for one who had not left the room yet. (Straight to the nearest crossing went through whatever room stood between.) */
export function wayFrom(x: number, y: number, to: string | null): P[] {
  for (const id in LAY) { const r = LAY[id]; if (x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h) { const d = doorOf(id); return [[d.x, d.yIn], ...way(id, to)]; } }
  let e = edges[0], at = 0, on: P = node.gate, bd = 1e9; const goal = to ? D(to) : 'gate', len = (l: P[]) => l.reduce((n, q, i) => i ? n + dist(l[i - 1], q) : 0, 0);
  for (const q of edges) for (let i = 1; i < q.pts.length; i++) { const a = q.pts[i - 1], b = q.pts[i], l = dist(a, b) || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / (l * l))), p: P = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], d = dist(p, [x, y]);
    if (d < bd && (q.out || d < .75)) { bd = d; e = q; at = i; on = p; } }
  const ahead = [on, ...e.pts.slice(at), ...between(e.b, goal).slice(1)], back = [on, ...e.pts.slice(0, at).reverse(), ...between(e.a, goal).slice(1)];
  return len(ahead) <= len(back) ? ahead : back; }
/** The way from a room's door (or from the gate) to a spot on the grounds: along the paths to the point nearest it, then over the grass. */
/** Where the outdoor paths meet (tiles), by name: from one of these somebody steps off onto the grass. */
export const MEETS: Record<string, P> = { green: node.green, ne: node.ne, lawn: node.lawn, lib: node.lib, libe: node.libe };
export function wayOut(from: string | null, x: number, y: number): P[] { let best = 'gate', bd = 1e9; for (const n in node) if (!n.startsWith('d:')) { const d = dist(node[n], [x, y]); if (d < bd) { bd = d; best = n; } } const out: P[] = between(from ? D(from) : 'gate', best); if (from) { const d = doorOf(from); out.unshift([d.x, d.yIn]); } return [...out, [x, y]]; }
/** The outdoor paths in use when these rooms are up: from the gate and to the grading office. */
export function pathsFor(ids: string[]): P[][] {
  const use = new Set<Edge>(); for (const id of ids) { for (const e of edgesTo('gate', D(id))) use.add(e); for (const e of edgesTo(D('grading'), D(id))) use.add(e); }
  if (ids.some(id => BUILDINGS.find(b => b.id === 'block')!.rooms.includes(id))) for (const e of edges) if ((e.a === 'green' && e.b === 'bw') || (e.a === 'ne' && e.b === 'green')) use.add(e); // and the way round the green to the training block's west door
  return [...use].filter(e => e.out).map(e => e.pts);
}
