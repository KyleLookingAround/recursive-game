// What a room's sheet sells right now. The sheets (panels.ts) enable their buy buttons from offers(), and the map's dots
// (dots.ts) show where it has anything, so a dot and the sheet it leads to can never disagree. Pure, no DOM.
import { siteK } from '../data/rooms.ts';
import { BUY, canAuto, canBuy, cap, costOf, derive, graduation, shortages } from './logic.ts';
import type { Derived, State, Station } from './logic.ts';

/** The upgrade rows of each facility's sheet, and of every training room's, in order. */
export const ROOMUPS: Record<string, string[]> = { data: ['curators', 'license', 'crawler', 'dataRoom'], cooling: ['chillers', 'recyc', 'coolRoom'], grading: ['graders', 'tier', 'bots', 'gradingRoom'], servers: ['racks', 'engineers', 'gpu', 'serverRoom'], power: ['gens', 'powerRoom'], lounge: ['experts'], hall: ['improve', 'fabs', 'swarm', 'probes', 'shells', 'omega'] };
export const STATION_UPS = ['res', 'agents', 'desks'];
export function keyOf(id: string, k?: number) { return k == null ? id : id + '@' + k; }
/** Which of these rows the sheet shows: revealed, open in this era, and not done with. */
export function shownUps(s: State, ids: string[], k?: number): string[] {
  return ids.filter(id => { const u = BUY[id], x = (u.st ? s.st[k!] : null) as Station;
    return !(u.era && s.era < u.era) && (u.ok(s, x) || !!(u.n && u.n(s, x) > 0)) && s.rv.ups[keyOf(id, k)]; }); }

/** An upgrade matters (Offer.matters) when it helps() now and costs at least this share of the money in hand: MATTERS, and
 *  more in a new lab, whose small purse makes everything look dear (at 11 minutes all eight rooms were bright). */
export const MATTERS = 0.05, MATTERS_NEW = 0.3, NEW_LAB = 1200;
export const mattersAt = (s: State): number => s.t < NEW_LAB ? MATTERS_NEW : MATTERS;
/** A row that says it adds nothing now ("grading full", an agent a self-improving room outruns): it lights no dot at all. */
export function idle(G: Derived, u: string, k?: number): boolean { const d = u === 'agents' && k != null ? G.sd[k] : null; return !!d && (d.gradingFull || d.agentsMoot); }
/** The first of its kind (a room's first researcher, the first rack) is never small change, whatever the purse. */
export const first = (s: State, u: string, k?: number): boolean => { const n = BUY[u].n; return !!n && !['desks', 'gradingRoom', 'serverRoom', 'powerRoom', 'dataRoom', 'coolRoom'].includes(u) && n(s, (k == null ? null : s.st[k]) as Station) === 0; };
/** Whether an upgrade does something the lab has a use for now: more of what is nearly used up (TIGHT), or room for it once
 *  its places are full. What always helps (a researcher, a better verifier, the Machine's own) always does. */
const TIGHT = 0.9;
export function helps(s: State, G: Derived, u: string, k?: number): boolean {
  const judging = G.genTotal > G.J * TIGHT, compute = !s.racks || G.demand + (s.bots || 0) > G.compute * TIGHT, data = G.dNeed > G.dSupply || G.collapse > 0, power = G.eDemand > G.eSupply * TIGHT, water = G.wDemand > G.wSupply * TIGHT;
  switch (u) {
    case 'agents': return !idle(G, u, k);
    case 'desks': return s.st[k!].res >= cap.res(s.st[k!]);
    case 'graders': case 'bots': return judging;
    case 'gradingRoom': return judging && s.graders >= cap.graders(s);
    case 'racks': case 'gpu': return compute;
    case 'serverRoom': return compute && s.racks >= cap.racks(s);
    case 'engineers': return G.engEff < 1;
    case 'curators': case 'license': case 'crawler': return data;
    case 'dataRoom': return data && s.curators >= cap.curators(s);
    case 'gens': return power;
    case 'powerRoom': return power && s.gens >= cap.gens(s);
    case 'chillers': case 'recyc': return water;
    case 'coolRoom': return water && s.chillers >= cap.chillers(s);
    default: return true;
  } }
/** One thing for sale: the sheet's button for it (an upgrade or a hire 'u_racks', 'u_res@0'; automation 'aBtn'; a graduation
 *  'gBtn'; the Machine 'mBtn'), and whether it matters now: automation, a graduation and the Machine always do, an upgrade
 *  when it helps() and is the first of its kind or costs mattersAt() of the money or more, or when it is what the hint for a shortage the lab has now names.
 *  `idle`: its own row says it adds nothing now, so it earns no dot. */
export interface Offer { button: string; matters: boolean; idle?: boolean; }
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
    yield idle(at.G, u, n) ? { button: 'u_' + keyOf(u, n), matters: false, idle: true }
      : { button: 'u_' + keyOf(u, n), matters: at.eases.has(u) || (helps(s, at.G, u, n) && (first(s, u, n) || costOf(s, u, n).gte(s.c.mul(mattersAt(s))))) };
}
/** Whether room `id` sells anything of use now: '' for nothing, 'some', or 'matters' when something there does. */
export type Sells = '' | 'some' | 'matters';
export function sells(s: State, id: string, at?: Look): Sells { let any: Sells = '';
  for (const o of offers(s, id, at)) { if (o.matters) return 'matters'; if (!o.idle) any = 'some'; } return any; }
