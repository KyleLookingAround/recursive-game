// What a room's sheet sells right now. The sheets (panels.ts) enable their buy buttons from offers(), and the map's dots
// (dots.ts) show where it has anything, so a dot and the sheet it leads to can never disagree. Pure, no DOM.
import { siteK } from '../data/rooms.ts';
import { BUY, canAuto, canBuy, costOf, derive, graduation, shortages } from './logic.ts';
import type { Derived, State, Station } from './logic.ts';

/** The upgrade rows of each facility's sheet, and of every training room's, in order. */
export const ROOMUPS: Record<string, string[]> = { data: ['curators', 'license', 'crawler', 'dataRoom'], cooling: ['chillers', 'recyc', 'coolRoom'], grading: ['graders', 'tier', 'bots', 'gradingRoom'], servers: ['racks', 'engineers', 'gpu', 'serverRoom'], power: ['gens', 'powerRoom'], lounge: ['experts'], hall: ['improve', 'fabs', 'swarm', 'probes', 'shells', 'omega'] };
export const STATION_UPS = ['res', 'agents', 'desks'];
export function keyOf(id: string, k?: number) { return k == null ? id : id + '@' + k; }
/** Which of these rows the sheet shows: revealed, open in this era, and not done with. */
export function shownUps(s: State, ids: string[], k?: number): string[] {
  return ids.filter(id => { const u = BUY[id], x = (u.st ? s.st[k!] : null) as Station;
    return !(u.era && s.era < u.era) && (u.ok(s, x) || !!(u.n && u.n(s, x) > 0)) && s.rv.ups[keyOf(id, k)]; }); }

/** An upgrade matters (Offer.matters) when it costs at least this share of the money in hand. */
export const MATTERS = 0.05;
/** One thing for sale: the sheet's button for it (an upgrade or a hire 'u_racks', 'u_res@0'; automation 'aBtn'; a graduation
 *  'gBtn'; the Machine 'mBtn'), and whether it matters now: automation, a graduation and the Machine always do, an upgrade
 *  when it costs MATTERS of the money or more, or when it is what the hint for a shortage the lab has now names. */
export interface Offer { button: string; matters: boolean; }
/** What offers() needs to know about the whole lab: read once, then asked about room after room. */
export interface Look { G: Derived; grads: ReturnType<typeof graduation>; eases: Set<string>; }
export const look = (s: State, G: Derived = derive(s)): Look =>
  ({ G, grads: graduation(s, G), eases: new Set(shortages(s, G).flatMap(h => h.buy ? [h.buy] : [])) });

/** What a press would buy in room `id`'s sheet now. Free choices (which sets the evals office keeps) and plots for sale are
 *  not offers. */
export function* offers(s: State, id: string, at: Look = look(s)): Generator<Offer> {
  const k = siteK(id), st = k >= 0;
  if (st ? !s.st[k]?.built : !s.rooms[id]) return;
  if (id === 'hall' && at.G.machineReady) yield { button: 'mBtn', matters: true };
  if (st && canAuto(s, k)) yield { button: 'aBtn', matters: true };
  if (st && s.st[k].auto >= 3 && at.grads[k].can) yield { button: 'gBtn', matters: true };
  const n = st ? k : undefined;
  for (const u of shownUps(s, st ? STATION_UPS : ROOMUPS[id] || [], n)) if (canBuy(s, u, n))
    yield { button: 'u_' + keyOf(u, n), matters: at.eases.has(u) || costOf(s, u, n).gte(s.c.mul(MATTERS)) };
}
/** Whether room `id` sells anything now: '' for nothing, 'some', or 'matters' when something there does. */
export type Sells = '' | 'some' | 'matters';
export function sells(s: State, id: string, at?: Look): Sells { let any: Sells = '';
  for (const o of offers(s, id, at)) { if (o.matters) return 'matters'; any = 'some'; } return any; }
