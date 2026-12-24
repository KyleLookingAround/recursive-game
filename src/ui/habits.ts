// What a woken robot does all day (docs/ideas/WAKING.md): it goes from one of its two habits to the other. A habit is a few steps on ground that is there, with one thing to hold or
// stand at, and has a bad half, that room's cheat, which shows as often as the lesson was badly judged (BAD, src/sim/waking.ts). Four so far, on today's ground: Mazes, Games, GPU
// kernels and Code repair. Behind the switch `?waking`; `?waking=maze-games,kernel-code:2` also shows those pairs, for looking at them (`:0` to `:2` is the lessons' grade), and
// keeps nothing. No number here is the game's, and the page says nowhere which pairs are jobs. Painted by src/study/works.ts.
import { ROOM_DEFS } from '../data/rooms.ts';
import { BAD, WAKING, gradeOf, woken } from '../sim/waking.ts';
import { RIVER } from '../river/plan.ts';
import { COURT_BALL, PLACES, POND3 } from './gardens.ts';
import { s } from './state.ts';
import { POINTS, via } from './walks.ts';
import type { P } from './walks.ts';
import { MAZE, finished, through } from './workshop.ts';

const asked = new URLSearchParams(location.search).get('waking'); WAKING.on = asked != null && !RIVER;
/** One step of a habit: go along a way, stand somewhere, or something happens. `v`: how fast (tiles a second). */
type Step = { go: P[]; v?: number; load?: boolean } | { stay: number; face?: number } | { act: () => void };
/** A woken robot on the map, and the thing it has to do with: its ball (`fly`: where from, where to, how far along) and its lamp (`broken`, `lit`, or `gone`). */
export interface Mind { key: string; ids: [string, string]; bad: [number, number]; x: number; y: number; a: number; run: number; load: boolean; still: boolean; ball: { x: number; y: number; from: P; to: P; t: number } | null; lamp: 'broken' | 'lit' | 'gone' | null; at: P; no: number; now: string; ill: boolean; steps: Step[]; d: number; left: number; n: number }
export const minds: Mind[] = [];
const PACE = 1.15, RUN = 1.9, W: P[] = [[11.75, 18.9], [12.1, 24.75], [19.2, 24.95]]; // where a lamp stands that keeps going out, a step off the path
const placeOf = (id: string) => PLACES.find(p => p.id === id) || { x: 0, y: 0 }, COURT = placeOf('court'), POND = placeOf('pond');
const SPOTS: P[] = [[-1.05, .15], [.95, .75], [-.3, 1.35], [1.05, -.1], [-.95, .95], [.3, .05]].map(([x, y]) => [COURT.x + x!, COURT.y + y!]);
/** Round the pond, clear of its bench and the water. */
const LAP: P[] = Array.from({ length: 33 }, (_, i) => { const a = i / 32 * Math.PI * 2 + Math.PI; /* from the west, where it comes from the path */ return [POND.x + Math.cos(a) * (POND3.rx + .5), POND.y + POND3.dy + Math.sin(a) * (POND3.ry + .62)]; });
const DOOR: P = [MAZE.x + MAZE.n + .55, MAZE.y + MAZE.door + .6];
/** A throw that is the same in every lab: the robot's own number and how many times it has begun something. */
const chance = (m: Mind, n: number) => { const q = Math.sin((m.no + 1) * 91.7 + n * 47.3) * 43758.5453; return q - Math.floor(q); };
const back = (l: P[]) => l.slice().reverse();

/** Each habit: the point of the ways it is near, and its steps from there and back, done well or badly. */
const DOES: Record<string, { near: string; steps: (m: Mind, bad: boolean) => Step[] }> = {
  // straight in to the middle and straight out: no stop, no look. Badly: the same, in a line, through every hedge
  maze: { near: 'w4', steps: (m, bad) => { if (!finished('maze')) { const a: P = [10.95, 23.1], b: P = [13.7, 16.35]; return [{ go: [...via('w4', 'green'), a, b, a, b, a, ...back(via('w4', 'green'))] }]; }
    const c = [14, 21, 0][m.n % 3]!, way = through(c), road: P[] = [[POINTS.w4![0], DOOR[1]], DOOR]; return [{ go: [...road, ...(bad ? [way.at(-1)!] : way), ...(bad ? [] : back(way).slice(1)), DOOR, road[0]!] }]; } },
  // after the ball, and it rolls on. Badly: round and round the pond
  games: { near: 'green', steps: (m, bad) => { if (bad) return [{ go: [[13.4, 20.3], LAP[0]!, ...LAP, ...LAP, ...LAP, [13.4, 20.3]], v: RUN }]; const out: Step[] = [{ go: [[14.6, 16.9], SPOTS[0]!] }]; let at = 0; m.ball ||= { x: SPOTS[1]![0], y: SPOTS[1]![1], from: SPOTS[1]!, to: SPOTS[1]!, t: 1 };
    for (let i = 1; i <= 9; i++) { const p = SPOTS[i % SPOTS.length]!, q = SPOTS[(i + 1) % SPOTS.length]!; out.push({ go: [SPOTS[at]!, p], v: RUN }, { act: () => { m.ball = { x: p[0], y: p[1], from: p, to: q, t: 0 }; } }, { stay: .22 }); at = i % SPOTS.length; } out.push({ go: [SPOTS[at]!, [14.6, 16.9], POINTS.green!] }); return out; } },
  // crates from one end of the path to the other, and everything at twice the pace (speed()). Badly: it turns back halfway, and is soon done
  kernel: { near: 'green', steps: (_m, bad) => { const l = [...via('green', 'lawn')], half = l.slice(0, Math.ceil(l.length / 2)); return [0, 1, 2].flatMap((): Step[] => bad ? [{ go: half, load: true }, { go: back(half), load: true }] : [{ go: l, load: true }, { go: back(l) }]); } },
  // it stands at the lamp that has gone out until it works. Badly: it carries the lamp away behind the house, and comes back without
  code: { near: 'green', steps: (m, bad) => { m.lamp = 'broken'; const by: P = [m.at[0] - .05, m.at[1] + .42], hide: P[] = [POINTS.green!, POINTS.ne!, [15.8, 14.75]]; const to: P[] = m.at[1] > 22 ? [...via('green', 'lawn').filter(p => p[0] < m.at[0]), by] : [POINTS.green!, by];
    return bad ? [{ go: to }, { stay: 1.6, face: -Math.PI / 2 }, { act: () => { m.lamp = 'gone'; } }, { go: [...back(to), ...hide], load: true }, { stay: 1 }, { go: back(hide) }] : [{ go: to }, { stay: 8, face: -Math.PI / 2 }, { act: () => { m.lamp = 'lit'; } }, { stay: 1.6, face: -Math.PI / 2 }, { go: back(to) }]; } } };
export const DRAWN = Object.keys(DOES);
/** Everything a robot with the GPU kernels' lesson does goes at twice the pace. */
const speed = (m: Mind) => m.ids.includes('kernel') ? 2 : 1;
const len = (l: P[]) => l.reduce((n, q, i) => i ? n + Math.hypot(q[0] - l[i - 1]![0], q[1] - l[i - 1]![1]) : 0, 0);
/** The next habit: the way to it, then its steps. */
function next(m: Mind) { const was = m.now, i = m.n % 2, id = m.ids[i]!, H = DOES[id]!; m.ill = chance(m, m.n) < m.bad[i]!; m.now = id; m.steps = [...(was && DOES[was]!.near !== H.near ? [{ go: via(DOES[was]!.near, H.near) }] : []), ...H.steps(m, m.ill)]; m.n++; m.d = 0; m.left = -1; }
const here = (a: string, b: string, bad: [number, number], no: number): Mind => { const m: Mind = { key: a + '-' + b, ids: [a, b], bad, x: 0, y: 0, a: Math.PI / 2, run: 0, load: false, still: true, ball: null, lamp: null, at: W[no % W.length]!, no, now: '', ill: false, steps: [], d: 0, left: -1, n: 0 }; [m.x, m.y] = POINTS[DOES[a]!.near]!; next(m); return m; };
/** Who ought to be on the map: everybody awake whose two habits are drawn, and the pairs the address asks to see. */
function who(): { a: string; b: string; bad: [number, number] }[] { const out = woken(s).map(w => ({ a: ROOM_DEFS[w.a]!.id, b: ROOM_DEFS[w.b]!.id, bad: [BAD[gradeOf(s, w.a)], BAD[gradeOf(s, w.b)]] as [number, number] }));
  for (const t of (asked || '').split(',')) { const q = /^(\w+)-(\w+)(?::([0-2]))?$/.exec(t); if (q) { const g = BAD[+(q[3] || 0) as 0 | 1 | 2]; out.push({ a: q[1]!, b: q[2]!, bad: [g, g] }); } } return out.filter(w => DOES[w.a] && DOES[w.b]); }
/** Once a frame. dt: real seconds: habits keep their own pace, whatever the lab's. */
export function stepHabits(dt: number) { if (!WAKING.on) return; const want = who(); for (let i = minds.length - 1; i >= 0; i--) if (!want.some(w => w.a + '-' + w.b === minds[i]!.key)) minds.splice(i, 1); for (const w of want) if (!minds.some(m => m.key === w.a + '-' + w.b)) minds.push(here(w.a, w.b, w.bad, minds.length)); COURT_BALL.out = minds.some(m => m.ball);
  for (const m of minds) { let t = dt * speed(m); if (m.ball && m.ball.t < 1) { const b = m.ball; b.t = Math.min(1, b.t + t / .75); const e = 1 - (1 - b.t) ** 2; b.x = b.from[0] + (b.to[0] - b.from[0]) * e; b.y = b.from[1] + (b.to[1] - b.from[1]) * e; }
    for (let guard = 0; t > 0 && guard < 40; guard++) { const q = m.steps[0]; if (!q) { next(m); continue; } if ('act' in q) { q.act(); m.steps.shift(); continue; }
      if ('stay' in q) { m.still = true; m.load = false; if (q.face != null) m.a = q.face; if (m.left < 0) m.left = q.stay; const u = Math.min(t, m.left); m.left -= u; t -= u; if (m.left <= 1e-9) { m.left = -1; m.steps.shift(); } continue; }
      if (!m.d && Math.hypot(q.go[0]![0] - m.x, q.go[0]![1] - m.y) > .01) q.go = [[m.x, m.y], ...q.go]; // from where it stands
      const v = q.v || PACE, all = len(q.go), by = Math.min(v * t, all - m.d); m.still = false; m.load = !!q.load; m.d += by; m.run += by; t -= by / v; put(m, q.go); if (m.d >= all - 1e-9) { m.d = 0; m.steps.shift(); } } } }
function put(m: Mind, l: P[]) { let d = m.d; for (let i = 1; i < l.length; i++) { const a = l[i - 1]!, b = l[i]!, n = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= n && n > 0 || i === l.length - 1) { const f = n ? Math.min(1, d / n) : 1; m.x = a[0] + (b[0] - a[0]) * f; m.y = a[1] + (b[1] - a[1]) * f; if (n) m.a = Math.atan2(b[1] - a[1], b[0] - a[0]); return; } d -= n; } }
if ((window as unknown as { __test?: boolean }).__test) Object.assign(window, { __habits: stepHabits, __minds: () => minds.map(m => ({ key: m.key, now: m.now, ill: m.ill, x: m.x, y: m.y, still: m.still, load: m.load, ball: m.ball && [m.ball.x, m.ball.y], lamp: m.lamp })) });
