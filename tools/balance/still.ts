// The stretches with nothing to decide (the audit, docs/ideas/AUDIT.md). Plays a sim profile and, every 10 s of game
// time, looks at the big buys on offer: plots, rooms, automation, verifiers, GPUs, the Machine and what it builds,
// graduations. "contest": two of them within 4x of each other in price, each a minute to twenty minutes of income, that can't
// both be paid for now, so which comes first matters. "saving": one is worth waiting for (a minute of income or more away). "gated": none is on offer
// that money can buy; the lab waits for progress or a timer.
//   node tools/balance/still.ts casual|active [--seed N]      a line for every ten minutes
import * as L from '../../src/sim/logic.ts';
import { run, seedArg } from '../../src/sim/sim.ts';
const BIG = ['tier', 'gpu', 'improve', 'fabs', 'swarm', 'probes', 'shells', 'omega'], none = null as unknown as L.Station;
/** The price of every big buy open now, in seconds of today's income. */
export function open(s: L.State, G = L.derive(s)): { id: string; sec: number; have: number }[] {
  const out: { id: string; cost: ReturnType<typeof L.costOf> }[] = [], add = (id: string, c: unknown) => out.push({ id, cost: s.c.mul(0).add(c as number) });
  for (const id in L.ROOMS) if (L.roomAvail(s, id)) add(id, L.roomCost(s, id));
  for (const k of L.openPlots(s)) add('build', L.buildCost(s, k));
  for (const x of s.st) if (L.autoOpen(s, x)) add('auto', L.autoCost(x));
  for (const id of BIG) { const u = L.BUY[id]!; if (u.ok(s, none) && (!u.era || s.era >= u.era)) add(id, L.costOf(s, id)); }
  if (!s.machine && s.rooms.hall && L.machineRooms(s)) add('machine', L.MACHINE_COST);
  for (const g of L.graduation(s, G)) if (g.ready) add('graduate', g.cost);
  const inc = G.income.max(0.1); return out.map(o => ({ id: o.id, sec: o.cost.div(inc).toNumber(), have: s.c.div(o.cost).toNumber() }));
}
if (import.meta.url === 'file://' + process.argv[1]) {
  const [seed, a] = seedArg(process.argv.slice(2)), rows: { n: number; contest: number; saving: number; gated: number; buys: Record<string, number>; ids: Record<string, number> }[] = [];
  let i = 0, prev = '', gap = 0, last = 0; const gaps: [number, number][] = [];
  const key = (s: L.State) => [Object.keys(s.rooms).length, ...s.st.map(x => +x.built + x.auto), s.tier, s.gpu, s.machine, s.fabs, s.swarm, s.probes, s.shells, s.omega, s.grad.filter(g => g).length + (s.gradQ || []).length];
  let was: number[] | null = null;
  const visits: string[] = [], visit = (s: L.State) => { const can = open(s).filter(x => x.have >= 1), sum = can.reduce((m, x) => m + 1 / x.have, 0); visits.push(`${(s.t / 60).toFixed(0)}: ${can.length}${sum > 1 ? '!' : ''}`); };
  const NAMES = (n: number, st: number) => n === 0 ? 'room' : n <= st ? 'train' : ['tier', 'gpu', 'machine', 'era', 'era', 'era', 'era', 'era', 'grad'][n - st - 1]!;
  const s = run(a[0] || 'active', 12, { seed, watch: s => {
    const b = Math.floor(s.t / 600), r = rows[b] ||= { n: 0, contest: 0, saving: 0, gated: 0, buys: {}, ids: {} }, now = key(s);
    if (was) { let any = false; now.forEach((v, j) => { if (v > was![j]!) { any = true; const id = NAMES(j, s.st.length); r.buys[id] = (r.buys[id] || 0) + v - was![j]!; } });
      if (any) { if (s.t - last > 240) gaps.push([last / 60, s.t / 60]); last = s.t; } }
    was = now; if (i++ % 10) return;
    if (s.t % 600 > 589.5 && s.t % 600 < 599.5) visit(s);
    const o = open(s), short = o.filter(x => x.have < 1 && x.sec > 60); r.n++;
    if (o.length === 0) r.gated++; if (short.length) r.saving++;
    const dear = o.filter(x => x.sec > 60 && x.sec < 1200).sort((p, q) => p.sec - q.sec);
    if (dear.some((x, j) => j > 0 && x.sec < 4 * dear[j - 1]!.sec && 1 / x.have + 1 / dear[j - 1]!.have > 1)) r.contest++;
  } });
  console.log(`${a[0] || 'active'} seed ${seed}, ending ${(s.endedAt / 60).toFixed(0)} min\n min  contest saving gated  big buys`);
  rows.forEach((r, b) => console.log(`${String(b * 10).padStart(4)}  ${(100 * r.contest / r.n).toFixed(0).padStart(6)}% ${(100 * r.saving / r.n).toFixed(0).padStart(5)}% ${(100 * r.gated / r.n).toFixed(0).padStart(4)}%  ${Object.entries(r.buys).map(([k, v]) => k + ' ' + v).join(', ')}`));
  console.log('big buys payable at each ten-minute visit (! = not all of them together): ' + visits.join(', '));
  console.log('over 4 min with no big buy: ' + gaps.map(([x, y]) => `${x.toFixed(0)}-${y.toFixed(0)}`).join(', '));
}
