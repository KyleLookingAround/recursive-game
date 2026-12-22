// The memo test's verdict on each choice, from choices.ts's JSON lines.   node tools/balance/choicetable.ts RESULTS...
// A choice is real when one side ends at least 2 minutes sooner, or gets a room more out, and the other ends at least half a
// point more honest, the same way round on 2 of the 3 seeds (founder review of 22 Dec, 06:00), and the honesty gap is more than
// chance: twice the standard error over the repeats. Differences are the second side less the first, a mean over three streams of chance.
import { readFileSync } from 'node:fs';
interface Row { id: string; built: string; stage: string; player: string; kind: string; seed: number; at: number; j: number; side: number; name: string; end: number | null; hon: number; grads: number; ending: string }
export const REAL = { min: 2, grads: 1, hon: 0.5, seeds: 2 };
const rows: Row[] = process.argv.slice(2).flatMap(f => readFileSync(f, 'utf8').split('\n').filter(l => l.startsWith('{"i"')).map(l => JSON.parse(l)));
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length, sg = (x: number, d = 1) => (x >= 0 ? '+' : '') + x.toFixed(d);
const groups = new Map<string, Row[]>();
for (const r of rows) { const k = [r.id, r.stage, r.player, r.kind].join('|'); groups.set(k, [...(groups.get(k) || []), r]); }
const real = new Set<string>(), near = new Set<string>();
for (const [k, g] of groups) {
  const seeds = [...new Set(g.map(r => r.seed))].sort(), pairs: { seed: number; t: number; g: number; h: number }[] = [];
  for (const seed of seeds) for (const a of g.filter(r => r.seed === seed && r.side === 0)) { const b = g.find(r => r.seed === seed && r.side === 1 && r.j === a.j); if (b) pairs.push({ seed, t: (b.end ?? 720) - (a.end ?? 720), g: b.grads - a.grads, h: b.hon - a.hon }); }
  const by = seeds.map(q => { const p = pairs.filter(x => x.seed === q); return { t: mean(p.map(x => x.t)), g: mean(p.map(x => x.g)), h: mean(p.map(x => x.h)) }; });
  const way = by.map(d => { const quick = (s: number) => -d.t * s >= REAL.min || d.g * s >= REAL.grads; return d.h <= -REAL.hon && quick(1) ? 1 : d.h >= REAL.hon && quick(-1) ? -1 : 0; });
  const h = pairs.map(p => p.h), m = mean(h), se = Math.sqrt(mean(h.map(x => (x - m) ** 2)) / Math.max(1, h.length - 1)), sure = Math.abs(m) > 2 * se;
  const yes = [1, -1].some(w => way.filter(x => x === w).length >= REAL.seeds), id = g[0]!.id;
  if (yes && sure) real.add(id); else if (yes) near.add(id);
  const s0 = g.filter(r => r.side === 0), s1 = g.filter(r => r.side === 1);
  console.log(`${yes ? sure ? 'REAL ' : 'noise' : '-    '} ${k.padEnd(42)} ${g[0]!.built.padEnd(5)} at ${mean(g.map(r => r.at)).toFixed(0)} | ${s0[0]!.name}: ${mean(s0.map(r => r.end ?? 720)).toFixed(1)} min ${mean(s0.map(r => r.hon)).toFixed(1)}% ${mean(s0.map(r => r.grads)).toFixed(1)} | ${s1[0]?.name}: ${mean(s1.map(r => r.end ?? 720)).toFixed(1)} ${mean(s1.map(r => r.hon)).toFixed(1)}% ${mean(s1.map(r => r.grads)).toFixed(1)} | min ${by.map(d => sg(d.t)).join(' ')} | rooms ${by.map(d => sg(d.g, 0)).join(' ')} | pts ${by.map(d => sg(d.h)).join(' ')} (all ${sg(m, 2)} ±${(2 * se).toFixed(2)})`);
}
console.log(`real: ${[...real].join(', ') || 'none'}; by the seeds but within chance: ${[...near].filter(x => !real.has(x)).join(', ') || 'none'}`);
