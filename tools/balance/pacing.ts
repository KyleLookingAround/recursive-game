// One profile on one seed, for the pacing check and the same-seed check in test.py --sims.
//   node tools/balance/pacing.ts <profile> [--seed N]
//   node tools/balance/pacing.ts --profiles      (the profile names, in the sim's order)
// Plays the profile exactly as `node src/sim/sim.ts <profile> --seed N` does (the same run(), 12 hours) and prints
// one JSON line: the pacing row of `sim.ts --json` (machine, end, outcome, audits, in minutes), when each act ends, its graduations, every number of
// the sim's table line (built, machine, eras, end, T, audits, honesty, ending, staff, racks), the compute marks, and a digest of the
// whole final state. test.py runs every profile and seed as its own process, all at once, and the same-seed check
// compares seed 1's output with a second run of seed 1: one repeat, and it compares more than the table did.
import * as L from '../../src/sim/logic.ts';
import { run, seedArg, sprintProblems, PROFILES } from '../../src/sim/sim.ts';
import { ACTS } from '../../src/sim/acts.ts';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

export function pacing(name: string, seed: number) {
  const grads: [number, number][] = [], acts: (number | null)[] = ACTS.map(() => null), marks: [number, string][] = [], reveals: [number, string][] = [], s = run(name, 12, { seed, grads, acts, marks, reveals });
  const r = (v: number | null) => v == null ? null : Math.round(v / 60);
  const state = createHash('sha256').update(JSON.stringify(s)).digest('hex');
  return {
    profile: name, seed, machine: r(s.machineAt), end: s.ended ? r(s.endedAt) : null, outcome: L.ending(s), audits: s.audits,
    acts: ACTS.map((a, i) => ({ act: a.id, at: acts[i] })), // when each act ends (src/sim/acts.ts): game seconds, null if it never did
    grads: grads.map(([t, k]) => ({ k, room: L.ROOM_DEFS[k].id, at: t })), // every graduation: room index, id, game seconds
    marks: marks.map(([t, mark]) => ({ mark, at: t })), // each compute mark the counter passes (COMPUTE_MARKS), game seconds
    sprint: sprintProblems(reveals, s.machineAt, s.ended ? s.endedAt : null), // stretches from the Machine to the ending with nothing new
    picks: reveals.filter(([, w]) => w.startsWith('pick ')).map(([t, w]) => ({ k: +w.slice(5), at: t })), // every change to the sets the evals office keeps: the room given a place, game seconds
    refreshes: reveals.filter(([, w]) => w.startsWith('refresh ')).map(([t, w]) => ({ k: +w.slice(8), at: t })), // every fresh held-out set ordered: room index, game seconds
    table: { built: s.builtAt, machineAt: s.machineAt, eras: s.eraAt.slice(1), endedAt: s.ended ? s.endedAt : null, T: L.fmt(L.totT(s)),
      honesty: L.realShare(s), staff: L.staff(s), racks: s.racks },
    state,
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [seed, rest] = seedArg(process.argv.slice(2)), name = rest[0];
  if (name === '--profiles') { console.log(Object.keys(PROFILES).join(' ')); process.exit(0); }
  if (!name || !PROFILES[name]) { console.error('usage: node tools/balance/pacing.ts <' + Object.keys(PROFILES).join('|') + '> [--seed N]'); process.exit(2); }
  console.log(JSON.stringify(pacing(name, seed)));
}
