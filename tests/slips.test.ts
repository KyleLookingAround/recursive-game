// The river's slips (src/river/slips.ts): trouble at a room in a few words, before it runs short and never after, and grading's
// slip only while judging slips: under the bar and falling, told once until it recovers or is clearly worse.
// Run: node --test tests/slips.test.ts   Covers: src/river/slips.ts
import test from 'node:test';
import assert from 'node:assert';
import { derive, newState } from '../src/sim/logic.ts';
import type { Derived } from '../src/sim/logic.ts';
import { run } from '../src/sim/sim.ts';
import { SLIP, judgedSlip, newJudged, slips } from '../src/river/slips.ts';

/** Follows a share of judged runs, a value every ten seconds, and says at which of them the slip showed. */
const follow = (shares: number[]) => { const m = newJudged(); return shares.map((v, i) => judgedSlip(m, v, i * SLIP.every)); };
const flat = (v: number, n: number) => Array(n).fill(v) as number[];
test("grading's slip shows while the share judged is under the bar and falling, and a little after", () => {
  assert.ok(!follow([.99, .97, .95, .93, .9]).some(Boolean), 'a fall above the bar is no trouble');
  assert.ok(!follow(flat(.5, 30)).some(Boolean), 'low and level: the pile says it');
  const on = follow([.8, .7, ...flat(.7, 20)]); assert.ok(on[1] && on[5] && !on[12], 'it shows on the fall and goes after a while');
});
test("grading's slip is not told again until the share has recovered or is clearly worse", () => {
  const rest = flat(.7, 12); const again = follow([.8, .7, ...rest, .68, .66]); assert.ok(!again.slice(-2).some(Boolean), 'a little worse: not again');
  assert.ok(follow([.8, .7, ...rest, .55]).at(-1), 'ten points worse: told again'); assert.ok(follow([.8, .7, ...rest, .9, .7]).at(-1), 'well again and falling: told again');
  assert.ok(!follow([.8, .7, ...rest, .8, .7]).at(-1), 'only just over the bar and back: not again (the founder, 24 Dec 2026: from 31 to 45 it hardly ever left)');
  assert.ok(!follow([.8, .74, .735, .73, .725, .72, .715, .71, .705, .7, .695, .69, .685]).at(-1), 'a slow slide is told once, not all the way down');
});
test('a supply is told before it runs out and never after', () => {
  const s = newState(0, 1); s.rooms.data = 1; s.rv = { ...s.rv, res: true, data: true } as typeof s.rv; /* its gauge has been shown */ const G = { ...derive(s), dNeed: 3, dSupply: 1, dataEff: 1 } as Derived, ids = (left: number, eff = 1) => { s.data = left * 2; return slips(s, { ...G, dataEff: eff }, newJudged(), () => 'Mazes').filter(q => q.id === 'data').map(q => q.text); };
  assert.deepStrictEqual(ids(119), ['Data: 1 minute left']); assert.deepStrictEqual(ids(61), ids(119), 'it does not tick'); assert.deepStrictEqual(ids(40), ['Data: nearly out']); assert.deepStrictEqual(ids(121), []); assert.deepStrictEqual(ids(0, .3), []);
});
test('power is told as spare until its shortage is told, and then no more', () => {
  const s = newState(0, 1); s.rooms.power = 1; s.rv = { ...s.rv, res: true, energy: true } as typeof s.rv; const G = derive(s), at = (need: number) => slips(s, { ...G, eDemand: need, eSupply: 100, powerEff: Math.min(1, 100 / need) } as Derived, newJudged(), () => 'Mazes').filter(q => q.id === 'power').map(q => q.text);
  assert.deepStrictEqual(at(90), []); assert.deepStrictEqual(at(97), ['Power: 3% spare']); assert.deepStrictEqual(at(101), ['Power: 0% spare'], 'a hair short: not told as a shortage yet, so the slip stays'); assert.deepStrictEqual(at(110), [], 'the shortage is told elsewhere');
});
test('no slip comes before the gauge it speaks of', () => {
  const s = newState(0, 1), G = { ...derive(s), dNeed: 3, dSupply: 1, dataEff: 1 } as Derived; s.rooms.data = 1; s.data = 100; s.rv = { ...s.rv, res: false, graders: false, data: false } as typeof s.rv; const m = newJudged(); m.until = 1e9;
  assert.deepStrictEqual(slips(s, G, m, () => 'Mazes'), [], 'nothing is shown yet, so nothing is told');
});
test('no slip hangs there for hours: a casual game, seed 1', () => {
  const m = newJudged(), on: Record<string, number> = {}, all: Record<string, number> = {}; let n = 0, longest = 0;
  run('casual', 4, { seed: 1, watch: s => { if (n++ % 10) return; const L = slips(s, derive(s), m, k => 'room ' + k); for (const q of L) { assert.ok(q.text.length <= 28, q.text); all[q.id] = (all[q.id] || 0) + 10; on[q.id] = (on[q.id] || 0) + 10; longest = Math.max(longest, on[q.id]); } for (const id in on) if (!L.some(q => q.id === id)) on[id] = 0; } });
  assert.ok(all.grading > 60, 'judging slips in a casual game, and is told'); assert.ok(all.grading < 60 * 60, 'grading\'s slip showed for ' + all.grading / 60 + ' minutes of 240'); assert.ok(longest <= 15 * 60, 'one slip showed for ' + longest / 60 + ' minutes on end');
});
