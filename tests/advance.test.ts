// The rules step a fixed 0.1 s whatever the frame rate: the same seed and choices give the same game.
// Run: node --test tests/advance.test.ts   Covers: src/sim/logic.ts (advance, tick)
import test from 'node:test';
import assert from 'node:assert';
import * as L from '../src/sim/logic.ts';
import { D } from '../src/sim/num.ts';

const play = (frameMs: number[]) => { const s = L.newState(0, 7); s.c = D(500); let i = 0, t = 0, n = 0;
  while (t < 120000) { const ms = frameMs[i++ % frameMs.length]; n += L.advance(s, ms); t += ms; s.events.length = 0; } return { s, n }; };
test('frame rate does not change the game', () => {
  const a = play([1000]), b = play([16.667, 16.666, 16.667]), c = play([250, 33, 7, 410, 300]);
  assert.strictEqual(a.n, 1200, 'ten ticks a second');
  for (const o of [b, c]) { assert.ok(Math.abs(o.n - a.n) <= 1, 'same tick count'); }
  // compare after exactly the same number of ticks
  const x = L.newState(0, 7), y = L.newState(0, 7); x.c = y.c = D(500);
  for (let i = 0; i < 1200; i++) L.advance(x, 100);
  for (let i = 0; i < 7200; i++) L.advance(y, 1000 / 60);
  y.acc = 0; while (Math.round(y.t * 10) < Math.round(x.t * 10)) L.advance(y, 100);
  x.events = []; y.events = []; delete x.acc; delete y.acc;
  assert.deepStrictEqual(JSON.parse(JSON.stringify(y)), JSON.parse(JSON.stringify(x)));
});
test('a stalled tab cannot spiral', () => {
  const s = L.newState(0, 1); assert.strictEqual(L.advance(s, 3600 * 1000), L.MAX_TICKS); assert.strictEqual(s.acc, 0);
});
