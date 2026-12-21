// Rewrite the pacing table and the acts table in docs/BALANCE.md from the sim (seeds 1 to 3). Only for a commit that
// moves pacing on purpose: say how far it moved in the commit message and add a line to the History section.
//   node tools/balance/table.ts          (prints the new rows, writes the file)
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as L from '../../src/sim/logic.ts';
import { run, PROFILES } from '../../src/sim/sim.ts';
import { ACTS } from '../../src/sim/acts.ts';

const doc = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'docs', 'BALANCE.md');
/** Replaces what lies between `<!-- name: start -->` and `<!-- name: end -->` in text with rows. */
const put = (text: string, name: string, rows: string[]) => {
  const [head, rest] = text.split(`<!-- ${name}: start -->`), tail = rest.split(`<!-- ${name}: end -->`)[1];
  return head + `<!-- ${name}: start -->\n` + rows.join('\n') + `\n<!-- ${name}: end -->` + tail;
};
const r = (v: number | null) => v == null ? '-' : String(Math.round(v / 60));
const r1 = (v: number | null) => v == null ? '-' : (v / 60).toFixed(1); // acts: minutes to one decimal, so Act I's few minutes keep a real ±10%
const rows = ['| Profile | Seed | Machine | Ending | Outcome |', '|---|---|---|---|---|'];
const acts = ['| Profile | Seed | ' + ACTS.map(a => 'Act ' + a.id).join(' | ') + ' | Machine |', '|---|---|' + ACTS.map(() => '---|').join('') + '---|'];
for (const name of Object.keys(PROFILES)) for (const seed of [1, 2, 3]) {
  const at: (number | null)[] = ACTS.map(() => null), s = run(name, 12, { seed, acts: at });
  rows.push(`| ${name} | ${seed} | ${r(s.machineAt)} | ${s.ended ? r(s.endedAt) : '-'} | ${L.ending(s)} |`);
  acts.push(`| ${name} | ${seed} | ${at.map(r1).join(' | ')} | ${r1(s.machineAt)} |`);
}
writeFileSync(doc, put(put(readFileSync(doc, 'utf8'), 'pacing', rows), 'acts', acts));
console.log(rows.join('\n') + '\n\n' + acts.join('\n'));
