// Rewrite the pacing table in docs/BALANCE.md from the sim (seeds 1 to 3). Only for a commit that moves pacing
// on purpose: say how far it moved in the commit message and add a line to the History section.
//   node tools/balance/table.ts          (prints the old and new rows, writes the file)
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as L from '../../src/sim/logic.ts';
import { run, PROFILES } from '../../src/sim/sim.ts';

const doc = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'docs', 'BALANCE.md');
const text = readFileSync(doc, 'utf8'), [head, rest] = text.split('<!-- pacing: start -->'), tail = rest.split('<!-- pacing: end -->')[1];
const r = (v: number | null) => v == null ? '-' : String(Math.round(v / 60));
const rows = ['| Profile | Seed | Machine | Ending | Outcome |', '|---|---|---|---|---|'];
for (const name of Object.keys(PROFILES)) for (const seed of [1, 2, 3]) {
  const s = run(name, 12, { seed });
  rows.push(`| ${name} | ${seed} | ${r(s.machineAt)} | ${s.ended ? r(s.endedAt) : '-'} | ${L.ending(s)} |`);
}
writeFileSync(doc, head + '<!-- pacing: start -->\n' + rows.join('\n') + '\n<!-- pacing: end -->' + tail);
console.log(rows.join('\n'));
