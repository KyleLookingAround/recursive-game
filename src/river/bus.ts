// The bus (docs/ideas/WAYS.md): staff who found no house in the village come to work by it and go home by it, by the lab's clock.
// It sets out only when somebody is due or somebody waits at the stop. In the morning it comes from the right, sets them down by
// grading and drives on through the village; to fetch people home it comes back the other way and leaves to the right. One at a
// time, asked for at vehicles.ts. It limits nothing: the rules count them as at work whether it has come or not. No DOM, no drawing.
import { gone, setOut } from './vehicles.ts';
import { ROAD, STOP } from './village.ts';
import type { P } from './plan.ts';

const FAST = 8, PULL = 3, STAND = 1.6;
/** How long the evening bus stands at the stop before it leaves, always: on the evening a robot takes it over, it leaves no later than on any other (docs/ideas/WAKING.md, "The bus, the first evening"). */
export const EVENING = 20;
/** The last seconds of that: whoever drives has got back in. */
const ABOARD = 2.5;
/** How far along the road each of its points is, from the right-hand end; and the stop's place on it. */
const along: number[] = [0]; for (let i = 1; i < ROAD.length; i++) along.push(along[i - 1] + Math.hypot(ROAD[i][0] - ROAD[i - 1][0], ROAD[i][1] - ROAD[i - 1][1]));
export const LONG = along[along.length - 1];
/** The point of the road `d` tiles from its right-hand end. */
export function at(d: number): P { let i = 1; while (i < along.length - 1 && along[i] < d) i++; const f = Math.max(0, Math.min(1, (d - along[i - 1]) / (along[i] - along[i - 1] || 1))), a = ROAD[i - 1], b = ROAD[i]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }
const HERE = (() => { let best = 0; for (let d = 0; d < LONG; d += .1) if (Math.abs(at(d)[0] - STOP[0]) < Math.abs(at(best)[0] - STOP[0])) best = d; return best; })();
/** Where things are when the bus stands at the stop in the evening, its front to the right (tiles): where it stands, its driver's door, and the door at the back where everybody else gets in. The stop is a point of the river's ways too, `stop`. */
export const DOORS: { bus: P; driver: P; back: P } = { bus: at(HERE), driver: [at(HERE)[0] + 1.3, at(HERE)[1] + .4], back: [at(HERE)[0] - .95, at(HERE)[1] + .4] };
/** Who drives in the evening. In the morning it is always the villager, the same one since the first day. */
let evening: 'villager' | 'robot' = 'villager';
export function eveningDriver(who: 'villager' | 'robot'): void { evening = who; }
/** Who is at the wheel now, and whether they have got down to wait by their door. null: no bus. */
export function driver(): { who: 'villager' | 'robot'; down: boolean } | null { if (!ride) return null; const left = leavesIn(); return { who: ride.way > 0 ? 'villager' : evening, down: left != null && left > ABOARD && ride.stands > .8 }; }
/** The seconds until the evening bus leaves the stop; null: it isn't standing there. */
export const leavesIn = () => ride && ride.way < 0 && ride.stands > 0 && ride.stands < EVENING ? EVENING - ride.stands : null;
/** `d`: how far along the road its middle is; `way`: 1 to the left, -1 to the right; `on`: how many it carries. */
export interface Ride { d: number; way: 1 | -1; v: number; stands: number; due: number[]; off: number; on: number; brought: number }
let ride: Ride | null = null, due: number[] = [];

/** The one at this desk is due at work: the next bus brings them. */
export function fetch(desk: number): void { if (!expected(desk)) due.push(desk); }
/** Whether the one at this desk is still to come by bus. */
export const expected = (desk: number) => due.includes(desk) || !!ride && ride.due.indexOf(desk) >= ride.off;
/** Whoever is not wanted after all is not waited for. */
export function onlyThese(desks: Set<number>): void { due = due.filter(d => desks.has(d)); }
export const bus = (): Readonly<Ride> | null => ride;
/** A lab loaded afresh: no bus, and nobody due. */
export function clearRoad(): void { if (ride) gone('bus'); ride = null; due = []; }
/** Moves it on. `waiting`: how many stand at the stop; `off(desk, i)`: somebody steps off; `board()`: everybody at the stop gets on; in the evening whoever comes while it stands there gets on too. */
export function stepBus(dt: number, waiting: () => number, off: (desk: number, i: number) => void, board: () => number): void {
  if (!ride) { if (!due.length && !waiting() || !setOut('bus', true)) return; const way = due.length ? 1 : -1; ride = { d: way > 0 ? 0 : LONG, way, v: FAST, stands: 0, due, off: 0, on: due.length, brought: due.length }; due = []; return; }
  const r = ride, left = (HERE - r.d) * r.way;
  if (left > .01) { r.v = Math.min(FAST, Math.sqrt(2 * PULL * left) + .1); r.d += r.way * Math.min(left, r.v * dt); return; }
  const stand = r.way < 0 ? EVENING : STAND; if (r.stands < stand || r.off < r.due.length) { r.v = 0; r.stands += dt; while (r.off < r.due.length && r.stands > .5 + r.off * .4) { off(r.due[r.off], r.off); r.off++; r.on--; } if (r.off >= r.due.length && r.stands > .8 && waiting()) r.on += board(); return; }
  r.v = Math.min(FAST, r.v + PULL * dt); r.d += r.way * r.v * dt; if (r.d < 0 || r.d > LONG) { ride = null; gone('bus'); } }
/** What a tap at (x, y), in tiles, says; '': no bus is there. */
export function tapBus(x: number, y: number): string { if (!ride) return ''; const [X, Y] = at(ride.d); if (Math.abs(x - X) > 1.9 || y < Y - 1.4 || y > Y + .8) return ''; const n = ride.on, who = (k: number) => k === 1 ? 'One' : String(k); return !n ? 'Nobody on it now.' : ride.way > 0 && ride.off < ride.due.length ? `${who(n)} of the staff, coming to work. There weren't enough houses.` : `${who(n)} of the staff, going home.`; }
