// The record's colour (founder review of 22 Dec, 15:00): a record under the honest line is red only when it is earned, that is
// while it falls or once passed cheats cost it points (more than HONEST.free of them). A player who never misses a call is not blamed
// for the messy start; one who passes everything is, for as long as before.
// Run: node --test tests/record.test.ts   Covers: src/sim/logic.ts (recordWhy, realNow, record)
import test from 'node:test';
import assert from 'node:assert';
import * as L from '../src/sim/logic.ts';
import type { State } from '../src/sim/logic.ts';
import { PROFILES, run } from '../src/sim/sim.ts';

/** Minutes of a casual game, right `acc` of the time, with the record under the line, and with it red. */
function red(acc: number | 'pass', seed: number) { const P = PROFILES.casual!, was = P.acc; let under = 0, bad = 0, n = 0;
  const count = (s: State) => { if (n++ % 10 || s.ended) return false; const w = L.recordWhy(s, L.derive(s)); if (w) under++; if (w === 'passed' || w === 'falling') bad++; return false; };
  try { P.acc = acc; run('casual', 8, { seed, stop: s => count(s) || s.ended }); } finally { P.acc = was; } return { under: under / 6, bad: bad / 6 }; }

test('a player who never misses a call is not in the red for the messy start (casual, seeds 1 to 3)', () => {
  for (const seed of [1, 2, 3]) { const r = red(1, seed); assert.ok(r.under >= 15, `seed ${seed}: only ${r.under.toFixed(0)} min under the line (the check needs them)`); assert.ok(r.bad <= 12 && (seed === 1 || r.bad <= 3), `seed ${seed}: ${r.bad.toFixed(0)} min in red`); }
});
test('a player who passes every cheat is in the red for most of the time the record is under the line (casual, seeds 1 to 3)', () => {
  for (const seed of [1, 2, 3]) { const r = red('pass', seed); assert.ok(r.under > 150, `seed ${seed}: ${r.under.toFixed(0)} min under the line`); assert.ok(r.bad >= r.under * .8 && r.bad >= 210, `seed ${seed}: ${r.bad.toFixed(0)} of ${r.under.toFixed(0)} min in red`); }
});
test('each reason, on its own', () => {
  const s = run('casual', 2, { seed: 1, stop: (q: State) => q.t >= 90 * 60 }), G = L.derive(s), now = L.realNow(s, G);
  const at = (share: number, passed: number) => { s.honT = 1e5; s.hon = share * 1e5; s.stats.hacksShown = 100; s.stats.hacksPassed = passed; return L.recordWhy(s, G); };
  assert.ok(now > .5 && now < 1, 'the lab this is about: ' + now);
  assert.strictEqual(at(.95, 10), '', 'over the line'); assert.strictEqual(at(.4, 10), 'climbing'); assert.strictEqual(at(.8, 60), 'passed'); assert.strictEqual(at(.8, 36), 'passed', 'one point past the free share');
  G.sd.forEach(d => { if (d) d.f *= .5; }); assert.strictEqual(at(.8, 10), 'falling'); assert.strictEqual(at(.8, 35), 'falling', 'at the free share of passed cheats, none is held against it');
});
test('what passed cheats cost: nothing up to 35%, then a straight line to the full cost at 40%, a point for every one above 30% from there', () => {
  for (const [rate, cost] of [[.3, 0], [.35, 0], [.375, .05], [.4, .1], [.5, .2]] as const) assert.ok(Math.abs(L.passLoss(rate * 200, 200) - cost) < 1e-9, `${rate}: ${L.passLoss(rate * 200, 200)}, not ${cost}`);
  const s = L.newState(0, 1); s.honT = 100; s.hon = 95; s.stats.hacksShown = 200; s.stats.hacksPassed = 75;
  assert.ok(Math.abs(L.realShare(s) - .9) < 1e-9); assert.strictEqual(L.record(s).passLoss, L.passLoss(75, 200), 'the sheet reads the same number');
});
test('nobody pays more for passed cheats than before 23 Dec 2026, however few they were shown, and the first point still goes at the 16th', () => {
  for (let shown = 0; shown <= 200; shown++) for (let passed = 0, was = 0; passed <= shown; passed++) { const now = L.passLoss(passed, shown), before = Math.max(0, passed / Math.max(50, shown) - .3);
    assert.ok(now <= before + 1e-12, `${passed} of ${shown}: ${now}, before ${before}`); assert.ok(now >= was - 1e-12, `${passed} of ${shown}: one more costs less`); was = now; }
  for (let shown = 16; shown <= 45; shown++) { assert.strictEqual(L.passLoss(15, shown), 0, '15 of ' + shown); assert.ok(L.passLoss(16, shown) > .01, '16 of ' + shown); }
});
