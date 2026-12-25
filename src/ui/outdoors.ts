// Staff outdoors: who sits on the benches, by the pond or at the coffee cart, and why (looks only: no rule or number
// reads it). People go out when the game leaves them nothing to do, or when they are worn out, and come back in when
// there is work or rain. So a relaxed lab has people on its lawn and a busy one has an empty one (docs/ART.md).
import type { Derived } from '../sim/logic.ts';
import { PLACES } from './gardens.ts';
import { TS, siteK, visibleRooms } from './layout.ts';
import { hash } from './paint.ts';
import { AWAITED, act, clockHour, deskId, faults, go, goHome, people } from './people.ts';
import type { Person } from './people.ts';
import { CR, s } from './state.ts';
import { held } from './supply.ts';
import { wayOut } from './walks.ts';
import type { P } from './walks.ts';
import { DECKED, sitsThere } from './once.ts';
import { PEOPLE, whoIs } from '../river/who.ts';

/** The most people outdoors at once. */
export const MAX_OUT = 24;
/** Why someone is outdoors. */
type Why = 'waiting' | 'tired' | 'lunch';
interface Outing { p: Person; why: Why; seat: string; spare: () => boolean }
let out: Outing[] = [], clock = 0, wet = false;
const lunched = new Set<Person>(); // who has had today's lunch
/** Whether p has nothing to do right now, from the rules' rates: graders when every run is judged and some to spare,
    researchers of a room a shortage stands still, engineers with every rack running, curators with a full archive. */
function spare(p: Person, G: Derived): boolean {
  if (p.role === 'grader') return G.J > G.genTotal * 1.15 && hash(p.spot * 7 + 3) < 1 - G.genTotal / G.J;
  if (p.role === 'res') { const m = held[siteK(p.room)]; return !!m && m.on && m.v > .3 && hash(p.spot * 5 + 11) < m.v; }
  if (p.role === 'eng') return !faults.length && G.engEff >= 1 && G.coolEff >= 1 && G.powerEff >= 1 && p.spot % 2 === 1;
  if (p.role === 'cur') return s.data > G.dCap * .97 && p.spot % 2 === 1;
  return false;
}
/** Lunch by the lab's clock, however busy: each goes out once between twelve and half past one, most of them early, so the lawn fills at noon. */
function hungry(p: Person): boolean { const h = clockHour(); if (h < 12 || h >= 13.5) { lunched.clear(); return false; } return h >= 12 + hash(deskId(p.role, p.room, p.spot) + 77) ** 2 * 1.25 && !lunched.has(p); }
function reason(p: Person, G: Derived): Why | null { return p.energy <= .2 && (!s.rooms.break || CR() < .5) ? 'tired' : spare(p, G) ? 'waiting' : hungry(p) ? 'lunch' : null; }
/** The free seats now: a place opens with the lab, and the ones nearest the first house fill first. */
function freeSeats(): { id: string; x: number; y: number; road?: (from: string | null) => P[] }[] {
  const ids = new Set(visibleRooms().map(v => v.id)), L: { id: string; x: number; y: number; road?: (from: string | null) => P[] }[] = [];
  for (const p of PLACES) if (p.open(id => ids.has(id)) && !(PEOPLE && p.id === 'isle') /* Ines's bench */) p.seats.forEach(([dx, dy], i) => { const id = p.id + i; if (!out.some(o => o.seat === id)) L.push({ id, x: p.x + dx, y: p.y + dy, ...(p.road && { road: (from: string | null) => p.road!(from, i) }) }); });
  return L;
}
/** Send people out and call them back. Once a frame, after dispatch(). */
export function stepOutdoors(dt: number, G: Derived) {
  wet = !!s.rv.water && (G.rain || 0) > .05;
  out = out.filter(o => people.includes(o.p) && o.p.outside && !o.p.leaving);
  for (const o of out) if (wet || (o.why === 'waiting' && !o.spare())) { o.p.after = o.p.then = null; o.p.icon = null; o.p.pose = undefined; o.p.cur = null; o.p.outside = false; goHome(o.p); } // rain, or there is work again: in from the seat, or from the path to it
  if ((clock += dt) < .7) return; clock = 0; if (wet || out.length >= MAX_OUT) return;
  const seats = freeSeats(); if (!seats.length) return;
  const start = Math.floor(CR() * people.length);
  for (let i = 0; i < people.length; i++) { const p = people[(start + i) % people.length];
    if (whoIs(p) || p.role === 'you' || p.role === 'auditor' || p.role === 'courier' || p.state !== 'work' || p.leaving || p.carry || p.led || p.outside || AWAITED.has(p.room) || (p.job && p.job !== 'runs')) continue;
    const why = reason(p, G); if (!why) continue;
    const seat = seats[Math.min(seats.length - 1, Math.floor(CR() * Math.min(5, seats.length)))]; if (why === 'lunch') lunched.add(p);
    out.push({ p, why, seat: seat.id, spare: () => spare(p, G0!) }); sit(p, seat.x, seat.y, why, seat.road?.(p.cur), DECKED && seat.id === 'jetty0'); break; }
}
let G0: Derived | null = null;
/** The rates the outings are judged by: the latest. */
export function outdoorRates(G: Derived) { G0 = G; }
function sit(p: Person, x: number, y: number, why: Why, road?: P[], legs = false) {
  const path = road || wayOut(p.cur, x, y); p.outside = true; go(p, p.room, x, y, null, () => { p.cur = null; if (legs) { const [n, west] = sitsThere(); p.pose = (west ? '<' : '') + n; } /* at the jetty's end, legs over the water */ act(p, why === 'lunch' ? 150 + CR() * 150 : why === 'waiting' ? 45 + CR() * 40 : 18 + CR() * 14, why === 'lunch' ? 'coffee' : null, () => { p.energy = 1; p.pose = undefined; p.outside = false; goHome(p); }); });
  p.path = path; p.dest = null;
}
/** For checks: who is outdoors, why and where (world px), and whether it is too wet to be. */
export function outdoorState() { return { wet, out: out.map(o => ({ role: o.p.role, why: o.why, seat: o.seat, x: o.p.x * TS, y: o.p.y * TS, sitting: o.p.state === 'act' })) }; }
