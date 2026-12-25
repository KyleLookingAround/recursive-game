// The river: the lab's place. The old map is one word away for a while (`?today`), with the same save. One storey seen from above: you, Mazes
// and grading on the top bank with the village street behind you, one bridge over an island, every other room below. This file is
// the plan and nothing else: where each room stands and which way its door faces, the river, the greens, and the ways people and
// papers take. The shapes are the designer's, read from docs/design/river.json (docs/design/RIVER.md says how to change them);
// the network is this file's, laid along the designer's paths. Tiles, x east, y south. No drawing: ground.ts paints it. The
// rules never read any of it.
import json from '../../docs/design/river.json' with { type: 'json' };
import type { Plot as FilePlot } from '../data/types.ts';
/** A plot; on the river a door may be in a side wall, `dy` tiles down it (its middle if left out). `out`: how far in front of a door in the front wall its way passes (half a tile if left out). */
export type Plot = Omit<FilePlot, 'door'> & { door?: 'top' | 'east' | 'west'; dy?: number; out?: number };

/** The river, unless the page was opened with `?today` (a page in a frame has no address of its own: `window.__q`, as in study.ts). */
export const RIVER: boolean = typeof location !== 'undefined' && !new URLSearchParams((globalThis as { __q?: string }).__q ?? location.search).has('today');
/** On the river, `?panels`: you go into a room to buy (docs/design/PANELS.md, 9 and 10; inside.ts), and a run of Mazes or Sorting is judged on the room's own table (11; tables.ts). Off, today's sheets. */
export const PANELS: boolean = RIVER && new URLSearchParams((globalThis as { __q?: string }).__q ?? location.search).has('panels');

export type P = [number, number];
/** A smooth line through the points (Catmull-Rom), a point about every `step` tiles; anything past x and y (a width) is carried along. */
export function smooth<T extends number[]>(c: T[], step = .5): T[] {
  if (c.length < 3) return c; const out: T[] = [c[0]];
  for (let i = 0; i < c.length - 1; i++) { const a = c[Math.max(0, i - 1)], p = c[i], q = c[i + 1], d = c[Math.min(c.length - 1, i + 2)], n = Math.max(2, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / step));
    for (let j = 1; j <= n; j++) { const t = j / n; out.push(p.map((_, k) => .5 * (2 * p[k] + (q[k] - a[k]) * t + (2 * a[k] - 5 * p[k] + 4 * q[k] - d[k]) * t * t + (3 * p[k] - a[k] - 3 * q[k] + d[k]) * t * t * t)) as T); } }
  return out;
}

const D = json as unknown as { home: { x: number; y: number; w: number }; rooms: Record<string, { box: number[]; door: P; doors?: P[]; side: string; outline: P[] }>; water: { line: [number, number, number][] }; greens: { name: string; outline: P[]; minute: number; until?: string }[]; bridges: { width: number; line: P[] }[] };
/** The world a player can drag over. */
export const REACH = { x0: -30, y0: -7, x1: 51, y1: 55 };
/** How far the ground is drawn: well past the farthest view on every side, so that the river and the woods run off the screen and nothing ends. */
export const BOUNDS = { x0: -52, y0: -53, x1: 80, y1: 106 };
/** The home view: the first houses, your bank, the bridge and the first green, to the path along its foot. A little wider than the plan's own, so that the dots on the right-hand rooms show whole, and so far down that the lowest row's names do. `early`, `earlyY`: how far east it reaches and where it hangs from while there is only you and Mazes. */
export const HOME_R = { x0: D.home.x - .15, x1: D.home.x + D.home.w + .4, y0: .5, y1: 37.6, early: 16.1, earlyY: 3.5 };
const oval = (o: P[]) => { const xs = o.map(p => p[0]), ys = o.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, rx: (x1 - x0) / 2, ry: (y1 - y0) / 2 }; };

/** The river's middle, with its width at each point; the pool it widens to round the island; and the island. */
export const STREAM: [number, number, number][] = [...run(D.water.line[0], D.water.line[4], 24).reverse(), ...D.water.line, ...run(D.water.line[D.water.line.length - 1], D.water.line[D.water.line.length - 5], 34)];
/** The river goes on the way it was going, as wide as it was, for so many tiles past the end of the plan's. */
function run(a: [number, number, number], b: [number, number, number], far: number): [number, number, number][] { const d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; return Array.from({ length: far * 2 }, (_, i) => [a[0] + (a[0] - b[0]) / d * (i + 1) / 2, a[1] + (a[1] - b[1]) / d * (i + 1) / 2, a[2]]); }
export const ISLAND = oval(D.greens.find(g => g.name === 'island')!.outline);
export const POOL = { x: ISLAND.x, y: ISLAND.y, rx: 6.8, ry: 5.8 };
/** The bridge's two halves, north and south of the island: middle x, from y, to y; and how wide it is. It stands from the first minute. */
export const BRIDGE = { x: D.bridges[0].line[0][0], w: D.bridges[0].width, spans: D.bridges.map(b => [b.line[0][1], b.line[1][1]] as P) };
/** The lawns, each an outline. `until`: the room whose ground it is, which takes it when it opens; `after`: the room it comes with. */
export const GREENS = D.greens.filter(g => g.name !== 'island').map(g => ({ ...oval(g.outline), outline: g.outline, until: g.until, after: g.minute ? 'fold' : undefined }));

/** Where each room stands: the box of its floor, and its door. A training room goes by its id in content/rooms.json; the plan's names for the exam room and the Machine's hall are changed for the lab's own. */
const OURS: Record<string, string> = { exam: 'evals', machine: 'hall', hall: '', workshop: '', factory: '' }; // no such rooms yet
export const PLOTS: Record<string, Plot> = {};
/** Each room's outline, clockwise, and its doors (the Machine has two, one at each bridge): by the plan's id until layout.ts asks for the lab's own (`shapeOf`). */
export const SHAPES: Record<string, { poly: P[]; doors: P[] }> = {};
export const shapeOf = (id: string) => SHAPES[id];
for (const n in D.rooms) { const r = D.rooms[n], id = OURS[n] ?? n, [x, y, w, h] = r.box, side = r.side; if (id) SHAPES[id] = { poly: r.outline, doors: r.doors || [r.door] }; if (id) PLOTS[id] = { x, y, w, h, ...(side === 'N' ? { door: 'top' } : side === 'E' ? { door: 'east' } : side === 'W' ? { door: 'west' } : {}), ...(side === 'E' || side === 'W' ? { dy: +(r.door[1] - y).toFixed(2) } : { dx: +(r.door[0] - x).toFixed(2) }) }; }
PLOTS.games.out = 0; // Sorting's back wall begins right in front of Games: the way there passes at its very door, and whoever stops at it stands on the way, not in the wall
/** The place's parts, named when the map is too far out for rooms: each with the rooms that make it (it is named once one of them stands) and a point on open ground, where its name covers no room and no seat from the farthest view. */
export const AREAS: { name: string; rooms: string[]; x: number; y: number }[] = [{ name: 'the village', rooms: ['office'], x: 12, y: -1.6 }, { name: 'your side', rooms: ['office'], x: 3.3, y: 12.6 }, { name: 'the first green', rooms: ['sort', 'servers', 'arith', 'tower'], x: 12.2, y: 26.25 }, { name: 'the works', rooms: ['power', 'cooling', 'circuit'], x: 29.2, y: 28.9 },
  { name: 'the archive', rooms: ['data'], x: -5.6, y: 35.45 }, { name: 'the exam room', rooms: ['evals'], x: -11.9, y: 37.7 }, { name: 'the second green', rooms: ['fold', 'draw', 'kernel', 'code'], x: 11.8, y: 53.9 }, { name: 'the machine', rooms: ['hall'], x: 12.2, y: 23.9 }];
/** Whether the point is inside the outline. */
export function inside(o: P[], x: number, y: number): boolean { let c = false; for (let i = 0, j = o.length - 1; i < o.length; j = i++) { const [a, b] = o[i], [p, q] = o[j]; if (b > y !== q > y && x < (p - a) * (y - b) / (q - b) + a) c = !c; } return c; }
/** The village street, west to east. Staff live along it: they come to work from a house on it, and go home to it. */
export const STREET: P[] = smooth<P>([[-62, -3], [-44, 2.6], [-33, 5.2], [-26, 4], [-22, 3.6], [-14, 2.6], [-6, 3], [3, 3.2], [12, 3.2], [23, 3.2], [30, 4.4], [37, 6.6], [39.4, 11], [38.9, 14.4], [38.6, 17]]);
/** The archive's way runs half a tile north of the plan's, which lay on the top of Sorting's back wall (a wall stands a tile high); and just clear of the front of Games, which is round. The way to grading keeps off that room's corner. */
/** Where the boat ties up (docs/ideas/WAYS.md): a jetty from the far bank at home's right edge, and the path from it between the servers and the works. Goods never cross the bridge. `stern`: where the boat's stern lies, whatever its length, clear of the planks. */
export const JETTY = { x0: 23, x1: 24.3, y0: 24.55, y1: 26.7, stern: [22.72, 24.6] as P };
/** The network's points, and its ways: [from, to, points between]. `d:room` is a room's door. A way is laid once somebody takes it; `always` are the bank's own. */
export const NODES: Record<string, P> = {
  gate: [15.4, 3.2], lane: [-.75, 3.15], west: [-10, 2.72], east: [29, 4.25], bw: [-1.4, 10.7], bo: [3.24, 10.66], bm: [10.4, 12.42], head: [12.2, 12.5], bc: [15.4, 12.55], bg: [18.2, 13.95], be: [24.2, 14.6],
  isle: [12.2, 15.2], isle2: [12.2, 22.4], foot: [12.2, 25.8], ws: [7.09, 28.7], wa: [7.1, 34.55], wt: [7.1, 37.6], t: [11.6, 37.6], et: [16.3, 37.6], es: [16.3, 33.96], ea: [16.37, 28.23], pw: [24, 37.6],
  stop: [22.6, 3.2], farw: [-33, 5.2], fare: [38.6, 17], arch: [-2.4, 27.6], yard: [-1.5, 25.9], garden: [3, 25.2], f1: [7.2, 42.3], k1: [7.2, 49.46], c1: [16.3, 49.36], dr: [16.3, 42.04], jetty: [23.7, 26.6],
};
/** `with`: laid only once all these rooms stand. */
export const WAYS: { a: string; b: string; via?: P[]; always?: boolean; with?: string[] }[] = [
  { a: 'k1', b: 'c1', via: [[8.1, 51], [11.8, 51.7], [15.5, 51]], with: ['kernel', 'code'] }, // round the foot of the second green
  { a: 'farw', b: 'west', via: [[-26, 4], [-22, 3.6], [-14, 2.6]] }, { a: 'east', b: 'fare', via: [[30, 4.4], [37, 6.6], [39.4, 11]] }, // the street past the first row, both ways: for who lives there
  { a: 'west', b: 'lane', via: [[-6, 3]], always: true }, { a: 'lane', b: 'gate', via: [[3, 3.2], [12, 3.2]], always: true }, { a: 'gate', b: 'stop', always: true }, { a: 'stop', b: 'east', via: [[26, 3.6]], always: true }, // along the village street
  { a: 'lane', b: 'bw', via: [[-.8, 6.5], [-.9, 9.4]], always: true }, { a: 'bw', b: 'bo', always: true }, { a: 'bo', b: 'bm', via: [[4.8, 11.35], [6.4, 12.1]], always: true }, { a: 'bm', b: 'head', always: true }, { a: 'head', b: 'bc', always: true },
  { a: 'gate', b: 'bc', always: true }, { a: 'bc', b: 'bg', via: [[16.1, 13.4], [17, 13.75]], always: true }, { a: 'bg', b: 'be', via: [[20, 14.4], [22, 14.5]] }, { a: 'be', b: 'd:break' }, { a: 'd:break', b: 'd:lounge' },
  { a: 'bo', b: 'd:office', always: true }, { a: 'bm', b: 'd:maze', always: true }, { a: 'bg', b: 'd:grading', always: true },
  { a: 'head', b: 'isle', via: [[12.2, 13.05]], always: true }, { a: 'isle', b: 'isle2', always: true }, { a: 'isle2', b: 'foot', via: [[12.2, 25]], always: true }, { a: 'isle2', b: 'd:hall' },
  { a: 'foot', b: 'ws', via: [[9.2, 26.3], [7.35, 27.7]] }, { a: 'ws', b: 'd:sort' }, { a: 'ws', b: 'wa' }, { a: 'wa', b: 'd:arith' }, { a: 'wa', b: 'wt' },
  { a: 'foot', b: 'ea', via: [[15, 26.3], [16.1, 27.4]] }, { a: 'ea', b: 'd:arc' }, { a: 'ea', b: 'es' }, { a: 'es', b: 'd:servers' }, { a: 'es', b: 'et' },
  { a: 'wt', b: 't' }, { a: 't', b: 'et' }, { a: 't', b: 'd:tower' }, { a: 'et', b: 'pw' }, { a: 'pw', b: 'd:power' }, { a: 'd:power', b: 'd:cooling' }, { a: 'd:power', b: 'd:circuit' },
  { a: 'ws', b: 'garden', via: [[6.7, 26.1], [5.2, 25.24]] }, { a: 'garden', b: 'd:games' }, { a: 'garden', b: 'yard', via: [[.2, 25.12]] }, { a: 'yard', b: 'arch' }, { a: 'arch', b: 'd:data' }, { a: 'd:data', b: 'd:evals' },
  { a: 'wt', b: 'f1' }, { a: 'f1', b: 'd:fold' }, { a: 'f1', b: 'k1' }, { a: 'k1', b: 'd:kernel' }, { a: 'et', b: 'dr' }, { a: 'dr', b: 'd:draw' }, { a: 'dr', b: 'c1' }, { a: 'c1', b: 'd:code' }, { a: 'jetty', b: 'pw', via: [[23.85, 28], [23.95, 31]] },
];
/** Places to sit, as gardens.ts lists its own: on the island, on the first green, in the meadow, by the coffee cart, in the kitchen garden. */
export const SEATS: { id: string; x: number; y: number; box: [number, number, number, number]; seats: P[]; open: (shown: (id: string) => boolean) => boolean }[] = [
  { id: 'isle', x: 9.6, y: 19.4, box: [-.9, -.5, .9, .5], seats: [[-.27, -.05], [.27, -.05]], open: up => !up('hall') },
  { id: 'cart', x: 19.2, y: 5.5, box: [-.7, -.8, .7, .6], seats: [[1.05, .75], [.45, 1.1], [-1.2, .5], [-.5, 1.15], [-1.9, .2]], open: () => true },
  { id: 'green', x: 10.6, y: 28.7, box: [-.9, -.5, .9, .5], seats: [[-.27, -.05], [.27, -.05]], open: () => true },
  { id: 'table', x: 20, y: 27.6, box: [-1.1, -.9, 1.1, .9], seats: [[-.5, -.75], [.5, -.75], [-.5, .75], [.5, .75]], open: up => !up(AT.arc) },
];
/** The plot ids of the rooms the plan names by their own (layout.ts fills it in: training rooms are 's0', 's1'...). */
export const AT: Record<string, string> = {};
/** How far the point is from the wall of a room, whichever way its outline runs: 0 or less inside it. */
export function offWall(id: string, x: number, y: number): number { const o = SHAPES[id]?.poly; if (!o) return 1e9; let d = 1e9; for (let i = 0; i < o.length; i++) { const [a, b] = o[i], [p, q] = o[(i + 1) % o.length], X = p - a, Y = q - b, t = Math.max(0, Math.min(1, ((x - a) * X + (y - b) * Y) / (X * X + Y * Y || 1))); d = Math.min(d, Math.hypot(a + X * t - x, b + Y * t - y)); } return inside(o, x, y) ? -d : d; }
/** The point, or, where that lies in or near the wall of a room that is not a box, the first one clear of it on the line to the room's middle. */
export function within(id: string, x: number, y: number): P { const o = SHAPES[id]?.poly; if (!o || !RIVER) return [x, y]; const xs = o.map(q => q[0]), ys = o.map(q => q[1]), mx = (Math.min(...xs) + Math.max(...xs)) / 2, my = (Math.min(...ys) + Math.max(...ys)) / 2; for (let f = 0; f < 1; f += .05) { const a = x + (mx - x) * f, b = y + (my - y) * f; if (offWall(id, a, b) < -.45) return [a, b]; } return [mx, my]; }
/** A lane beside a way, back on the way itself where it would run into a room it only passes: between Games and Sorting there is no room for two lanes. */
export function squeeze(lane: P[], way: P[], ids: string[]): P[] { return lane.map((q, i) => ids.some(id => offWall(id, q[0], q[1]) < .15) ? way[i] : q); }
/** Whether the point is in the water, `m` tiles or more from its edge (less than 0: also that far outside it). */
export function wet(x: number, y: number, m = 0): boolean {
  if (((x - ISLAND.x) / (ISLAND.rx + m)) ** 2 + ((y - ISLAND.y) / (ISLAND.ry + m)) ** 2 < 1) return false;
  if (((x - POOL.x) / (POOL.rx - m)) ** 2 + ((y - POOL.y) / (POOL.ry - m)) ** 2 < 1) return true;
  for (const [a, b, w] of STREAM) if (Math.hypot(a - x, b - y) < w / 2 - m) return true; return false;
}
/** A short phone (the founder, 24 Dec 2026): home is drawn a step smaller there, so that Sorting stands whole and the next rooms' edges show; names keep their size; and of the orange tag and a slip only one shows at a time. */
export const SHORT_S = .6, short = (): boolean => RIVER && innerHeight <= 700 && innerWidth < 500;
/** The Machine on its island: the middle of its core, how far the core reaches, and the line its belt runs on, from the south bridge's foot in at the south door, through the core and out over the north bridge. `under`: from where to where nobody sees what is on it. */
export const CORE = { x: 12.6, y: 19.1, r: 1.72 };
export const BELT = { x: CORE.x, w: .5, y0: 13.95, y1: 25.3, under: [CORE.y - 2.36, CORE.y + 1.62] as P };
/** Seconds the Machine takes to light when it is switched on, cabinet after cabinet and then its core; and when its words come: two seconds of nothing but the light after that (the founder). */
export const IGNITES = 4.3, WORDS_AT = IGNITES + 2.1;
/** `wait`: it has been bought and lights once the round on the bench is over (main.ts). */
export const SWITCH = { wait: false };
/** The way round the core once the Machine's hall stands: along its west side, between it and the cabinets. */
export const ROUND: P[] = [[11.45, 16.05], [10.55, 17.3], [10.22, 19.1], [10.55, 20.9], [11.45, 21.8]];
/** How far the bridge puts whoever crosses from its middle: people to the west, papers to the east, so that it can be read. */
export const KEEP = { people: -.36, papers: .36 };
/** Moves the points of a line that lie on the bridge or the island's way to one side of it. */
export function keepSide(l: P[], by: number): P[] { const bent = (x: number, y: number) => x < BRIDGE.x - .05 && x > 9.6 && y > 15.3 && y < 22.3; // papers never go round the core: the belt takes them through it
  return (by > 0 ? l.filter(([x, y]) => !bent(x, y)) : l).map(([x, y], i, L) => { const on = Math.abs(x - BRIDGE.x) < .05 && y > 13 && y < 25.3; if (!on && !bent(x, y)) return [x, y]; const a = L[i - 1] || L[i], b = L[i + 1] || L[i], south = b[1] >= a[1]; return [on ? x + by + (by < 0 ? south ? -.22 : .08 : 0) : x + (south ? -.17 : .17), y]; }); } // people keep a lane for each way, so nobody walks through anybody
/** A way over the island made before the Machine's hall stood there, taken round the core: the straight stretch between its two doors, either way. */
export function roundCore(l: P[]): P[] { const end = (p: P, y: number) => Math.abs(p[0] - BRIDGE.x) < .7 && Math.abs(p[1] - y) < .05; const i = l.findIndex((p, k) => k > 0 && (end(l[k - 1], 15.2) && end(p, 22.4) || end(l[k - 1], 22.4) && end(p, 15.2))); if (i < 0) return l;
  const south = l[i][1] > l[i - 1][1], mid = keepSide([[BRIDGE.x, 15.2], ...ROUND, [BRIDGE.x, 22.4]], KEEP.people).slice(1, -1); return [...l.slice(0, i), ...(south ? mid : mid.map(([x, y]): P => [x + .34, y]).reverse()), ...l.slice(i)]; }
