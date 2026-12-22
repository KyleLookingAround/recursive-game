// What a room's sheet sells right now. The sheets (panels.ts) enable their buy buttons from offers(), and the map's dots
// (dots.ts) show where it has anything, so a dot and the sheet it leads to can never disagree. Pure, no DOM.
import { siteK } from '../data/rooms.ts';
import { BUY, canAuto, canBuy, derive, graduation } from './logic.ts';
import type { Derived, State, Station } from './logic.ts';

/** The upgrade rows of each facility's sheet, and of every training room's, in order. */
export const ROOMUPS: Record<string, string[]> = { data: ['curators', 'license', 'crawler', 'dataRoom'], cooling: ['chillers', 'recyc', 'coolRoom'], grading: ['graders', 'tier', 'bots', 'gradingRoom'], servers: ['racks', 'engineers', 'gpu', 'serverRoom'], power: ['gens', 'powerRoom'], lounge: ['experts'], hall: ['improve', 'fabs', 'swarm', 'probes', 'shells', 'omega'] };
export const STATION_UPS = ['res', 'agents', 'desks'];
export function keyOf(id: string, k?: number) { return k == null ? id : id + '@' + k; }
/** Which of these rows the sheet shows: revealed, open in this era, and not done with. */
export function shownUps(s: State, ids: string[], k?: number): string[] {
  return ids.filter(id => { const u = BUY[id], x = (u.st ? s.st[k!] : null) as Station;
    return !(u.era && s.era < u.era) && (u.ok(s, x) || !!(u.n && u.n(s, x) > 0)) && s.rv.ups[keyOf(id, k)]; }); }

/** The ids of the buttons in room `id`'s sheet that a press would buy with now: upgrades and hires ('u_racks', 'u_res@0'),
 *  automation ('aBtn'), a graduation ('gBtn') and the Machine ('mBtn'). Free choices (which sets the evals office keeps) and
 *  plots for sale are not offers. It goes through them one at a time, so asking only whether there is one stops at the first. */
export function* offers(s: State, id: string, G: Derived = derive(s)): Generator<string> {
  const k = siteK(id);
  if (k < 0) {
    if (!s.rooms[id]) return;
    if (id === 'hall' && G.machineReady) yield 'mBtn';
    for (const u of shownUps(s, ROOMUPS[id] || [])) if (canBuy(s, u)) yield 'u_' + u;
    return;
  }
  if (!s.st[k]?.built) return;
  if (canAuto(s, k)) yield 'aBtn';
  for (const u of shownUps(s, STATION_UPS, k)) if (canBuy(s, u, k)) yield 'u_' + keyOf(u, k);
  if (s.st[k].auto >= 3 && graduation(s, G)[k].can) yield 'gBtn';
}
/** Whether room `id`'s sheet has anything to buy now. */
export const anyOffer = (s: State, id: string, G?: Derived): boolean => !offers(s, id, G).next().done;
