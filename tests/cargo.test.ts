// The river boat's trips (src/river/cargo.ts): one boat at a time, nothing without a cause, everything bought is brought once.
// Run: node --test tests/cargo.test.ts   Covers: src/river/cargo.ts
import test from 'node:test';
import assert from 'node:assert';
import { BOATS, count, newPort, onDeck, order, says, step } from '../src/river/cargo.ts';
import type { Trip } from '../src/river/cargo.ts';

const run = (p: ReturnType<typeof newPort>, secs: number, may = () => true) => { const L: string[] = []; for (let t = 0; t < secs; t += .1) { const e = step(p, .1, may); if (e) L.push(e); } return L; };
test('no boat without something to bring, and none while it may not', () => {
  const p = newPort(); assert.deepStrictEqual(run(p, 60), []); order(p, { rack: 2 }); assert.deepStrictEqual(run(p, 20, () => false), []); assert.strictEqual(count(p.wait), 2, 'it still waits');
  assert.deepStrictEqual(run(p, 60), ['out', 'tied', 'ashore', 'ashore', 'gone']); assert.strictEqual(count(p.wait), 0); assert.strictEqual(p.trip, null);
});
test('what is bought while it is out comes with the next one', () => {
  const p = newPort(); order(p, { rack: 1 }); run(p, 5); const first = p.trip!; order(p, { rack: 3, chiller: 1 }); assert.strictEqual(count(first.load), 1); run(p, 30); assert.strictEqual(count((p.trip as Trip | null)?.load || { rack: 0, generator: 0, chiller: 0 }), 4, 'the next boat has the rest'); assert.ok(p.trip!.size > first.size, 'and is bigger');
});
test('the deck shows every kind that was bought, and no more than fits', () => {
  for (const l of [{ rack: 1, generator: 0, chiller: 0 }, { rack: 90, generator: 1, chiller: 1 }, { rack: 2, generator: 5, chiller: 0 }, { rack: 0, generator: 0, chiller: 400 }]) { const n = count(l), b = BOATS.find(q => n <= q.most)!, d = onDeck(l, b.at.length); assert.ok(d.length <= b.at.length && d.length <= n && d.length > 0); for (const k of ['rack', 'generator', 'chiller'] as const) assert.strictEqual(d.includes(k), l[k] > 0, k); }
});
test('it says in one line what it carries', () => {
  const t = (rack: number, generator: number, chiller: number, st = 'come') => says({ st, load: { rack, generator, chiller } } as Trip);
  assert.strictEqual(t(4, 0, 0), 'Four racks for the server room.'); assert.strictEqual(t(1, 2, 0), 'One rack for the server room and two generators for the power room.'); assert.strictEqual(t(24, 0, 1), '24 racks for the server room and one chiller for the cooling plant.'); assert.strictEqual(t(4, 0, 0, 'go'), 'Empty, on its way back.');
});
