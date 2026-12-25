// Following the "next:" line alone, without a page: how many taps it takes (the fives are measured with it, docs/ideas/FIRST-JOB.md). The line's own rule is copied from laterStep() in src/ui/panels.ts; `ui next step` is the check
// that plays the real one, and this must land near it to be worth reading (docs/PLAYTESTS.md, "The line names whatever helps").
//   node tools/balance/nextline.ts [--seed 1,2,3] [--from 10]   (--from 1e9: no fives)
import * as L from '../../src/sim/logic.ts';
import type { Derived, State } from '../../src/sim/logic.ts';
import { ROOMUPS, STATION_UPS, brings, first, helps, keyOf, look, offers } from '../../src/sim/offers.ts';
import { benchRound } from '../../src/sim/sim.ts';
import { D, toNum } from '../../src/sim/num.ts';

const LINE = { save: 90 }, FLOOR = { share: 0.15, small: 0.1 }; // LINE: panels.ts. FLOOR: the share of the purse a row had to cost to be named, until 25 Dec 2026
/** Other rules for the line (linetrial.ts), none of them the game's: `floor` is the one before the mend, which named no row under a share of the purse (FLOOR, and offers()'s own for the dots); `learn` drops that floor only for agents and researchers of the room nearest its next automation that has not
 *  learned enough for it yet; `all` for those of every room that hasn't. */
export type Trial = 'floor' | 'learn' | 'all' | '';
/** The rooms short of learning for their next automation, the nearest to it first. */
export const unlearned = (s: State): number[] => L.built(s).filter(x => x.auto < 3 && x.T.lt(L.AUTO[x.auto]!.T)).map(x => [x.k, x.T.div(L.AUTO[x.auto]!.T).toNumber()] as const).sort((a, b) => b[1] - a[1]).map(q => q[0]);
const SITE: Record<string, string> = { data: 'data', energy: 'power', water: 'cooling' };
interface Step { key: string; at: string; u?: string; k?: number; n: number; cost: number; ok: boolean; rank: number; first?: boolean; press: () => boolean }
const siteOf = (k: number) => 's' + k;
const siteCost = (s: State, id: string) => /^s\d+$/.test(id) ? L.buildCost(s, +id.slice(1)) : L.roomCost(s, id);
const put = (s: State, id: string) => /^s\d+$/.test(id) ? L.build(s, +id.slice(1)) : L.buildRoom(s, id);
/** `reads`: the player reads what is named for `pause` seconds and then presses it, if it is still what is named, as on the page; the line is looked over five times a second meanwhile. Otherwise the pause comes after the buy, and nothing named is ever missed.
 *  `watch`: called with the lab about every ten seconds, before the line's buy is pressed. `toLoop`: stop at the first loop. `pause`: seconds between two buys (a player who takes their time). */
export function follow(seed: number, until = 120, watch?: (s: State, G: Derived) => void, toLoop = true, pause = .33, trial: Trial = '', done?: (s: State) => void, tap?: () => void, reads = false): { auto: number; loop: number; taps: number; mid: number; kinds: Record<string, number>; T: number; missed: number } {
  const s = L.newState(0, seed); let taps = 0, mid = 0, held = '', missed = 0; const kinds: Record<string, number> = {};
  const row = (G: Derived, u: string, k?: number): Step => { const b = L.bulk(s, u, k, G), p = { n: b.n, cost: toNum(b.cost) }; return { key: u + '@' + k + p.cost, at: k == null ? u : siteOf(k), u, k, n: p.n, cost: p.cost, ok: s.c.gte(p.cost), rank: 2, first: first(s, u, k), press: () => L.buyMany(s, u, k, p.n) > 0 }; };
  const site = (id: string): Step => { const c = siteCost(s, id); return { key: 'site ' + id + c, at: id, n: 1, cost: c, ok: s.c.gte(c), rank: 1, press: () => put(s, id) }; };
  const short = (G: Derived): Step | null => { const h = L.shortages(s, G).find(e => e.kind !== 'goal'); if (!h) return null; const id = SITE[h.kind];
    if (id && !s.rooms[id] && L.siteOpen(s, id)) return site(id); if (!h.buy || !L.BUY[h.buy]!.ok(s, null as never)) return null; return { ...row(G, h.buy) }; };
  const early = (G: Derived): Step | null => { const x = s.st[0]!, near = (c: L.State['c']) => s.c.add(G.income.mul(60)).gte(c);
    const hire = () => L.BUY.res!.ok(s, x) && near(L.costOf(s, 'res', 0)) ? row(G, 'res', 0) : s.rv.ups['desks@0'] && L.BUY.desks!.ok(s, x) && near(L.costOf(s, 'desks', 0)) ? row(G, 'desks', 0) : null;
    const sh = short(G); if (sh) return sh; if (!s.rv.money) return null; if (!x.res) return row(G, 'res', 0); if (s.rv.graders && !s.graders) return row(G, 'graders');
    if (!s.rooms.servers) return L.siteOpen(s, 'servers') ? site('servers') : hire(); if (!s.racks) return row(G, 'racks');
    return L.autoOpen(s, x) ? { key: 'auto0', at: 's0', n: 1, cost: L.autoCost(x), ok: L.canAuto(s, 0), rank: 0, press: () => L.doAuto(s, 0) } : hire(); };
  const later = (G: Derived): Step | null => { const sh = short(G); if (sh) return sh; const cs: Step[] = [], lk = look(s, G), lacking = trial && trial !== 'floor' ? unlearned(s) : [];
    for (const x of L.built(s)) if (L.autoOpen(s, x)) cs.push({ key: 'auto' + x.k + L.autoCost(x), at: siteOf(x.k), n: 1, cost: L.autoCost(x), ok: L.canAuto(s, x.k), rank: 0, press: () => L.doAuto(s, x.k) });
    for (const id of [...s.st.map((x, k) => x.built ? '' : siteOf(k)), ...Object.keys(L.ROOMS).filter(r => !s.rooms[r])]) if (id && L.siteOpen(s, id)) cs.push(site(id));
    for (const id of [...L.built(s).map(x => siteOf(x.k)), ...Object.keys(L.ROOMS).filter(r => s.rooms[r])]) for (const o of offers(s, id, lk)) if (o.button.startsWith('u_')) { const [u, k] = o.button.slice(2).split('@') as [string, string?], i = k == null ? undefined : +k, let_ = !trial ? brings(s, lk, u, i) : trial !== 'floor' && !o.idle && helps(s, G, u, i) && (i != null && (u === 'agents' || u === 'res') && (trial === 'all' ? lacking.includes(i) : lacking[0] === i)); if (let_ || trial && o.matters) cs.push(let_ ? { ...row(G, u, i), first: true } : row(G, u, i)); }
    const by = (a: Step, b: Step) => a.cost - b.cost, c = toNum(s.c), auto = cs.filter(q => q.ok && q.rank === 0).sort(by)[0]; if (auto) { held = ''; return auto; }
    const kept = cs.find(q => q.key === held); if (kept) return kept;
    const big = cs.filter(q => q.rank < 2), plot = big.filter(q => q.ok).sort(by)[0], reach = c + Math.max(0, toNum(G.income)) * LINE.save, soon = big.filter(q => !q.ok && q.cost <= reach).sort(by)[0];
    const share = (v: number) => cs.filter(q => q.rank === 2 && ((v === FLOOR.share && q.first) || q.cost >= c * v)).sort((a, b) => b.cost - a.cost)[0], far = big.sort(by)[0], pick = plot || soon || share(FLOOR.share) || share(FLOOR.small) || far;
    if (pick) held = pick === far ? '' : pick.key; return pick || null; };
  const reveal = () => { for (const x of L.built(s)) for (const u of STATION_UPS) see(u, x.k); for (const r in ROOMUPS) if (s.rooms[r]) for (const u of ROOMUPS[r]!) see(u); }; // the sheet's rows show themselves as the money nears them (panels.ts)
  const see = (u: string, k?: number) => { const b = L.BUY[u]!; if (b.ok(s, (k == null ? null : s.st[k]) as never) && (s.c.gte(L.costOf(s, u, k).mul(0.5)) || (b.n && b.n(s, (k == null ? null : s.st[k]) as never) > 0))) s.rv.ups[keyOf(u, k)] = true; };
  while (s.t < until * 60 && !(toLoop && s.st.some(x => x.built && x.auto >= 3))) {
    s.events.length = 0; reveal(); const G = L.derive(s); watch?.(s, G); const n = s.firstAuto == null ? early(G) : later(G);
    if (!s.rv.money) { benchRound(s, 0.8); L.advance(s, 4000); continue; }
    if (reads && n?.ok) { let now: Step | null = n; for (let i = 0; i < pause * 5; i++) { L.advance(s, 200); reveal(); const g = L.derive(s); now = s.firstAuto == null ? early(g) : later(g); } if (!now || now.key !== n.key || !now.ok) { missed++; continue; } }
    if (n && n.ok && n.press()) { taps++; tap?.(); if (s.t >= 1800 && s.t < 3600) { mid++; const w = n.u || (n.rank ? 'a plot' : 'an automation'); kinds[w] = (kinds[w] || 0) + 1; } L.advance(s, reads ? 330 : pause * 1000); }
    else L.advance(s, 10000);
  }
  done?.(s); return { auto: (s.firstAuto ?? NaN) / 60, loop: s.t / 60, taps, mid, kinds, T: toNum(D(L.totT(s))), missed };
}
if (import.meta.url === 'file://' + process.argv[1]) {
  const a = process.argv.slice(2), opt = (k: string, d: string) => { const i = a.indexOf(k); return (i >= 0 ? a[i + 1]! : d).split(',').map(Number); };
  L.FIVES.from = opt('--from', String(L.FIVES.from))[0]!;
  for (const seed of opt('--seed', '1,2,3')) { const r = follow(seed);
    console.log(`seed ${seed}: runs itself ${r.auto.toFixed(1)}, improves itself ${r.loop.toFixed(1)} min, ${r.taps} taps (${r.mid} from 30 to 60) ${Object.entries(r.kinds).sort((x, y) => y[1] - x[1]).map(([k, v]) => k + ' ' + v).join(', ')}`); }
}
