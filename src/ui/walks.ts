// The campus's ways: hallways inside buildings and paths that curve across the lawns between them, as one network. People,
// run carts, data, the evals couriers and Sorting's conveyor all follow it, the shortest way from door to door. The
// paths drawn on the lawn are the ones somebody uses: a path appears with the building it leads to.
import { BUILDINGS, GATE_X, LAY, doorOf } from './layout.ts';

/** A point in tiles. */
export type P = [number, number];
interface Edge { a: string; b: string; pts: P[]; len: number; out: boolean }
const node: Record<string, P> = {
  road: [GATE_X, -2.2], gate: [GATE_X, -1], hw: [-.75, 5.7], he: [12.6, 5.7], ew: [12.8, 5.7], ee: [21.1, 5.7],
  terrace: [5.2, 10.9], ne: [10.6, 11.3], green: [12.6, 15.4], lawn: [16.4, 20.2], bw: [-.8, 26.5], be: [18.9, 26.5], wd: [-2.4, 15.9], south: [18.6, 33.4],
  lib: [23, 17.2], libe: [31.4, 17.3], gd: [23.7, 5.7], works: [-3, 5.9], north: [GATE_X, -5.4],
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
function link(a: string, b: string, via: P[] = [], out = true) { const pts = smooth([node[a], ...via, node[b]]); let len = 0; for (let i = 1; i < pts.length; i++) len += dist(pts[i - 1], pts[i]); edges.push({ a, b, pts, len, out }); }
/** A room's door, as a point of the network. */
const D = (id: string) => 'd:' + id;
// the hallways: from the building's front door past every room's door (and out of the other end where there is one)
const ENDS: Record<string, [string, string?]> = { house: ['hw', 'he'], east: ['ew', 'ee'], block: ['bw', 'be'], west: ['wd'], games: ['gd'] };
for (const id in LAY) { const d = doorOf(id); node[D(id)] = [d.x, d.yCor]; }
for (const b of BUILDINGS) { const e = ENDS[b.id]; if (!e) continue; const sg = node[e[0]][0] < node[D(b.rooms[0])][0] ? 1 : -1, ds = b.rooms.slice().sort((p, q) => (node[D(p)][0] - node[D(q)][0]) * sg);
  let at = e[0]; for (const id of ds) { link(at, D(id), [], false); at = D(id); } if (e[1]) link(at, e[1], [], false); }
// the paths: curving round the lawn, never quite straight
link('road', 'gate'); link('gate', 'hw', [[-1.1, 1.6], [-.9, 3.8]]); link('north', 'road'); link('north', D('evals')); link('he', 'ew', [], false);
link('hw', D('hall'), [[-1.5, 8.2], [-.6, 10.6], [2.2, 10.75]]); link(D('hall'), 'ne', [[8, 10.9]]); link('he', 'ne', [[12.9, 7.6], [12.4, 9.9]]);
link('ne', 'green', [[11.2, 13.2]]); link('green', 'lawn', [[13.4, 18]]); link('lawn', 'be', [[18.8, 22.6], [19.6, 25]]); link('green', 'bw', [[10.4, 19.2], [6, 20.7], [.6, 20.6], [-1.3, 23.4]]);
link('hw', 'wd', [[-1.9, 8.4], [-1.2, 11.6], [-1.6, 14.4]]); link('wd', 'bw', [[-1.4, 17.4], [-1.9, 21], [-1.5, 24.8]]);
link('ne', 'lib', [[14.6, 12.1], [18.6, 12.6], [21.4, 14.4]]); link('lawn', 'lib', [[19.6, 19.4]]); link('ee', 'lib', [[22.2, 8], [21.9, 12.4]]); link('ee', 'gd', [[22.6, 5.4]]); link('lib', D('data'), [[25, 17.1]]); link(D('data'), 'libe', [[29.6, 17.1]]);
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
/** The way from one door to another, along hallways and paths: points in tiles, both doors included. null: the entrance gate. */
export function way(from: string | null, to: string | null): P[] { const a = from ? D(from) : 'gate', b = to ? D(to) : 'gate'; return cache[a + b] ||= between(a, b); }
/** The way to a door for someone who is out on the campus at (x, y). */
export function wayFrom(x: number, y: number, to: string | null): P[] { let best = 'gate', bd = 1e9; for (const n in node) { const d = dist(node[n], [x, y]); if (d < bd) { bd = d; best = n; } } return between(best, to ? D(to) : 'gate'); }
/** The way from a room's door (or from the gate) to a spot on the grounds: along the paths to the point nearest it, then over the grass. */
export function wayOut(from: string | null, x: number, y: number): P[] { let best = 'gate', bd = 1e9; for (const n in node) if (!n.startsWith('d:')) { const d = dist(node[n], [x, y]); if (d < bd) { bd = d; best = n; } } const out: P[] = between(from ? D(from) : 'gate', best); if (from) { const d = doorOf(from); out.unshift([d.x, d.yIn]); } return [...out, [x, y]]; }
/** The outdoor paths in use when these rooms are up: from the gate and to the grading office. */
export function pathsFor(ids: string[]): P[][] {
  const use = new Set<Edge>(); for (const id of ids) { for (const e of edgesTo('gate', D(id))) use.add(e); for (const e of edgesTo(D('grading'), D(id))) use.add(e); }
  if (ids.some(id => BUILDINGS.find(b => b.id === 'block')!.rooms.includes(id))) for (const e of edges) if ((e.a === 'green' && e.b === 'bw') || (e.a === 'ne' && e.b === 'green')) use.add(e); // and the way round the green to the training block's west door
  return [...use].filter(e => e.out).map(e => e.pts);
}
