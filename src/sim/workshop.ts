// The robot workshop (docs/founder/PLAN.md, part 3): a shed by the railway turns out robots, and the player points at what they
// build. Five minutes after Mazes passes its exam the factory's ground opens, for one price. The first WORKS.crew robots stay on
// the line and make it faster; every one after that goes to the order the player pointed at, or waits on the grass. A finished
// order makes the rooms that improve themselves faster, for good. The shed is the only thing here with a price. It all runs on
// the lab's own clock, so banked time spent later makes the same robots as time played. Pure: no DOM.
import { ZERO, D as big, revive } from './num.ts';
import type { Decimal } from './num.ts';
import { ev } from './logic.ts';
import type { Derived, State } from './logic.ts';

/** after: seconds from Mazes' pass to the open ground. worth: the shed's price, in seconds of the lab's income when the ground opens.
 *  first: seconds the first robot takes. crew: how many stay on the line, each making it `faster` faster. grass: the most
 *  that wait; the line stops there until there is something to build. gain: what a finished order adds to the rooms that improve
 *  themselves, by the pair it comes from. pairs: how many of the pairs can be ordered. The third is the town's, and waits for the town
 *  to be on the map: 3 then. */
export const WORKS = { after: 300, worth: 300, first: 240, crew: 4, faster: 0.35, grass: 20, gain: [0.01, 0.02, 0.03], pairs: 2 };
/** The orders, in pairs of one size. The second and third pairs open once both of the pair before are built. */
export interface Order { id: OrderId; pair: number; need: number; name: string; }
export type OrderId = 'jetty' | 'canopy' | 'maze' | 'glasshouse' | 'clinic' | 'school';
export const ORDERS: Order[] = [
  { id: 'jetty', pair: 0, need: 3, name: 'a jetty on the pond' }, { id: 'canopy', pair: 0, need: 3, name: 'a roof and tables at the coffee cart' },
  { id: 'maze', pair: 1, need: 10, name: 'the hedge maze' }, { id: 'glasshouse', pair: 1, need: 10, name: 'the glasshouse' },
  { id: 'clinic', pair: 2, need: 20, name: 'the town\'s clinic' }, { id: 'school', pair: 2, need: 20, name: 'the town\'s school' }];

/** price: fixed when the ground opens. at: when the shed was built (absent: not yet). made: robots so far; part: how much of the next
 *  one is done, 0 to 1. line, wait: how many are on the line and on the grass. sent: how many each order has had. on: the order
 *  they go to. */
export interface Shed { price: Decimal; at?: number; made: number; part: number; line: number; wait: number; sent: Partial<Record<OrderId, number>>; on?: OrderId; }

export const orderOf = (id: OrderId) => ORDERS.find(o => o.id === id)!;
export const sentTo = (s: State, id: OrderId) => s.shed?.sent[id] || 0;
export const orderDone = (s: State, id: OrderId) => sentTo(s, id) >= orderOf(id).need;
/** What the player can point at now: what is left of the first pair not yet built (one or two; none before the shed, or when all is built). */
export function onOffer(s: State): Order[] { if (s.shed?.at == null) return [];
  for (let p = 0; p < WORKS.pairs; p++) { const left = ORDERS.filter(o => o.pair === p && !orderDone(s, o.id)); if (left.length) return left; }
  return []; }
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
/** The robots on the grass walk to the order pointed at, as many as it still needs. */
function send(s: State) { const w = s.shed!; if (!w.on) return; const id = w.on, n = Math.min(w.wait, orderOf(id).need - sentTo(s, id));
  if (n > 0) { w.wait -= n; w.sent[id] = sentTo(s, id) + n; }
  if (orderDone(s, id)) { delete w.on; ev(s, 'order', id); } }
/** Point the robots at an order. Another one can be half done: it keeps what it has had. */
export function pointAt(s: State, id: OrderId): boolean { if (s.shed?.on === id || !onOffer(s).some(o => o.id === id)) return false; s.shed!.on = id; send(s); return true; }
/** How much faster the rooms that improve themselves run for what the robots have built (1: nothing yet). */
export const builtGain = (s: State) => { let m = 1; if (s.shed) for (const o of ORDERS) if (orderDone(s, o.id)) m *= 1 + WORKS.gain[o.pair]!; return m; };

/** Two figures, rounded: a price that reads like one. */
const round2 = (d: Decimal) => { const p = big(10).pow(Math.max(0, Math.floor(d.max(1).log10()) - 1)); return d.div(p).round().mul(p); };
/** dt seconds of the line. */
export function stepShed(s: State, dt: number, G: Derived) {
  if (!s.shed) { if (s.rv.shed) s.shed = { price: round2(G.income.max(1).mul(WORKS.worth)), made: 0, part: 0, line: 0, wait: 0, sent: {} }; return; }
  const w = s.shed; if (w.at == null || lineIdle(s)) return;
  w.part += dt * lineRate(s); if (w.part < 1 - 1e-9) return;
  w.part = Math.max(0, w.part - 1); w.made++; ev(s, 'robot', w.made);
  if (w.line < WORKS.crew) w.line++; else { w.wait++; send(s); } }
/** A shed from a save: its price is a big number again. */
export const reviveShed = (s: State) => { if (s.shed) s.shed.price = revive(s.shed.price ?? ZERO); };
