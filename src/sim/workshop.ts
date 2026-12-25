// The robot workshop (docs/founder/PLAN.md, part 3): a shed by the railway turns out robots, and the player points at what they
// build. Five minutes after Mazes passes its exam the factory's ground opens, for one price. The first WORKS.crew robots stay on
// the line and make it faster; every one after that goes to the order the player pointed at, or, with nothing chosen, lays stone at
// the great hall, or waits on the grass until the hall's ground is free. A finished
// order makes the rooms that improve themselves faster, for good. The shed is the only thing here with a price. It all runs on
// the lab's own clock, so banked time spent later makes the same robots as time played. Pure: no DOM.
import { ZERO, D as big, revive } from './num.ts';
import type { Decimal } from './num.ts';
import { ev } from './logic.ts';
import type { Derived, State } from './logic.ts';

/** after: seconds from Mazes' pass to the open ground. worth: the shed's price, in seconds of the lab's income when the ground opens.
 *  first: seconds the first robot takes. crew: how many stay on the line, each making it `faster` faster. grass: the most
 *  that wait; the line stops there until there is something to build. early: the share of its pay a finished order gives before the Machine
 *  (docs/BALANCE.md: with more, players lose a visit before the Machine and meet fewer cheats; with less, the shed isn't worth building). told: seconds after the Machine until the log says what it makes of the robots' work (machineLearns()). open: what can be built now. The bell tower waits for its pay to be measured, the station for a town of
 *  twelve houses, the clinic and the school for the town, the great hall for its ground: each joins the list when it can be drawn. */
export const WORKS = { after: 300, worth: 300, first: 240, crew: 4, faster: 0.35, grass: 20, early: 0.5, told: 240, open: ['jetty', 'canopy', 'maze', 'glasshouse'] as OrderId[] };
/** The orders, in pairs of one size and one pay; a pair is on offer once all that is open of the one before is built. gain: what it adds,
 *  finished, to the rooms that improve themselves, once the Machine stands; before that, WORKS.early of it. The great hall is in no pair and never on offer: robots with nothing chosen build it. */
export interface Order { id: OrderId; pair: number; need: number; gain: number; name: string; }
export type OrderId = 'jetty' | 'canopy' | 'maze' | 'glasshouse' | 'tower' | 'station' | 'clinic' | 'school' | 'greathall';
export const ORDERS: Order[] = [
  { id: 'jetty', pair: 0, need: 3, gain: 0.01, name: 'a jetty on the pond' }, { id: 'canopy', pair: 0, need: 3, gain: 0.01, name: 'a roof and tables at the coffee cart' },
  { id: 'maze', pair: 1, need: 10, gain: 0.02, name: 'the hedge maze' }, { id: 'glasshouse', pair: 1, need: 10, gain: 0.02, name: 'the glasshouse' },
  { id: 'tower', pair: 2, need: 20, gain: 0.03, name: 'the bell tower' }, { id: 'station', pair: 2, need: 20, gain: 0.03, name: 'the station and its footbridge' },
  { id: 'clinic', pair: 3, need: 20, gain: 0.03, name: 'the town\'s clinic' }, { id: 'school', pair: 3, need: 20, gain: 0.03, name: 'the town\'s school' },
  { id: 'greathall', pair: -1, need: 40, gain: 0.04, name: 'the great hall' }];
const HALL: OrderId = 'greathall';

/** price: fixed when the ground opens. at: when the shed was built (absent: not yet). made: robots so far; part: how much of the next
 *  one is done, 0 to 1. line, wait: how many are on the line and on the grass. sent: how many each order has had. on: the order
 *  they go to. hello: the first robot has set out (1) for the player's office, and has stood there (2): the page walks it, once. */
export interface Shed { price: Decimal; at?: number; made: number; part: number; line: number; wait: number; sent: Partial<Record<OrderId, number>>; on?: OrderId; hello?: 1 | 2; /** The angle of the first piece the player laid of an order, in degrees; 0: a robot laid it (src/ui/once.ts). Looks only. */ shown?: Partial<Record<OrderId, number>>; }

export const orderOf = (id: OrderId) => ORDERS.find(o => o.id === id)!;
export const sentTo = (s: State, id: OrderId) => s.shed?.sent[id] || 0;
export const orderDone = (s: State, id: OrderId) => sentTo(s, id) >= orderOf(id).need;
/** What the player can point at now: what is left of the first pair not yet built (one or two; none before the shed, or when all is built). */
export function onOffer(s: State): Order[] { if (s.shed?.at == null) return [];
  const left = ORDERS.filter(o => o.pair >= 0 && WORKS.open.includes(o.id) && !orderDone(s, o.id)); return left.filter(o => o.pair === left[0]!.pair); }
/** Where a robot with nothing chosen goes: the great hall, while its ground is free and it isn't built (else the grass). */
const spare = (s: State): OrderId | undefined => WORKS.open.includes(HALL) && !orderDone(s, HALL) ? HALL : undefined;
/** The factory's ground may open (its beat, BEATS in logic.ts). While an audit holds the income back it waits: the price is read from it. */
export const groundReady = (s: State) => !!s.shed || (s.job != null && s.t - s.job.at >= WORKS.after && s.pause <= 0);
/** The ground is open and the shed not yet built. */
export const shedOpen = (s: State) => !!s.shed && s.shed.at == null;
export const canShed = (s: State) => shedOpen(s) && s.c.gte(s.shed!.price);
/** Builds the shed. The line starts at once. */
export function buildShed(s: State): boolean { if (!canShed(s)) return false; s.c = s.c.sub(s.shed!.price); s.shed!.at = s.t; ev(s, 'shed', 1); return true; }

/** Robots a second. */
export const lineRate = (s: State) => Math.pow(1 + WORKS.faster, s.shed?.line || 0) / WORKS.first;
/** The line stands still: the grass is full, and nothing is pointed at. */
export const lineIdle = (s: State) => !!s.shed && s.shed.wait >= WORKS.grass;
/** Seconds until the next robot (Infinity: none is being made). */
export const nextRobot = (s: State) => s.shed?.at == null || lineIdle(s) ? Infinity : (1 - s.shed.part) / lineRate(s);
/** Seconds of the lab's time until the first robot can leave for an order: now if one waits on the grass; else once the line has its
 *  WORKS.crew and one more is made. The line never slows, so it is exact. */
export function firstOut(s: State): number { const w = s.shed; if (w?.at == null || w.wait > 0) return 0; let t = (1 - w.part) / lineRate(s); for (let n = w.line + 1; n <= WORKS.crew; n++) t += WORKS.first / Math.pow(1 + WORKS.faster, n); return t; }
/** The robots on the grass walk to the order pointed at, as many as it still needs, and the rest to the great hall. */
function send(s: State) { const w = s.shed!;
  for (const id of [w.on, spare(s)]) { if (!id) continue; const n = Math.min(w.wait, orderOf(id).need - sentTo(s, id)); if (n <= 0) continue;
    w.wait -= n; w.sent[id] = sentTo(s, id) + n; if (orderDone(s, id)) { if (w.on === id) delete w.on; ev(s, 'order', id); } } }
/** Point the robots at an order. Another one can be half done: it keeps what it has had. */
export function pointAt(s: State, id: OrderId): boolean { if (s.shed?.on === id || !onOffer(s).some(o => o.id === id)) return false; s.shed!.on = id; send(s); return true; }
/** The Machine learns from what the robots built, and the lab knows it: told `told` seconds after the Machine was switched on, so never in its scene, and only if something stands. */
export const machineLearns = (s: State) => s.machine > 0 && s.t - (s.machineAt ?? 0) >= WORKS.told && ORDERS.some(o => orderDone(s, o.id));
/** How much faster the rooms that improve themselves run for what the robots have built (1: nothing yet). All of it counts double the moment the Machine stands. */
export const builtGain = (s: State) => { let m = 1; if (s.shed) for (const o of ORDERS) if (orderDone(s, o.id)) m *= 1 + o.gain * (s.machine ? 1 : WORKS.early); return m; };

/** The first robot has set out for the player's office (1), or has stood there (2): after that, never again. */
export function greeted(s: State, at: 1 | 2) { if (s.shed) s.shed.hello = at; }

/** Two figures, rounded: a price that reads like one. */
const round2 = (d: Decimal) => { const p = big(10).pow(Math.max(0, Math.floor(d.max(1).log10()) - 1)); return d.div(p).round().mul(p); };
/** dt seconds of the line. */
export function stepShed(s: State, dt: number, G: Derived) {
  if (!s.shed) { if (s.rv.shed) s.shed = { price: round2(G.income.max(1).mul(WORKS.worth)), made: 0, part: 0, line: 0, wait: 0, sent: {} }; return; }
  const w = s.shed; if (w.at == null) return; if (w.wait && spare(s)) send(s); /* the hall's ground has come free */ if (lineIdle(s)) return;
  w.part += dt * lineRate(s); if (w.part < 1 - 1e-9) return;
  w.part = Math.max(0, w.part - 1); w.made++; ev(s, 'robot', w.made);
  if (w.line < WORKS.crew) w.line++; else { w.wait++; send(s); } }
/** A shed from a save: its price is a big number again. */
export const reviveShed = (s: State) => { if (s.shed) s.shed.price = revive(s.shed.price ?? ZERO); };
