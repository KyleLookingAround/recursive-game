// A simple lab manager: does the routine buying by one plain rule, "fix the shortest gauge first" (the memo test,
// docs/ideas/MEMO-TEST.md; founder review of 22 Dec, 06:00, part c). The player keeps the plots, the automation, the
// Machine and its era buildings, the graduations and the kept sets, and buys those by the sim shopper's own order.
//
// The rule. Each gauge is supply over need, the need counting one more agent or rack. Of the gauges under 1 take the
// lowest and buy the cheapest thing that raises it; if that costs more than `spend` of the money, try the next
// gauge. With no gauge short, buy the cheapest useful thing on the list. Never hire on wages the income can't carry (the sim
// shopper's own check). Once the Machine only waits for its price, stop and save, as every profile does.
import * as L from '../../src/sim/logic.ts';
import { D, Decimal } from '../../src/sim/num.ts';
type State = L.State;
const WAGE_OF: Record<string, string> = { res: 'res', graders: 'grader', engineers: 'eng', experts: 'expert', curators: 'curator' };
const FIX: Record<string, string[]> = {
  judged: ['graders', 'gradingRoom', 'tier', 'bots'], compute: ['racks', 'engineers', 'serverRoom', 'gpu'], power: ['gens', 'powerRoom'],
  water: ['chillers', 'coolRoom', 'recyc'], data: ['curators', 'license', 'dataRoom'] };
export const ROUTINE = ['res', 'agents', 'desks', ...Object.values(FIX).flat(), 'experts'];
const x0 = null as unknown as L.Station;

/** The gauges the manager reads, supply over need (1 or more: nothing short). */
export function gauges(s: State, G: L.Derived): Record<string, number> {
  const over = (a: number, b: number) => b > 0 ? a / b : 9, racks = s.racks + 1;
  return { judged: over(G.J, G.genTotal), compute: !s.rooms.servers ? 9 : over(G.agentCompute, G.demand + 1),
    power: s.rooms.servers ? over(G.eSupply, G.eDemand + L.RES.rackMW) : 9, water: s.rooms.servers ? over(G.wSupply, G.wDemand + L.RES.rackL) : 9,
    data: Math.min(over(G.dSupply, G.dNeed), s.machine || !G.synthRuns ? 9 : G.anchor || 0) };
}
/** A shopper's taste, for the search for a better one (memosearch.ts): the level at which a gauge counts as short (1 for the
 *  manager), a weight on each buy's price when it picks the cheapest (1), the share of the
 *  money it spends on one thing, and what nobody buys for now (`build`, `improve`, a room's or a buy's id). */
export interface Taste { spend?: number; want?: Record<string, number>; w?: Record<string, number>; never?: string[] }
/** The manager's next buy, or null. An expansion is only worth buying when its room is full. */
function next(s: State, G: L.Derived, { spend = 0.1, want = {}, w = {}, never = [] }: Taste): (() => boolean) | null {
  const budget = s.c.mul(spend), wageOk = (w: number) => G.income.gt(w * 1.5) || G.gross.gt(50 * (G.wages + w));
  const full: Record<string, () => boolean> = { gradingRoom: () => s.graders >= L.cap.graders(s), serverRoom: () => s.racks >= L.cap.racks(s) || s.engineers >= L.cap.engineers(s), powerRoom: () => s.gens >= L.cap.gens(s),
    coolRoom: () => s.chillers >= L.cap.chillers(s), dataRoom: () => s.curators >= L.cap.curators(s), engineers: () => G.engCap < s.racks + 1, racks: () => G.engCap >= s.racks + 1 };
  const can = (id: string, k?: number) => { const u = L.BUY[id], x = k == null ? x0 : s.st[k]; return !never.includes(id) && u.ok(s, x) && (!u.room || u.room(s, x)) && (!full[id] || full[id]()) && (!WAGE_OF[id] || wageOk(L.WAGE[WAGE_OF[id]])); };
  const cheapest = (list: [string, number?][]) => { let b: [string, number?] | null = null, bv: Decimal | null = null;
    for (const [id, k] of list) if (can(id, k)) { const v = L.costOf(s, id, k).mul(w[id] ?? 1); if (!bv || v.lt(bv)) { bv = v; b = [id, k]; } }
    return b && L.costOf(s, b[0], b[1]).lte(budget) ? b : null; };
  const buy = (b: [string, number?]) => () => L.buy(s, b[0], b[1]);
  for (const [g] of Object.entries(gauges(s, G)).map(([g, v]) => [g, v / (want[g] ?? 1)] as const).filter(([, v]) => v < 1).sort((a, b) => a[1] - b[1])) { const b = cheapest(FIX[g].map(id => [id])); if (b) return buy(b); }
  const rest: [string, number?][] = [['graders'], ['tier'], ['curators'], ['experts']]; // what still helps with its gauge full
  s.st.forEach((x, k) => { if (!x.built) return; const d = G.sd[k]!; rest.push(['res', k]); if (x.res >= L.cap.res(x)) rest.push(['desks', k]);
    if (!d.gradingFull && !d.agentsMoot) rest.push(['agents', k]); });
  const b = cheapest(rest); return b && buy(b);
}
/** The player's own buys, by the sim shopper's weights: the best one it can pay for now. */
function own(s: State, G: L.Derived, never: string[] = []): (() => boolean) | null {
  const list: [Decimal, Decimal, () => boolean][] = [], add = (c: Decimal, w: number, fn: () => boolean) => list.push([c.mul(w), c, fn]);
  for (const id in L.ROOMS) if (L.roomAvail(s, id) && !never.includes('room:' + id)) add(D(L.roomCost(s, id)), id === 'hall' || id === 'lounge' ? 0.3 : 0.5, () => L.buildRoom(s, id));
  for (const k of L.openPlots(s)) if (k > 0 && !never.includes('build')) add(D(L.buildCost(s, k)), 0.6, () => L.build(s, k));
  for (const x of s.st) if (x.built && L.autoOpen(s, x)) add(D(L.autoCost(x)), 0.4, () => L.doAuto(s, x.k));
  for (const id of ['improve', 'fabs', 'swarm', 'probes', 'shells', 'omega']) if (!never.includes(id) && L.BUY[id].ok(s, x0) && (!L.BUY[id].era || s.era >= L.BUY[id].era!)) add(L.costOf(s, id), id === 'improve' ? (L.machineCost(s).powerOk ? 0.6 : 4) : 0.5, () => L.buy(s, id));
  return list.filter(([, c]) => c.lte(s.c)).sort((a, b) => a[0].cmp(b[0]))[0]?.[2] ?? null;
}
const saving = (s: State) => !s.machine && !!s.rooms.hall && L.machineRooms(s);
/** One visit. who: 'both' (the player and the manager together), or 'manager' (the manager alone, between visits). */
export function managed(s: State, who: 'both' | 'manager' = 'both', taste: Taste = {}) {
  for (let n = 0; n < 400; n++) {
    const G = L.derive(s);
    if (who === 'both' && G.machineReady) { L.buildMachine(s); continue; }
    if (saving(s)) { const x = s.st.filter(x => L.autoOpen(s, x) && L.autoCost(x) < L.MACHINE_COST * L.SMALL_STEP).sort((a, b) => L.autoCost(a) - L.autoCost(b))[0];
      if (who === 'both' && x && L.doAuto(s, x.k)) continue; return; }
    const go = (who === 'both' ? own(s, G, taste.never) : null) || next(s, G, taste);
    if (!go || !go()) return;
  }
}
