// The guard that every buy earns its place judges means, not one game: a visit that lands luckily can't pass a useless purchase, nor
// an unlucky one fail a useful one, and a leg that is missing or never ends is a failure.
// Run: node --test tests/ban.test.ts
// Covers: tools/balance/ban.ts (judge, BARS). The games themselves are played by test.py --sims.
import test from 'node:test';
import assert from 'node:assert';
import { BARS, LEGS, judge } from '../tools/balance/ban.ts';
import type { Leg } from '../tools/balance/ban.ts';

/** Every leg ending at 250 minutes, and `late(leg)` minutes later without the thing. */
const legs = (late: (leg: string) => number): Leg[] => LEGS.map(leg => ({ leg, end: 250, without: { thing: 250 + late(leg) } }));

test('one game at 0% passes when the mean is over 1%, and a mean at 1% or under fails', () => {
  assert.ok(judge(legs(l => l === 'casual-600-7' ? 0 : 5)).ok);
  assert.ok(!judge(legs(() => 2.5)).ok, 'exactly 1% is not over it');
  assert.ok(!judge(legs(() => 0)).ok);
});

test('each bar stands alone: the other rhythms cannot carry the casual player as the sims play them', () => {
  assert.ok(!judge(legs(l => l.startsWith('casual-600-') ? 1 : 12)).ok);
  assert.ok(!judge(legs(l => l.startsWith('active') ? 1 : 12)).ok);
  assert.ok(!judge(legs(l => l.startsWith('casual-600-') ? 12 : l.startsWith('casual') ? -2 : 12)).ok);
});

test('a leg that is missing or never ends fails, and so does nothing at all', () => {
  assert.ok(!judge(legs(() => 9).slice(1)).ok);
  assert.ok(!judge(legs(() => 9).map((l, i) => i ? l : { ...l, end: null })).ok);
  assert.ok(!judge([]).ok);
  assert.strictEqual(new Set(Object.values(BARS).flat()).size, LEGS.length);
});
