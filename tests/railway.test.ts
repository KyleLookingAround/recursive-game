// The river's train (src/river/railway.ts): it comes only for somebody, from the right, one at a time, and leaves to the left.
// Run: node --test tests/railway.test.ts   Covers: src/river/railway.ts
import test from 'node:test';
import assert from 'node:assert';
import { BOUNDS } from '../src/river/plan.ts';
import { CAR, MOST_OFF, clearLine, coming, send, stepRail, train } from '../src/river/railway.ts';
import { nobody, setOut, under } from '../src/river/vehicles.ts';
import { RAIL } from '../src/river/village.ts';

const DT = 1 / 60;
/** Runs until the line is clear; what was seen. */
function run(secs = 60) { const off: { desk?: number; x: number; y: number; front: number; v: number }[] = []; let was = Infinity, t = 0, most = 0;
  for (; t < secs; t += DT) { stepRail(DT, (q, x, y) => off.push({ desk: q.desk, x, y, front: train()!.x, v: train()!.v })); const q = train(); if (!q) { if (was < Infinity) break; continue; } assert.ok(q.x <= was, 'it never goes back to the right'); most = Math.max(most, was < Infinity ? (was - q.x) / DT : 0); was = q.x; }
  return { off, was, t, most }; }
const fresh = () => { clearLine(); nobody(); };

test('nothing sets out without somebody to bring', () => { fresh(); for (let i = 0; i < 600; i++) stepRail(DT, () => assert.ok(false, "nobody was coming")); assert.strictEqual(train(), null); assert.deepStrictEqual(under(), []); });
test('it comes from the right, stops at the halt, sets everybody down on the platform and leaves to the left', () => {
  fresh(); send([{ place: 16, desk: 5 }, { place: 17 }]); assert.ok(coming(5)); stepRail(DT, () => {}); assert.ok(train()!.x > BOUNDS.x1); const r = run();
  assert.strictEqual(r.off.length, 2); assert.ok(!coming(5)); assert.ok(r.was + 2 * CAR < BOUNDS.x0); assert.deepStrictEqual(under(), []); assert.ok(r.t < 35, 'it took ' + r.t);
  for (const q of r.off) { assert.strictEqual(q.v, 0); assert.ok(q.x > RAIL.from && q.x < RAIL.to && q.y > RAIL.y + .5); assert.ok(q.x > q.front && q.x < q.front + 2 * CAR, 'out of a coach'); }
});
test('whoever is hired while it is out waits for the next one, and the next asks its turn', () => {
  fresh(); send([{ place: 16, desk: 1 }]); stepRail(DT, () => {}); send([{ place: 17, desk: 2 }]); let r = run(); assert.deepStrictEqual(r.off.map(q => q.desk), [1]); assert.ok(coming(2));
  setOut('boat', true); setOut('van', true); setOut('another', false); // not the bus: it and the van are never out together
  for (let i = 0; i < 60; i++) stepRail(DT, () => {}); assert.strictEqual(train(), null, 'three are out already'); nobody(); r = run(); assert.deepStrictEqual(r.off.map(q => q.desk), [2]);
});
test('one trip stands for many, but everybody who is drawn at a desk comes', () => {
  fresh(); send(Array.from({ length: 40 }, (_, i) => ({ place: 16 + i, desk: i < 3 ? i + 1 : undefined }))); const r = run(); assert.strictEqual(r.off.length, MOST_OFF); assert.strictEqual(r.off.filter(q => q.desk != null).length, 3); assert.ok(![1, 2, 3].some(coming));
  fresh(); send(Array.from({ length: 9 }, (_, i) => ({ place: 16 + i, desk: i + 1 }))); assert.strictEqual(run().off.length, 9);
});
