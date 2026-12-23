// What the hand is worth once Mazes grades beside it (docs/ideas/FIRST-JOB.md): casual and active who grade on, who never grade
// again ('stops'), who open a round only while its button is lit ('obeys'), and whose Mazes never adds a second ('alone').
//   node tools/balance/hands.ts [casual|active,...] [plays,stops,obeys,alone] [--seed 1,2,3] [--strict]
// --strict exits 1 unless, on every seed, the player who stops ends honest, and the one who obeys the button passes every exam, the
// last at least LAST seconds before the ending (test.py --sims: GRAD_LAST), and ends within SLOW of the player who grades on.
import * as L from '../../src/sim/logic.ts';
import { JOB } from '../../src/sim/exam.ts';
import { run, sprintProblems } from '../../src/sim/sim.ts';
const LAST = 300, SLOW = 1.03;
const a = process.argv.slice(2), i = a.indexOf('--seed'), seeds = (i >= 0 ? a.splice(i, 2)[1]! : '1,2,3').split(',').map(Number), strict = a.includes('--strict'), [who, how] = a.filter(x => x !== '--strict'), bad: string[] = [];
for (const name of (who || 'casual').split(',')) for (const seed of seeds) { let on = 0;
  for (const h of (how || 'plays,stops,obeys').split(',')) {
    const grads: [number, number][] = [], reveals: [number, string][] = [], each = JOB.each; JOB.each = h === 'alone' ? 0 : each;
    const s = run(name, 12, { seed, grads, reveals, ...(h === 'stops' || h === 'obeys' ? { hand: h } : {}) }); JOB.each = each;
    const end = s.endedAt || NaN, last = grads.length ? end - grads.at(-1)![0] : NaN, n = grads.filter(g => g[0] <= end).length, id = `${name} ${seed} ${h}`; if (h === 'plays') on = end;
    console.log(`${id.padEnd(16)} machine ${((s.machineAt || NaN) / 60).toFixed(0)} end ${(end / 60).toFixed(0)} honesty ${(100 * L.realShare(s)).toFixed(1)} ${L.ending(s)}, ${n} exams, the last ${(last / 60).toFixed(1)} min before the end: ${grads.map(([t, k]) => k + '@' + (t / 60).toFixed(0)).join(' ')}`);
    for (const p of sprintProblems(reveals, s.machineAt, s.ended ? s.endedAt : null)) console.log('    ' + p);
    if (h === 'stops' && L.ending(s) !== 'honest') bad.push(id + ' does not end honest');
    if (h === 'obeys' && (n < L.NS || !(last >= LAST))) bad.push(`${id}: ${n} of ${L.NS} exams, the last ${(last / 60).toFixed(1)} min before the end`);
    if (h === 'obeys' && on && end > on * SLOW) bad.push(`${id} ends ${((end - on) / 60).toFixed(0)} min later than one who grades on`);
  } }
if (strict) { console.log(bad.length ? 'the hand beside Mazes: FAIL\n  ' + bad.join('\n  ') : 'the hand beside Mazes: ok'); if (bad.length) process.exitCode = 1; }
