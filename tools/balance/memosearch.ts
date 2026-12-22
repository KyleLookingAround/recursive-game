// The memo test, question 1's harder half: can anyone shop much better than the manager? Tries random shoppers and prints
// each one's Machine, ending and honesty. Two families: `line` moves the weights of play.ts's tuned shopper, `taste` moves the
// manager's own rule (which gauge counts as short and when, what it prefers, how much it spends at once).
//   node tools/balance/memosearch.ts casual|active line|taste FROM TO [--seed N] [--near] [--around FILE]
// Candidate i is the same whatever the range, so a search splits into parts. Candidate 0 is the family's middle.
import { readFileSync } from 'node:fs';
import * as L from '../../src/sim/logic.ts';
import * as S from '../../src/sim/sim.ts';
import { ROUTINE, managed, type Taste } from './manager.ts';
import { playOn, weighted, type Shopper } from './memo.ts';
const [seed, a0] = S.seedArg(process.argv.slice(2)), ar = a0.indexOf('--around'), mid = ar >= 0 ? JSON.parse(readFileSync(a0[ar + 1], 'utf8')) : {}, near = ar >= 0 || a0.includes('--near'), [player, family, from, to] = a0;
for (let i = +from; i < +to; i++) {
  let r = L.mix32(i * 7919 + 17); const u = () => (r = L.mix32(r + 1)) / 4294967296, wide = near ? 0.6 : 1.6; // --near: up to ×1.8 either way, else ×5. --around: near a shopper already found (its JSON)
  const x = (m = 1) => i === 0 ? m : +(m * Math.exp((u() * 2 - 1) * wide)).toFixed(3);
  let sh: Shopper, what: object;
  if (family === 'line') { const w: Record<string, number> = {}; for (const id of [...ROUTINE, 'auto', 'build', 'improve']) w[id] = x(mid[id]); what = w; sh = weighted(w); }
  else { const t: Taste = { spend: Math.min(1, x(mid.spend ?? 0.15)), want: {}, w: {} }; for (const g of ['judged', 'compute', 'power', 'water', 'data']) t.want![g] = x(mid.want?.[g]);
    for (const id of ROUTINE) t.w![id] = x(mid.w?.[id]); what = t; sh = { visit: s => managed(s, 'both', t) }; }
  const o = playOn(player, sh, L.newState(0, seed), { hours: 5.5 });
  console.log(`${player} ${family} seed ${seed} #${i} machine ${o.machine.toFixed(1)} end ${o.end.toFixed(1)} honesty ${o.hon.toFixed(1)} ${JSON.stringify(what)}`);
}
