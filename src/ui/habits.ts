// What a woken robot does all day (docs/ideas/WAKING.md): it goes from one of its two habits to the other. A habit is a few steps on ground that is there, with one thing to hold or
// stand at, and has a bad half, that room's cheat, which shows as often as the lesson was badly judged (BAD, src/sim/waking.ts). Six on today's ground: Mazes, Games, Drawing, Protein folding, GPU
// kernels and Code repair; all eleven on the river. Behind the switch `?waking`; `?waking=maze-games,kernel-code:2` also shows those pairs, for looking at them (`:0` to `:2` is the lessons' grade), and
// keeps nothing. No number here is the game's, and the page says nowhere which pairs are jobs. Painted by src/study/works.ts.
import { nightness } from './world.ts';
import { query } from './query.ts';
import { ROOM_DEFS } from '../data/rooms.ts';
import { BAD, WAKING, gradeOf, woken } from '../sim/waking.ts';
import { BRIDGE, RIVER } from '../river/plan.ts';
import { HOMES } from '../river/village.ts';
import { people } from './people.ts';
import type { Person } from './people.ts';
import { COURT_BALL, PLACES, POND3 } from './gardens.ts';
import { s } from './state.ts';
import { POINTS, via } from './walks.ts';
import type { P } from './walks.ts';
import { MAZE, finished, through } from './workshop.ts';

const asked = query.get('waking'); WAKING.on = asked != null;
/** One step of a habit: go along a way, stand somewhere, or something happens. `way`: from one habit's place to the other's. `v`: how fast (tiles a second). `make`: told, all the while it stands there, how much of the stay is over. */
type Step = { go: P[]; v?: number; load?: boolean; way?: boolean } | { stay: number; face?: number; make?: (part: number) => void } | { act: () => void };
/** A woken robot on the map, and the thing it has to do with: its ball (where from, where to, how far along, and at which spot) and the lamp it is at. `near`: the point of the ways it set out from. `ill`: it does the bad half now; `half`: it leaves this half done. */
export interface Mind { key: string; ids: [string, string]; bad: [number, number]; x: number; y: number; a: number; run: number; load: boolean; still: boolean; strays: number; ball: { x: number; y: number; from: P; to: P; t: number; i: number } | null; lamp: number | null; no: number; now: string; near: string; ill: boolean; half: boolean; bag: boolean; steps: Step[]; d: number; left: number; n: number; turn: number; round: number; first: boolean; way: boolean }
export const minds: Mind[] = [];
const PACE = 1.15, RUN = 1.9;
const placeOf = (id: string) => PLACES.find(p => p.id === id) || { x: 0, y: 0 }, COURT = placeOf('court'), POND = placeOf('pond');
/** Where the ball is kicked to: on the court; on the river, on the second green, which is open grass (the first is small, has a bench and a tree, and the orange tag often lies over it). */
const SPOTS: P[] = RIVER ? [[10.2, 43.2], [11.8, 44.8], [13.3, 43.3], [11.2, 46.5], [13.4, 46], [10.3, 45.1]] : ([[-1.05, .15], [.95, .75], [-.3, 1.35], [1.05, -.1], [-.95, .95], [.3, .05]] as P[]).map(([x, y]) => [COURT.x + x, COURT.y + y]);
/** The river's two goals on the second green, each by the middle of its foot, and where the ball lies until a robot has it: an empty field with a ball is there before any robot plays. */
export const GOALS: P[] = RIVER ? [[11.8, 41.5], [11.8, 48.5]] : [], REST: P = SPOTS[1]!;
/** Nobody has the ball. */
export const idle = () => !minds.some(m => m.ball);
/** What it runs round and round, badly taught: the pond, clear of its bench and the water; on the river the second green, just inside its edge. From the side it comes to it. */
const LAP: P[] = Array.from({ length: 33 }, (_, i) => { const a = i / 32 * Math.PI * 2 + Math.PI; return RIVER ? [11.8 + Math.cos(a) * 2.9, 44.8 + Math.sin(a) * 4.4] : [POND.x + Math.cos(a) * (POND3.rx + .5), POND.y + POND3.dy + Math.sin(a) * (POND3.ry + .62)]; });
const DOOR: P = [MAZE.x + MAZE.n + .55, MAZE.y + MAZE.door + .6], HUB = RIVER ? 'foot' : 'green', PLAY = RIVER ? 'f1' : 'green', IN: P[] = RIVER ? [[8.9, 43.2]] : [[13.4, 20.3]], hub = POINTS[HUB]!, play = POINTS[PLAY]!;
/** The lamps that go out in turn, a step off a path, with the way to each from the hub. They are there while somebody has Code repair's lesson. */
export interface Lamp { at: P; to: P[]; state: 'whole' | 'broken' | 'lit' | 'gone' }
const lamp = (x: number, y: number, ...to: P[]): Lamp => ({ at: [x, y], to: [hub, ...to, [x, y + .42]], state: 'whole' });
const part = (a: string, b: string, keep: (p: P) => boolean) => via(a, b).filter(keep).slice(1);
export const lamps: Lamp[] = RIVER ? [lamp(9.5, 25.35, ...part('foot', 'ws', p => p[0] > 9.7)), lamp(15.3, 25.5, ...part('foot', 'ea', p => p[0] < 15.1)), lamp(8, 31.4, ...part('foot', 'wa', p => p[1] < 31.8))] : [lamp(11.75, 18.9), lamp(12.1, 24.75, ...part('green', 'lawn', p => p[0] < 12)), lamp(19.2, 24.95, ...via('green', 'lawn').slice(1), ...part('lawn', 'bend', p => p[0] < 19))];
/** Where a lamp is carried to, out of sight: behind the first house; on the river, off past the archive. */
const HIDE: P[] = RIVER ? [...via('foot', 'arch')] : [hub, POINTS.ne!, [15.8, 14.75]];
/** What has been drawn on the path in chalk: which picture (CHALK), and how much of it, 0 to 1. The oldest is worn away under the next one. */
export interface Chalk { at: P; pic: number; part: number }
export const chalks: Chalk[] = [];
const round = (n: number, f: (i: number) => P): P[] => Array.from({ length: n + 1 }, (_, i) => f(i % n));
/** The pictures, each a line in a square from -.5 to .5: a house, a star, a sun, a fish. */
export const CHALK: P[][] = [[[-.42, .5], [-.42, -.05], [0, -.5], [.42, -.05], [.42, .5], [.12, .5], [.12, .15], [-.12, .15], [-.12, .5], [-.42, .5]], round(10, i => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? .21 : .52; return [Math.cos(a) * q, Math.sin(a) * q]; }),
  round(16, i => { const a = i * Math.PI / 8, q = i % 2 ? .28 : .52; return [Math.cos(a) * q, Math.sin(a) * q]; }), [[.5, -.28], [.22, 0], [0, .24], [-.28, .22], [-.52, 0], [-.28, -.22], [0, -.24], [.22, 0], [.5, .28], [.5, -.28]]];
/** Where it draws: on the village street, in the home view; today, on the long walk. */
const SHEETS: P[] = RIVER ? [[4.2, 3.08], [6.35, 3.08], [9, 3.08], [11.4, 3.08]] : [[POINTS.w2![0], 17.4], [POINTS.w2![0], 19], [POINTS.w2![0], 20.6], [POINTS.w2![0], 22.2]], ROAD = RIVER ? 'gate' : 'w2';
/** Blankets left lying on the grass: spread out, folded, or in a knot. Somebody has had it out again by the time a robot comes back to it. */
export interface Blanket { at: P; to: P[]; state: 'out' | 'folded' | 'knot'; part: number }
const blanket = (x: number, y: number, ...to: P[]): Blanket => ({ at: [x, y], to: [POINTS[FOLD]!, ...to, [x - .95, y + .1]], state: 'out', part: 0 }), FOLD = RIVER ? 'gate' : 'green';
export const blankets: Blanket[] = RIVER ? [blanket(17.5, 4.65), blanket(17.4, 5.75)] /* west of the cart, clear of the bus stop */ : [blanket(12.9, 20), blanket(13.2, 17.3)];
/** A throw that is the same in every lab: the robot's own number and how many times it has begun something. */
const chance = (m: { no: number }, n: number) => { const q = Math.sin((m.no + 1) * 91.7 + n * 47.3) * 43758.5453; return q - Math.floor(q); };
const back = (l: P[]) => l.slice().reverse();

/** Each habit: the point of the ways it is near (between two habits a robot keeps to the ways), and its steps from there and back, done well or badly. `half`: the GPU kernels' own bad half, whatever the habit:
 *  it leaves it half done. */
const DOES: Record<string, { near: (m: Mind) => string; steps: (m: Mind, bad: boolean, half: boolean) => Step[] }> = {
  // straight in to the middle and straight out: no stop, no look. Badly: the same, in a line, through every hedge. With no hedge maze there is nowhere to find the way to: it stands by the exam room
  maze: { near: () => finished('maze') && !RIVER ? 'w4' : EXAM, steps: (m, bad, half) => { const home = RIVER ? DOORSTEP : POINTS[EXAM]!; if (RIVER || !finished('maze')) return [{ go: [home, BY] }, { stay: 24, face: Math.PI / 2 }, { go: [BY, home] }];
    const way = through([14, 21, 0][m.n % 3]!), end = half ? Math.ceil(way.length / 2) : way.length, l = bad ? [way[end - 1]!] : way.slice(0, end), road: P[] = [POINTS.w4!, [POINTS.w4![0], DOOR[1]], DOOR]; return [{ go: [...road, ...l, ...back(l).slice(1), ...back(road)] }]; } },
  // after the ball, and it rolls on. Badly: round and round
  games: { near: () => PLAY, steps: (m, bad, half) => { m.ball ||= { x: REST[0], y: REST[1], from: REST, to: REST, t: 1, i: 1 }; /* badly taught, it leaves the ball lying there */ if (bad) return [{ go: [play, ...IN, ...LAP, ...LAP, ...(half ? [] : LAP), ...back(IN), play], v: RUN }]; const out: Step[] = []; let at = -1; const i0 = m.ball.i;
    for (let i = i0; i < i0 + (half ? 4 : 9); i++) { const p = SPOTS[i % SPOTS.length]!, q = SPOTS[(i + 1) % SPOTS.length]!; out.push({ go: [...(at < 0 ? [play, ...IN] : [SPOTS[at]!]), p], v: RUN }, { act: () => { m.ball = { x: p[0], y: p[1], from: p, to: q, t: 0, i: i + 1 }; } }, { stay: .22 }); at = i % SPOTS.length; } out.push({ go: [SPOTS[at]!, ...back(IN), play] }); return out; } },
  // it stands at the lamp that has gone out until it works. Badly: it carries the lamp away, out of sight, and comes back without
  code: { near: () => HUB, steps: (m, bad, half) => { const busy = new Set(minds.filter(o => o !== m).map(o => o.lamp)), at = [0, 1, 2].map(i => (m.no + m.n + i) % 3).find(i => !busy.has(i)) ?? 0, L = lamps[at]!; m.lamp = at; L.state = 'broken'; const to = L.to, up = { face: -Math.PI / 2 };
    return bad ? [{ go: to }, { stay: 1.6, ...up }, { act: () => { L.state = 'gone'; } }, { go: [...back(to), ...HIDE], load: true }, { stay: 1 }, { go: back(HIDE) }] : [{ go: to }, { stay: half ? 3 : 8, ...up }, ...(half ? [] : [{ act: () => { L.state = 'lit'; } }, { stay: 1.6, ...up }]), { go: back(to) }]; } } };
/** Drawing and Protein folding. */
Object.assign(DOES, {
  // a picture in chalk on the path, and it steps back to look. Badly: it leaves each one half done, and starts the next
  draw: { near: () => ROAD, steps: (m, bad, half) => { const out: Step[] = [], home = POINTS[ROAD]!; let from = home; for (let i = 0; i < (bad ? 3 : 2); i++) { const no = chalkNo++, at = SHEETS[no % SHEETS.length]!, by: P = [at[0] + (RIVER ? 1.05 : .95), at[1] + (RIVER ? .2 : .1)], c: Chalk = { at, pic: (no * 3 + (no >> 2)) % CHALK.length, part: 0 }, to = bad || half ? .5 : 1;
      out.push({ go: [from, by] }, { act: () => { const w = chalks.findIndex(q => q.at === at); if (w >= 0) chalks.splice(w, 1); chalks.push(c); } }, { stay: 7 * to, face: Math.PI, make: f => { c.part = f * to; } }, ...(to < 1 ? [] : [{ stay: 1.4 }])); from = by; } out.push({ go: [from, home] }); return out; } },
  // a blanket somebody left on the grass, folded square. Badly: it ends in a knot
  fold: { near: () => FOLD, steps: (m, bad, half) => { const B = blankets[(m.no + foldNo++) % 2]!; B.state = 'out'; B.part = 0; return [{ go: B.to }, { stay: half ? 2.5 : 5, face: 0, make: f => { B.part = half ? f / 2 : f; } }, ...(half ? [] : [{ act: () => { B.state = bad ? 'knot' : 'folded'; } }, { stay: 1.4, face: 0 }]), { go: back(B.to) }]; } } } satisfies typeof DOES);
let chalkNo = 0, foldNo = 0;
const EXAM = 'd:evals', BY: P = [POINTS[EXAM]![0] + (RIVER ? 2.7 : 1.1), POINTS[EXAM]![1] + (RIVER ? -.55 : .5)];
/** The way between two points of the ways, for a robot. On the river the path to the exam room's door runs behind its back wall, which stands a tile high: there it keeps to the wall's far side, in sight. */
export function way(a: string, b: string): P[] { const l = via(a, b); return RIVER ? l.map(([x, y]): P => [x, x < -8.3 && x > -16 && Math.abs(y - POINTS[EXAM]![1]) < 1 ? POINTS[EXAM]![1] - .45 : y]) : l; }
/** Where a robot stands to be woken, before the exam room's door, and its way there from the shed's side (src/ui/waking.ts). */
export const DOORSTEP: P = [POINTS[EXAM]![0], POINTS[EXAM]![1] - .45], FROM_SHED: P[] = RIVER ? [[-6.1, 26.9], ...way('d:data', EXAM).filter(p => p[0] < -6.1), DOORSTEP] : [];
/** Pairs awake in the rules whose robot is still being woken, and those that set out from the door and not from where their first habit is. */
export const hold = new Set<string>(), born = new Set<string>();
/** The post, for one who knows the way and is quick (JOBS, src/sim/waking.ts): from house to house along the street, a letter at each door. Badly taught, it goes back and forth. */
export const letters: { at: P; t: number }[] = [];
const ROUND: P[] = RIVER ? HOMES.filter(h => h.row === 'first' && h.x > 1 && h.x < 27).map(h => [h.x, h.y + 1.4] as P).sort((a, b) => b[0] - a[0]) : [];
Object.assign(DOES, { post: { near: () => 'gate', steps: (m, bad, half) => { const all = bad ? [...ROUND.filter((_, i) => i % 2), ...ROUND.filter((_, i) => !(i % 2))] : ROUND, list = half ? all.slice(0, Math.ceil(all.length / 2)) : all, gate = POINTS.gate!, on = (p: P): P => [p[0], gate[1]]; let from: P = gate; const out: Step[] = [{ act: () => { m.bag = true; } }];
  for (const p of list) { out.push({ go: [from, on(p), p] }, { stay: .7, face: -Math.PI / 2 }, { act: () => { letters.push({ at: p, t: 0 }); } }); from = p; } out.push({ go: [from, on(from), gate] }, { act: () => { m.bag = false; } }); return out; } } } satisfies typeof DOES);
/* ---- Circuits, Block towers, Arithmetic, Sorting, Abstraction: on the river only. What they leave stands where the home view shows it. ---- */
/** A row of small lamps by the path west of the server room, which come on as it goes by. `on`: whether each is lit. */
export const row: { at: P; on: boolean }[] = RIVER ? [32.3, 33.4, 34.5, 35.6, 36.7].map(y => ({ at: [15.4, y] as P, on: false })) : [];
/** The stacks of crates on the bank below the grading office: how many stand on each, and whether it was done badly (it leans, with a gap in it). */
export interface Stack { at: P; n: number; bad: boolean }
export const stacks: Stack[] = RIVER ? [[23, 16.5], [22.1, 16.5], [21.2, 16.5]].map(at => ({ at: at as P, n: 0, bad: false })) : [];
/** Loose crates it takes them from. */ export const LOOSE: P[] = [[19.3, 16.2], [19.9, 15.9], [20.1, 16.5]];
const FULL = 4; let stackNo = 0;
/** The counting board by the bridge: who has crossed since it was put up, as the robot has it (`n`), and really (`real`). Null until somebody counts. */
export let board: { at: P; n: number; real: number; flash: number } | null = null;
const BOARD: P = [13.55, 25.75]; let wasOver = new Set<Person>(), miscount = false;
const over = (p: Person) => Math.abs(p.x - BRIDGE.x) < 1.2 && p.y > 23.2 && p.y < 24.6;
function count(dt: number) { if (!board) return; board.flash = Math.max(0, board.flash - dt); const now = new Set(people.filter(over)); for (const p of now) if (!wasOver.has(p)) { board.real++; board.n = (miscount ? board.n + (board.real % 2 ? 3 : -1) : board.n + 1) % 100; if (board.n < 0) board.n = 7; board.flash = .5; } wasOver = now; }
/** Five pots on the grass between the river and the path, in a row: each by its size, 0 to 4, or null where one is missing. The wind, or somebody, has them mixed up again by the next time. */
export const pots: (number | null)[] = RIVER ? [2, 0, 4, 1, 3] : [];
export const potAt = (i: number): P => [6.6 + i * .48, 25.05]; let potNo = 0;
/** One thing a robot has left: a picture, a blanket, a lamp, some crates or pots, a ball, a counting board, a letter. `k`: its size; `part`: how far done (a picture, a folded blanket); `turned`: the wrong way round; `n`: how many crates, or the number on the board; `seq`: which came first. */
export interface Thing { kind: 'chalk' | 'blanket' | 'lamp' | 'crates' | 'pots' | 'ball' | 'board' | 'letter'; at: P; k: number; pic: number; part: number; bad: boolean; lit: boolean; turned: boolean; n: number; list: (number | null)[]; seq: number }
let seq = 0; const thing = (kind: Thing['kind'], at: P, o: Partial<Thing> = {}): Thing => ({ kind, at, k: 1, pic: 1, part: 1, bad: false, lit: false, turned: false, n: 0, list: [], seq: seq++, ...o });
/** The smaller second ones that Abstraction's robot has left beside things; past `COPIES` the oldest goes. */
export const copies: Thing[] = []; const COPIES = 7, LESS = .62;
/** The lessons whose things are on the map: what a robot has made stays when it is brought back. */
export const there = new Set<string>();
/** What lies on the map to leave a second one of: the point of the ways it is near, the way from there, where the second one goes, and a copy of it as it is now. */
interface Found { key: string; near: string; to: P[]; at: P; face: number; like: () => Thing }
function found(): Found[] { const out: Found[] = [], add = (key: string, near: string, to: P[], at: P, face: number, like: () => Thing) => { out.push({ key, near, to, at, face, like }); };
  for (const c of chalks) if (c.part >= .5) add(`chalk ${c.at[0]} ${c.pic}`, ROAD, [[c.at[0] + 1.6, c.at[1] + .3]], [c.at[0] + .85, c.at[1] + .14], Math.PI, () => thing('chalk', c.at, { pic: c.pic, part: c.part }));
  if (there.has('fold')) for (const b of blankets) if (b.state !== 'out') add('blanket ' + b.at[0], FOLD, [...b.to.slice(1, -1), [b.at[0] - .95, b.at[1] + .1]], [b.at[0] + .1, b.at[1] + .62], .4, () => thing('blanket', b.at, { bad: b.state === 'knot' }));
  if (there.has('circuit')) row.forEach((l, i) => { if (l.on && i % 2 === 0) add('row ' + i, 'es', [[16.15, l.at[1] + .5]], [l.at[0], l.at[1] + .55], Math.PI, () => thing('lamp', l.at, { lit: true, k: .55 })); });
  if (there.has('code')) lamps.forEach((l, i) => { if (l.state === 'lit') add('lamp ' + i, HUB, l.to.slice(1), [l.at[0] + .55, l.at[1] + .1], -.6, () => thing('lamp', l.at, { lit: true, k: .8 })); });
  if (there.has('tower')) stacks.forEach((q, i) => { if (q.n > 1) add('crates ' + i, 'be', [[22.2, 14.9], [q.at[0] - .75, q.at[1] + .75]], [q.at[0], q.at[1] + .72], 0, () => thing('crates', q.at, { n: q.n, bad: q.bad })); });
  if (there.has('sort') && pots.every((q, i) => q == null || !i || q > (pots[i - 1] ?? -1))) add('pots', 'garden', [[5.2, 25.05], [6.2, 24.4], [5.75, 24.5]], [6.75, 24.5], 0, () => thing('pots', potAt(2), { list: pots.slice() }));
  if (board && board.real) add('board', 'foot', [[12.75, 26.15]], [12.8, 25.6], -Math.PI / 2, () => thing('board', BOARD, { n: board!.n }));
  if (!out.length) add('street lamp', 'foot', [[10.5, 25.95]], [10.75, 25.25], -.6, () => thing('lamp', [11.1, 25.1], { lit: true, k: .8 })); // nobody has left anything yet: the lamp by the bridge
  return out; }
/** The nearest one that has no second yet, or, once each has, the one that was done longest ago. */
let done: string[] = [], pick: Found | null = null;
function choose(m: Mind): Found { const l = found(), off = (f: Found) => { const e = POINTS[f.near]!; return Math.hypot(f.at[0] - m.x, f.at[1] - m.y) + Math.hypot(e[0] - f.at[0], e[1] - f.at[1]) * .01; }, fresh = l.filter(f => !done.includes(f.key)).sort((a, b) => off(a) - off(b)); return pick = fresh[0] || l.sort((a, b) => done.indexOf(a.key) - done.indexOf(b.key))[0]!; }
/** A second one, a size smaller. Badly taught, a picture or a blanket is the wrong way round, and anything else stands beside the wrong thing (`wrong`), or the wrong way round where there is no other. */
function second(of: Thing, at: P, bad: boolean, other?: Thing): Thing { const flat = of.kind === 'chalk' || of.kind === 'blanket', t = bad && !flat && other ? other : of; return thing(t.kind, at, { ...t, at, k: t.k * LESS, turned: bad !== t.turned && (flat || t === of), seq: seq++ }); }
if (RIVER) Object.assign(DOES, {
  // at dusk a lamp comes on as it goes by, and by day it goes out. Badly: they come on at noon
  circuit: { near: () => 'es', steps: (_m, bad, half) => { const home = POINTS.es!, x = home[0] - .15, list = row.slice(0, half ? 2 : 5); let from = home; const out: Step[] = []; for (const l of list) { const by: P = [x, l.at[1]]; out.push({ go: [from, by] }, { act: () => { l.on = bad || dark() > .35; } }, { stay: .5, face: Math.PI }); from = by; } out.push({ go: [from, home] }); return out; } },
  // crate on crate, from the loose ones to a stack of four. Badly: it leans, with a gap in it
  tower: { near: () => 'be', steps: (m, bad, half) => { let S = stacks[stackNo % 3]!; if (S.n >= FULL) { S = stacks[++stackNo % 3]!; S.n = 0; } S.bad = bad; const T = S, home = POINTS.be!, down: P = [22.2, 14.9], by: P = [T.at[0] - .72, T.at[1] + .12], at: P = [20.5, 17.05], out: Step[] = [{ go: [home, down, at] }];
    for (let i = 0; i < (half ? 1 : 2); i++) out.push({ stay: .5, face: Math.PI }, { go: [at, [by[0], at[1]], by], load: true }, { act: () => { T.n++; } }, { stay: .7, face: 0 }, { go: [by, [by[0], at[1]], at] }); out.push({ go: [at, down, home] }); return out; } },
  // it stands at the foot of the bridge with a board, and counts whoever crosses. Badly: the board is wrong
  arith: { near: () => 'foot', steps: (m, bad, half) => { const by: P = [14.25, 25.95], home = POINTS.foot!; return [{ go: [home, [13.6, 26.15], by] }, { act: () => { board ||= { at: BOARD, n: 0, real: 0, flash: 0 }; miscount = bad; } }, { stay: half ? 8 : 20, face: Math.PI }, { go: [by, [13.6, 26.15], home] }]; } },
  // five pots in a row by size. Badly: one is missing from the row afterwards
  sort: { near: () => 'garden', steps: (m, bad, half) => { const home = POINTS.garden!, IN1: P[] = [[5.2, 25.05], [6.1, 24.45]], from = (i: number): P => [potAt(i)[0], potAt(i)[1] - .6]; const mix = [[2, 0, 4, 1, 3], [4, 1, 0, 3, 2], [1, 3, 4, 0, 2]][potNo++ % 3]!; mix.forEach((q, i) => { pots[i] = q; }); const l = mix.slice(), out: Step[] = []; let at = home, first = true;
    for (let i = 0; i < (half ? 2 : 4); i++) { const j = l.indexOf(i); if (j === i) continue; const a = from(j), b = from(i); out.push({ go: [at, ...(first ? IN1 : []), a] }, { stay: .5, face: Math.PI / 2 }, { go: [a, b], load: true }, { act: () => { const q = pots[i]!; pots[i] = pots[j]!; pots[j] = q; } }, { stay: .4, face: Math.PI / 2 }); [l[i], l[j]] = [l[j]!, l[i]!]; at = b; first = false; }
    if (bad && !half) { const a = from(2); out.push({ go: [at, a] }, { act: () => { pots[2] = null; } }, { go: [a, ...back(IN1), home], load: true }); } else out.push({ go: [at, ...back(IN1), home] }); return out; } },
  // a second one of whatever lies nearest, a size smaller. Badly: the wrong way round, or beside the wrong thing
  arc: { near: m => choose(m).near, steps: (_m, bad, half) => { const f = pick!, home = POINTS[f.near]!, by = f.to.at(-1)!, of = f.like(), T = second(of, f.at, bad, found().find(q => q.key !== f.key && q.like().kind !== of.kind)?.like()), grows = T.kind === 'chalk' || T.kind === 'blanket', whole = T.part, put = () => { for (let i = copies.length - 1; i >= 0; i--) if (Math.hypot(copies[i]!.at[0] - T.at[0], copies[i]!.at[1] - T.at[1]) < .3) copies.splice(i, 1); copies.push(T); if (copies.length > COPIES) copies.shift(); done = [...done.filter(k => k !== f.key), f.key]; };
    return [{ go: [home, ...f.to] }, { stay: 1.6, face: f.face }, ...(grows ? [{ act: () => { T.part = 0; put(); } }, { stay: half ? 2 : 4, face: f.face, make: (u: number) => { T.part = whole * (half ? u / 2 : u); } }] : half ? [{ stay: 2, face: f.face }] : [{ stay: 2.4, face: f.face }, { act: put }]), { stay: 1.4, face: f.face }, { go: [by, ...back(f.to).slice(1), home] }]; } } } satisfies typeof DOES);
/** How dark it is, 0 to 1 (a check can say). */
let said: number | null = null; const dark = () => said ?? nightness(), setDark = (n: number | null) => { said = n; };
/** The GPU kernels' lesson is no errand of its own: whatever the other habit is, it does that one, at a run, twice as fast, and goes straight on to the next. */
const FAST = 'kernel';
export const fast = (m: { ids: [string, string] }) => m.ids.includes(FAST);
export const DRAWN = [...Object.keys(DOES).filter(id => id !== 'post'), FAST];
/** Everything a robot with the GPU kernels' lesson does goes at twice the pace. */
const speed = (m: Mind) => fast(m) ? 2 : 1;
/** How many rounds of a habit before it goes to the other: they walked two thirds of the time with one (the founder, 24 Dec 2026). */
const ROUNDS: Record<string, number> = { games: 3, code: 3, draw: 3, fold: 4, post: 3, circuit: 5, tower: 3, arith: 2, sort: 3, arc: 3, maze: RIVER ? 2 : 3 };
/** What it does first, there and then, by the exam room, so that the player sees who it is: a small one of its habit. What comes of it stays there: five places in a row along the path, filled from the far end, so that whoever is woken next never steps over what is there. */
export const doorRow: (Thing | null)[] = [null, null, null, null, null];
const PATH_Y = POINTS[EXAM]![1], rowAt = (i: number): P => [-5.55 - i * .68, PATH_Y - .5], CORNER: P[] = RIVER ? [[-8.5, DOORSTEP[1]]] : [];
/** The next place: an empty one, or, once all five are taken, the oldest's. */
const free = () => { const i = doorRow.indexOf(null); return i >= 0 ? i : doorRow.reduce((b, q, j) => q!.seq < doorRow[b]!.seq ? j : b, 0); };
const last = () => doorRow.reduce<Thing | null>((b, q) => q && (!b || q.seq > b.seq) ? q : b, null);
/** Which of its lessons a robot tries first: one with something to show; Abstraction's, as soon as there is something to leave a second one of. '' if neither has. */
function firstOf(m: { ids: [string, string] }): string { const l = ownOf(m); return l.includes('arc') && last() ? 'arc' : l.find(id => id in FIRST && id !== 'arc') ?? ''; }
/** What a first go leaves at place `i`, done. Null: nothing. */
function leaves(id: string, bad: boolean, i: number): Thing | null { const at = rowAt(i), t = (kind: Thing['kind'], o: Partial<Thing>) => thing(kind, at, { bad, ...o });
  switch (id) { case 'draw': return t('chalk', { k: .6, part: bad ? .5 : 1 }); case 'fold': return t('blanket', { k: .72, at: [at[0] + .2, at[1]] }); case 'code': return bad ? null : t('lamp', { k: .8, lit: true }); case 'circuit': return t('lamp', { k: .55, lit: bad || dark() > .35 }); case 'games': return t('ball', {}); case 'post': return t('letter', {});
    case 'tower': return t('crates', { k: .75, n: 3 }); case 'sort': return t('pots', { k: .58, list: bad ? [0, null, 4] : [0, 2, 4] }); case 'arith': return t('board', { k: .65, n: 1 }); case 'arc': { const of = last(); return of && second(of, at, bad); } default: return null; } }
const FIRST: Record<string, (m: Mind, bad: boolean) => Step[]> = {}, first = (id: string, how: (T: Thing, by: P, face: { face: number }, bad: boolean) => Step[]) => { FIRST[id] = (_m, bad) => { const i = free(), [x, y] = rowAt(i), by: P = [x - .7, y + .22], T = leaves(id, bad, i) || thing('lamp', rowAt(i), { k: .8 }); return [{ go: [DOORSTEP, ...(by[0] > CORNER[0]![0] ? CORNER : []), by] }, { act: () => { doorRow[i] = T; } }, ...how(T, by, { face: 0 }, bad), { go: [by, ...(by[0] > CORNER[0]![0] ? CORNER : []), DOORSTEP] }]; }; };
/** Its picture or its blanket takes shape while it stands there. */
const shape = (secs: number) => (T: Thing, _by: P, f: { face: number }): Step[] => { const to = T.part; T.part = 0; return [{ stay: secs * to, ...f, make: u => { T.part = to * u; } }, { stay: 1.5, ...f }]; };
first('draw', shape(6)); first('fold', shape(5));
first('code', (T, by, f, bad) => { T.lit = false; return bad ? [{ stay: 1.6, ...f }, { act: () => { doorRow[doorRow.indexOf(T)] = null; } }, { go: [by, [by[0] - 1, by[1] + .3] as P, by], load: true }] : [{ stay: 4.5, ...f }, { act: () => { T.lit = true; } }, { stay: 1.8, ...f }]; });
first('circuit', (T, by, f) => { const on = T.lit, off: P = [by[0] - .7, by[1] + .2]; T.lit = false; return [{ stay: .4, ...f }, { act: () => { T.lit = true; } }, { stay: 1.4, ...f }, { go: [by, off] }, { stay: .8, ...f }, { act: () => { T.lit = on; } }, { stay: 1.2, ...f }, { go: [off, by] }]; }); // by day it only tries it
first('tower', (T, by, f) => { const a: P = [by[0] - .75, by[1] + .3]; T.n = 0; return [{ go: [by, a] }, ...[0, 1, 2].flatMap((): Step[] => [{ go: [a, by], load: true }, { act: () => { T.n++; } }, { stay: .5, ...f }, { go: [by, a] }]), { go: [a, by] }]; });
first('arith', (T, _by, f, bad) => { const all = doorRow.filter(Boolean).length, n = Math.max(1, all); T.n = 0; return [...Array.from({ length: n }, (_, i): Step[] => [{ stay: Math.min(1.2, 4 / n), ...f }, { act: () => { T.n = i + 1 + (bad && i === n - 1 ? 2 : 0); } }]).flat(), { stay: 1.6, ...f }]; }); // it counts what lies there
first('sort', (T, by, f, bad) => { const end = T.list; T.list = [4, 0, 2]; return [{ stay: 1.3, ...f }, { act: () => { T.list = [0, 4, 2]; } }, { stay: 1.3, ...f }, { act: () => { T.list = [0, 2, 4]; } }, { stay: 1, ...f }, { act: () => { T.list = end; } }, { stay: bad ? .6 : 1, ...f }, ...(bad ? [{ go: [by, [by[0] - .5, by[1] + .1] as P, by], load: true }] : [])]; });
first('arc', (T, by, f) => T.kind === 'chalk' || T.kind === 'blanket' ? [{ stay: 1, ...f }, ...shape(5)(T, by, f)] : [{ stay: 3, ...f }]);
FIRST.post = m => { const i = free(), T = leaves('post', false, i)!, by: P = [T.at[0] - .6, T.at[1] + .25]; return [{ act: () => { m.bag = true; } }, { stay: 1 }, { go: [DOORSTEP, ...CORNER, by] }, { stay: .8, face: 0 }, { act: () => { doorRow[i] = T; } }, { stay: 1.4, face: 0 }, { go: [by, ...CORNER, DOORSTEP] }]; };
// after the ball, along the path; badly, round and round, and the ball lies where it was
FIRST.games = (m, bad) => { const i = free(), T = leaves('games', bad, i)!, y = PATH_Y + .1, S: P[] = [[-7.9, y - .05], [-6.2, y + .1], [-7.6, y + .15], [-6.4, y]], out: Step[] = []; if (bad) { const r = Array.from({ length: 25 }, (_, j): P => [-7.1 + .9 * Math.cos(j / 4 * Math.PI + Math.PI), y + .05 + .22 * Math.sin(j / 4 * Math.PI + Math.PI)]); return [{ act: () => { doorRow[i] = T; } }, { go: [DOORSTEP, ...CORNER, ...r, ...CORNER, DOORSTEP], v: RUN }]; }
  m.ball = { x: S[0]![0], y: S[0]![1], from: S[0]!, to: S[0]!, t: 1, i: 1 }; for (let j = 0; j < 4; j++) { const p = S[j]!, q = S[j + 1] || T.at; out.push({ go: [...(j ? [S[j - 1]!] : [DOORSTEP, ...CORNER]), p], v: RUN }, { act: () => { m.ball = { x: p[0], y: p[1], from: p, to: q, t: 0, i: 1 }; } }, { stay: .3 }); } return [...out, { stay: 1.2, face: -.5 }, { act: () => { m.ball = null; doorRow[i] = T; } }, { stay: .8, face: -.5 }, { go: [S[3]!, ...CORNER, DOORSTEP] }]; };
/** Another lab: nothing lies about but, by the exam room, what the robots that are awake did first. */
function afresh() { minds.length = chalks.length = letters.length = copies.length = 0; there.clear(); done = []; board = null; doorRow.fill(null); for (const l of lamps) l.state = 'whole'; for (const l of row) l.on = false; for (const q of stacks) q.n = 0; for (const b of blankets) { b.state = 'out'; b.part = 0; }
  if (RIVER) woken(s).slice(-5).forEach((w, i) => { const ids: [string, string] = [ROOM_DEFS[w.a]!.id, ROOM_DEFS[w.b]!.id], id = firstOf({ ids }), k = ids.indexOf(id === 'post' ? 'maze' : id), bad = k >= 0 && chance({ no: i }, 0) < BAD[gradeOf(s, k ? w.b : w.a)]; if (id) doorRow[free()] = leaves(id, bad, free()); }); }
let whose: unknown = null;
/** The robot woken last still does its first thing: the view stays with it (waking.ts). */
export const showing = (key: string) => minds.some(m => m.key === key && m.first);
const len = (l: P[]) => l.reduce((n, q, i) => i ? n + Math.hypot(q[0] - l[i - 1]![0], q[1] - l[i - 1]![1]) : 0, 0);
/** What it does in turn: its own two habits, or, with the GPU kernels' lesson, the other one; a postman's round before that. A habit not drawn yet is left out, and with none it stands by the exam room. */
const ownOf = (m: { ids: [string, string] }): string[] => { if (RIVER && m.ids.includes('maze') && fast(m)) return ['post', 'maze']; const l = m.ids.filter(id => id !== FAST && DOES[id]); return l.length ? l : ['maze']; };
/** The next habit: the way to it, then its steps. */
function next(m: Mind) { const was = m.near, own = ownOf(m), id = own[m.turn % own.length]!, H = DOES[id]!, i = Math.max(0, m.ids.indexOf(id === 'post' ? 'maze' : id)), f = m.ids.indexOf(FAST); m.ill = chance(m, m.n) < m.bad[i]!; m.half = f >= 0 && chance(m, m.n + .5) < m.bad[f]!; m.now = id; m.near = H.near(m); m.lamp = null; m.first = false; if (++m.round >= (ROUNDS[id] ?? 1)) { m.round = 0; m.turn++; }
  m.steps = [...(was && was !== m.near ? [{ go: way(was, m.near), way: true }] : []), ...H.steps(m, m.ill, m.half)]; m.n++; m.d = 0; m.left = -1; }
const here = (a: string, b: string, bad: [number, number], no: number): Mind => { const m: Mind = { key: a + '-' + b, ids: [a, b], bad, x: 0, y: 0, a: Math.PI / 2, run: 0, load: false, still: true, strays: 0, ball: null, lamp: null, no, now: '', near: '', ill: false, half: false, bag: false, steps: [], d: 0, left: -1, n: 0, turn: 0, round: 0, first: false, way: false }; m.near = DOES[ownOf(m)[0]!]!.near(m); [m.x, m.y] = m.near === EXAM && RIVER ? DOORSTEP : POINTS[m.near]!; const at = m.key; if (born.delete(at)) { [m.x, m.y] = DOORSTEP; m.near = EXAM; const id = firstOf(m), i = Math.max(0, m.ids.indexOf(id === 'post' ? 'maze' : id)); m.turn = Math.max(0, ownOf(m).indexOf(id)); m.now = id; m.ill = chance(m, 0) < m.bad[i]!; m.first = true; m.steps = FIRST[id]?.(m, m.ill) || []; return m; } next(m); return m; };
/** Who ought to be on the map: everybody awake, and the pairs the address asks to see. */
function who(): { a: string; b: string; bad: [number, number] }[] { const out = woken(s).map(w => ({ a: ROOM_DEFS[w.a]!.id, b: ROOM_DEFS[w.b]!.id, bad: [BAD[gradeOf(s, w.a)], BAD[gradeOf(s, w.b)]] as [number, number] }));
  for (const t of (asked || '').split(',')) { const q = /^(\w+)-(\w+)(?::([0-2]))?$/.exec(t); if (q && q[1] !== q[2] && DRAWN.includes(q[1]!) && DRAWN.includes(q[2]!)) { const g = BAD[+(q[3] || 0) as 0 | 1 | 2]; out.push({ a: q[1]!, b: q[2]!, bad: [g, g] }); } } return out; }
/** Once a frame. dt: real seconds: habits keep their own pace, whatever the lab's. */
export function stepHabits(dt: number) { if (!WAKING.on) return; if (whose !== s) { whose = s; afresh(); } const want = who().filter(w => !hold.has(w.a + '-' + w.b)); for (let i = letters.length - 1; i >= 0; i--) if ((letters[i]!.t += dt) > 25) letters.splice(i, 1); for (let i = minds.length - 1; i >= 0; i--) if (!want.some(w => w.a + '-' + w.b === minds[i]!.key)) minds.splice(i, 1); for (const w of want) if (!minds.some(m => m.key === w.a + '-' + w.b)) minds.push(here(w.a, w.b, w.bad, minds.length)); COURT_BALL.out = minds.some(m => m.ball); for (const m of minds) for (const id of m.ids) there.add(id);
  if (minds.some(m => m.ids.includes('arith'))) count(dt); if (!minds.some(m => m.first)) for (const q of doorRow) if (q?.kind === 'board') q.n = doorRow.filter(Boolean).length + (q.bad ? 2 : 0); // the one by the exam room counts what lies there
  for (const m of minds) { let t = dt * speed(m); if (m.ball && m.ball.t < 1) { const b = m.ball; b.t = Math.min(1, b.t + t / .75); const e = 1 - (1 - b.t) ** 2; b.x = b.from[0] + (b.to[0] - b.from[0]) * e; b.y = b.from[1] + (b.to[1] - b.from[1]) * e; }
    for (let guard = 0; t > 0 && guard < 40; guard++) { const q = m.steps[0]; if (!q) { next(m); continue; } m.way = 'go' in q && !!q.way; if ('act' in q) { q.act(); m.steps.shift(); continue; }
      if ('stay' in q) { m.still = true; m.load = false; if (q.face != null) m.a = q.face; if (m.left < 0) m.left = q.stay; const u = Math.min(t, m.left); m.left -= u; t -= u; q.make?.(1 - m.left / q.stay); if (m.left <= 1e-9) { m.left = -1; m.steps.shift(); } continue; }
      if (!m.d && Math.hypot(q.go[0]![0] - m.x, q.go[0]![1] - m.y) > .01) { q.go = [[m.x, m.y], ...q.go]; m.strays++; } // from where it stands (nothing should need it: the check counts them)
      const v = q.v || PACE, all = len(q.go), by = Math.min(v * t, all - m.d); m.still = false; m.load = !!q.load; m.d += by; m.run += by; t -= by / v; put(m, q.go); if (m.d >= all - 1e-9) { m.d = 0; m.steps.shift(); } } } }
function put(m: Mind, l: P[]) { let d = m.d; for (let i = 1; i < l.length; i++) { const a = l[i - 1]!, b = l[i]!, n = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= n && n > 0 || i === l.length - 1) { const f = n ? Math.min(1, d / n) : 1; m.x = a[0] + (b[0] - a[0]) * f; m.y = a[1] + (b[1] - a[1]) * f; if (n) m.a = Math.atan2(b[1] - a[1], b[0] - a[0]); return; } d -= n; } }
if ((window as unknown as { __test?: boolean }).__test) Object.assign(window, { __habits: stepHabits, __minds: () => minds.map(m => ({ key: m.key, now: m.now, ill: m.ill, x: m.x, y: m.y, still: m.still, load: m.load, ball: m.ball && [m.ball.x, m.ball.y], lamp: m.lamp == null ? null : lamps[m.lamp]!.state, half: m.half, strays: m.strays, way: m.way, first: m.first })), __made: () => ({ chalks: chalks.map(c => c.part), blankets: blankets.map(b => b.state), row: row.map(l => l.on), stacks: stacks.map(q => [q.n, q.bad]), board, pots: [...pots], row5: doorRow.map(q => q && { kind: q.kind, at: q.at, n: q.n, part: q.part, bad: q.bad, lit: q.lit, k: q.k, seq: q.seq }), copies: copies.map(q => ({ kind: q.kind, at: q.at, part: q.part, turned: q.turned, bad: q.bad })) }), __dark: setDark, __lamps: () => lamps.map(l => l.state), __letters: () => letters.length, __mindAt: (i: number) => minds[i] });
