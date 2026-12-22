// How much of the lab the map's buy dots light (src/ui/dots.ts): the share of built rooms whose sheet sells something, in a
// sim run, at a minute and on average over the ten minutes up to it. The last columns count only buys worth a look, for a
// quieter dot: priced at `small` of the money or more (automation, graduations and the Machine always count).
//   node tools/balance/dots.ts [profile ...] [--seed N]      (default: casual and active, seed 1)
import { FACILITIES, siteId, siteK } from '../../src/data/rooms.ts';
import * as L from '../../src/sim/logic.ts';
import type { State } from '../../src/sim/logic.ts';
import { offers } from '../../src/sim/offers.ts';
import { run, seedArg } from '../../src/sim/sim.ts';

const AT = [12, 45, 90, 160, 200, 250], SMALL = [0.01, 0.05], EVERY = 10; // seconds between looks
const ups = new Proxy({}, { get: () => true }) as Record<string, boolean>; // a row the money covers is always revealed (updReveals)
/** The shares of the built rooms with an offer: any, then those worth at least each of SMALL of the money. */
export function shares(s0: State): number[] {
  const s = { ...s0, rv: { ...s0.rv, ups } }, G = L.derive(s), ids = [...L.built(s).map(x => siteId(x.k)), ...FACILITIES.map(f => f.id).filter(id => s.rooms[id])], n = [0, ...SMALL.map(() => 0)];
  for (const id of ids) { const list = [...offers(s, id, G)]; if (!list.length) continue; n[0]!++;
    const best = list.some(b => !b.startsWith('u_')) ? null : list.map(b => L.costOf(s, b.slice(2).split('@')[0]!, siteK(id) < 0 ? undefined : siteK(id))).reduce((a, b) => a.gt(b) ? a : b);
    SMALL.forEach((f, i) => { if (!best || best.gte(s.c.mul(f))) n[i + 1]!++; }); }
  return n.map(v => v / ids.length);
}
const [seed, who] = seedArg(process.argv.slice(2)), pct = (v: number) => (Math.round(v * 100) + '%').padStart(5);
for (const p of who.length ? who : ['casual', 'active']) {
  const seen: number[][] = [], rows: string[] = []; let most = 0, all = 0;
  const end = run(p, 12, { seed, watch: s => { if (Math.round(s.t) % EVERY) return; const v = shares(s); seen.push(v); all++; if (v[0]! >= 0.75) most++;
    const m = Math.round(s.t) / 60; if (!AT.includes(m)) return; const ten = seen.slice(-600 / EVERY), mean = (i: number) => ten.reduce((a, x) => a + x[i]!, 0) / ten.length;
    rows.push(`${String(m).padStart(4)}  ${pct(v[0]!)}  ${pct(mean(0))}   ${SMALL.map((_, i) => pct(mean(i + 1))).join('  ')}`); } });
  console.log(`${p}, seed ${seed}\n min    now  10min   ${SMALL.map(f => ('≥' + f * 100 + '%').padStart(5)).join('  ')}\n${rows.join('\n')}\n three rooms in four or more dotted for ${pct(most / all).trim()} of the run (${Math.round(end.t / 60)} min)`);
}
