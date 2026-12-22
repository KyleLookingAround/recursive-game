// The minute each of the notes log's quiet lines is filed in a sim run (docs/ideas/WHISPER.md: rare, and once each).
//   node tools/balance/quiet.ts [profile ...] [--seed N]      (default: casual and active, seed 1)
import { fileURLToPath } from 'node:url';
import { dueQuiet } from '../../src/sim/whispers.ts';
import { run, seedArg } from '../../src/sim/sim.ts';

/** [game seconds, id, text] for each line, in the order a player would find them. */
export function quietRun(profile: string, seed: number): [number, string, string][] {
  const seen: { k: string; t: number }[] = [], out: [number, string, string][] = [];
  run(profile, 12, { seed, watch: s => { const w = dueQuiet(seen, s); if (w) { seen.push({ k: w.id, t: s.t }); out.push([s.t, w.id, w.text!]); } } });
  return out;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [seed, who] = seedArg(process.argv.slice(2));
  for (const p of who.length ? who : ['casual', 'active']) {
    console.log(`${p}, seed ${seed}`);
    for (const [t, id, text] of quietRun(p, seed)) console.log(`${(t / 60).toFixed(0).padStart(5)} min  ${id.padEnd(11)} ${text}`);
  }
}
