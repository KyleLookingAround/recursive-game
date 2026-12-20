// Balance search: play the profiles on seeds 1-3 under many settings and print what each changes.
//   node tools/balance/search.ts [--sweep single|combos|all] [--seeds 1,2,3] [--json out.json] [--jobs 4]
// Each variant is a set of knobs (tools/balance/variant.ts). Columns are averages over the seeds.
import { fork } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { load, KNOBS, type Knobs } from './variant.ts';
import { play, type Strategy } from './play.ts';

export const PROFILES: Record<string, Strategy> = {
  idle: { shop: { every: 1200 }, bench: { policy: 'acc', acc: 0.8, window: 0 } },
  casual: { shop: { every: 600 }, bench: { policy: 'acc', acc: 0.7, window: 60 } },
  active: { shop: { every: 30 }, bench: { policy: 'acc', acc: 0.8, window: 1e9 } },
  cheater: { shop: { every: 300 }, bench: { policy: 'acc', acc: 0.8, window: 0 }, crunch: {} },
  // a first-timer: buys the cheapest thing in sight (backlog 3), checking in like casual / like idle
  novice: { shop: { every: 600, policy: 'cheapest' }, bench: { policy: 'acc', acc: 0.7, window: 60 } },
  idleNovice: { shop: { every: 1200, policy: 'cheapest' }, bench: { policy: 'acc', acc: 0.8, window: 0 } },
};

export interface Row { name: string; knobs: Knobs; m: Record<string, { machine: number; end: number; outcomes: string; shortPre: number; share3h: number; low: number; lag: number }>; }

export async function measure(name: string, knobs: Knobs, seeds: number[]): Promise<Row> {
  const { L, S } = await load(knobs), m: Row['m'] = {};
  for (const p in PROFILES) {
    const rs = seeds.map(seed => play(L, S, { seed, hours: 12, strategy: PROFILES[p] }));
    const avg = (f: (r: typeof rs[0]) => number) => rs.reduce((a, r) => a + f(r), 0) / rs.length;
    m[p] = { machine: avg(r => (r.machine ?? 720 * 60) / 60), end: avg(r => (r.end ?? 720 * 60) / 60), outcomes: rs.map(r => r.outcome[0]).join(''),
      shortPre: avg(r => r.shortPre.data + r.shortPre.power + r.shortPre.water), share3h: avg(r => r.share3hMin ?? 1), low: avg(r => r.shareLow),
      lag: avg(r => { const l = r.roomLag.slice(3, 6).filter((v): v is number => v != null); return l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0; }) };
  }
  return { name, knobs, m };
}

// ---- the sweeps ----
export function variants(which: string): [string, Knobs][] {
  const v: [string, Knobs][] = [['today', {}]];
  const single: Record<string, number[]> = {
    csBase: [10, 12, 18], buildBase: [30, 50], botJ: [0.9, 1.2], botCostG: [1.12, 1.14], graderJ: [1.2], tierJ: [2.0],
    botGpu: [1, 1.2], publicTB: [6], curatorTB: [6], licTB: [32], gridMW: [20, 40], genMW: [45], mainsL: [36], chillerL: [30],
    anchorK: [0.15, 0.4], dBuffer: [90, 1800], catchup: [0.15, 0.3],
  };
  if (which === 'single' || which === 'all') for (const k in single) for (const x of single[k]) v.push([k + '=' + x, { [k]: x }]);
  const combos: Record<string, Knobs> = {
    'A shortages: 10-min data buffer': { dBuffer: 600 },
    'B neglect: rooms cost ×12': { csBase: 12 },
    'C neglect: catch-up 0.3': { catchup: 0.3 },
    'D grading: bots ×1.15/GPU gen': { botGpu: 1.15 },
    'E grading: bot cost ×1.13': { botCostG: 1.13 },
    'A+B+D': { dBuffer: 600, csBase: 12, botGpu: 1.15 },
    'A+C+D': { dBuffer: 600, catchup: 0.3, botGpu: 1.15 },
    'A+C+E': { dBuffer: 600, catchup: 0.3, botCostG: 1.13 },
  };
  if (which === 'combos' || which === 'all') for (const k in combos) v.push([k, combos[k]]);
  // round 2: the candidates for the next stage
  const shortlist: Record<string, Knobs> = {
    'gridMW=30': { gridMW: 30 }, 'autoBase=12': { autoBase: 12 }, 'autoBase=10': { autoBase: 10 },
    'S1 light: grid 30, buffer 10 min, bots ×1.15/gen': { gridMW: 30, dBuffer: 600, botGpu: 1.15 },
    'S2 = S1 + automation ×12/room': { gridMW: 30, dBuffer: 600, botGpu: 1.15, autoBase: 12 },
    'S3 = S1 + automation ×10/room': { gridMW: 30, dBuffer: 600, botGpu: 1.15, autoBase: 10 },
    'S4 = S1 + rooms ×12': { gridMW: 30, dBuffer: 600, botGpu: 1.15, csBase: 12 },
    'S5 = S1 + tiers ×2.0 (not bots)': { gridMW: 30, dBuffer: 600, tierJ: 2.0 },
  };
  if (which === 'shortlist' || which === 'all') for (const k in shortlist) v.push([k, shortlist[k]]);
  return v;
}

const f0 = (x: number) => x.toFixed(0), f2 = (x: number) => (x * 100).toFixed(0) + '%';
export function table(rows: Row[]) {
  const head = '| Variant | Machine i/c/a/ch | Ending i/c/a/ch | Outcomes i c a ch | Novice Machine | Idle shortage min (pro/novice) | Late share min c/i | Min <10% (novice) | Room 4-6 lag (c) |';
  const out = [head, '|' + '---|'.repeat(9)];
  for (const r of rows) { const m = r.m;
    out.push(`| ${r.name} | ${f0(m.idle.machine)}/${f0(m.casual.machine)}/${f0(m.active.machine)}/${f0(m.cheater.machine)} | ${f0(m.idle.end)}/${f0(m.casual.end)}/${f0(m.active.end)}/${f0(m.cheater.end)} | ${m.idle.outcomes} ${m.casual.outcomes} ${m.active.outcomes} ${m.cheater.outcomes} | ${f0(m.novice.machine)} | ${f0(m.idle.shortPre)}/${f0(m.idleNovice.shortPre)} | ${f2(m.casual.share3h)}/${f2(m.idle.share3h)} | ${f0(m.novice.low)} | ${f0(m.casual.lag)} |`); }
  return out.join('\n');
}

const self = fileURLToPath(import.meta.url);
if (process.argv[1] === self) {
  const a = process.argv.slice(2), opt = (k: string, d: string) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
  if (a[0] === '--worker') {
    process.on('message', async (msg: { name: string; knobs: Knobs; seeds: number[] } | null) => { if (!msg) process.exit(0); process.send!(await measure(msg.name, msg.knobs, msg.seeds)); });
  } else {
    const seeds = opt('--seeds', '1,2,3').split(',').map(Number), list = variants(opt('--sweep', 'all')), jobs = +opt('--jobs', '4'), rows: Row[] = new Array(list.length);
    let next = 0, done = 0;
    await new Promise<void>(res => { for (let j = 0; j < Math.min(jobs, list.length); j++) { const w = fork(self, ['--worker']); let mine = -1;
      const give = () => { if (next >= list.length) { w.send(null); return; } mine = next++; w.send({ name: list[mine][0], knobs: list[mine][1], seeds }); };
      w.on('message', (r: Row) => { rows[mine] = r; process.stderr.write(`${++done}/${list.length} ${r.name}\n`); if (done === list.length) res(); give(); }); give(); } });
    console.log('Knobs: ' + Object.entries(KNOBS).map(([k, p]) => `${k} (${p.def}): ${p.help}`).join('; ') + '\n');
    console.log(table(rows));
    const out = opt('--json', ''); if (out) writeFileSync(out, JSON.stringify(rows, null, 1));
  }
}
