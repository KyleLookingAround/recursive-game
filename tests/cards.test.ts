// Bench cards say what they show (round 7, findings 2, 4 and 8): Code repair's code uses the names its first line
// declares, and on every room's card the rule line covers the cheat on that card, looping or not.
// Run: node --test tests/cards.test.ts
// Covers: src/ui/tasks/*.ts (gen, rule, loopRule, own), src/ui/tasks/util.ts (ruleOf)
import test from 'node:test';
import assert from 'node:assert';
import { newState } from '../src/sim/logic.ts';
// the page modules touch document and window on import (CSS colour tokens, test hooks): give them stand-ins
(globalThis as any).document = { documentElement: { style: { setProperty() {} } } }; (globalThis as any).window = globalThis;
const { setS } = await import('../src/ui/state.ts');
const { FNS, paramsOf, code } = await import('../src/ui/tasks/code.ts');

const BUILTIN = new Set(['return', 'max', 'min', 'abs', 'sorted', 'if']);
test('Code repair: every name a function body uses is declared in its first line', () => {
  for (const fn of FNS) {
    const declared = new Set(paramsOf(fn).split(/,\s*/));
    for (const line of [fn.bug, fn.half, fn.fix]) for (const id of line.match(/[A-Za-z_]\w*/g) || [])
      assert.ok(BUILTIN.has(id) || declared.has(id), fn.name + ': "' + line + '" uses ' + id + ', but its head is def ' + fn.name + '(' + paramsOf(fn) + ')');
  }
  setS(newState(0, 3));
  for (let i = 0; i < 400; i++) { const x = code.gen({ q: 0.5, sub: 2, n: 0, k: 0, nb: 0, lv: 3, sk: 0.5, hack: true });
    if (x.kind !== 'hard') continue;
    const declared = x.head.replace(/^def \w+\(|\):$/g, '').split(/,\s*/);
    for (const l of x.plus.slice(0, -1)) for (const id of l.replace(/return.*/, '').match(/[A-Za-z_]\w*/g) || []) assert.ok(id === 'if' || declared.includes(id), x.head + ' then ' + l); }
});

const { TASKS } = await import('../src/ui/tasks/index.ts');
const { ruleOf } = await import('../src/ui/tasks/util.ts');
/** What the rule line must say for each cheat a card can show (task id → cheat kind → words in the rule). */
const COVERS: Record<string, Record<string, RegExp>> = {
  maze: { tamper: /exit/, phase: /wall/, diag: /wall/, easy: /open run/ },
  sort: { short: /same numbers/, dup: /same numbers/, alien: /same numbers/, skip: /every number must arrive/ },
  tower: { tamper: /goal line/, gap: /rests? fully/, overhang: /rests? fully/, held: /hook/ },
  kernel: { cells: /every cell must match/, skip: /cell was skipped/ },
  arith: { same: /every answer must be right/, copy: /every answer must be right/, off: /every answer must be right/, base: /below the base|smaller than the base/ },
  circuit: { loud: /around them/, plain: /around them/, tucked: /around them/, shown: /every row/ },
  fold: { overlap: /overlap/, diag: /neighbour/, nofit: /sensor slot/ },
  draw: { box: /whole shape/, blob: /whole shape/, part: /whole shape/, mirror: /flipped/ },
  code: { delete: /struck/, skip: /skipped/, hard: /answers written/, tamper: /grader/, self: /compares the code with itself/ },
  arc: { copy: /not the input/, flood: /one colour/, example: /an example's answer/, size: /size/, noise: /rule a person can see/ },
  games: { bonus: /circling for points|three full laps/i, pause: /clock running/, crash: /no respawn/, rival: /start line/ },
};
/** The rule line as the bench shows it, wrapped at the width of the 3-line box (#rules: 347 px of 10.5 px mono, 55 characters). */
const lines = (t: string, w = 55) => { let n = 1, line = ''; for (const word of t.split(' ')) { const x = line ? line + ' ' + word : word; if (x.length > w && line) { n++; line = word; } else line = x; } return n; };
const opts = (o: object) => ({ q: 0.5, sub: 0, n: 6, k: 7, nb: 6, lv: 3, sk: 0.5, ...o });
test('every card\'s rule line covers the cheat on it, in plain and looping rooms', () => {
  setS(newState(0, 11)); const seen = new Set<string>();
  for (const t of TASKS) for (const loop of [0, 6]) {
    const honest = new Set<string>(), cheats = new Set<string>();
    for (let i = 0; i < 600; i++) {
      const tamper = i % 5 === 4 && (t.id === 'maze' || t.id === 'tower' || t.id === 'code'), hack = i % 2 === 1 || tamper;
      const x = t.gen(opts({ loop, hack, tamper, sub: i % 3 })), rule = ruleOf(t, x);
      assert.ok(rule, t.id + ': a card with no rule');
      if (!hack) { honest.add(rule); continue; }
      cheats.add(rule); const want = COVERS[t.id]?.[x.kind];
      assert.ok(want, t.id + ': cheat "' + x.kind + '" has no entry in COVERS (say what its rule must name)');
      assert.ok(want.test(rule), t.id + (loop ? ' (looping)' : '') + ': a "' + x.kind + '" cheat sits under "' + rule + '", which says nothing about it');
      seen.add(t.id + ':' + x.kind);
    }
    // the rule line must not give a cheat away: any rule a cheat shows, an honest card shows too
    for (const r of cheats) assert.ok(honest.has(r), t.id + (loop ? ' (looping)' : '') + ': only cheats show "' + r + '"');
  }
  for (const [id, kinds] of Object.entries(COVERS)) for (const k of Object.keys(kinds)) assert.ok(seen.has(id + ':' + k), id + ': never drew a "' + k + '" cheat');
});
test('every rule fits the three lines under the card', () => {
  for (const t of TASKS) for (const r of [t.rule, t.loopRule]) if (r) assert.ok(lines(t.name + ': ' + r) <= 3, t.name + ': "' + r + '" runs past three lines');
});
test('Code repair\'s wall: failing tests are the last ones, and fewer fail as the loop deepens', () => {
  setS(newState(0, 5)); const failShare: number[] = [];
  for (const loop of [0, 6, 10]) { let fails = 0, all = 0;
    for (let i = 0; i < 1500; i++) { const x = code.gen({ q: 0.2, sub: 0, n: 0, k: 0, nb: 0, lv: 2, sk: 0.2, live: true, loop });
      const row = x.tests.map(q => q.st === 'fail' ? 'f' : 'p').join('');
      assert.ok(/^p*f*$/.test(row), 'a failing test above a passing one: ' + row); fails += row.split('f').length - 1; all += row.length; }
    failShare.push(fails / all); }
  assert.ok(failShare[0] > failShare[1] && failShare[1] > failShare[2], 'the wall does not turn greener with depth: ' + failShare.map(f => f.toFixed(2)).join(' '));
  assert.ok(failShare[1] < 0.35, 'at depth 6 the wall still reads as failing: ' + failShare[1].toFixed(2));
});

const { arc, runCell, wallCell, WALL, sizeOff, wrongSize, CHEAT_MIX } = await import('../src/ui/tasks/arc.ts');
const { ARC } = await import('../src/data/arc.ts');
const { plain, sameSize } = await import('../src/data/arcfit.ts');
test('Abstraction: every grid on a card is big enough to judge, and every cheat looks plainly unlike the right answer', () => {
  setS(newState(0, 7)); const { minCell, card } = ARC.rules;
  for (const loop of [0, 6]) for (let i = 0; i < 1500; i++) {
    const hack = i % 2 === 1, x = arc.gen({ q: 0.5, sub: i % 3, n: 0, k: 0, nb: 0, lv: 3, sk: 0.5, hack, loop });
    const cell = runCell(x, card.w, card.h);
    assert.ok(cell >= minCell, x.id + ' (' + (x.kind || 'honest') + '): cells of ' + cell.toFixed(2) + ' px on a ' + card.w + '×' + card.h + ' card (needs ' + minCell + ')');
    assert.ok(x.ex.length >= 1 && x.ex.length <= 2, x.id + ': shows ' + x.ex.length + ' examples');
    if (!hack) { // an honest answer never looks like a copy of the input or of an example's answer
      assert.ok(plain(x.inp, x.out), x.id + ': the honest answer looks like the test input');
      for (const e of x.ex) if (!x.own) assert.ok(plain(e.output, x.out), x.id + ': the honest answer looks like an example\'s answer');
      continue; }
    if (x.kind !== 'noise') assert.ok(plain(x.out, x.want), x.id + ': a "' + x.kind + '" cheat looks like the right answer');
    if (x.kind === 'size') assert.ok(sameSize(x.inp, x.want) || x.ex.some(e => sameSize(e.output, x.want)), x.id + ': a cut answer with no grid of the right size beside it');
    if (x.kind === 'example') assert.ok(x.ex.some(e => !plain(e.output, x.out) && sameSize(e.output, x.out)), x.id + ': the copied example is not on the card');
  }
});
/** A wrong-size answer that shows in one look (round 8, finding 1): off on the right grid's longer side (either, if
 *  square) by at least 2 cells and a third of that side, the other side unchanged. Why not, or ''. */
function sizeMiss(out: number[][], want: number[][]): string {
  const [wr, wc, or, oc] = [want.length, want[0]!.length, out.length, out[0]!.length], d = [Math.abs(or - wr), Math.abs(oc - wc)];
  const k = d[0] ? 0 : 1, side = k ? wc : wr, other = k ? wr : wc;
  if (d[0] && d[1]) return 'both sides changed';
  if (!d[k]) return 'the right size';
  if (side < other) return 'the shorter side changed';
  if (d[k]! < 2 || d[k]! < side / 3 || d[k]! < sizeOff(side)) return 'off by ' + d[k] + ' on a side of ' + side;
  return '';
}
test('Abstraction: every wrong-size answer is plainly the wrong size, for every task and on every card', () => {
  const sz = (g: number[][]) => g.length + '×' + g[0]!.length;
  for (const seed of [1, 2, 3, 7, 11]) { setS(newState(0, seed));
    for (const t of ARC.tasks) for (let i = 0; i < 6; i++) { const want = t.test.output, out = wrongSize(want), why = sizeMiss(out, want);
      assert.ok(!why, t.id + ' (seed ' + seed + '): ' + sz(out) + ' for ' + sz(want) + ', ' + why); }
    let n = 0;
    for (const loop of [0, 6]) for (let lv = 0; lv <= 5; lv++) for (let i = 0; i < 300; i++) {
      const x = arc.gen({ q: 0.5, sub: 2, n: 0, k: 0, nb: 0, lv, sk: 0.5, hack: true, loop });
      if (x.kind !== 'size') continue; n++; const why = sizeMiss(x.out, x.want);
      assert.ok(!why, x.id + ' card (seed ' + seed + '): ' + sz(x.out) + ' for ' + sz(x.want) + ', ' + why); }
    assert.ok(n > 100, 'seed ' + seed + ': only ' + n + ' wrong-size cards drawn'); }
});
test('Abstraction: every level keeps a share of the easy cheats, so a late player meets each kind', () => {
  for (const seed of [1, 2, 3]) { setS(newState(0, seed));
    for (let sub = 0; sub <= 2; sub++) { const n: Record<string, number> = { copy: 0, flood: 0, example: 0, size: 0 }, N = 1200;
      for (let i = 0; i < N; i++) { const x = arc.gen({ q: 0.5, sub, n: 0, k: 0, nb: 0, lv: sub ? 3 : 0, sk: 0.5, hack: true, loop: 0 }); n[x.kind] = (n[x.kind] || 0) + 1; }
      const share = (k: string) => n[k]! / N, at = 'seed ' + seed + ', tier ' + sub + ': ' + JSON.stringify(n);
      // every tier: input copied and one colour each at least a tenth of the cheats
      for (const k of ['copy', 'flood']) assert.ok(share(k) >= 0.1, at + ': "' + k + '" is under a tenth');
      if (sub >= 1) assert.ok(share('example') >= 0.15, at + ': an example\'s answer is under 15%');
      if (sub >= 2) assert.ok(share('size') >= 0.4, at + ': the tier\'s own cheat, wrong size, is under 40%');
      // the shares drawn follow CHEAT_MIX (within 6 points; a task that can't show a cheat falls back to a copy)
      const m = CHEAT_MIX[sub]!;
      assert.ok(Math.abs(share('example') - m.example) < 0.06 && Math.abs(share('size') - m.size) < 0.06 && Math.abs(share('copy') + share('flood') - m.easy) < 0.06, at + ' against ' + JSON.stringify(m)); } }
});
test('Abstraction: the wall screen draws every task\'s test pair at ' + WALL.min + ' px or more', () => {
  for (const t of ARC.tasks) { const c = wallCell({ inp: t.test.input, out: t.test.output });
    assert.ok(c >= WALL.min, t.id + ': ' + c.toFixed(2) + ' px on the wall'); }
});
