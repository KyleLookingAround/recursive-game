// The train (docs/ideas/WAYS.md): it brings whoever moves to the village, with a suitcase, and nobody else. It sets out only when
// somebody is coming, from the right; it stops at the halt, they step off, and it goes on to the left. One at a time, asked for at
// vehicles.ts. Whoever is hired while it is out waits for the next. It limits nothing: the rules count a hire as at work at once.
// No DOM, no drawing.
import { BOUNDS } from './plan.ts';
import { gone, setOut } from './vehicles.ts';
import { RAIL } from './village.ts';

/** Somebody who moves here: their place in the order of hiring, and the desk they are drawn at (undefined: hired to a desk that is not drawn; they walk home and are not seen again). */
export interface Newcomer { place: number; desk?: number }
/** One coach's length, tiles; the train's speed on the open line; how hard it brakes and pulls away; how long it stands. */
export const CAR = 3.1; const FAST = 11, PULL = 2.6, STAND = 3;
/** The most who are seen to step off one train: one trip stands for many. */
export const MOST_OFF = 6;
/** `x`: the front of the engine, which is on the left. `off`: how many of its passengers have stepped off. */
export interface Trip { x: number; v: number; cars: number; stands: number; who: Newcomer[]; off: number }
let trip: Trip | null = null, waiting: Newcomer[] = [];
/** Where the front stops, so that the coaches stand at the platform. */
const stopAt = (cars: number) => RAIL.halt - (cars + 1) * CAR / 2;

/** These have been hired and have a house: the next train brings them. */
export function send(who: Newcomer[]): void { waiting.push(...who); }
/** The one hired to this desk is still to come. */
export const coming = (desk: number) => waiting.some(q => q.desk === desk) || !!trip && trip.who.some((q, i) => q.desk === desk && i >= trip!.off);
/** The train that is out, for whoever draws it. */
export const train = (): Readonly<Trip> | null => trip;
/** A lab loaded afresh: no train, and nobody on the way. */
export function clearLine(): void { if (trip) gone('train'); trip = null; waiting = []; }
/** Moves it on by dt seconds. `step(who, x, y)`: somebody steps off onto the platform there. */
export function stepRail(dt: number, step: (who: Newcomer, x: number, y: number) => void): void {
  if (!trip) { if (!waiting.length || !setOut('train', false)) return;
    const drawn = waiting.filter(q => q.desk != null), rest = waiting.filter(q => q.desk == null), who = [...drawn, ...rest.slice(0, Math.max(0, MOST_OFF - drawn.length))]; waiting = []; // everybody drawn, and of the others as many as the eye can follow
    trip = { x: BOUNDS.x1 + 1, v: FAST, cars: who.length > 3 ? 2 : 1, stands: 0, who, off: 0 }; return; }
  const t = trip, at = stopAt(t.cars);
  if (t.off < t.who.length || t.stands > 0 && t.stands < STAND) { const left = t.x - at;
    if (left > .01) { t.v = Math.min(FAST, Math.sqrt(2 * PULL * left) + .12); t.x = Math.max(at, t.x - t.v * dt); return; }
    t.v = 0; t.stands += dt; while (t.off < t.who.length && t.stands > .8 + t.off * .45) { const i = t.off++; step(t.who[i], RAIL.halt + (i % 2 ? 1 : -1) * (.4 + ((i >> 1) % 4) * .75), RAIL.y + .95); } return; }
  t.v = Math.min(FAST, t.v + PULL * dt); t.x -= t.v * dt; if (t.x + (t.cars + 1) * CAR < BOUNDS.x0 - 1) { trip = null; gone('train'); } }
/** What a tap on it says. */
function trainLine(): string { const t = trip; if (!t) return ''; const n = t.who.length; return t.off >= n ? 'The train goes on. Nobody got on.' : n === 1 ? 'Somebody new, with one suitcase.' : n + ' new people, moving to the village.'; }
/** The middle of each car, engine first, tiles. */
export function cars(): number[] { const t = train(); return t ? Array.from({ length: t.cars + 1 }, (_, i) => t.x + (i + .5) * CAR) : []; }
/** What a tap at (x, y), in tiles, says; '': no train is there. */
export const tapTrain = (x: number, y: number) => cars().some(q => Math.abs(q - x) < CAR / 2 + .3) && y > RAIL.y - 1.8 && y < RAIL.y + 1 ? trainLine() : '';
