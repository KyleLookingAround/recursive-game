// How much of the lab the map's buy dots light (src/ui/dots.ts): the share of built rooms with a bright dot (something there
// matters: Offer.matters, src/sim/offers.ts), a faint one, and none, in a sim run: at a minute, and on average over the ten
// minutes up to it. The last columns are the bright share if MATTERS were another share of the money.
//   node tools/balance/dots.ts [profile ...] [--seed N]      (default: casual and active, seed 1)
import { FACILITIES, siteId, siteK } from '../../src/data/rooms.ts';
import * as L from '../../src/sim/logic.ts';
import type { State } from '../../src/sim/logic.ts';
import { look, offers } from '../../src/sim/offers.ts';
import { run, seedArg } from '../../src/sim/sim.ts';

const AT = [12, 45, 90, 120, 160, 200, 225, 250, 280], TRY = [0.02, 0.05, 0.1], EVERY = 10; // seconds between looks
const ups = new Proxy({}, { get: () => true }) as Record<string, boolean>; // a row the money covers is always revealed (updReveals)
/** The shares of the built rooms with a bright dot, with a faint one, and bright by each of TRY. */
export function shares(s0: State): number[] {
  const at = look(s0), s = { ...s0, rv: { ...s0.rv, ups } }, ids = [...L.built(s).map(x => siteId(x.k)), ...FACILITIES.map(f => f.id).filter(id => s.rooms[id])], n = [0, 0, ...TRY.map(() => 0)];
  for (const id of ids) { const list = [...offers(s, id, at)]; if (!list.length) continue;
    if (list.some(o => o.matters)) n[0]!++; else n[1]!++;
    TRY.forEach((f, i) => { if (list.some(({ button: b }) => { const u = b.slice(2).split('@')[0]!; return !b.startsWith('u_') || at.eases.has(u) || L.costOf(s, u, siteK(id) < 0 ? undefined : siteK(id)).gte(s.c.mul(f)); })) n[i + 2]!++; }); }
  return n.map(v => v / ids.length);
}
const [seed, who] = seedArg(process.argv.slice(2)), pct = (v: number) => (Math.round(v * 100) + '%').padStart(5);
for (const p of who.length ? who : ['casual', 'active']) {
  const seen: number[][] = [], rows: string[] = [], late: number[][] = [];
  const end = run(p, 12, { seed, watch: s => { if (Math.round(s.t) % EVERY) return; const v = shares(s); seen.push(v); const m = Math.round(s.t) / 60; if (m > 90) late.push(v);
    if (!AT.includes(m)) return; const ten = seen.slice(-600 / EVERY), mean = (i: number) => ten.reduce((a, x) => a + x[i]!, 0) / ten.length;
    rows.push(`${String(m).padStart(4)}  ${pct(v[0]!)} ${pct(v[1]!)}   ${pct(mean(0))} ${pct(mean(1))}   ${TRY.map((_, i) => pct(mean(i + 2))).join(' ')}`); } });
  const over = (i: number) => pct(late.reduce((a, x) => a + x[i]!, 0) / late.length);
  console.log(`${p}, seed ${seed}\n       now           10 min        bright at\n min  bright faint  bright faint   ${TRY.map(f => ('≥' + f * 100 + '%').padStart(5)).join(' ')}\n${rows.join('\n')}\n >90                ${over(0)} ${over(1)}   ${TRY.map((_, i) => over(i + 2)).join(' ')}   (90 min to the end, ${Math.round(end.t / 60)} min)`);
}
