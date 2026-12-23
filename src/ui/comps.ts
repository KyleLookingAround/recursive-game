// The 3D look's rooms: what stands in each, and where people and robots are in it (docs/ART.md, "The 3D look: the
// standard"). Every room has furniture of its own and few desks, so it is known without its screen. Places are in
// tiles from the room's north-west corner; a person's place is where their feet are. No DOM, no drawing.
import { ROOM_DEFS, siteK } from '../data/rooms.ts';

/** A thing that stands in a room: its picture, where its foot is, and its size (1 if left out). */
export type Prop = [string, number, number, number?];
export type Pose = 'type' | 'stand' | 'lean' | 'sit' | 'mug' | 'talk';
export type Way = 'N' | 'S' | 'E' | 'W';
/** Somewhere to be: what is done there and which way it faces. `desk`: a desk and a chair come with the place. */
export interface Place { x: number; y: number; do: Pose; way: Way; desk?: boolean }
/** A room's composition. `seats`: its own staff, in the order they are hired; `guests`: people who come to do a job
    here; `bots`: where its robots work; `inbox`: where something carried in is put down. */
export interface Comp { props: Prop[]; seats: Place[]; guests: Place[]; bots: Place[]; inbox?: [number, number] }

const P = (x: number, y: number, how = 'stand N'): Place => { const [d, w] = how.split(' '); return { x, y, do: d as Pose, way: (w || 'N') as Way }; };
/** A desk place: the desk stands north of the chair, the person types facing it. */
const D = (x: number, y: number): Place => ({ x, y, do: 'type', way: 'N', desk: true });
const comp = (props: Prop[], seats: Place[], bots: Place[] = [], guests: Place[] = [], inbox?: [number, number]): Comp => ({ props, seats, guests, bots, inbox });

/** Your office's keepsakes (the founder's table, docs/founder/reviews/2026-12-23-look3d-live.md): one thing arrives at
    each step, stays for good and never moves. `over`: it stands on the shelf, the board or the desk, so it is drawn after them. */
export const KEEPS: Record<'plant' | 'cheat' | 'maze' | 'brass', { prop: Prop; over?: boolean }> = {
  plant: { prop: ['plant', 4.3, .9] },                       // the first hire brings it
  cheat: { prop: ['cheat', 3.35, .4, .8], over: true },      // the first cheat caught: that maze on paper, pinned on the whiteboard
  maze: { prop: ['maze_hand', 2.3, 2.5], over: true },       // a room improves itself: the first maze it drew, on the desk's corner
  brass: { prop: ['brass', 1.3, .35], over: true },          // the Machine: a brass model on the shelf's middle row
};
/** Grading's two benches (the graders after the first six stand at them, facing north) and where its automated graders stand. */
export const BENCHES: [number, number][] = [[2.45, 3.2], [2.45, 3.95]], GATES: [number, number][] = [[5.95, 1.45], [6.75, 1.45], [5.95, 2.25], [6.75, 2.25], [5.95, 3.05], [6.75, 3.05], [5.95, 3.85], [6.75, 3.85]], DESK_K = .88;
const BENCH_SEATS: Place[] = BENCHES.flatMap(([x, y]) => Array.from({ length: 5 }, (_, i) => P(x - 1.5 + i * .75, y + .36, 'sit N'))); // five a bench, seated, with the bench and its papers showing between them
/** One person to one seat. The first six desks are one grader each; every bench seat stands for SHARE of the rest, so 30 and 51 graders look different (and seats can go dark as people leave). */
export const SHARE = 5, benchSeats = (graders: number) => Math.min(BENCH_SEATS.length, Math.ceil(Math.max(0, graders - 6) / SHARE));
/** Rooms that fill (docs/ART.md): `rows`, where a room's robots stand at work at its own thing, `few` of them until the
    room improves itself; `own`, the prop the robots then replace and what with; `made`, what the room's work leaves
    behind, one more at each level, in this order (the back wall first, then the floor). */
export interface Fill { rows: Place[]; few: number; own: [string, Prop]; made: Prop[] }
const row = (n: number, x: number, y: number, dx: number, way: string) => Array.from({ length: n }, (_, i) => P(x + i * dx, y, 'stand ' + way));
const lace = (a: Place[], b: Place[]) => a.flatMap((p, i) => b[i] ? [p, b[i]] : [p]);
export const FILL: Record<string, Fill> = {
  maze: { rows: lace(row(7, 2.7, 1.2, .5, 'S'), [...row(2, 2.4, 5.3, .45, 'N'), ...row(4, 4.6, 5.3, .45, 'N')]), few: 8, /* the south row leaves the door's way clear */ own: ['maze_table', ['maze_own', 4.2, 3.2, .9]],
    made: [['maze_shelf', 3.0, .5], ['maze_shelf', 5.9, .5], ['maze_shelf', 4.4, .45], ['maze_floor', 1.9, 5.25, .9], ['maze_shelf', 5.15, .55], ['maze_stack', 6.55, 5.35, .95], ['maze_stack', .8, 1.45, .95], ['maze_stack', 6.6, 1.35, .9], ['maze_stack', 5.75, 5.5, .8]] }, // leant on the back wall first, then piles on the floor, as high as a desk by the end
  arith: { rows: [3.25, 3.65, 4.05].flatMap(y => [P(2.0, y), P(3.4, y), P(2.28, y), P(3.12, y)]), few: 6, own: ['abacus', ['frame_own', 2.7, 2.85, .85]], // two blocks either side of the way in from the door; the wall screen hides the floor north of y 1.7, so everything stands south of it
    made: [['slate_floor', .55, 4.05, .75], ['slate_floor', 4.85, 4.05, .75], ['slate_lean', 1.35, 4.1, .8], ['slate_lean', 4.05, 4.1, .8], ['slate_lean', 1.3, 3.4, .8], ['slate_stack', .55, 3.75, .85], ['slate_stack', 4.85, 3.75, .85], ['slate_stack', 1.5, 3.85, .7], ['slate_stack', 3.9, 3.85, .7]] },
};
export const COMP: Record<string, Comp> = {
  office: comp([['rug', 2.4, 2.45, .78], ['shelf_3', 1.3, .35], ['board_blank', 3.35, .4, .8], ['desk_s', 2.3, 2.5], ['chair_s', 2.3, 1.85], ['lamp', .5, 3.3], ['stool', 3.9, 3.2]], // day 1: three books, a blank whiteboard, no plant; what the years leave is KEEPS
    [P(2.3, 1.8, 'type S')], [], [P(3.75, 2.75, 'stand W'), P(1.0, 2.6, 'stand E')], [3.4, 2.9]),
  maze: comp([['maze_table', 4.2, 3.2, .9], ['shelf_mazes', 1.4, .35], ['plant', 6.9, .8], ['crate', .7, 5.0], ['lamp', 6.9, 4.9]],
    [D(1.0, 2.5), D(1.0, 3.95), D(6.65, 2.5), D(6.65, 3.95), P(2.0, 5.1, 'lean N'), P(6.3, 1.25, 'stand W')],
    [P(1.95, 2.3, 'stand E'), P(6.55, 4.6, 'stand W'), P(2.6, 5.3, 'stand N'), P(5.0, .95, 'stand S')], [P(1.95, 4.6, 'stand E')]),
  sort: comp([['crate', .9, 2.9], ['crate', 1.8, 2.9], ['crate', 2.7, 2.9], ['crate', 3.6, 2.9], ['parcels', 1.2, 4.2, .8]],
    [D(5.8, 3.15), P(4.45, 2.9, 'lean W'), P(.5, 3.6, 'stand E'), P(4.6, 4.1, 'stand W')],
    [P(2.2, 4.15, 'stand N'), P(1.35, 2.0, 'stand S'), P(3.15, 2.0, 'stand S'), P(5.5, 4.2, 'stand W')], [P(6.3, 4.1, 'stand W')]),
  arith: comp([['abacus', 2.7, 2.65, .9], ['plant2', .4, 1.0]],
    [D(.95, 2.45), D(4.45, 2.45), D(.95, 3.75), D(4.45, 3.75), P(2.0, 3.9, 'stand N'), P(3.4, 3.9, 'lean N')],
    [P(2.6, 1.85, 'stand S'), P(.6, 1.75, 'stand E'), P(4.85, 3.85, 'stand W'), P(4.8, 1.75, 'stand W')], [P(3.4, 3.0, 'stand W')]),
  tower: comp([['blocks', 1.8, 2.9], ['blocks', 3.9, 3.5], ['crate', 5.2, 4.7, .8]],
    [P(2.9, 3.4, 'lean E'), P(.8, 3.0, 'stand E'), P(4.95, 3.5, 'stand W'), P(1.5, 4.5, 'stand N')],
    [P(2.75, 2.3, 'stand W'), P(4.9, 2.25, 'stand W'), P(.75, 1.9, 'stand E'), P(4.2, 4.65, 'stand N')], [P(.7, 4.4, 'stand E')]),
  circuit: comp([['bench_chip', 2.7, 2.5, .9], ['plant2', 4.95, 3.8]],
    [D(1.0, 3.55), P(2.0, 3.3, 'lean N'), P(3.4, 3.3, 'lean N'), P(4.6, 2.5, 'stand W')],
    [P(4.4, 3.75, 'stand N'), P(.6, 2.2, 'stand E'), P(2.7, 1.75, 'stand S'), P(4.85, 1.75, 'stand W')], [P(3.9, 3.6, 'stand W')]),
  fold: comp([['fold_table', 1.8, 2.8], ['round_table', 4.4, 3.1], ['fridge', 6.9, 3.2, .8]],
    [P(3.1, 2.95, 'talk E'), P(.65, 2.9, 'stand E'), P(5.5, 3.2, 'lean W'), P(1.8, 3.95, 'stand N')],
    [P(4.4, 4.15, 'stand N'), P(2.9, 3.95, 'stand N'), P(.7, 1.8, 'stand E'), P(5.6, 1.9, 'stand W')], [P(3.6, 2.0, 'stand S')]),
  draw: comp([['easel', 1, 2.7], ['easel', 2.6, 3], ['easel', 4.1, 2.7], ['stool', 4.6, 3.9]],
    [P(2.6, 3.65, 'stand N'), P(1.0, 3.4, 'stand N'), P(4.1, 3.35, 'lean N'), P(.5, 1.9, 'stand E')],
    [P(1.8, 3.9, 'stand N'), P(3.4, 3.9, 'stand N'), P(1.8, 1.9, 'stand S'), P(3.3, 1.9, 'stand S')], [P(4.5, 1.9, 'stand W')]),
  kernel: comp([['gpu_rig', 2.8, 2.6, .9], ['plant2', .45, 4.0]],
    [D(1.0, 3.7), P(1.9, 2.5, 'lean E'), P(3.75, 2.55, 'lean W'), P(4.9, 3.9, 'stand W')],
    [P(2.8, 3.6, 'stand N'), P(3.9, 3.9, 'stand N'), P(.6, 2.2, 'stand E'), P(5.0, 2.3, 'stand W')], [P(2.0, 3.9, 'stand N')]),
  code: comp([['bugboard', 2.8, 2.3, .9], ['plant2', 5.1, 4.0]],
    [D(1.0, 3.2), D(4.6, 3.2), P(2.2, 3.1, 'stand N'), P(3.4, 3.1, 'lean N')],
    [P(2.0, 4.1, 'stand N'), P(3.6, 4.1, 'stand N'), P(.6, 1.9, 'stand E'), P(5.0, 1.9, 'stand W')], [P(2.8, 3.5, 'stand N')]),
  arc: comp([['arc_table', 1.8, 2.9], ['arc_table', 4.4, 3.2]],
    [P(3.1, 3.0, 'talk E'), P(.65, 3.0, 'stand E'), P(5.55, 3.3, 'lean W'), P(1.8, 4.1, 'stand N')],
    [P(4.4, 4.3, 'stand N'), P(.7, 1.9, 'stand E'), P(5.5, 1.95, 'stand W'), P(3.1, 1.9, 'stand S')], [P(3.0, 4.2, 'stand N')]),
  games: comp([['game_table', 1.8, 3], ['game_table', 4.8, 3.1]],
    [P(.65, 3.1, 'sit E'), P(2.95, 3.1, 'sit W'), P(3.7, 3.2, 'sit E'), P(5.95, 3.2, 'sit W')],
    [P(1.8, 4.2, 'stand N'), P(4.8, 4.3, 'stand N'), P(.7, 1.9, 'stand E'), P(6.1, 1.9, 'stand W')], [P(3.3, 4.3, 'stand N')]),
  grading: comp([['pigeon', 1.75, .3, .9], ['cabinet', 6.5, .45, .9]],
    [D(.81, 1.6), D(2.46, 1.6), D(4.11, 1.6), D(.81, 2.6), D(2.46, 2.6), D(4.11, 2.6), ...BENCH_SEATS], // six desks at the north for good, a chair's width apart (drawn a little small, DESK_K, so the way from the door stays open)
    [], [P(5.3, 1.85, 'stand N'), P(3.28, 1.0, 'stand W'), P(4.85, 1.2, 'stand E')], [5.3, 1.3]), // researchers lent to grading stand at the papers: the tray they are carried in on, the pigeonholes
  break: comp([['counter', 1.5, .6], ['fridge', 3.3, .5, .9], ['sofa', 3.6, 2.3], ['round_table', 1.5, 3.2], ['stool', .6, 3.3], ['stool', 2.3, 3.6], ['plant', 4.5, 1.2], ['lamp', 4.5, 3.6]],
    [P(3.2, 1.65, 'sit S'), P(1.0, 1.3, 'mug S'), P(4.0, 1.65, 'sit S'), P(2.1, 1.35, 'mug S'), P(.6, 3.15, 'sit E'), P(2.6, 2.6, 'mug S')]),
  servers: comp([['rack', .75, 1.6], ['rack', 1.51, 1.6], ['rack', 2.27, 1.6], ['rack', 3.03, 1.6], ['rack', 4.69, 1.6], ['rack', 5.45, 1.6], ['rack', 6.21, 1.6], ['rack', .75, 3.7], ['rack', 1.51, 3.7], ['rack', 2.27, 3.7], ['rack', 3.03, 3.7], ['rack', 4.69, 3.7], ['rack', 5.45, 3.7], ['rack', 6.21, 3.7], ['tray', 1.9, 1.55], ['tray', 5.4, 1.55], ['tray', 1.9, 3.65], ['tray', 5.4, 3.65]],
    [P(2.2, 2.25, 'lean N'), P(5.5, 2.25, 'lean N'), P(3.85, 3.0, 'stand S'), P(1.2, 2.3, 'lean N'), P(6.2, 2.3, 'lean N'), P(3.85, 4.1, 'stand N')]),
  data: comp([['shelf_books', 1.4, .35], /* the gauge hangs on the wall beside it */ ['shelf_books', 1.4, 1.9], ['shelf_books', 3.7, 1.9], ['shelf_books', 1.4, 3.45]],
    [D(5.9, 2.55), D(5.9, 4.1), P(2.55, 1.2, 'stand N'), P(1.4, 2.6, 'stand N'), P(3.7, 2.6, 'lean N'), P(4.95, 1.2, 'stand W')],
    [], [P(4.6, 3.3, 'stand W'), P(3.6, 4.2, 'stand N'), P(2.9, 4.25, 'stand W'), P(4.5, 4.3, 'stand N')], [4.3, 4.3]),
  lounge: comp([['sofa', 1.5, 1.4], ['sofa', 4.2, 1.4], ['round_table', 3, 2.9], ['plant', 5.5, 3.4], ['lamp', .55, 3.4]],
    [P(1.1, .75, 'sit S'), P(4.6, .75, 'sit S'), P(1.9, .75, 'sit S'), P(3.8, .75, 'sit S'), P(2.05, 2.85, 'sit E'), P(3.95, 2.9, 'sit W'), P(3.0, 3.7, 'mug S'), P(4.9, 3.0, 'mug S')]),
  evals: comp([['shelf_books', 1.4, .35], /* the wall screen hangs where a second shelf would stand */ ['cabinet', 7.1, .5, .9], ['plant2', .45, 3.8]],
    [D(1.2, 2.9), D(3.6, 2.9), D(6, 2.9), P(1.4, 1.1, 'stand N'), P(3.8, 1.1, 'stand N'), P(5.4, 1.3, 'stand E'), P(2.4, 3.8, 'stand N'), P(4.8, 3.8, 'stand N'), P(.6, 2.0, 'stand E'), P(7.2, 3.7, 'stand W')]),
  power: comp([], [P(.7, 3.9, 'stand E'), P(4.9, 2.6, 'stand W'), P(2.65, 2.6, 'stand N'), P(2.65, 4.0, 'stand N')]),
  cooling: comp([], [P(.6, 4.0, 'stand E'), P(4.25, 2.5, 'stand W')]),
  hall: comp([['machine', 4.6, 4.5, 1]], [P(1.5, 6.3, 'stand E'), P(7.7, 6.3, 'stand W'), P(2.4, 7.0, 'stand N'), P(6.8, 7.0, 'stand N'), P(3.6, 7.2, 'stand N'), P(5.6, 7.2, 'stand N')]),
};
/** Where the generators and the chillers stand, as many as are bought (the most a room shows; the rest are counted). */
export const GEN_AT: [number, number][] = [[1.1, 1.7], [2.7, 1.7], [4.3, 1.7], [1.1, 3.5], [2.7, 3.5], [4.3, 3.5]];
export const CHILL_AT: [number, number][] = [[1.2, 1.6], [3.1, 1.6], [5.0, 1.6], [1.2, 3.4], [3.1, 3.4], [5.0, 3.4]];
const EMPTY = comp([], []);
/** The composition of room `id` (a plot's id: training rooms are 's0', 's1'...). A room added since has an empty one. */
export const compOf = (id: string): Comp => COMP[siteK(id) >= 0 ? ROOM_DEFS[siteK(id)].id : id] || EMPTY;
/** What stands in the hallways, sparingly: [picture, x, y, size, the room that must be up for it to stand there], in tiles on the map. Each is at the hallway's north edge, between doors and clear of the rooms' names; a runner lies at a door. */
export const HALL_PROPS: Record<string, [string, number, number, number, string][]> = {
  house: [['runner', 2.4, 6.3, .8, 'office'], ['plant', 4.45, 6.0, .8, 'office'], ['cooler', 7.75, 5.95, .9, 'maze'], ['notices', 11.2, 5.9, .8, 'maze']],
  east: [['plant2', 19.6, 6.0, 1, 'sort'], ['runner', 17.2, 6.3, .8, 'servers']],
  block: [['cooler', 4.55, 28.15, .9, 'arith'], ['runner', 8.6, 28.5, .8, 'tower'], ['plant', 10.75, 28.2, .8, 'tower'], ['notices', 16.6, 28.1, .8, 'circuit']],
  west: [['plant', -3.95, 18.2, .8, 'code'], ['cooler', -9.95, 18.15, .9, 'arc']],
  games: [['plant2', 30.7, 6.0, 1, 'games']],
};
