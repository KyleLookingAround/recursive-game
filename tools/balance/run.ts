// Scenario runner: play scripted strategies on the real rules, from a fresh state or a save.
//   node tools/balance/run.ts tools/balance/scenarios/*.json [--strict] [--json]
//   node tools/balance/run.ts --seed N <files>   (only that seed of each file; test.py runs each seed of each guard at once)
//   node tools/balance/run.ts --parity        (checks this runner reproduces src/sim/sim.ts exactly)
// A scenario file holds { name, about, seed(s), hours, start, strategy, knobs, guard, compare }.
// `guard` is what should hold once the exploit is fixed. A failing guard prints EXPLOIT; --strict exits 1.
// `compare` names a baseline strategy: the guard can then refer to the baseline's results as `base`.
import { readFileSync } from 'node:fs';
import { load } from './variant.ts';
import type { State } from '../../src/sim/logic.ts';
import { play, chain, type Scenario, type Result } from './play.ts';

export interface ScenarioFile extends Scenario { about?: string; seeds?: number[]; guard?: string; compare?: Scenario['strategy']; chain?: { resets: number } }

export async function runFile(path: string, only?: number) {
  const f = JSON.parse(readFileSync(path, 'utf8')) as ScenarioFile;
  const { L, S } = await load(f.knobs || {});
  const rows: { seed: number; r: Result; base?: Result; pass: boolean | null; note?: string }[] = [];
  for (const seed of (f.seeds || [f.seed ?? 1]).filter(x => only == null || x === only)) {
    const start = () => { if (f.start?.minutes) { const until = f.start.minutes * 60, s = S.run('casual', 12, { seed, stop: (q: State) => q.t >= until }); s.rng = seed >>> 0; s.events = []; return s; } // the casual game of this seed, that far in: another lab for each seed, and never an old one
      if (!f.start?.save) return undefined; const o = JSON.parse(readFileSync(f.start.save, 'utf8')); const s = L.upgrade(Object.assign(L.newState(o.s.gen), o.s)); s.rng = seed >>> 0; s.events = []; return s; };
    const r = play(L, S, { ...f, seed }, start());
    const base = f.compare ? play(L, S, { ...f, seed, strategy: f.compare }, start()) : undefined;
    // chain: universes back to back, resetting at the Machine (cm) or at the ending (ce)
    const cm = f.chain ? chain(L, S, { ...f, seed }, f.chain.resets, 'machine') : undefined, ce = f.chain ? chain(L, S, { ...f, seed }, f.chain.resets, 'end') : undefined;
    const note = cm && ce ? `reset at the Machine: ${cm.mins.map(Math.round).join('/')} = ${Math.round(cm.total)} min; at the ending: ${ce.mins.map(Math.round).join('/')} = ${Math.round(ce.total)} min` : undefined;
    let pass: boolean | null = null;
    if (f.guard) pass = !!new Function('r', 'base', 'min', 'cm', 'ce', 'return (' + f.guard + ')')(r, base, (t: number | null) => t == null ? Infinity : t / 60, cm, ce);
    rows.push({ seed, r, base, pass, note });
  }
  return { f, rows };
}

const m = (t: number | null | undefined) => t == null ? '-' : String(Math.round(t / 60));
export function line(r: Result) {
  const sp = Object.entries(r.spend).filter(([, e]) => e.dead).map(([id, e]) => id + ' ' + e.dead + '/' + e.n).join(', ');
  return `machine ${m(r.machine)}m, end ${m(r.end)}m, ${r.outcome} (honesty ${(r.honesty * 100).toFixed(0)}%, audits ${r.audits})`
    + `, short data ${(r.shortage.data * 100).toFixed(0)}% power ${(r.shortage.power * 100).toFixed(0)}% water ${(r.shortage.water * 100).toFixed(0)}%`
    + (r.noPower ? `, short of power with none for sale ${(r.noPower * 100).toFixed(0)}%` : '') + (r.powerCost ? `, the shortage of power costs ${(r.powerCost * 100).toFixed(3)}%` : '')
    + (r.share3hMin != null ? `, share≥3h min ${(r.share3hMin * 100).toFixed(0)}%` : '') + `, <10% for ${r.shareLow.toFixed(0)}m`
    + (r.realMinutes != null ? `, real ${r.realMinutes.toFixed(0)} min` : '') + (sp ? `, dead buys: ${sp}` : '');
}

async function parity() {
  const { L, S } = await load();
  const prof: Record<string, Scenario['strategy']> = {
    idle: { shop: { every: 1200 } }, casual: { shop: { every: 600 }, bench: { policy: 'acc', acc: 0.7, window: 60 } },
    active: { shop: { every: 30 }, bench: { policy: 'acc', acc: 0.8, window: Infinity } }, cheater: { shop: { every: 300 }, bench: { policy: 'acc', acc: 'pass', window: 60 } } };
  let bad = 0;
  for (const seed of [1, 2, 3]) for (const name in prof) for (const policy of ['sim', 'tuned'] as const) {
    const st = { ...prof[name], shop: { ...prof[name].shop!, policy } };
    // the sim's idle profile still grades for the first 4 minutes
    if (!st.bench) st.bench = { policy: 'acc', acc: 0.8, window: 0 };
    const a = S.run(name, 12, { seed }), b = play(L, S, { seed, hours: 12, strategy: st }).final;
    const same = a.machineAt === b.machineAt && a.endedAt === b.endedAt && a.audits === b.audits && L.totT(a).eq(L.totT(b)) && a.rng === b.rng;
    if (!same) bad++;
    console.log((same ? 'same ' : 'DIFF ') + name.padEnd(8) + ' seed ' + seed + ' ' + policy.padEnd(5) + ' machine ' + m(a.machineAt) + '/' + m(b.machineAt) + ' end ' + m(a.endedAt) + '/' + m(b.endedAt));
  }
  if (bad) { console.log(bad + ' differ'); process.exit(1); } else console.log('runner matches sim.ts on seeds 1-3');
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const args = process.argv.slice(2);
  if (args.includes('--parity')) await parity();
  else {
    const si = args.indexOf('--seed'), only = si >= 0 ? +args[si + 1] : undefined;
    const files = args.filter((a, i) => !a.startsWith('--') && (si < 0 || i !== si + 1)), json = args.includes('--json'); let bad = 0; const out: object[] = [];
    for (const p of files) {
      const { f, rows } = await runFile(p, only);
      if (only != null && !rows.length) { console.error(p + ' has no seed ' + only); process.exit(2); }
      for (const { seed, r, base, pass, note } of rows) {
        if (pass === false) bad++;
        if (json) { out.push({ file: p, seed, pass, machine: r.machine, end: r.end, outcome: r.outcome, honesty: r.honesty, audits: r.audits, base: base && { machine: base.machine, end: base.end, outcome: base.outcome } }); continue; }
        console.log(`${pass === false ? 'EXPLOIT' : pass ? 'guarded' : 'info   '}  ${f.name || p}  seed ${seed}\n    run:  ${line(r)}` + (base ? `\n    base: ${line(base)}` : '') + (note ? `\n    ${note}` : ''));
      }
    }
    if (json) console.log(JSON.stringify(out, null, 1));
    if (bad && args.includes('--strict')) process.exit(1);
  }
}
