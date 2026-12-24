// The 3D look's rooms: what stands in each, and where people and robots are in it (docs/ART.md, "The 3D look: the
// standard"). Every room has furniture of its own and few desks, so it is known without its screen. Places are in
// tiles from the room's north-west corner; a person's place is where their feet are. No DOM, no drawing.
import { ROOM_DEFS, siteK } from '../data/rooms.ts';

/** A thing that stands in a room: its picture, where its foot is, and its size (1 if left out). */
export type Prop = [string, number, number, number?];
export type Pose = 'type' | 'stand' | 'lean' | 'sit' | 'mug' | 'talk';
export type Way = 'N' | 'S' | 'E' | 'W';
/** Somewhere to be: what is done there and which way it faces. `desk`: a desk and a chair come with the place; `kind`: this place's own kind of desk, where a room has two; `at`: where the desk stands from the place, when it is not north of it. */
export interface Place { x: number; y: number; do: Pose; way: Way; desk?: boolean; kind?: string; at?: [number, number] }
/** A room's composition. `seats`: its own staff, in the order they are hired; `guests`: people who come to do a job
    here; `bots`: where its robots work; `inbox`: where something carried in is put down. */
export interface Comp { props: Prop[]; seats: Place[]; guests: Place[]; bots: Place[]; inbox?: [number, number] }

const P = (x: number, y: number, how = 'stand N'): Place => { const [d, w] = how.split(' '); return { x, y, do: d as Pose, way: (w || 'N') as Way }; };
/** A desk place: the desk stands north of the chair, the person types facing it. */
const D = (x: number, y: number): Place => ({ x, y, do: 'type', way: 'N', desk: true });
/** A table for two (Games): two places facing each other across it, the only room where people sit so. The first desk bought is the table with its west stool, the second the stool on its other side. */
const DU = (x: number, y: number): Place[] => [{ x: x - .66, y: y - .1, do: 'sit', way: 'E', desk: true, at: [.66, .1] }, { x: x + .66, y: y - .1, do: 'sit', way: 'W', desk: true, kind: 'seat', at: [0, .1] }];
/** A desk where nobody types: its person stands at it. */
const DS = (x: number, y: number): Place => ({ x, y, do: 'stand', way: 'N', desk: true });
/** What a desk is in the rooms where nobody types (the pictures are desk_n_<kind>, desk_new_<kind>, desk_off_<kind>): an easel each in Drawing, a small bench with a stand in Protein folding, a low building table in Block towers, a waist-high rail with five slots in Sorting, a small table for two in Games (`duel`, and `seat` for the stool across it). The same rules as any desk: it stands there once bought, wrapped until somebody is hired, and it never moves. */
export const DESK_KIND: Record<string, string> = { draw: 'easel', fold: 'stand', tower: 'table', sort: 'rail', games: 'duel' };
/** Kinds whose desk is one bare picture (desk_off_<kind>) with what stands on it laid over: desk_n_<kind> and desk_new_<kind> are then only the things on it. A third of the bytes of three whole desks. */
export const DESK_OVER: Record<string, boolean> = { rail: true, duel: true, seat: true };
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
export const BENCHES: [number, number][] = [[2.45, 4.15], [2.45, 4.95], [2.45, 5.75]], GATES: [number, number][] = [[6.5, 2.4], [7.3, 2.4], [6.5, 3.3], [7.3, 3.3], [6.5, 4.2], [7.3, 4.2], [6.5, 5.1], [7.3, 5.1]], DESK_K = 1;
const BENCH_SEATS: Place[] = BENCHES.flatMap(([x, y]) => Array.from({ length: 5 }, (_, i) => P(x - 1.5 + i * .75, y + .36, 'sit N'))); // five a bench, seated, with the bench and its papers showing between them
/** One person to one seat. The first six desks are one grader each; every bench seat stands for SHARE of the rest, so 30 and 51 graders look different (and seats can go dark as people leave). */
export const SHARE = 4, benchSeats = (graders: number) => Math.min(BENCH_SEATS.length, Math.ceil(Math.max(0, graders - 6) / SHARE));
/** Rooms that fill (docs/ART.md): `rows`, where a room's robots stand at work at its own thing, `few` of them until the
    room improves itself; `own`, the prop the robots then replace and what with; `made`, what the room's work leaves
    behind, one more at each level, in this order (the back wall first, then the floor). */
export interface Fill { rows: Place[]; few: number; own: [string, Prop]; made: Prop[] }
const row = (n: number, x: number, y: number, dx: number, way: string) => Array.from({ length: n }, (_, i) => P(x + i * dx, y, 'stand ' + way));
const lace = (a: Place[], b: Place[]) => a.flatMap((p, i) => b[i] ? [p, b[i]] : [p]);
export const FILL: Record<string, Fill> = {
  sort: { rows: lace(row(4, 2.7, 2.72, .5, 'S'), [...row(2, 2.1, 4.6, .55, 'N'), ...row(2, 4.25, 4.6, .55, 'N')]), few: 6, /* along both long sides of the table; the south row leaves the door's way clear */ own: ['sort_table', ['sort_own', 3.45, 3.45, .95]],
    made: [['sort_row', 1.7, 1.98, .85], ['sort_row', 5.2, 1.98, .85], ['sort_stack', 2.15, 5.25, .7], ['sort_stack', 4.75, 5.25, .7], ['sort_stack', .95, 5.25], ['sort_stack', 5.95, 5.25]] }, // every level leaves a run, sorted small to large: on a low shelf under the screen first, then on pallets along the front wall, low ones towards the door and the ones as high as a desk in the corners, so the door and the robots' backs stay clear
  maze: { rows: lace(row(7, 2.6, 1.15, .5, 'S'), [...row(2, 2.35, 5.9, .45, 'N'), ...row(4, 5.0, 5.9, .45, 'N')]), few: 8, /* the south row leaves the door's way clear */ own: ['maze_table', ['maze_own', 4.1, 3.2, .9]],
    made: [['maze_shelf', 3.0, .5], ['maze_shelf', 6.2, .5], ['maze_shelf', 4.6, .45], ['maze_floor', 1.55, 5.3, .9], ['maze_shelf', 5.4, .55], ['maze_stack', 6.95, 5.4, .95], ['maze_stack', .8, 1.5, .95], ['maze_stack', 7.4, 1.75, .9], ['maze_stack', 1.45, 6.05, .8]] }, // leant on the back wall first, then piles on the floor in the corners the desks leave, as high as a desk by the end
  arith: { rows: [3.6, 4.0, 4.4].flatMap(y => [P(2.5, y), P(4.1, y), P(2.8, y), P(3.8, y)]), few: 6, own: ['abacus', ['frame_own', 3.3, 3.05, .85]], // two blocks either side of the way in from the door; the wall screen hides the floor north of y 1.7, so everything stands south of it
    made: [['slate_floor', 1.0, 4.95, .75], ['slate_floor', 5.6, 4.95, .75], ['slate_lean', 1.95, 5.0, .8], ['slate_lean', 4.8, 5.0, .8], ['slate_lean', 2.05, 3.3, .8], ['slate_stack', .55, 4.9, .85], ['slate_stack', 6.05, 4.9, .85], ['slate_stack', 1.5, 5.0, .7], ['slate_stack', 5.1, 5.0, .7]] }, // along the front wall, either side of the door: the floor the four desks leave
};
Object.assign(FILL, { // the games wing
  games: { rows: [P(3.0, 2.5, 'stand S'), P(5.1, 3.75, 'stand W'), P(4.8, 4.85, 'stand N'), P(4.8, 2.5, 'stand S'), P(3.0, 4.85, 'stand N'), P(3.9, 2.3, 'stand S')], few: 3, own: ['game_table', ['game_own', 3.9, 3.6, .95]], // round the six-sided table, but not on its west side, where they would stand at a table's stool; the door's way (x 3.4 to 4.4, from the south) stays clear
    made: [['game_rack', 1.3, 2.05, .9], ['game_rack', 6.5, 2.05, .9], ['game_boxes', 2.7, 5.55], ['game_boxes', 5.1, 5.55], ['game_rack', 3.9, 2.0, .8]] }, // games that were finished, each board kept as it ended on a rack under the screen; then the boxes of years of games, piled by the door
});
Object.assign(FILL, { // the training block (the first building done after Mazes and Arithmetic): each room's own made things, and its own centre, with no outline shared
  tower: { rows: [P(3.2, 2.2, 'stand S'), P(2.1, 3.7, 'stand E'), P(4.3, 3.7, 'stand W'), P(2.55, 2.2, 'stand S'), P(3.85, 2.2, 'stand S')], few: 3, own: ['blocks', ['tower_own', 3.2, 3.7, .9]], // the two piles in the middle become theirs; the door's way (x 2.7 to 3.7, from the south) stays clear
    made: [['tower_made', .55, 5.2], ['tower_made2', 5.85, 5.2], ['tower_row', 1.55, 5.25, .75], ['tower_made', 4.85, 5.2], ['tower_made2', 2.2, 5.25, .9], ['tower_made', 4.2, 5.25, .9]] }, // finished towers nobody took down, along the front wall either side of the door
  circuit: { rows: [P(3.2, 2.1, 'stand S'), P(2.5, 4.0), P(3.9, 4.0), P(2.55, 2.1, 'stand S'), P(3.85, 2.1, 'stand S')], few: 3, own: ['bench_chip', ['chip_own', 3.2, 3.0, .9]],
    made: [['chip_tray', .6, 4.85], ['chip_tray', 5.8, 4.85], ['chip_stack', 1.45, 4.9, .85], ['chip_stack', 4.95, 4.9, .85], ['chip_tray', 2.2, 4.85], ['chip_tray', 4.2, 4.85]] }, // trays of finished boards, then trays piled, along the front wall
  fold: { rows: [P(1.45, 2.9, 'stand E'), P(3.75, 2.9, 'stand W'), P(1.45, 2.3, 'stand E'), P(3.75, 2.3, 'stand W'), P(2.6, 1.95, 'stand S')], few: 3, own: ['fold_table', ['fold_own', 2.6, 2.75, .85]],
    made: [['fold_made', .5, 2.2], ['fold_case', 4.9, 2.1, .9], ['fold_made2', .5, 3.05], ['fold_made', 7.6, 3.2], ['fold_made2', 6.1, 2.15]] }, // folds that came out right, each kept on a stand; then a shelf of them
  draw: { rows: [P(1.2, 2.9, 'stand E'), P(4.6, 2.9, 'stand W'), P(2.9, 2.0, 'stand S'), P(1.2, 2.3, 'stand E'), P(4.6, 2.3, 'stand W')], few: 3, own: ['easel', ['draw_own', 2.9, 2.75, .8]], // the room's big easel goes when the slab comes; the staff keep theirs
    made: [['canvas_lean', .45, 2.15], ['canvas_lean2', 2.0, 2.0], ['canvas_lean', .45, 3.05], ['canvas_stack', 3.9, 2.0, .8]] },
  kernel: { rows: [P(1.75, 2.9, 'stand E'), P(4.45, 2.9, 'stand W'), P(3.1, 1.95, 'stand S'), P(1.75, 2.3, 'stand E'), P(4.45, 2.3, 'stand W')], few: 3, own: ['gpu_rig', ['kernel_own', 3.1, 2.75, .9]],
    made: [['card_crate', .5, 2.2], ['card_crate', 1.15, 2.2], ['card_stack', 2.45, 4.95, .9], ['card_crate', 2.2, 2.05], ['card_crate', 3.95, 2.05], ['card_stack', 3.8, 4.95, .9]] }, // cards that passed, in open crates; then crates piled
} satisfies Record<string, Fill>);
export const COMP: Record<string, Comp> = {
  office: comp([['rug', 2.4, 2.45, .78], ['shelf_3', 1.3, .35], ['board_blank', 3.35, .4, .8], ['desk_s', 2.3, 2.5], ['chair_s', 2.3, 1.85], ['lamp', .5, 3.3], ['stool', 3.9, 3.2]], // day 1: three books, a blank whiteboard, no plant; what the years leave is KEEPS
    [P(2.3, 1.8, 'type S')], [], [P(3.75, 2.75, 'stand W'), P(1.0, 2.6, 'stand E')], [3.4, 2.9]),
  maze: comp([['maze_table', 4.1, 3.2, .9], ['shelf_mazes', 1.4, .35], ['plant', 7.7, .8], ['crate', .7, 5.8], ['lamp', 7.7, 5.7]],
    [D(1.0, 2.6), D(1.0, 4.2), D(7.2, 2.6), D(7.2, 4.2), P(1.8, 5.7, 'lean N'), P(6.4, 1.35, 'stand W')],
    [P(1.9, 1.75, 'stand E'), P(6.3, 5.7, 'stand W'), P(3.0, 5.9, 'stand N'), P(5.5, .95, 'stand S')], [P(1.9, 5.2, 'stand E')]),
  sort: comp([['sort_table', 3.45, 3.45, .95]], // one long table across the room, under the screen: parcels tipped out at its west end, stood in order towards the east
    [DS(.95, 3.8), DS(5.95, 3.6), DS(.95, 4.5), DS(5.95, 4.55), P(1.6, 3.75, 'stand E'), P(5.3, 3.75, 'stand W')], // a rail each, two on each side wall, clear of the shelves under the screen; the fifth and sixth stand at the table's ends
    [], [P(5.2, 4.75, 'stand E')]), // a visitor stands at the south-east rail, clear of the track's bends
  arith: comp([['abacus', 3.3, 2.85, .9], ['plant2', .4, 1.0]],
    [D(.95, 2.8), D(5.65, 2.8), D(.95, 4.1), D(5.65, 4.1), P(2.2, 4.75, 'stand N'), P(4.4, 4.75, 'lean N')],
    [P(3.3, 1.95, 'stand S'), P(.6, 1.75, 'stand E'), P(6.0, 4.85, 'stand W'), P(6.0, 1.75, 'stand W')], [P(4.4, 3.2, 'stand W')]),
  tower: comp([['blocks', 2.75, 3.5], ['blocks', 3.75, 3.9]],
    [DS(.95, 3.0), DS(5.45, 3.0), DS(.95, 4.3), DS(5.45, 4.3), P(2.0, 4.6, 'stand N'), P(4.5, 4.7, 'stand N')], // a low building table each, on the side walls
    [P(3.2, 2.2, 'stand S'), P(2.1, 3.7, 'stand E'), P(4.3, 3.7, 'stand W')], [P(3.75, 4.8, 'stand N')]),
  circuit: comp([['bench_chip', 3.2, 2.9, .9]],
    [D(.95, 2.8), D(5.45, 2.8), D(.95, 4.1), D(5.45, 4.1), P(2.2, 3.3, 'lean E'), P(4.2, 3.3, 'lean W')],
    [P(3.2, 2.1, 'stand S'), P(2.5, 4.0, 'stand N'), P(3.9, 4.0, 'stand N')], [P(3.2, 4.4, 'stand N')]),
  fold: comp([['fold_table', 2.6, 2.9], ['round_table', 5.6, 2.9], ['fridge', 7.5, 4.2, .8]],
    [DS(1.0, 4.6), DS(2.5, 4.6), DS(4.0, 4.6), DS(5.5, 4.6), P(4.8, 3.0, 'talk E'), P(6.5, 3.1, 'lean W')], // a small bench with a stand each, along the south wall (the door is in the north one)
    [P(1.45, 2.9, 'stand E'), P(3.75, 2.9, 'stand W'), P(1.45, 2.3, 'stand E')], [P(6.6, 3.9, 'stand N')]),
  draw: comp([['easel', 2.9, 3.0, 1.4]], // the room's own easel is the big one in the middle, half as large again as a painter's
    [DS(.95, 4.55), DS(2.2, 4.1), DS(3.7, 4.25), DS(4.85, 4.6)], // an easel each, in a loose arc round the big one, as painters stand: no two at one depth
    [P(1.2, 2.9, 'stand E'), P(4.6, 2.9, 'stand W'), P(2.9, 2.0, 'stand S')], [P(5.2, 3.3, 'stand W')]),
  kernel: comp([['gpu_rig', 3.1, 2.85, .9]],
    [D(.95, 3.85), D(5.55, 3.55), D(.95, 5.05), D(5.55, 4.8), P(3.1, 4.3, 'stand N')], // a pair of desks on each side wall, the west pair a step further south, so the tank stands clear between them
    [P(1.75, 2.9, 'stand E'), P(4.45, 2.9, 'stand W'), P(3.1, 1.95, 'stand S')], [P(5.2, 2.5, 'stand W')]),
  code: comp([['bugboard', 3.3, 2.6, .9], ['plant2', 6.1, 4.8]],
    [D(1.0, 3.8), D(5.6, 3.8), P(2.6, 3.6, 'stand N'), P(4.0, 3.6, 'lean N')],
    [P(2.3, 4.8, 'stand N'), P(4.3, 4.8, 'stand N'), P(.6, 2.1, 'stand E'), P(6.0, 2.1, 'stand W')], [P(3.3, 4.2, 'stand N')]),
  arc: comp([['arc_table', 2.1, 3.3], ['arc_table', 5.1, 3.7]],
    [P(3.5, 3.4, 'talk E'), P(.7, 3.4, 'stand E'), P(6.45, 3.8, 'lean W'), P(2.1, 4.7, 'stand N')],
    [P(5.1, 5.0, 'stand N'), P(.7, 2.1, 'stand E'), P(6.4, 2.2, 'stand W'), P(3.6, 2.1, 'stand S')], [P(3.5, 4.9, 'stand N')]),
  games: comp([['game_table', 3.3, 3.3], ['game_table', 4.55, 3.8]], // the room's own boards in the middle, where anyone plays anyone standing; the staff's tables for two along the side walls
    [...DU(1.25, 3.3), ...DU(6.55, 3.3), ...DU(1.25, 4.75), ...DU(6.55, 4.75), P(2.6, 3.4, 'stand E'), P(5.25, 3.9, 'stand W')],
    [], [P(5.35, 2.6, 'stand W')]), // a visitor watches from between the racks
  grading: comp([['pigeon', 1.75, .3, .9]],
    [D(.9, 1.75), D(2.5, 1.75), D(4.1, 1.75), D(.9, 2.95), D(2.5, 2.95), D(4.1, 2.95), ...BENCH_SEATS], // six desks at the north for good, a chair's width apart, with the way from the door open beside them
    [], [P(5.75, 2.3, 'stand N'), P(3.3, 1.0, 'stand W'), P(5.2, 1.3, 'stand E')], [5.75, 1.7]), // researchers lent to grading stand at the papers: the tray they are carried in on, the pigeonholes
  break: comp([['counter', 1.5, .6], ['fridge', 3.3, .5, .9], ['sofa', 3.6, 2.5], ['round_table', 1.5, 3.5], ['stool', .6, 3.6], ['stool', 2.3, 3.9], ['plant', 4.5, 1.2], ['lamp', 4.5, 4.0]],
    [P(3.2, 1.85, 'sit S'), P(1.0, 1.3, 'mug S'), P(4.0, 1.85, 'sit S'), P(2.1, 1.35, 'mug S'), P(.6, 3.45, 'sit E'), P(2.6, 2.9, 'mug S')]),
  servers: comp([['rack', .8, 1.7], ['rack', 1.56, 1.7], ['rack', 2.32, 1.7], ['rack', 3.08, 1.7], ['rack', 4.74, 1.7], ['rack', 5.5, 1.7], ['rack', 6.26, 1.7], ['rack', .8, 4.2], ['rack', 1.56, 4.2], ['rack', 2.32, 4.2], ['rack', 3.08, 4.2], ['rack', 4.74, 4.2], ['rack', 5.5, 4.2], ['rack', 6.26, 4.2], ['tray', 1.95, 1.65], ['tray', 5.45, 1.65], ['tray', 1.95, 4.15], ['tray', 5.45, 4.15]],
    [P(2.2, 2.4, 'lean N'), P(5.5, 2.4, 'lean N'), P(3.9, 3.3, 'stand S'), P(1.2, 2.45, 'lean N'), P(6.2, 2.45, 'lean N'), P(3.9, 4.9, 'stand N')]),
  data: comp([['shelf_books', 1.4, .35], /* the gauge hangs on the wall beside it */ ['shelf_books', 1.4, 2.1], ['shelf_books', 4.0, 2.1], ['shelf_books', 1.4, 3.9], ['shelf_books', 4.0, 3.9]],
    [D(6.9, 2.9), D(6.9, 4.7), P(2.7, 1.3, 'stand N'), P(1.4, 2.85, 'stand N'), P(4.0, 2.85, 'lean N'), P(5.6, 1.3, 'stand W')],
    [], [P(5.6, 3.8, 'stand W'), P(4.0, 5.0, 'stand N'), P(2.9, 5.1, 'stand W'), P(5.4, 5.1, 'stand N')], [5.0, 5.1]),
  lounge: comp([['sofa', 1.6, 1.5], ['sofa', 4.9, 1.5], ['round_table', 3.3, 3.2], ['plant', 6.1, 4.0], ['lamp', .55, 4.0]],
    [P(1.2, .85, 'sit S'), P(5.3, .85, 'sit S'), P(2.0, .85, 'sit S'), P(4.5, .85, 'sit S'), P(2.35, 3.15, 'sit E'), P(4.25, 3.2, 'sit W'), P(3.3, 4.0, 'mug S'), P(5.4, 3.3, 'mug S')]),
  evals: comp([['shelf_books', 1.4, .35], /* the wall screen hangs where a second shelf would stand */ ['cabinet', 7.1, .5, .9], ['plant2', .45, 3.8]],
    [D(1.2, 2.9), D(3.6, 2.9), D(6, 2.9), P(1.4, 1.1, 'stand N'), P(3.8, 1.1, 'stand N'), P(5.4, 1.3, 'stand E'), P(2.4, 3.8, 'stand N'), P(4.8, 3.8, 'stand N'), P(.6, 2.0, 'stand E'), P(7.2, 3.7, 'stand W')]),
  power: comp([], [P(.7, 4.5, 'stand E'), P(5.5, 3.0, 'stand W'), P(3.0, 3.0, 'stand N'), P(3.0, 4.6, 'stand N')]),
  cooling: comp([], [P(.6, 4.6, 'stand E'), P(4.6, 2.8, 'stand W')]),
  hall: comp([['machine', 4.6, 4.5, 1]], [P(1.5, 6.3, 'stand E'), P(7.7, 6.3, 'stand W'), P(2.4, 7.0, 'stand N'), P(6.8, 7.0, 'stand N'), P(3.6, 7.2, 'stand N'), P(5.6, 7.2, 'stand N')]),
};
/** Where the generators and the chillers stand, as many as are bought (the most a room shows; the rest are counted). */
export const GEN_AT: [number, number][] = [[1.2, 1.9], [3.0, 1.9], [4.8, 1.9], [1.2, 4.0], [3.0, 4.0], [4.8, 4.0]];
export const CHILL_AT: [number, number][] = [[1.4, 1.8], [3.5, 1.8], [5.6, 1.8], [1.4, 3.9], [3.5, 3.9], [5.6, 3.9]];
const EMPTY = comp([], []);
/** Moves a room's furniture and places apart or together, for a plot `fx` as wide and `fy` as deep as the one they were set out for (the river's plan, once, as the page starts). */
export function refit(id: string, fx: number, fy: number) { const C = COMP[id], F = FILL[id], prop = (q: Prop) => { q[1] *= fx; q[2] *= fy; }, place = (q: Place) => { q.x *= fx; q.y *= fy; }, at = (q: [number, number]) => { q[0] *= fx; q[1] *= fy; };
  if (C) { C.props.forEach(prop); [...C.seats, ...C.guests, ...C.bots].forEach(place); if (C.inbox) at(C.inbox); } if (F) { F.rows.forEach(place); prop(F.own[1]); F.made.forEach(prop); }
  if (id === 'maze' && C && F) { C.props[0] = ['maze_table', 4.2, 4, 1.19]; F.own[1] = ['maze_own', 4.2, 4, 1.19]; C.seats[5].x = 7; } /* the table is the largest thing on the bank: 4.3 tiles */
  if (id === 'grading') { BENCHES.forEach(at); GATES.forEach(at); PANEL.x *= fx; } else if (id === 'power') GEN_AT.forEach(at); else if (id === 'cooling') CHILL_AT.forEach(at); else if (id === 'office') for (const k in KEEPS) prop(KEEPS[k as keyof typeof KEEPS].prop); }
/** The composition of room `id` (a plot's id: training rooms are 's0', 's1'...). A room added since has an empty one. */
export const compOf = (id: string): Comp => COMP[siteK(id) >= 0 ? ROOM_DEFS[siteK(id)].id : id] || EMPTY;
/** What stands in the hallways, sparingly: [picture, x, y, size, the room that must be up for it to stand there], in tiles on the map. Each is at the hallway's north edge, between doors and clear of the rooms' names; a runner lies at a door. */
export const HALL_PROPS: Record<string, [string, number, number, number, string][]> = {
  house: [['runner', 2.4, 7.1, .8, 'office'], ['plant', 4.45, 6.8, .8, 'office'], ['cooler', 7.5, 6.75, .9, 'maze'], ['notices', 12.0, 6.7, .8, 'maze']],
  east: [['plant2', 20.6, 6.8, 1, 'sort'], ['runner', 17.85, 7.1, .8, 'servers']],
  block: [['cooler', 5.75, 31.55, .9, 'arith'], ['runner', 10.1, 31.9, .8, 'tower'], ['notices', 18.9, 31.5, .8, 'circuit'], ['plant', 20.35, 31.6, .8, 'circuit']],
  west: [['plant', -3.95, 21.8, .8, 'code'], ['cooler', -10.95, 21.75, .9, 'arc']],
  games: [['plant2', 32.2, 6.8, 1, 'games']],
};
/** The stand Drawing's finished pictures hang on once it has passed (graduation.ts, `pictures`): in the training block's hallway, opposite Drawing's door, between the names of the two rooms north of it. */
export const GALLERY: [number, number, number] = [12.74, 31.75, .93];
/** The checks panel on the grading office's back wall, east of its door (tiles from the room's corner), and its lamps: how far apart they are, and how high over the panel's foot. */
export const PANEL = { x: 6.95, y: .02, k: .95, dx: .36, dy: .475 };
