// "Ban it and see": the active and casual profiles each skip one purchase; prints how far the Machine and the ending
// move. A purchase whose absence moves nothing is dead weight (exploit E4).   node tools/balance/ban.ts [ids...]
//
// The guard (--strict; test.py --sims, on GUARDED): going without each listed purchase must put the ending more than 1% later
// (founder brief 4 of 21 Dec, every buy earns its place). One casual game can't say so: casual shops once in ten minutes, so
// one ending moves by a whole visit or not at all, whatever the purchase is worth. So the guard takes means (BARS), each over 1%:
//   casual, a visit every 8, 9, 10, 11 and 12 minutes, seeds 1 to 3;  casual as the sims play it, every 10, seeds 1 to 8;  active, seed 1.
// Each game with its own rhythm and seed is a leg, a process of its own in test.py, which hands the answers to --judge.
//   node tools/balance/ban.ts --strict [--worth W] [ids...]   every leg in this process, then the verdict
//   node tools/balance/ban.ts --legs | --leg casual-600-1 [ids...] | --judge < the legs' lines
// --worth W: the break room does W of what it does (0 nothing, 1 as it is), to see what the guard can see.
import { readFileSync } from 'node:fs';
import { load } from './variant.ts';
import { play } from './play.ts';

export const GUARDED = ['desks', 'room:break', 'shed'], LEAST = 0.01;
/** One game as it is, and again without each purchase: when it ended, in minutes (null: it never did). */
export interface Leg { leg: string; end: number | null; without: Record<string, number | null>; }
const PROFILES = {
  active: (every: number) => ({ shop: { every, policy: 'tuned' as const }, bench: { policy: 'acc' as const, acc: 0.8, window: 1e9 } }),
  casual: (every: number) => ({ shop: { every, policy: 'tuned' as const }, bench: { policy: 'acc' as const, acc: 0.7, window: 60 } }),
};
const cross = (p: string, everys: number[], seeds: number[]) => everys.flatMap(e => seeds.map(s => `${p}-${e}-${s}`));
export const BARS: Record<string, string[]> = {
  'casual, a visit every 8 to 12 min': cross('casual', [480, 540, 600, 660, 720], [1, 2, 3]),
  'casual, every 10 min': cross('casual', [600], [1, 2, 3, 4, 5, 6, 7, 8]),
  active: cross('active', [30], [1]),
};
export const LEGS = [...new Set(Object.values(BARS).flat())];

/** The verdict: each purchase's mean delay over each bar's legs, as a share of their mean ending. A missing leg or ending fails. */
export function judge(legs: Leg[]): { ok: boolean; lines: string[] } {
  const by = new Map(legs.map(l => [l.leg, l])), ids = Object.keys(legs[0]?.without ?? {}), lines: string[] = [], dead: string[] = [];
  for (const id of ids) for (const [bar, names] of Object.entries(BARS)) {
    let end = 0, late = 0; const each: number[] = [];
    for (const n of names) { const l = by.get(n), a = l?.end ?? NaN, b = l?.without[id] ?? NaN; end += a; late += b - a; each.push((b - a) / a); }
    const share = late / end, good = share > LEAST; if (!good) dead.push(`${id}: ${bar}`);
    lines.push(`without ${id.padEnd(10)} ${bar.padEnd(34)} ending ${(100 * share).toFixed(2)}% later (${(100 * Math.min(...each)).toFixed(1)} to ${(100 * Math.max(...each)).toFixed(1)}, ${names.length} games)${good ? '' : '  FAIL'}`);
  }
  const ok = ids.length > 0 && !dead.length;
  lines.push(ok ? `dead purchases: ok (${ids.join(', ')} each bring the ending more than 1% sooner)` : `dead purchases: FAIL (${dead.join('; ') || 'nothing measured'})`);
  return { ok, lines };
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const args = process.argv.slice(2), has = (f: string) => { const i = args.indexOf(f); if (i >= 0) args.splice(i, 1); return i >= 0; };
  const val = (f: string) => { const i = args.indexOf(f); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
  const strict = has('--strict'), legs = has('--legs'), judging = has('--judge'), one = val('--leg'), worth = +(val('--worth') ?? 1);
  const verdict = (ls: Leg[]) => { const v = judge(ls); console.log(v.lines.join('\n')); process.exitCode = v.ok ? 0 : 1; };
  const m = (t: number | null) => t == null ? null : t / 60;
  if (legs) console.log(LEGS.join('\n'));
  else if (judging) verdict(readFileSync('/dev/stdin', 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l) as Leg));
  else {
    const { L, S } = await load({ morale: 1 + 0.25 * worth, breakRest: 1 + 1.5 * worth, mentoring: 0.05 * worth });
    const game = (leg: string, never: string[]) => { const [p, every, seed] = leg.split('-') as [keyof typeof PROFILES, string, string], st = PROFILES[p](+every);
      return play(L, S, { seed: +seed, hours: 12, strategy: { ...st, shop: { ...st.shop, never } } }); };
    const run = (leg: string, ids: string[]): Leg => ({ leg, end: m(game(leg, []).end), without: Object.fromEntries(ids.map(id => [id, m(game(leg, [id]).end)])) });
    const ids = args.length ? args : GUARDED;
    if (one) console.log(JSON.stringify(run(one, ids)));
    else if (strict) verdict(LEGS.map(l => run(l, ids)));
    else { // a look at one game of each profile, every purchase
      const all = args.length ? args : ['res', 'desks', 'room:break', 'shed', 'room:lounge', 'curators', 'dataRoom', 'recyc', 'crawler', 'license', 'gpu', 'bots', 'fabs', 'swarm', 'probes', 'shells', 'omega', 'improve'];
      const n = (t: number | null) => m(t) ?? NaN, signed = (v: number) => (v >= 0 ? '+' : '') + v.toFixed(1);
      for (const leg of ['active-30-1', 'casual-600-1']) { const base = game(leg, []);
        console.log(`${leg}: machine ${n(base.machine).toFixed(0)}, ending ${n(base.end).toFixed(0)}`);
        for (const id of all) { const r = game(leg, [id]), de = n(r.end) - n(base.end);
          console.log(`  without ${id.padEnd(12)} machine ${signed(n(r.machine) - n(base.machine))}  ending ${signed(de)}  ${r.outcome}${Math.abs(de) >= LEAST * n(base.end) ? '' : '  DEAD'}`); } }
    }
  }
}
