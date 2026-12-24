// The campus's ways: hallways inside buildings and paths that curve across the lawns between them, as one network. People,
// run carts, data, the couriers' envelopes and Sorting's conveyor all follow it, the shortest way from door to door. The
// paths drawn on the lawn are the ones somebody uses: a path appears with the building it leads to.
import { isBuilt, BUILDINGS, GATE_X, LAY, doorOf, walkOf } from './layout.ts';
import { AT, NODES, RIVER, ROUND, WAYS } from '../river/plan.ts';

/** A point in tiles. */
export type P = [number, number];
/** The two named ways through the grounds: the long walk on the west side, for people, and the path down the east side past the green, for carts and robots. */
export type Named = 'walk' | 'east';
interface Edge { a: string; b: string; pts: P[]; len: number; out: boolean; name?: Named; always?: boolean; with?: string[] }
/** The long walk: the one straight way, from the road past the first house's front door to the railway (docs/design/CAMPUS.md). Its middle (tile x), its width, and the kinds of path the ground paints: `pts.kind`. */
/** Where the works' path meets the walk: it runs west past the plant's doors, north of the data halls (tile y). */
export const SOUTH_Y = 42.2;
/** The halt: where the walk's track ends, at a short platform by the railway (tile y). */
export const HALT_Y = 55.3;
export const WALK_X = -1.2, WALK_W = 1.4;
export type Kind = 'main' | 'side';
export const kindOf = (p: P[]): Kind => (p as P[] & { kind?: Kind }).kind || 'side';
const W = (id: string) => RIVER ? 0 : walkOf(BUILDINGS.find(b => b.id === id)!); // a hallway's walking line
const node: Record<string, P> = RIVER ? { ...NODES } : {
  road: [WALK_X, -2.8], w1: [WALK_X, W('house')], w2: [WALK_X, 15.55], w3: [WALK_X, W('west')], w4: [WALK_X, W('block')], w5: [WALK_X, SOUTH_Y], gs: [10.75, 24.25], /* under the road's kerb, so the entrance path joins the road and does not end in a round stub short of it */ gate: [WALK_X, -1], hw: [-.85, W('house')], he: [13.86, W('house')], ew: [13.87, W('east')], ee: [22.4, W('east')],
  terrace: [5.36, 15.7], ne: [11.2, 15.2], green: [10.55, 20.1], lawn: [16.6, 24.3], bend: [21.2, 24.75], bw: [-.91, W('block')], be: [21.77, W('block')], wd: [-2.72, W('west')], south: [19.96, 41.2],
  lib: [24.6, 21.5], libe: [34.2, 21.4], gd: [25.3, W('games')], works: [-4.4, SOUTH_Y + .05], halt: [WALK_X, HALT_Y], north: [GATE_X, -5.4],
};
const edges: Edge[] = [];
const dist = (p: P, q: P) => Math.hypot(p[0] - q[0], p[1] - q[1]);
/** A smooth line through the points (Catmull-Rom), a point about every half tile. */
export function smooth(c: P[]): P[] {
  if (c.length < 3) return c; const out: P[] = [c[0]];
  for (let i = 0; i < c.length - 1; i++) { const p0 = c[Math.max(0, i - 1)], p1 = c[i], p2 = c[i + 1], p3 = c[Math.min(c.length - 1, i + 2)], n = Math.max(2, Math.round(dist(p1, p2) / .55));
    for (let j = 1; j <= n; j++) { const t = j / n, f = (k: 0 | 1) => .5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t); out.push([f(0), f(1)]); } }
  return out;
}
function link(a: string, b: string, via: P[] = [], out = true, far = 1, kind: Kind = 'side', name?: Named) { const pts = kind === 'main' ? [node[a], node[b]] : smooth([node[a], ...via, node[b]]); (pts as P[] & { kind?: Kind }).kind = kind; let len = 0; for (let i = 1; i < pts.length; i++) len += dist(pts[i - 1], pts[i]); edges.push({ a, b, pts, len: len * far, out, name }); }
/** A room's door, as a point of the network. */
const D = (id: string) => 'd:' + id;
// the hallways: from the building's front door past every room's door (and out of the other end where there is one)
const ENDS: Record<string, [string, string?]> = RIVER ? {} : { house: ['hw', 'he'], east: ['ew', 'ee'], block: ['bw', 'be'], west: ['wd'], games: ['gd'] };
for (const id in LAY) { const d = doorOf(id); node[D(id)] = [d.xOut, d.yCor]; }
for (const b of BUILDINGS) { const e = ENDS[b.id]; if (!e) continue; const sg = node[e[0]][0] < node[D(b.rooms[0])][0] ? 1 : -1, ds = b.rooms.slice().sort((p, q) => (node[D(p)][0] - node[D(q)][0]) * sg);
  let at = e[0]; for (const id of ds) { link(at, D(id), [], false); at = D(id); } if (e[1]) link(at, e[1], [], false); }
// the paths: curving round the lawn, never quite straight
if (RIVER) { const at = (n: string) => n.startsWith('d:') ? D(AT[n.slice(2)] || n.slice(2)) : n; for (const w of WAYS) { link(at(w.a), at(w.b), w.via); edges[edges.length - 1].always = w.always; edges[edges.length - 1].with = w.with?.map(id => AT[id] || id); } } else {
const main = (a: string, b: string) => link(a, b, [], true, 1, 'main', 'walk');
main('road', 'gate'); main('gate', 'w1'); main('w1', 'w2'); main('w2', 'w3'); main('w3', 'w4'); main('w4', 'w5'); link('w1', 'hw'); link('w4', 'bw'); link('w3', 'wd'); link('north', 'road'); link('north', D('evals')); link('he', 'ew', [], false);
link('w2', D('hall'), [[2.27, 15.62]], true, 4); link(D('hall'), 'ne', [[8.3, 15.7]], true, 4); /* the Machine hall's door is behind its back wall, hard against the first house: these two count four times their length, so that only who goes to the hall takes them */ link('he', 'ne', [[13.72, 9.2], [13.65, 13.3], [13.1, 14.5]], true, 1, 'side', 'east'); // between the two houses: a passage a tile wide
link('ne', 'green', [[10.5, 16.6]], true, 1, 'side', 'east'); link('green', 'gs', [[10.45, 22.6]], true, 1, 'side', 'east'); link('gs', 'lawn', [[13.6, 24.05]], true, 1, 'side', 'east'); link('lawn', 'bend', [[19.4, 24.55]], true, 1, 'side', 'east'); link('bend', 'be', [[21.85, 26.6], [22, 29.8]], true, 1, 'side', 'east'); // the green: down the Machine's terrace and along its south edge, bending; nothing crosses the lawn
link('ne', 'lib', [[15.0, 15.1], [19.6, 15.2], [22.7, 17.2]]); link('bend', 'lib', [[22.9, 23.4]]); /* the archive's path meets the east path at its bend: it ran on west beside it to the lawn's corner, two paths a step apart, and the carts doubled back */ link('ee', 'lib', [[23.5, 10.4], [23.5, 16]]); link('ee', 'gd', [[23.9, 7]]); link('lib', D('data'), [[26.8, 21.35]]); link(D('data'), 'libe', [[32.2, 21.35]]);
link('w5', 'works'); link('works', D('power')); link(D('power'), D('cooling')); /* the works' path: from the walk along the plant's doors */ link('be', 'south', [[22.2, 34.2], [21.95, 38], [20.9, 40.2]]);
if (dist(node[D('data')], node[D('lounge')]) > .01) link(D('data'), D('lounge'));
}
// a room added since: its door joins the nearest point
for (const id in LAY) if (!edges.some(e => e.a === D(id) || e.b === D(id))) { const p = node[D(id)]; let best = '', bd = 1e9; for (const n in node) if (n !== D(id) && !n.startsWith('d:') && dist(node[n], p) < bd) { bd = dist(node[n], p); best = n; } link(best, D(id)); }

/* ---- the shortest way ---- */
const near: Record<string, { e: Edge; to: string }[]> = {};
for (const e of edges) { (near[e.a] ||= []).push({ e, to: e.b }); (near[e.b] ||= []).push({ e, to: e.a }); }
const trees: Record<string, Record<string, Edge>> = {}; // from each start: the edge each point is reached by
/** How much longer the other named way counts for a route that prefers one. */
const OTHER = 4;
function tree(from: string, prefer?: Named) { const key = from + (prefer ? '|' + prefer : ''), cost = (e: Edge) => prefer && e.name && e.name !== prefer ? e.len * OTHER : e.len;
  if (trees[key]) return trees[key]; const by: Record<string, Edge> = {}, d: Record<string, number> = { [from]: 0 }, open = new Set([from]);
  while (open.size) { let u = '', m = 1e9; for (const n of open) if (d[n] < m) { m = d[n]; u = n; } open.delete(u);
    for (const { e, to } of near[u] || []) if (m + cost(e) < (d[to] ?? 1e9)) { d[to] = m + cost(e); by[to] = e; open.add(to); } }
  return trees[key] = by;
}
function edgesTo(from: string, to: string, prefer?: Named): Edge[] { const by = tree(from, prefer), out: Edge[] = []; let at = to; while (at !== from) { const e = by[at]; if (!e) break; out.push(e); at = e.a === at ? e.b : e.a; } return out.reverse(); }
function between(from: string, to: string, prefer?: Named): P[] { let at = from; const out: P[] = [node[from]]; for (const e of edgesTo(from, to, prefer)) { const fwd = e.a === at; out.push(...(fwd ? e.pts : e.pts.slice().reverse()).slice(1)); at = fwd ? e.b : e.a; } return out; }
const cache: Record<string, P[]> = {};
/** On the river everybody crosses the island. Once the Machine's hall stands there, the way over it bends round the core. */
let bent = false; function bend() { if (!RIVER || bent === !!isBuilt('hall')) return; bent = !bent; const e = edges.find(q => q.a === 'isle' && q.b === 'isle2')!; e.pts = bent ? smooth([node.isle, ...ROUND, node.isle2]) : [node.isle, node.isle2]; for (const k in cache) delete cache[k]; }
/** A line moved `by` tiles to the right of the way it runs: a lane of its own beside whatever else uses the way. */
export function lane(l: P[], by: number): P[] { return l.map((q, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], d = dist(a, b) || 1; return [q[0] - (b[1] - a[1]) / d * by, q[1] + (b[0] - a[0]) / d * by] as P; }); }
/** The way from inside one room's door to inside another's. */
export function wayIn(from: string, to: string): P[] { const a = doorOf(from), b = doorOf(to); return [[a.xIn, a.yIn], ...way(from, to), [b.xIn, b.yIn]]; }
/** The way from one door to another, along hallways and paths: points in tiles, both doors included. null: the entrance gate. */
export function way(from: string | null, to: string | null, prefer?: Named): P[] { bend(); const a = from ? D(from) : 'gate', b = to ? D(to) : 'gate'; return cache[a + b + (prefer || '')] ||= between(a, b, prefer); }
/** The way from one door to another in its stretches, each a hallway's (`out` false) or a path's over the grounds: `key` names the stretch whichever way it is walked. */
export function wayParts(from: string, to: string): { key: string; pts: P[]; out: boolean }[] { let at = D(from); return edgesTo(at, D(to)).map(e => { const fwd = e.a === at; at = fwd ? e.b : e.a; return { key: e.a + '>' + e.b, pts: fwd ? e.pts : e.pts.slice().reverse(), out: e.out }; }); }
/** A named way's stretches, each a line of points in tiles. */
export function named(name: Named): P[][] { return edges.filter(e => e.name === name).map(e => e.pts); }
/** The same, to a point of the ways by its name. */
export const wayTo = (x: number, y: number, to: string): P[] => wayFrom(x, y, null, to);
/** The way to a door for someone who is out on the campus at (x, y): onto the nearest point of the nearest path or hallway, then along
 *  it whichever way round is shorter; a hallway only for one who is walking in it, and out by the door for one still in the room or its doorway. (Straight to the nearest crossing went through whatever room stood between.) */
export function wayFrom(x: number, y: number, to: string | null, point?: string): P[] { bend();
  for (const id in LAY) { if (RIVER && id === 'hall') continue; /* the way over the island leads through it, and nobody goes to it: whoever is there is on that way */ const r = LAY[id], d = doorOf(id); if (Math.abs(x - d.x) < .8 && (y - d.yIn) * (y - d.yCor) < 0) return point ? between(D(id), point) : way(id, to); if (x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h) return [[d.xIn, d.yIn], ...(point ? between(D(id), point) : way(id, to))]; }
  let e = edges[0], at = 0, on: P = node.gate, bd = 1e9; const goal = point ?? (to ? D(to) : 'gate'), len = (l: P[]) => l.reduce((n, q, i) => i ? n + dist(l[i - 1], q) : 0, 0);
  for (const q of edges) for (let i = 1; i < q.pts.length; i++) { const a = q.pts[i - 1], b = q.pts[i], l = dist(a, b) || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / (l * l))), p: P = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], d = dist(p, [x, y]);
    if (d < bd && (q.out || d < .75)) { bd = d; e = q; at = i; on = p; } }
  const ahead = [on, ...e.pts.slice(at), ...between(e.b, goal).slice(1)], back = [on, ...e.pts.slice(0, at).reverse(), ...between(e.a, goal).slice(1)];
  return len(ahead) <= len(back) ? ahead : back; }
/** The way from a room's door (or from the gate) to a spot on the grounds: along the paths to the point nearest it, then over the grass. */
/** Where the outdoor paths meet (tiles), by name: from one of these somebody steps off onto the grass. */
export const MEETS: Record<string, P> = RIVER ? NODES : { green: node.green, ne: node.ne, lawn: node.lawn, lib: node.lib, libe: node.libe };
export function wayOut(from: string | null, x: number, y: number): P[] { bend(); let best = 'gate', bd = 1e9; for (const n in node) if (!n.startsWith('d:')) { const d = dist(node[n], [x, y]); if (d < bd) { bd = d; best = n; } } const out: P[] = between(from ? D(from) : 'gate', best); if (from) { const d = doorOf(from); out.unshift([d.xIn, d.yIn]); } return [...out, [x, y]]; }
/** Points of the network by name (`d:` and a room's id is its door), and the way between two of them: for the workshop's robots, whose ways start and end off the network (workshop.ts). */
export const POINTS: Readonly<Record<string, P>> = node;
export function via(from: string, to: string, prefer?: Named): P[] { bend(); return between(from, to, prefer); }
/** A hallway's end, and the building it is the door of. */
const END_OF: Record<string, string> = {}; for (const id in ENDS) for (const n of ENDS[id]) if (n) END_OF[n] = id;
/** The outdoor paths laid when these rooms are shown: those somebody takes from the gate or to the grading office, and the east path round the green once the
 *  training block is there. A path is laid as far as its next door or junction, or it is not laid yet: a stretch whose far end is neither a built room's door, a
 *  built building's door, the road, nor a meeting with another laid path is left out. `built`: whether a room stands (a plot for sale has no door). */
export function pathsFor(ids: string[], built: (id: string) => boolean = () => true, halls = false): P[][] { return laid(ids, built, halls).map(e => e.pts); }
/** The river's ways that are laid now: those somebody takes from the gate or to the grading office, and the bank's own. */
/** On the river: the way on foot from the boat's jetty to a room's door. */
export const fromJetty = (id: string): P[] => between('jetty', D(id));
export function riverPaths(ids: string[]): P[][] { const use = new Set(edges.filter(e => e.always || e.with?.every(id => ids.includes(id) && isBuilt(id)))); for (const id of ids) { for (const e of edgesTo('gate', D(id))) use.add(e); for (const e of edgesTo(D('grading'), D(id))) use.add(e); } if (isBuilt('servers')) for (const id of ['servers', 'power', 'cooling']) if (ids.includes(id)) for (const e of edgesTo('jetty', D(id))) use.add(e); /* what comes by boat goes on foot from the jetty */ return edges.filter(e => use.has(e)).map(e => e.pts); }
/** `halls`: the data halls stand, so the walk goes on to their own path at its foot. */
function laid(ids: string[], built: (id: string) => boolean, halls: boolean): Edge[] {
  const use = new Set<Edge>(); for (const id of ids) { for (const e of edgesTo('gate', D(id))) use.add(e); for (const e of edgesTo(D('grading'), D(id))) use.add(e); }
  if (ids.some(id => BUILDINGS.find(b => b.id === 'block')!.rooms.includes(id))) for (const e of edges) if (e.name === 'east') use.add(e);
  if (halls) for (const e of edges) if (e.name === 'walk') use.add(e);
  const out = [...use].filter(e => e.out), ends = (n: string) => n === 'road' || n === 'gate' || n === 'north' || n === 'w5' && halls || (n.startsWith('d:') ? built(n.slice(2)) : END_OF[n] ? BUILDINGS.find(b => b.id === END_OF[n])!.rooms.some(built) : false);
  for (let again = true; again;) { again = false; for (let i = out.length - 1; i >= 0; i--) { const e = out[i]; for (const n of [e.a, e.b]) if (!ends(n) && !out.some(q => q !== e && (q.a === n || q.b === n))) { out.splice(i, 1); again = true; break; } } }
  return out; }
/** For a check: every laid path's two ends, and whether each is a door, the road or a meeting of paths. */
export function pathEnds(ids: string[], built: (id: string) => boolean, halls: boolean): { at: P; ok: boolean; why: string }[] { const L = laid(ids, built, halls), out: { at: P; ok: boolean; why: string }[] = [];
  for (const e of L) for (const n of [e.a, e.b]) { const door = n.startsWith('d:') ? built(n.slice(2)) : !!END_OF[n] && BUILDINGS.find(b => b.id === END_OF[n])!.rooms.some(built), meet = L.some(q => q !== e && (q.a === n || q.b === n)), road = n === 'road' || n === 'gate' || n === 'north' || n === 'w5' && halls; out.push({ at: node[n], ok: door || meet || road, why: n }); }
  return out; }
