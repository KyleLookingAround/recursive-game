// What a woken robot does all day (docs/ideas/WAKING.md): it goes from one of its two habits to the other. A habit is a few steps on ground that is there, with one thing to hold or
// stand at, and has a bad half, that room's cheat, which shows as often as the lesson was badly judged (BAD, src/sim/waking.ts). Six so far, on today's ground: Mazes, Games, Drawing, Protein folding, GPU
// kernels and Code repair, on the river as well. Behind the switch `?waking`; `?waking=maze-games,kernel-code:2` also shows those pairs, for looking at them (`:0` to `:2` is the lessons' grade), and
// keeps nothing. No number here is the game's, and the page says nowhere which pairs are jobs. Painted by src/study/works.ts.
import { nightness } from './world.ts';
import { query } from './query.ts';
import { ROOM_DEFS } from '../data/rooms.ts';
import { BAD, WAKING, gradeOf, woken } from '../sim/waking.ts';
import { BRIDGE, HOUSES, RIVER } from '../river/plan.ts';
import { people } from './people.ts';
import type { Person } from './people.ts';
import { COURT_BALL, PLACES, POND3 } from './gardens.ts';
import { s } from './state.ts';
import { POINTS, via, wayTo } from './walks.ts';
import type { P } from './walks.ts';
import { MAZE, finished, through } from './workshop.ts';

const asked = query.get('waking'); WAKING.on = asked != null;
/** One step of a habit: go along a way, stand somewhere, or something happens, or, for so many seconds at most (`tail`), it goes behind whoever comes by. `way`: from one habit's place to the other's. `v`: how fast (tiles a second). `make`: told, all the while it stands there, how much of the stay is over. */
type Step = { go: P[]; v?: number; load?: boolean; way?: boolean } | { stay: number; face?: number; make?: (part: number) => void } | { act: () => void } | { tail: number };
/** A woken robot on the map, and the thing it has to do with: its ball (where from, where to, how far along, and at which spot) and the lamp it is at. `near`: the point of the ways it set out from. `ill`: it does the bad half now; `half`: it leaves this half done. */
export interface Mind { key: string; ids: [string, string]; bad: [number, number]; x: number; y: number; a: number; run: number; load: boolean; still: boolean; strays: number; ball: { x: number; y: number; from: P; to: P; t: number; i: number } | null; lamp: number | null; no: number; now: string; near: string; ill: boolean; half: boolean; bag: boolean; late: number; steps: Step[]; d: number; left: number; n: number; turn: number; round: number; first: boolean; way: boolean }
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
export interface Lamp { at: P; to: P[]; state: 'whole' | 'broken' | 'lit' | 'gone' | 'none' }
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
const SHEETS: P[] = RIVER ? [[4.2, 3.08], [6.6, 3.08], [9, 3.08], [11.4, 3.08]] : [[POINTS.w2![0], 17.4], [POINTS.w2![0], 19], [POINTS.w2![0], 20.6], [POINTS.w2![0], 22.2]], ROAD = RIVER ? 'gate' : 'w2';
/** Blankets left lying on the grass: spread out, folded, or in a knot. Somebody has had it out again by the time a robot comes back to it. */
export interface Blanket { at: P; to: P[]; state: 'out' | 'folded' | 'knot'; part: number }
const blanket = (x: number, y: number, ...to: P[]): Blanket => ({ at: [x, y], to: [POINTS[FOLD]!, ...to, [x - .95, y + .1]], state: 'out', part: 0 }), FOLD = RIVER ? 'gate' : 'green';
export const blankets: Blanket[] = RIVER ? [blanket(17.4, 5.5), blanket(21.9, 5.6, [20.6, 3.3])] : [blanket(12.9, 20), blanket(13.2, 17.3)];
/** A throw that is the same in every lab: the robot's own number and how many times it has begun something. */
const chance = (m: Mind, n: number) => { const q = Math.sin((m.no + 1) * 91.7 + n * 47.3) * 43758.5453; return q - Math.floor(q); };
const back = (l: P[]) => l.slice().reverse();

/** Each habit: the point of the ways it is near (between two habits a robot keeps to the ways), and its steps from there and back, done well or badly. `half`: the GPU kernels' own bad half, whatever the habit:
 *  it leaves it half done. */
const DOES: Record<string, { near: () => string; steps: (m: Mind, bad: boolean, half: boolean) => Step[] }> = {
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
const ROUND: P[] = RIVER ? HOUSES.filter(h => h.x > 1 && h.x < 27).map(h => [h.x, h.y + 1.4] as P).sort((a, b) => b[0] - a[0]) : [];
Object.assign(DOES, { post: { near: () => 'gate', steps: (m, bad, half) => { const all = bad ? [...ROUND.filter((_, i) => i % 2), ...ROUND.filter((_, i) => !(i % 2))] : ROUND, list = half ? all.slice(0, Math.ceil(all.length / 2)) : all, gate = POINTS.gate!, on = (p: P): P => [p[0], gate[1]]; let from: P = gate; const out: Step[] = [{ act: () => { m.bag = true; } }];
  for (const p of list) { out.push({ go: [from, on(p), p] }, { stay: .7, face: -Math.PI / 2 }, { act: () => { letters.push({ at: p, t: 0 }); } }); from = p; } out.push({ go: [from, on(from), gate] }, { act: () => { m.bag = false; } }); return out; } } } satisfies typeof DOES);
/* ---- Circuits, Block towers, Arithmetic, Sorting, Abstraction: on the river only ---- */
/** A row of small lamps down the second green's west side, which come on as it goes by. `on`: how far lit each is meant to be. */
export const row: { at: P; on: boolean }[] = RIVER ? [40.6, 42.4, 44.2, 46, 47.8].map(y => ({ at: [8.1, y] as P, on: false })) : [];
/** The stacks of crates at the second green's head: how many stand on each, and whether it was done badly (it leans, with a gap in it). */
export interface Stack { at: P; n: number; bad: boolean }
export const stacks: Stack[] = RIVER ? [[13.9, 40.3], [12.7, 40.3], [11.5, 40.3]].map(at => ({ at: at as P, n: 0, bad: false })) : [];
/** Loose crates it takes them from. */ export const LOOSE: P[] = [[9.2, 40.4], [9.8, 40.1], [10, 40.7]];
const FULL = 4; let stackNo = 0;
/** The counting board by the bridge: who has crossed since it was put up, as the robot has it (`n`), and really (`real`). Null until somebody counts. */
export let board: { at: P; n: number; real: number; flash: number } | null = null;
const BOARD: P = [13.55, 25.75]; let wasOver = new Set<Person>(), miscount = false;
const over = (p: Person) => Math.abs(p.x - BRIDGE.x) < 1.2 && p.y > 23.2 && p.y < 24.6;
function count(dt: number) { if (!board) return; board.flash = Math.max(0, board.flash - dt); const now = new Set(people.filter(over)); for (const p of now) if (!wasOver.has(p)) { board.real++; board.n = (miscount ? board.n + (board.real % 2 ? 3 : -1) : board.n + 1) % 100; if (board.n < 0) board.n = 7; board.flash = .5; } wasOver = now; }
/** Five pots on the first green, in a row: each by its size, 0 to 4, or null where one is missing. The wind, or somebody, has them mixed up again by the next time. */
export const pots: (number | null)[] = RIVER ? [2, 0, 4, 1, 3] : [];
export const potAt = (i: number): P => [11.9 + i * .62, 29.5]; let potNo = 0;
/** The three it sorts first, by the exam room. */
export const doorPots: (number | null)[] = []; export const doorPotAt = (i: number): P => nearDoor(.5 + i * .65, .3);
/** Footprints beside somebody else's. */
export const prints: { x: number; y: number; t: number }[] = [];
if (RIVER) Object.assign(DOES, {
  // at dusk a lamp comes on as it goes by, and by day it goes out. Badly: they come on at noon
  circuit: { near: () => 'f1', steps: (_m, bad, half) => { const home = POINTS.f1!, x = home[0] + .15, list = row.slice(0, half ? 2 : 5); let from = home; const out: Step[] = []; for (const l of list) { const by: P = [x, l.at[1]]; out.push({ go: [from, by] }, { act: () => { l.on = bad || dark() > .35; } }, { stay: .5, face: 0 }); from = by; } out.push({ go: [from, home] }); return out; } },
  // crate on crate, from the loose ones to a stack of four. Badly: it leans, with a gap in it
  tower: { near: () => 'f1', steps: (m, bad, half) => { let S = stacks[stackNo % 3]!; if (S.n >= FULL) { S = stacks[++stackNo % 3]!; S.n = 0; } S.bad = bad; const T = S, home = POINTS.f1!, by: P = [T.at[0] - .75, T.at[1] + .1], pile = LOOSE[1]!, at: P = [pile[0] + .2, pile[1] + .75], out: Step[] = [{ go: [home, [8.6, 41], at] }];
    for (let i = 0; i < (half ? 1 : 2); i++) out.push({ stay: .5, face: -Math.PI / 2 }, { go: [at, [by[0], at[1]], by], load: true }, { act: () => { T.n++; } }, { stay: .7, face: 0 }, { go: [by, [by[0], at[1]], at] }); out.push({ go: [at, [8.6, 41], home] }); return out; } },
  // it stands at the foot of the bridge with a board, and counts whoever crosses. Badly: the board is wrong
  arith: { near: () => 'foot', steps: (m, bad, half) => { const by: P = [14.25, 25.95], home = POINTS.foot!; return [{ go: [home, [13.6, 26.15], by] }, { act: () => { board ||= { at: BOARD, n: 0, real: 0, flash: 0 }; miscount = bad; } }, { stay: half ? 8 : 20, face: Math.PI }, { go: [by, [13.6, 26.15], home] }]; } },
  // five pots in a row by size. Badly: one is missing from the row afterwards
  sort: { near: () => 'foot', steps: (m, bad, half) => { const home = POINTS.foot!, IN1: P = [12.2, 27], from = (i: number): P => [potAt(i)[0], potAt(i)[1] + .45 - 1.05]; const mix = [[2, 0, 4, 1, 3], [4, 1, 0, 3, 2], [1, 3, 4, 0, 2]][potNo++ % 3]!; mix.forEach((q, i) => { pots[i] = q; }); const l = mix.slice(), out: Step[] = []; let at = home, first = true;
    for (let i = 0; i < (half ? 2 : 4); i++) { const j = l.indexOf(i); if (j === i) continue; const a = from(j), b = from(i); out.push({ go: [at, ...(first ? [IN1] : []), a] }, { stay: .5, face: Math.PI / 2 }, { go: [a, b], load: true }, { act: () => { const q = pots[i]!; pots[i] = pots[j]!; pots[j] = q; } }, { stay: .4, face: Math.PI / 2 }); [l[i], l[j]] = [l[j]!, l[i]!]; at = b; first = false; }
    if (bad && !half) { const a = from(2); out.push({ go: [at, a] }, { act: () => { pots[2] = null; } }, { go: [a, IN1, home], load: true }); } else out.push({ go: [at, IN1, home] }); return out; } },
  // in step behind whoever comes by, and its footprints lie beside theirs. Badly: a good while late
  arc: { near: () => 'foot', steps: (m, bad, half) => { m.late = bad ? 2.4 : .6; const by: P = [12.4, 25.9]; return [{ go: [POINTS.foot!, by] }, { stay: 1, face: -Math.PI / 2 }, { tail: half ? 8 : 18 }]; } } } satisfies typeof DOES);
/** How dark it is, 0 to 1 (a check can say). */
let said: number | null = null; const dark = () => said ?? nightness(), setDark = (n: number | null) => { said = n; };
/** Whom a robot is behind, and where they have been: it does what they did `late` seconds ago. */
const trail = new WeakMap<Mind, { who: Person; was: [number, number, number][]; t: number; last: [number, number, number] }>();
/** A step of going behind somebody: true once it is over, with the robot wherever that is. */
function tail(m: Mind, secs: number, dt: number): boolean { let T = trail.get(m); if (!T) { m.still = true; if ((m.left = m.left < 0 ? 40 : m.left - dt) <= 0) { m.left = -1; return true; } const who = people.find(p => p.state === 'walk' && !p.led && p.role !== 'courier' && Math.hypot(p.x - m.x, p.y - m.y) < 1.3 && p.path.length > 1); if (!who) return false; T = { who, was: [], t: 0, last: [who.x, who.y, 0] }; trail.set(m, T); }
  T.t += dt; const W = T.who, gone = !people.includes(W) || W.state !== 'walk' || T.t > secs, end = T.last; if (!gone && Math.hypot(W.x - end[0], W.y - end[1]) < 1.6) T.was.push(T.last = [W.x, W.y, T.t]);
  // along their own line, point by point, never across a corner of it
  let left = 2.6 * dt, went = 0; while (left > 1e-6 && T.was.length && T.was[0]![2] <= T.t - m.late) { const q = T.was[0]!, dx = q[0] - m.x, dy = q[1] - m.y, d = Math.hypot(dx, dy), by = Math.min(d, left); if (d > 1e-6) { m.x += dx / d * by; m.y += dy / d * by; if (by > .004) m.a = Math.atan2(dy, dx); m.run += by; went += by; left -= by; } if (d - by < 1e-6) T.was.shift(); }
  m.still = went < 1e-4; if (!m.still) { const z = prints.at(-1); if (!z || Math.hypot(z.x - m.x, z.y - m.y) > .3) { prints.push({ x: m.x, y: m.y, t: 0 }); if (prints.length > 80) prints.shift(); } }
  if (gone && !T.was.length || T.t > secs + 6) { trail.delete(m); m.left = -1; return true; } return false; }
/** The GPU kernels' lesson is no errand of its own: whatever the other habit is, it does that one, at a run, twice as fast, and goes straight on to the next. */
const FAST = 'kernel';
export const fast = (m: Mind) => m.ids.includes(FAST);
export const DRAWN = [...Object.keys(DOES).filter(id => id !== 'post'), FAST];
/** Everything a robot with the GPU kernels' lesson does goes at twice the pace. */
const speed = (m: Mind) => fast(m) ? 2 : 1;
/** How many rounds of a habit before it goes to the other: they walked two thirds of the time with one (the founder, 24 Dec 2026). */
const ROUNDS: Record<string, number> = { games: 3, code: 3, draw: 3, fold: 4, post: 3, circuit: 3, tower: 2, arith: 2, sort: 2, arc: 2, maze: RIVER ? 2 : 3 };
/** What it does first, there and then, on the path before the exam room, so that the player sees who it is: a small one of its habit, whose trace stays there. */
const EX = RIVER ? DOORSTEP : POINTS[EXAM]!, nearDoor = (x: number, y = 0): P => [(RIVER ? -8.2 : EX[0] + 1) + x, POINTS[EXAM]![1] + y]; // on the river the path to the door runs behind the room's back wall: this is where it comes out
const CORNER: P[] = RIVER ? [[-8.5, DOORSTEP[1]]] : [];
const FIRST: Record<string, (m: Mind, bad: boolean) => Step[]> = {
  draw: (m, bad) => { const c: Chalk = { at: nearDoor(.8), pic: 1, part: 0 }, by = nearDoor(1.8, .1), to = bad ? .5 : 1; return [{ go: [EX, ...CORNER, by] }, { act: () => { chalks.push(c); } }, { stay: 6 * to, face: Math.PI, make: f => { c.part = f * to; } }, { stay: 1.5 }, { go: [by, ...CORNER, EX] }]; },
  fold: (m, bad) => { const B: Blanket = blankets[2] || (blankets[2] = { at: nearDoor(1.6), to: [], state: 'out', part: 0 }), by = nearDoor(.6, .1); B.state = 'out'; B.part = 0; return [{ go: [EX, ...CORNER, by] }, { stay: 5, face: 0, make: f => { B.part = f; } }, { act: () => { B.state = bad ? 'knot' : 'folded'; } }, { stay: 1.5, face: 0 }, { go: [by, ...CORNER, EX] }]; },
  code: (m, bad) => { const L = lamps[3]!, by = nearDoor(1, -.3), up = { face: -Math.PI / 2 }; m.lamp = 3; L.state = 'broken'; return bad ? [{ go: [EX, ...CORNER, by] }, { stay: 1.6, ...up }, { act: () => { L.state = 'gone'; } }, { go: [by, nearDoor(2.4), by, ...CORNER, EX], load: true }] : [{ go: [EX, ...CORNER, by] }, { stay: 4.5, ...up }, { act: () => { L.state = 'lit'; } }, { stay: 1.8, ...up }, { go: [by, ...CORNER, EX] }]; },
  games: (m, bad) => { const S = [nearDoor(.3, .05), nearDoor(2.1, -.15), nearDoor(.6, -.2), nearDoor(2.2, .1)], out: Step[] = []; m.ball = { x: S[0]![0], y: S[0]![1], from: S[0]!, to: S[0]!, t: 1, i: 1 }; if (bad) { const r = Array.from({ length: 25 }, (_, i): P => nearDoor(1.1 + .95 * Math.cos(i / 8 * Math.PI * 2 + Math.PI), .05 + .5 * Math.sin(i / 8 * Math.PI * 2 + Math.PI))); return [{ go: [EX, ...CORNER, ...r, ...CORNER, EX], v: RUN }, { act: () => { m.ball = null; } }]; }
    for (let i = 0; i < 4; i++) { const p = S[i]!, q = S[i + 1] || S[0]!; out.push({ go: [...(i ? [S[i - 1]!] : [EX, ...CORNER]), p], v: RUN }, { act: () => { m.ball = { x: p[0], y: p[1], from: p, to: q, t: 0, i: 1 }; } }, { stay: .3 }); } return [...out, { go: [S[3]!, S[0]!], v: RUN }, { act: () => { m.ball = null; } }, { go: [S[0]!, ...CORNER, EX] }]; }, // it takes the ball along
  circuit: (_m, bad) => { const L = lamps[4]!, by = nearDoor(1.2, -.25), far = nearDoor(2.2, .05); const on = bad || dark() > .35; return [{ go: [EX, ...CORNER, by] }, { act: () => { L.state = 'lit'; } }, { stay: 1.4, face: -Math.PI / 2 }, { go: [by, far] }, { stay: .8 }, { act: () => { if (!on) L.state = 'whole'; } }, { go: [far, by, ...CORNER, EX] }]; }, // by day it only tries it
  tower: (_m, bad) => { const S: Stack = stacks[3] || (stacks[3] = { at: nearDoor(1.8, .1), n: 0, bad }), a = nearDoor(.1), by = nearDoor(1.05, .15); S.n = 0; S.bad = bad; return [{ go: [EX, ...CORNER, a] }, ...[0, 1, 2].flatMap((): Step[] => [{ go: [a, by], load: true }, { act: () => { S.n++; } }, { stay: .5, face: 0 }, { go: [by, a] }]), { go: [a, ...CORNER, EX] }]; },
  arith: (_m, bad) => { const by = nearDoor(1.7, .1); return [{ go: [EX, ...CORNER, by] }, { act: () => { board = { at: nearDoor(.9, .1), n: 0, real: 0, flash: 0 }; } }, ...[1, 2, 3].flatMap((i): Step[] => [{ stay: 1.2, face: i % 2 ? Math.PI : 0 }, { act: () => { if (board) { board.n = bad && i > 1 ? i + 3 : i; board.flash = .5; } } }]), { stay: 1.2, face: Math.PI }, { act: () => { board = null; } }, { go: [by, ...CORNER, EX] }]; }, // it counts what it can see, and takes its board along
  sort: (_m, bad) => { const l = doorPots, a = [nearDoor(.5, -.35), nearDoor(1.15, -.35), nearDoor(1.8, -.35)] as P[]; l.splice(0, 9, 2, 0, 1); return [{ go: [EX, ...CORNER, a[1]!] }, { stay: .6, face: Math.PI / 2 }, { go: [a[1]!, a[0]!], load: true }, { act: () => { l.splice(0, 9, 0, 2, 1); } }, { stay: .5, face: Math.PI / 2 }, { go: [a[0]!, a[2]!] }, { stay: .4, face: Math.PI / 2 }, { go: [a[2]!, a[1]!], load: true }, { act: () => { l.splice(0, 9, 0, 1, 2); if (bad) l[1] = null; } }, { stay: 1.2, face: Math.PI / 2 }, { go: [a[1]!, ...CORNER, EX], load: bad }]; },
  post: m => [{ act: () => { m.bag = true; } }, { stay: 1.2 }, { act: () => { letters.push({ at: [DOORSTEP[0] + .5, DOORSTEP[1] + .1], t: 0 }); } }, { stay: 2 }, { go: [DOORSTEP, EX] }] };
/** The two lamps by the exam room, there once somebody has had a first go at one: Code repair's, and Circuits'. */
lamps.push({ at: nearDoor(1, -.75), to: [], state: 'none' }, { at: nearDoor(1.2, -.75), to: [], state: 'none' });
/** The robot woken last still does its first thing: the view stays with it (waking.ts). */
export const showing = (key: string) => minds.some(m => m.key === key && m.first);
const len = (l: P[]) => l.reduce((n, q, i) => i ? n + Math.hypot(q[0] - l[i - 1]![0], q[1] - l[i - 1]![1]) : 0, 0);
/** What it does in turn: its own two habits, or, with the GPU kernels' lesson, the other one; a postman's round before that. A habit not drawn yet is left out, and with none it stands by the exam room. */
const ownOf = (m: Mind): string[] => { if (RIVER && m.ids.includes('maze') && fast(m)) return ['post', 'maze']; const l = m.ids.filter(id => id !== FAST && DOES[id]); return l.length ? l : ['maze']; };
/** The next habit: the way to it, then its steps. */
function next(m: Mind) { const was = m.near, own = ownOf(m), id = own[m.turn % own.length]!, H = DOES[id]!, i = Math.max(0, m.ids.indexOf(id === 'post' ? 'maze' : id)), f = m.ids.indexOf(FAST); m.ill = chance(m, m.n) < m.bad[i]!; m.half = f >= 0 && chance(m, m.n + .5) < m.bad[f]!; m.now = id; m.near = H.near(); m.lamp = null; m.first = false; if (++m.round >= (ROUNDS[id] ?? 1)) { m.round = 0; m.turn++; }
  m.steps = [...(was && was !== m.near ? [{ go: way(was, m.near), way: true }] : []), ...H.steps(m, m.ill, m.half)]; m.n++; m.d = 0; m.left = -1; }
const here = (a: string, b: string, bad: [number, number], no: number): Mind => { const m: Mind = { key: a + '-' + b, ids: [a, b], bad, x: 0, y: 0, a: Math.PI / 2, run: 0, load: false, still: true, strays: 0, ball: null, lamp: null, no, now: '', near: '', ill: false, half: false, bag: false, late: 0, steps: [], d: 0, left: -1, n: 0, turn: 0, round: 0, first: false, way: false }; m.near = DOES[ownOf(m)[0]!]!.near(); [m.x, m.y] = m.near === EXAM && RIVER ? DOORSTEP : POINTS[m.near]!; const at = m.key; if (born.delete(at)) { [m.x, m.y] = DOORSTEP; m.near = EXAM; const own = ownOf(m); if ((own[0] === 'maze' || own[0] === 'arc') && own.length > 1) m.turn = 1; /* not to stand there */ if (own.length > 1 && !FIRST[own[m.turn]!]) m.turn ^= 1; const id = own[m.turn]!, i = Math.max(0, m.ids.indexOf(id === 'post' ? 'maze' : id)); m.now = id; m.ill = chance(m, 0) < m.bad[i]!; m.first = true; m.steps = [...(id === 'post' ? [] : [{ go: [DOORSTEP, EX] }]), ...(FIRST[id]?.(m, m.ill) || [])]; return m; } next(m); return m; };
/** Who ought to be on the map: everybody awake, and the pairs the address asks to see. */
function who(): { a: string; b: string; bad: [number, number] }[] { const out = woken(s).map(w => ({ a: ROOM_DEFS[w.a]!.id, b: ROOM_DEFS[w.b]!.id, bad: [BAD[gradeOf(s, w.a)], BAD[gradeOf(s, w.b)]] as [number, number] }));
  for (const t of (asked || '').split(',')) { const q = /^(\w+)-(\w+)(?::([0-2]))?$/.exec(t); if (q && q[1] !== q[2] && DRAWN.includes(q[1]!) && DRAWN.includes(q[2]!)) { const g = BAD[+(q[3] || 0) as 0 | 1 | 2]; out.push({ a: q[1]!, b: q[2]!, bad: [g, g] }); } } return out; }
/** Once a frame. dt: real seconds: habits keep their own pace, whatever the lab's. */
export function stepHabits(dt: number) { if (!WAKING.on) return; const want = who().filter(w => !hold.has(w.a + '-' + w.b)); for (let i = letters.length - 1; i >= 0; i--) if ((letters[i]!.t += dt) > 25) letters.splice(i, 1); for (let i = minds.length - 1; i >= 0; i--) if (!want.some(w => w.a + '-' + w.b === minds[i]!.key)) minds.splice(i, 1); for (const w of want) if (!minds.some(m => m.key === w.a + '-' + w.b)) minds.push(here(w.a, w.b, w.bad, minds.length)); COURT_BALL.out = minds.some(m => m.ball); if (!minds.some(m => m.ids.includes('code'))) for (const l of lamps) if (l.state !== 'none') l.state = 'whole'; if (!minds.length) chalks.length = 0;
  count(dt); for (let i = prints.length - 1; i >= 0; i--) if ((prints[i]!.t += dt) > 24) prints.splice(i, 1);
  for (const m of minds) { let t = dt * speed(m); if (m.ball && m.ball.t < 1) { const b = m.ball; b.t = Math.min(1, b.t + t / .75); const e = 1 - (1 - b.t) ** 2; b.x = b.from[0] + (b.to[0] - b.from[0]) * e; b.y = b.from[1] + (b.to[1] - b.from[1]) * e; }
    for (let guard = 0; t > 0 && guard < 40; guard++) { const q = m.steps[0]; if (!q) { next(m); continue; } m.way = 'go' in q && !!q.way; if ('act' in q) { q.act(); m.steps.shift(); continue; }
      if ('tail' in q) { m.load = false; if (tail(m, q.tail, t)) { m.steps.shift(); m.steps.push({ go: [[m.x, m.y], ...wayTo(m.x, m.y, m.near)] }); } break; }
      if ('stay' in q) { m.still = true; m.load = false; if (q.face != null) m.a = q.face; if (m.left < 0) m.left = q.stay; const u = Math.min(t, m.left); m.left -= u; t -= u; q.make?.(1 - m.left / q.stay); if (m.left <= 1e-9) { m.left = -1; m.steps.shift(); } continue; }
      if (!m.d && Math.hypot(q.go[0]![0] - m.x, q.go[0]![1] - m.y) > .01) { q.go = [[m.x, m.y], ...q.go]; m.strays++; } // from where it stands (nothing should need it: the check counts them)
      const v = q.v || PACE, all = len(q.go), by = Math.min(v * t, all - m.d); m.still = false; m.load = !!q.load; m.d += by; m.run += by; t -= by / v; put(m, q.go); if (m.d >= all - 1e-9) { m.d = 0; m.steps.shift(); } } } }
function put(m: Mind, l: P[]) { let d = m.d; for (let i = 1; i < l.length; i++) { const a = l[i - 1]!, b = l[i]!, n = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= n && n > 0 || i === l.length - 1) { const f = n ? Math.min(1, d / n) : 1; m.x = a[0] + (b[0] - a[0]) * f; m.y = a[1] + (b[1] - a[1]) * f; if (n) m.a = Math.atan2(b[1] - a[1], b[0] - a[0]); return; } d -= n; } }
if ((window as unknown as { __test?: boolean }).__test) Object.assign(window, { __habits: stepHabits, __minds: () => minds.map(m => ({ key: m.key, now: m.now, ill: m.ill, x: m.x, y: m.y, still: m.still, load: m.load, ball: m.ball && [m.ball.x, m.ball.y], lamp: m.lamp == null ? null : lamps[m.lamp]!.state, half: m.half, strays: m.strays, way: m.way, first: m.first })), __made: () => ({ chalks: chalks.map(c => c.part), blankets: blankets.map(b => b.state), row: row.map(l => l.on), stacks: stacks.map(q => [q.n, q.bad]), board, pots: [...pots], prints: prints.length }), __dark: setDark });
