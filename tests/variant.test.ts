// The balance runners' knobs still load: every knob's pattern matches the rules exactly once, the patched copy of
// logic.ts imports what the real one does (num.ts, src/data/), and a run with knobs turned plays and differs.
// Run: node --test tests/variant.test.ts   (npm test and test.py run every tests/*.test.ts)
// Covers: tools/balance/variant.ts, src/sim/logic.ts (the patterns KNOBS looks for), src/data/rooms.ts (its imports)
import test from 'node:test';
import assert from 'node:assert';
import { KNOBS, load } from '../tools/balance/variant.ts';

test('every knob turned at once still loads and plays, and changes the run', async () => {
  const real = await load(), knobs = Object.fromEntries(Object.entries(KNOBS).map(([k, p]) => [k, p.def ? p.def * 1.05 : 0.1]));
  const v = await load(knobs);
  assert.ok(v.L !== real.L, 'turned knobs must load a patched copy, not the real rules');
  const a = real.S.run('casual', 1, { seed: 1 }), b = v.S.run('casual', 1, { seed: 1 });
  assert.ok(Number.isFinite(b.t) && b.t > 0, 'the patched run plays');
  assert.ok(JSON.stringify(b) !== JSON.stringify(a), 'knobs 5% off their defaults should change an hour of play');
});
