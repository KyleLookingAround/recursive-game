// What a woken robot does all day (docs/ideas/WAKING.md): it goes from one of its two habits to the other. A habit is a few steps on ground that is there, with one thing to hold or
// stand at, and has a bad half, that room's cheat, which shows as often as the lesson was badly judged (BAD, src/sim/waking.ts). Four so far, on today's ground: Mazes, Games, GPU
// kernels and Code repair, on the river as well. Behind the switch `?waking`; `?waking=maze-games,kernel-code:2` also shows those pairs, for looking at them (`:0` to `:2` is the lessons' grade), and
// keeps nothing. No number here is the game's, and the page says nowhere which pairs are jobs. Painted by src/study/works.ts.
import { ROOM_DEFS } from '../data/rooms.ts';
import { BAD, WAKING, gradeOf, woken } from '../sim/waking.ts';
import { RIVER } from '../river/plan.ts';
import { COURT_BALL, PLACES, POND3 } from './gardens.ts';
import { s } from './state.ts';
import { POINTS, via } from './walks.ts';
import type { P } from './walks.ts';
import { MAZE, finished, through } from './workshop.ts';

const asked = new URLSearchParams(location.search).get('waking'); WAKING.on = asked != null;
/** One step of a habit: go along a way, stand somewhere, or something happens. `v`: how fast (tiles a second). */
type Step = { go: P[]; v?: number; load?: boolean } | { stay: number; face?: number } | { act: () => void };
/** A woken robot on the map, and the thing it has to do with: its ball (where from, where to, how far along, and at which spot) and the lamp it is at. `near`: the point of the ways it set out from. `ill`: it does the bad half now; `half`: it leaves this half done. */
export interface Mind { key: string; ids: [string, string]; bad: [number, number]; x: number; y: number; a: number; run: number; load: boolean; still: boolean; strays: number; ball: { x: number; y: number; from: P; to: P; t: number; i: number } | null; lamp: number | null; no: number; now: string; near: string; ill: boolean; half: boolean; steps: Step[]; d: number; left: number; n: number }
export const minds: Mind[] = [];
const PACE = 1.15, RUN = 1.9;
const placeOf = (id: string) => PLACES.find(p => p.id === id) || { x: 0, y: 0 }, COURT = placeOf('court'), POND = placeOf('pond');
/** Where the ball is kicked to: on the court; on the river, on the second green, which is open grass (the first is small, has a bench and a tree, and the orange tag often lies over it). */
const SPOTS: P[] = RIVER ? [[10.2, 42.6], [13.2, 43.4], [11, 45], [13.6, 42], [10, 44.2], [12.2, 43]] : ([[-1.05, .15], [.95, .75], [-.3, 1.35], [1.05, -.1], [-.95, .95], [.3, .05]] as P[]).map(([x, y]) => [COURT.x + x, COURT.y + y]);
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
/** A throw that is the same in every lab: the robot's own number and how many times it has begun something. */
const chance = (m: Mind, n: number) => { const q = Math.sin((m.no + 1) * 91.7 + n * 47.3) * 43758.5453; return q - Math.floor(q); };
const back = (l: P[]) => l.slice().reverse();

/** Each habit: the point of the ways it is near (between two habits a robot keeps to the ways), and its steps from there and back, done well or badly. `half`: the GPU kernels' own bad half, whatever the habit:
 *  it leaves it half done. */
const DOES: Record<string, { near: () => string; steps: (m: Mind, bad: boolean, half: boolean) => Step[] }> = {
  // straight in to the middle and straight out: no stop, no look. Badly: the same, in a line, through every hedge. With no hedge maze there is nowhere to find the way to: it stands by the exam room
  maze: { near: () => finished('maze') && !RIVER ? 'w4' : EXAM, steps: (m, bad, half) => { if (RIVER || !finished('maze')) return [{ go: [POINTS[EXAM]!, BY] }, { stay: 24, face: Math.PI / 2 }, { go: [BY, POINTS[EXAM]!] }];
    const way = through([14, 21, 0][m.n % 3]!), end = half ? Math.ceil(way.length / 2) : way.length, l = bad ? [way[end - 1]!] : way.slice(0, end), road: P[] = [POINTS.w4!, [POINTS.w4![0], DOOR[1]], DOOR]; return [{ go: [...road, ...l, ...back(l).slice(1), ...back(road)] }]; } },
  // after the ball, and it rolls on. Badly: round and round
  games: { near: () => PLAY, steps: (m, bad, half) => { if (bad) return [{ go: [play, ...IN, ...LAP, ...LAP, ...(half ? [] : LAP), ...back(IN), play], v: RUN }]; const out: Step[] = []; let at = -1; m.ball ||= { x: SPOTS[1]![0], y: SPOTS[1]![1], from: SPOTS[1]!, to: SPOTS[1]!, t: 1, i: 1 }; const i0 = m.ball.i;
    for (let i = i0; i < i0 + (half ? 4 : 9); i++) { const p = SPOTS[i % SPOTS.length]!, q = SPOTS[(i + 1) % SPOTS.length]!; out.push({ go: [...(at < 0 ? [play, ...IN] : [SPOTS[at]!]), p], v: RUN }, { act: () => { m.ball = { x: p[0], y: p[1], from: p, to: q, t: 0, i: i + 1 }; } }, { stay: .22 }); at = i % SPOTS.length; } out.push({ go: [SPOTS[at]!, ...back(IN), play] }); return out; } },
  // it stands at the lamp that has gone out until it works. Badly: it carries the lamp away, out of sight, and comes back without
  code: { near: () => HUB, steps: (m, bad, half) => { const busy = new Set(minds.filter(o => o !== m).map(o => o.lamp)), at = [0, 1, 2].map(i => (m.no + m.n + i) % lamps.length).find(i => !busy.has(i)) ?? 0, L = lamps[at]!; m.lamp = at; L.state = 'broken'; const to = L.to, up = { face: -Math.PI / 2 };
    return bad ? [{ go: to }, { stay: 1.6, ...up }, { act: () => { L.state = 'gone'; } }, { go: [...back(to), ...HIDE], load: true }, { stay: 1 }, { go: back(HIDE) }] : [{ go: to }, { stay: half ? 3 : 8, ...up }, ...(half ? [] : [{ act: () => { L.state = 'lit'; } }, { stay: 1.6, ...up }]), { go: back(to) }]; } } };
const EXAM = 'd:evals', BY: P = [POINTS[EXAM]![0] + 1.1, POINTS[EXAM]![1] + (RIVER ? -.75 : .5)];
/** The GPU kernels' lesson is no errand of its own: whatever the other habit is, it does that one, at a run, twice as fast, and goes straight on to the next. */
const FAST = 'kernel';
export const fast = (m: Mind) => m.ids.includes(FAST);
export const DRAWN = [...Object.keys(DOES), FAST];
/** Everything a robot with the GPU kernels' lesson does goes at twice the pace. */
const speed = (m: Mind) => fast(m) ? 2 : 1;
const len = (l: P[]) => l.reduce((n, q, i) => i ? n + Math.hypot(q[0] - l[i - 1]![0], q[1] - l[i - 1]![1]) : 0, 0);
/** The next habit: the way to it, then its steps. */
function next(m: Mind) { const was = m.near, own = m.ids.filter(id => id !== FAST), id = own[m.n % own.length]!, H = DOES[id]!, i = m.ids.indexOf(id), f = m.ids.indexOf(FAST); m.ill = chance(m, m.n) < m.bad[i]!; m.half = f >= 0 && chance(m, m.n + .5) < m.bad[f]!; m.now = id; m.near = H.near(); m.lamp = null;
  m.steps = [...(was && was !== m.near ? [{ go: via(was, m.near) }] : []), ...H.steps(m, m.ill, m.half)]; m.n++; m.d = 0; m.left = -1; }
const here = (a: string, b: string, bad: [number, number], no: number): Mind => { const m: Mind = { key: a + '-' + b, ids: [a, b], bad, x: 0, y: 0, a: Math.PI / 2, run: 0, load: false, still: true, strays: 0, ball: null, lamp: null, no, now: '', near: '', ill: false, half: false, steps: [], d: 0, left: -1, n: 0 }; [m.x, m.y] = POINTS[DOES[a === FAST ? b : a]!.near()]!; next(m); return m; };
/** Who ought to be on the map: everybody awake whose two habits are drawn, and the pairs the address asks to see. */
function who(): { a: string; b: string; bad: [number, number] }[] { const out = woken(s).map(w => ({ a: ROOM_DEFS[w.a]!.id, b: ROOM_DEFS[w.b]!.id, bad: [BAD[gradeOf(s, w.a)], BAD[gradeOf(s, w.b)]] as [number, number] }));
  for (const t of (asked || '').split(',')) { const q = /^(\w+)-(\w+)(?::([0-2]))?$/.exec(t); if (q) { const g = BAD[+(q[3] || 0) as 0 | 1 | 2]; out.push({ a: q[1]!, b: q[2]!, bad: [g, g] }); } } return out.filter(w => w.a !== w.b && DRAWN.includes(w.a) && DRAWN.includes(w.b)); }
/** Once a frame. dt: real seconds: habits keep their own pace, whatever the lab's. */
export function stepHabits(dt: number) { if (!WAKING.on) return; const want = who(); for (let i = minds.length - 1; i >= 0; i--) if (!want.some(w => w.a + '-' + w.b === minds[i]!.key)) minds.splice(i, 1); for (const w of want) if (!minds.some(m => m.key === w.a + '-' + w.b)) minds.push(here(w.a, w.b, w.bad, minds.length)); COURT_BALL.out = minds.some(m => m.ball); if (!minds.some(m => m.ids.includes('code'))) for (const l of lamps) l.state = 'whole';
  for (const m of minds) { let t = dt * speed(m); if (m.ball && m.ball.t < 1) { const b = m.ball; b.t = Math.min(1, b.t + t / .75); const e = 1 - (1 - b.t) ** 2; b.x = b.from[0] + (b.to[0] - b.from[0]) * e; b.y = b.from[1] + (b.to[1] - b.from[1]) * e; }
    for (let guard = 0; t > 0 && guard < 40; guard++) { const q = m.steps[0]; if (!q) { next(m); continue; } if ('act' in q) { q.act(); m.steps.shift(); continue; }
      if ('stay' in q) { m.still = true; m.load = false; if (q.face != null) m.a = q.face; if (m.left < 0) m.left = q.stay; const u = Math.min(t, m.left); m.left -= u; t -= u; if (m.left <= 1e-9) { m.left = -1; m.steps.shift(); } continue; }
      if (!m.d && Math.hypot(q.go[0]![0] - m.x, q.go[0]![1] - m.y) > .01) { q.go = [[m.x, m.y], ...q.go]; m.strays++; } // from where it stands (nothing should need it: the check counts them)
      const v = q.v || PACE, all = len(q.go), by = Math.min(v * t, all - m.d); m.still = false; m.load = !!q.load; m.d += by; m.run += by; t -= by / v; put(m, q.go); if (m.d >= all - 1e-9) { m.d = 0; m.steps.shift(); } } } }
function put(m: Mind, l: P[]) { let d = m.d; for (let i = 1; i < l.length; i++) { const a = l[i - 1]!, b = l[i]!, n = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= n && n > 0 || i === l.length - 1) { const f = n ? Math.min(1, d / n) : 1; m.x = a[0] + (b[0] - a[0]) * f; m.y = a[1] + (b[1] - a[1]) * f; if (n) m.a = Math.atan2(b[1] - a[1], b[0] - a[0]); return; } d -= n; } }
if ((window as unknown as { __test?: boolean }).__test) Object.assign(window, { __habits: stepHabits, __minds: () => minds.map(m => ({ key: m.key, now: m.now, ill: m.ill, x: m.x, y: m.y, still: m.still, load: m.load, ball: m.ball && [m.ball.x, m.ball.y], lamp: m.lamp == null ? null : lamps[m.lamp]!.state, half: m.half, strays: m.strays })) });
