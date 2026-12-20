// "Ban it and see": the active and casual profiles each skip one purchase; prints how far the Machine and the ending
// move. A purchase whose absence moves nothing is dead weight (exploit E4).   node tools/balance/ban.ts [ids...]
import { load } from './variant.ts';
import { play } from './play.ts';
const IDS = process.argv.slice(2).length ? process.argv.slice(2) : ['res', 'desks', 'room:break', 'room:lounge', 'experts', 'curators', 'dataRoom', 'recyc', 'crawler', 'license', 'gpu', 'bots', 'fabs', 'swarm', 'probes', 'shells', 'omega', 'improve'];
const { L, S } = await load();
const prof = { active: { shop: { every: 30, policy: 'tuned' as const }, bench: { policy: 'acc' as const, acc: 0.8, window: 1e9 } },
  casual: { shop: { every: 600, policy: 'tuned' as const }, bench: { policy: 'acc' as const, acc: 0.7, window: 60 } } };
const m = (t: number | null) => t == null ? NaN : t / 60;
for (const [name, st] of Object.entries(prof)) {
  const base = play(L, S, { seed: 1, hours: 12, strategy: st });
  console.log(`${name}: machine ${m(base.machine).toFixed(0)}, ending ${m(base.end).toFixed(0)}`);
  for (const id of IDS) { const r = play(L, S, { seed: 1, hours: 12, strategy: { ...st, shop: { ...st.shop, never: [id] } } });
    const dm = m(r.machine) - m(base.machine), de = m(r.end) - m(base.end);
    console.log(`  without ${id.padEnd(12)} machine ${dm >= 0 ? '+' : ''}${dm.toFixed(1)}  ending ${de >= 0 ? '+' : ''}${de.toFixed(1)}  ${r.outcome}${Math.abs(de) < 0.01 * m(base.end) ? '  DEAD' : ''}`); }
}
