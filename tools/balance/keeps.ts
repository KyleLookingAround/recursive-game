// The evals office's kept sets are a choice (founder reviews of 21 Dec, 22:50, and 22 Dec, 01:30, brief T): a casual
// player who picks which sets stay fresh ends honest with at least KEEPS.grads rooms graduated, changing them KEEPS.picks
// times a run; the same player who never touches the first few ends KEEPS.points lower and graduates KEEPS.still or fewer.
//   node tools/balance/keeps.ts --seed N      prints one guarded/EXPLOIT line, as run.ts does; exits 1 on EXPLOIT
import * as L from '../../src/sim/logic.ts';
import { run, seedArg } from '../../src/sim/sim.ts';

export const KEEPS = { points: 0.02, grads: 10, still: 6, picks: [8, 20] };
const [seed] = seedArg(process.argv.slice(2));
const play = (never?: string[]) => { const grads: [number, number][] = [], s = run('casual', 12, { seed, grads, never });
  return { hon: L.realShare(s), end: L.ending(s), grads: grads.length, picks: s.picks || 0, sets: s.refreshes }; };
const a = play(), b = play(['picks']), pct = (x: number) => (x * 100).toFixed(1) + '%';
const ok = a.end === 'honest' && a.grads >= KEEPS.grads && a.picks >= KEEPS.picks[0]! && a.picks <= KEEPS.picks[1]! && a.hon - b.hon >= KEEPS.points && b.grads <= KEEPS.still;
console.log(`${ok ? 'guarded' : 'EXPLOIT'}  Evals: which sets the office keeps is a choice (casual)  seed ${seed}
    picks:  ${a.end} ${pct(a.hon)}, ${a.grads} rooms graduated, ${a.picks} changes, ${a.sets} sets written
    never:  ${b.end} ${pct(b.hon)}, ${b.grads} rooms graduated, ${b.sets} sets written`);
process.exit(ok ? 0 : 1);
