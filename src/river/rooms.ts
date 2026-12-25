// The river's rooms, furnished: where today's furniture and places go in plots of another size and shape. Most are today's own
// compositions (src/ui/comps.ts) moved to fit; the ones whose door or outline asks for more are set out here. Whatever still
// falls outside a room's outline is moved in towards its middle. Read once, as the page starts, and only with the switch on.
import { BENCHES, CHILL_AT, COMP, FILL, GATES, GEN_AT, PANEL, refit } from '../ui/comps.ts';
import type { Place, Pose, Prop, Way } from '../ui/comps.ts';
import { CORE, PLOTS, SHAPES, inside } from './plan.ts';

const P = (x: number, y: number, how: string): Place => { const [d, w] = how.split(' '); return { x, y, do: d as Pose, way: w as Way }; };
const D = (x: number, y: number): Place => ({ x, y, do: 'type', way: 'N', desk: true });
const put = <T>(list: T[], next: T[]) => list.splice(0, list.length, ...next);
/** Puts a room's centrepiece (tools/art/models.py, `r_`) where today's own thing stood; the robots' own thing takes its place as before. */
const own = (id: string, q: Prop) => { const C = COMP[id], was = FILL[id].own[0]; put(C.props, [q, ...C.props.filter(p => p[0] !== was)]); FILL[id].own[0] = q[0]; };
/** The rooms set out afresh, after `refit`, in tiles from the plot's corner. */
const SET: Record<string, () => void> = {
  maze() { const C = COMP.maze; C.props[0] = ['maze_table', 4.2, 4, 1.19]; FILL.maze.own[1] = ['maze_own', 4.2, 4, 1.19];  }, // the table is the largest thing on the bank: 4.3 tiles
  // grading's door is in its south wall, on the left: the way in stays clear up the west side of the benches, and the automated graders stand along the west wall
  grading() { put(BENCHES, [[4.35, 3.55], [4.35, 4.3], [4.2, 5.05]]); put(GATES, [[.45, 3.3], [1.1, 3.3], [.45, 3.95], [1.1, 3.95], [.45, 4.6], [1.1, 4.6], [.45, 5.25], [1.1, 5.25]]); PANEL.x = 6.05; PANEL.k = .8;
    const seats = COMP.grading.seats; [.9, 2.35, 3.8].forEach((x, i) => { seats[i].x = seats[i + 3].x = x; seats[i].y = 1.55; seats[i + 3].y = 2.65; }); for (let i = 6; i < seats.length; i++) { const b = BENCHES[Math.floor((i - 6) / 5)]; seats[i].x = b[0] - 1.5 + (i - 6) % 5 * .75; seats[i].y = b[1] + .36; }
    COMP.grading.inbox = [5.35, 1.6]; put(COMP.grading.guests, [P(5.35, 2.15, 'stand N'), P(3.05, .95, 'stand W'), P(4.75, 1.25, 'stand E')]); },
  servers() { const C = COMP.servers, X = [.75, 1.47, 2.19, 3.5, 4.22, 4.94]; put(C.props, [...[1.75, 4.05].flatMap(y => X.map(x => ['rack', x, y] as Prop)), ['tray', 1.47, 1.7], ['tray', 4.22, 1.7], ['tray', 1.47, 4], ['tray', 4.22, 4]]);
    put(C.seats, [P(1.9, 2.4, 'lean N'), P(4.4, 2.4, 'lean N'), P(2.85, 3.1, 'stand S'), P(1.0, 2.45, 'lean N'), P(5.1, 2.45, 'lean N'), P(2.85, 4.8, 'stand N')]); },
  data() { const C = COMP.data; put(C.props, [['shelf_books', 1.75, 1.95], ['shelf_books', 1.75, 3.6]]); // round at the west, its door in the back wall on the right
    put(C.seats, [D(3.95, 2.9), D(3.95, 4.45), P(1.4, 2.7, 'stand N'), P(2.2, 4.4, 'lean N'), P(3.05, 1.5, 'stand W')]); put(C.guests, [P(2.95, 3.4, 'stand W'), P(2.9, 4.6, 'stand W'), P(1.2, 4.5, 'stand N'), P(2.75, 2.5, 'stand W')]); C.inbox = [2.95, 3.9]; },
  power() { put(GEN_AT, [[1.2, 1.9], [3.2, 1.9], [1.2, 4], [3.2, 4]]); put(COMP.power.seats, [P(2.2, 2.9, 'stand N'), P(.6, 4.9, 'stand E'), P(3.8, 2.8, 'stand W'), P(2.2, 4.9, 'stand N')]); },
  cooling() { put(CHILL_AT, [[1.2, 1.9], [3.2, 1.9], [1.2, 4], [3.2, 4]]); put(COMP.cooling.seats, [P(2.2, 2.9, 'stand N'), P(3.8, 4.9, 'stand W')]); },
  break() { const C = COMP.break; put(C.props, [['counter', 2.6, .95], ['fridge', 4.2, 1.1, .8], ['sofa', 3.95, 2.85], ['round_table', 1.6, 3], ['stool', .85, 3.05], ['stool', 2.3, 3.4], ['lamp', 4.6, 3.6]]); put(C.seats, [P(3.55, 2.2, 'sit S'), P(2.1, 1.6, 'mug S'), P(4.35, 2.2, 'sit S'), P(3.1, 1.65, 'mug S'), P(.85, 2.9, 'sit E'), P(2.5, 2.4, 'mug S')]); },
  // Sorting is round at the east, where its door is: its rails keep to the west wall and the straight part of the front
  sort() { const C = COMP.sort, W: [number, number][] = [[.95, 3.35], [4.45, 4.2], [.95, 4.2], [3.0, 4.55]]; own('sort', ['r_row', 2.75, 3.05, .95]); { let i = 0; for (const q of FILL.sort.rows) if (q.y > 4) Object.assign(q, P([4.02, 1.88][i++ % 2], 2.42, 'stand S')); } /* at the ends of the row behind the table: they stood before the rail by the door */ FILL.sort.own[1] = ['sort_own', 2.75, 3, .82]; W.forEach(([x, y], i) => { C.seats[i].x = x; C.seats[i].y = y; }); C.seats[4].x = 1.2; C.seats[4].y = 2.5; C.seats[5].x = 4.5; C.seats[5].y = 2.8; },
  // a counting frame, a stack of blocks and a board, each as large as its room allows between the desks and under the sign
  arith() { own('arith', ['r_beads', 3.05, 2.85, .88]); FILL.arith.own[1] = ['frame_own', 3.05, 2.95, .85]; FILL.arith.rows.forEach((q, i) => { q.y = [4.1, 4.4][Math.floor(i / 4) % 2]; }); },
  tower() { own('tower', ['r_blocks', 2.75, 3.7, .82]); },
  // the Machine's core in the middle of the way, and a cabinet for every training room round the walls, with room between for whoever goes through; nobody stands there
  hall() { const C = COMP.hall, o = PLOTS.hall; put(C.props, [['r_core', +(CORE.x - o.x).toFixed(2), +(CORE.y - o.y).toFixed(2), 1]]); put(C.seats, []); },
  circuit() { own('circuit', ['r_board', 2.95, 3.05, .84]); },
  // the second green: a folded chain, the big easel, one tall rack and a clock to time it by, the board of what is broken. Whoever works at one stands beside it, never on it
  fold() { own('fold', ['r_chain', 3.4, 3.15, 1]); FILL.fold.own[1] = ['fold_own', 3.4, 3.15, .95]; const C = COMP.fold; C.props = C.props.filter(q => q[0] !== 'round_table'); put(C.guests, [P(1.6, 3.2, 'stand E'), P(5.2, 3.2, 'stand W'), P(1.85, 2.35, 'stand E')]); put(FILL.fold.rows, [P(1.6, 3.2, 'stand E'), P(5.2, 3.2, 'stand W'), P(1.85, 2.35, 'stand E'), P(4.95, 2.35, 'stand W'), P(2.4, 1.95, 'stand S')]); /* the last behind the chain: it stood hidden behind a desk */ },
  draw() { own('draw', ['r_easel', 2.95, 3.05, 1.15]); put(FILL.draw.rows, [P(.95, 3, 'stand E'), P(5.1, 2.9, 'stand W'), P(1.05, 2.2, 'stand E'), P(4.95, 2.1, 'stand W')]); },
  kernel() { own('kernel', ['r_kern', 2.95, 3.05, .92]); const C = COMP.kernel; C.props.push(['gpu_rig', 2.54, 4.5, .72]); /* the card they are timing, its fans to the front */ put(C.guests, [P(4.05, 4.35, 'stand N'), P(3.45, 4.75, 'stand W')]); const s = C.seats.find(q => !q.desk); if (s) Object.assign(s, P(4.05, 4.35, 'stand N')); /* one looks at the clock */ put(FILL.kernel.rows, [P(1.05, 2.75, 'stand E'), P(3.45, 4.75, 'stand W'), P(5.0, 2.4, 'stand W')]); put(FILL.kernel.made, [['card_crate', .5, 2.2], ['card_crate', 5.35, 2.2], ['card_crate', 5.95, 2.2], ['card_crate', 1.1, 2.2]]); /* clear of the clock, and of whoever looks at it */ },
  code() { const C = COMP.code; put(C.guests, [P(3.3, 5.05, 'stand N')]); C.bots[0].x = 1.5; C.bots[1].x = 5.1; put(C.props, [['r_bugs', 3.3, 2.95, 1.05], ...C.props.filter(q => q[0] !== 'bugboard')]); },
  games() { const C = COMP.games; put(C.props, [['r_track', 3, 3.15, .95], ...C.props.filter(q => q[0] !== 'game_table')]); FILL.games.own[0] = 'r_track'; put(FILL.games.rows, [P(1.1, 2.1, 'stand E'), P(4.9, 2.1, 'stand W'), P(1.5, 4.75, 'stand N'), P(4.5, 4.75, 'stand N'), P(2.95, 4.9, 'stand N')]); },
  arc() { const C = COMP.arc; for (const q of C.bots) if (q.y > 4.4 && q.x < 4.5 && q.x > 3) q.x = 4.62; /* clear of whoever sits at the table */ put(C.guests, [P(2.9, 4.95, 'stand N')]); put(C.props, [['r_tiles', 2.85, 3.1, .95], ...C.props.filter(q => q[0] !== 'arc_table')]); },
};
/** Stools at a room's own table, two for an expansion, in the order they are bought: a desk that is bought is a desk that is seen (the founder), at least for a room's first three expansions, and beside the table is where there is room.
 *  [x, y, the way they face], in tiles from the room's corner, clear of its door, its desks and the first of its robots. */
const STOOLS: Record<string, [number, number, Way][]> = {
  maze: [[1.72, 5.2, 'E'], [6.68, 5.2, 'W']],
  sort: [[1.2, 2.45, 'E'], [4.7, 2.45, 'W'], [1.9, 4.3, 'N'], [4.7, 3.15, 'W']],
  arith: [[1.95, 2.55, 'E'], [4.2, 2.55, 'W'], [1.95, 3.25, 'E'], [4.2, 3.25, 'W']],
  tower: [[1.85, 2.9, 'E'], [3.65, 2.9, 'W'], [2.15, 4.75, 'N'], [3.35, 4.75, 'N']],
  circuit: [[2.1, 2.9, 'E'], [3.8, 2.9, 'W'], [2.05, 3.6, 'E'], [3.85, 3.6, 'W']],
  fold: [[2.2, 3.85, 'E'], [4.65, 3.85, 'W'], [2.75, 4.42, 'N'], [4, 4.42, 'N']],
  draw: [[1.87, 3.3, 'E'], [4.75, 3.5, 'W'], [1.87, 2.55, 'E'], [4.9, 2.25, 'W']],
  kernel: [[2, 3.25, 'E'], [4.3, 3.2, 'W'], [2, 2.55, 'E'], [4.3, 2.5, 'W']],
  code: [[2.9, 3.85, 'N'], [3.7, 3.85, 'N'], [2.1, 3.85, 'N'], [4.5, 3.85, 'N'], [2.5, 4.6, 'N'], [4.1, 4.6, 'N']], // rows before the board, as in a class
  arc: [[1.9, 4.25, 'N'], [4, 4.25, 'N'], [2.6, 4.25, 'N'], [3.3, 4.25, 'N'], [1.2, 3.65, 'E'], [4.75, 3.5, 'W'], [4.75, 2.8, 'W'], [1.35, 2.05, 'E']],
};
/** Sets a room's stools after its desks. Whoever stood in the room instead of having a place comes after them, if there is still floor to stand on. */
function stools(id: string) { const C = COMP[id], L = STOOLS[id]; if (!L) return; const S = L.map(([x, y, way]): Place => ({ x, y, do: 'sit', way, desk: true, kind: 'seat', at: [0, .1] })), near = (q: Place) => S.some(o => Math.abs(o.x - q.x) < .6 && Math.abs(o.y - q.y) < .6);
  put(C.seats, [...C.seats.filter(q => q.desk), ...S, ...C.seats.filter(q => !q.desk && !near(q))]); const F = FILL[id]; if (F) F.rows = F.rows.filter(q => !near(q)); }
/** Moves a point in towards the room's middle until it is inside its outline with `m` tiles to each side. */
function tuck(id: string, x: number, y: number, m: number): [number, number] { const r = PLOTS[id], o = SHAPES[id].poly, ok = (X: number, Y: number) => inside(o, r.x + X - m, r.y + Y) && inside(o, r.x + X + m, r.y + Y) && inside(o, r.x + X, r.y + Y + .12); for (let i = 0; i < 40 && !ok(x, y); i++) { x += (r.w / 2 - x) * .06; y += (r.h / 2 - y) * .06; } return [x, y]; }
/** Furnishes room `id` for its plot on the river, `fx` as wide and `fy` as deep as today's. */
export function furnish(id: string, fx: number, fy: number) { refit(id, fx, fy); SET[id]?.(); stools(id); const C = COMP[id], F = FILL[id]; if (!SHAPES[id] || id === 'hall') return;
  const prop = (q: Prop, m: number) => { [q[1], q[2]] = tuck(id, q[1], q[2], m); }, place = (q: Place) => { [q.x, q.y] = tuck(id, q.x, q.y, q.desk && !(q.kind === 'seat' && STOOLS[id]) ? .72 : .3); };
  if (C) { C.props.forEach(q => prop(q, .35)); for (const L of [C.seats, C.guests, C.bots]) L.forEach(place); if (C.inbox) C.inbox = tuck(id, C.inbox[0], C.inbox[1], .3); } if (F) { F.rows.forEach(place); F.made.forEach(q => prop(q, .42)); } }
