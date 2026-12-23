// Minutes in the red (recordWhy(): passed cheats cost the record points, or it falls) for a casual player who never misses a call and
// one who passes every cheat, and what the visits that turned the first one red had bought.
//   node tools/balance/red.ts [--tens] [--seed 1,2,...] [--acc 1|pass]
// --tens: the shopper presses the owner's tens (L.BULK) as well. The sims never do. A ten of agents can outrun the graders, which
// nothing guards yet: see docs/BALANCE.md, "What the sims don't press".
import * as L from '../../src/sim/logic.ts';
import type { State } from '../../src/sim/logic.ts';
import { PROFILES, run } from '../../src/sim/sim.ts';
const a = process.argv.slice(2), tens = a.includes('--tens'), opt = (n: string, or: string) => { const i = a.indexOf(n); return (i >= 0 ? a[i + 1]! : or).split(','); };
const min = (n: number) => (n / 6).toFixed(0), P = PROFILES.casual!, was = P.acc, have = (s: State) => [s.st.reduce((n, x) => n + x.agents, 0), s.graders, s.bots || 0];
for (const acc of opt('--acc', '1,pass')) for (const seed of opt('--seed', '1,2,3,4,5,6,7,8').map(Number)) {
  let n = 0, under = 0, red = 0, held = have(L.newState(0, seed)), judged = 1; const visits: { at: number; red: number; why: string; from: number; to: number; got: number[] }[] = [];
  P.acc = acc === 'pass' ? 'pass' : +acc;
  const s = run('casual', 9, { seed, tens, stop: q => { if (q.ended) return true; if (n++ % 10) return false; const G = L.derive(q), why = L.recordWhy(q, G), at = Math.floor(q.t / 600);
    if (at !== visits.at(-1)?.at) { const now = have(q); visits.push({ at, red: 0, why: '', from: judged, to: G.share, got: now.map((v, i) => v - held[i]!) }); held = now; }
    const v = visits.at(-1)!; v.to = Math.min(v.to, G.share); if (why) under++; if (why === 'passed' || why === 'falling') { red++; v.red++; v.why = why; } judged = G.share; return false; } });
  P.acc = was;
  console.log(`${acc === 'pass' ? 'passes all' : 'right ' + acc} seed ${seed}: red ${min(red)} of ${min(under)} min under the line (${(100 * red / Math.max(1, under)).toFixed(0)}%), ends ${(s.endedAt / 60).toFixed(0)} ${L.ending(s)} ${(100 * L.realShare(s)).toFixed(1)}`);
  if (acc !== 'pass') for (const v of visits) if (v.red) console.log(`    ${v.at * 10} min: ${min(v.red)} min ${v.why}; since the visit before: agents +${v.got[0]}, graders +${v.got[1]}, automated +${v.got[2]}; judged ${(100 * v.from).toFixed(0)}% to ${(100 * v.to).toFixed(0)}%`);
}
