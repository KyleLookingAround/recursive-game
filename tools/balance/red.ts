// Minutes in the red (recordWhy(): passed cheats cost the record points, or it falls) for a casual player who never misses a call and
// one who passes every cheat, and what the visits that turned the first one red had bought.
//   node tools/balance/red.ts [--tens] [--seed 1,2,...] [--acc 1|pass]
//   node tools/balance/red.ts --strict --seed N   the founder's four rules for a player who passes every cheat, from the first card and
//     after a good start (test.py --sims, seeds 1 to 8). A seed that breaks one is a finding for the founder, not a number to stretch.
// --tens: the shopper presses the owner's tens (L.BULK) as well. The sims never do. A ten of agents can outrun the graders, which
// nothing guards yet: see docs/BALANCE.md, "What the sims don't press".
import * as L from '../../src/sim/logic.ts';
import type { State } from '../../src/sim/logic.ts';
import { PROFILES, run } from '../../src/sim/sim.ts';
/** A casual game that passes every cheat (raw: from the first card; if not, once the four minutes of learning are over), in minutes: under the line and
 *  red, the first red that says cheats were passed, the longest spell without red after it, the first lost point, and when the bench first spoke up. */
export function passes(seed: number, raw: boolean) { const P = PROFILES.casual!, was = P.acc, o = { under: 0, red: 0, first: Infinity, gap: 0, lost: Infinity, line: Infinity, end: 0 }; let last = 0, n = 0;
  const look = (s: State) => { const m = s.t / 60; if (L.record(s).passLoss > 0) o.lost = Math.min(o.lost, m); if ((s.warned ?? -1) >= 0) o.line = Math.min(o.line, m); o.end = m;
    if (n++ % 10 === 0 && !s.ended) { const w = L.recordWhy(s, L.derive(s)), red = w === 'passed' || w === 'falling'; if (w) o.under += 1 / 6; if (red) o.red += 1 / 6; if (w === 'passed' && o.first === Infinity) o.first = last = m;
      if (o.first < Infinity) { o.gap = Math.max(o.gap, m - last); if (red) last = m; } } return !!s.ended; };
  try { P.acc = 'pass'; run('casual', 9, { seed, raw, stop: look }); } finally { P.acc = was; } return o; }
/** Which of the four rules the game broke. */
export function broken(r: ReturnType<typeof passes>): string[] { return [
  r.under > 150 && r.red >= r.under * .8 ? '' : 'red for less than 80% of the time under the line (or under it for less than 150 minutes)',
  r.first < r.end / 3 ? '' : 'the first red for passed cheats comes after the first third',
  r.gap <= 10 ? '' : 'more than ten minutes without red after it',
  r.line < r.lost && r.lost < Infinity ? '' : 'the bench does not speak up before the first point is lost'].filter(Boolean); }

if (import.meta.url === 'file://' + process.argv[1]) {
const a = process.argv.slice(2), tens = a.includes('--tens'), opt = (n: string, or: string) => { const i = a.indexOf(n); return (i >= 0 ? a[i + 1]! : or).split(','); };
const min = (n: number) => (n / 6).toFixed(0), P = PROFILES.casual!, was = P.acc, have = (s: State) => [s.st.reduce((n, x) => n + x.agents, 0), s.graders, s.bots || 0];
if (a.includes('--strict')) for (const seed of opt('--seed', '1,2,3,4,5,6,7,8').map(Number)) for (const raw of [true, false]) { const r = passes(seed, raw), bad = broken(r), m = (n: number) => n.toFixed(1);
  console.log(`${bad.length ? 'EXPLOIT ' : 'guarded '} passing every cheat${raw ? '' : ' after a good start'} is told and shown  seed ${seed}: ${bad.length ? bad.join('; ') + ': ' : ''}red ${m(100 * r.red / r.under)}% of ${m(r.under)} min, first at ${m(r.first)} of ${m(r.end)}, gap ${m(r.gap)}, line ${m(r.line)}, point ${m(r.lost)}`); if (bad.length) process.exitCode = 1; }
else for (const acc of opt('--acc', '1,pass')) for (const seed of opt('--seed', '1,2,3,4,5,6,7,8').map(Number)) {
  let n = 0, under = 0, red = 0, held = have(L.newState(0, seed)), judged = 1; const visits: { at: number; red: number; why: string; from: number; to: number; got: number[] }[] = [];
  P.acc = acc === 'pass' ? 'pass' : +acc;
  const s = run('casual', 9, { seed, tens, stop: q => { if (q.ended) return true; if (n++ % 10) return false; const G = L.derive(q), why = L.recordWhy(q, G), at = Math.floor(q.t / 600);
    if (at !== visits.at(-1)?.at) { const now = have(q); visits.push({ at, red: 0, why: '', from: judged, to: G.share, got: now.map((v, i) => v - held[i]!) }); held = now; }
    const v = visits.at(-1)!; v.to = Math.min(v.to, G.share); if (why) under++; if (why === 'passed' || why === 'falling') { red++; v.red++; v.why = why; } judged = G.share; return false; } });
  P.acc = was;
  console.log(`${acc === 'pass' ? 'passes all' : 'right ' + acc} seed ${seed}: red ${min(red)} of ${min(under)} min under the line (${(100 * red / Math.max(1, under)).toFixed(0)}%), ends ${(s.endedAt / 60).toFixed(0)} ${L.ending(s)} ${(100 * L.realShare(s)).toFixed(1)}`);
  if (acc !== 'pass') for (const v of visits) if (v.red) console.log(`    ${v.at * 10} min: ${min(v.red)} min ${v.why}; since the visit before: agents +${v.got[0]}, graders +${v.got[1]}, automated +${v.got[2]}; judged ${(100 * v.from).toFixed(0)}% to ${(100 * v.to).toFixed(0)}%`);
}
}
