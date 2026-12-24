// The river's village (src/river/village.ts): who lives where, and how a new hire comes.
// Run: node --test tests/village.test.ts   Covers: src/river/village.ts
import test from 'node:test';
import assert from 'node:assert';
import { CHURCH, FIRST, FULL, HOMES, PER, RAIL, STOP, comesBy, doorWay, empty, houseOf, lived, placeOf, settle, standFor, standing, yardOf } from '../src/river/village.ts';
import { PLOTS, wet } from '../src/river/plan.ts';

test('the first row stands from the start, and the rest go up one by one as people move in', () => {
  assert.strictEqual(FIRST, 8); assert.strictEqual(standFor(0), FIRST); assert.strictEqual(standFor(FIRST * PER), FIRST); assert.strictEqual(standFor(FIRST * PER + 1), FIRST + 1); assert.strictEqual(standFor(1e4), HOMES.length);
  for (let n = 1; n < 300; n++) assert.ok(standFor(n) - standFor(n - 1) <= 1 && standFor(n) >= standFor(n - 1));
});
test('on foot while the first row has room, then by train, and by bus once every house is full', () => {
  const by = Array.from({ length: FULL + 5 }, (_, n) => comesBy(n));
  assert.strictEqual(by.indexOf('train'), FIRST * PER); assert.strictEqual(by.indexOf('bus'), FULL); assert.strictEqual(by.lastIndexOf('train'), FULL - 1);
});
test('hired one by one, each keeps the house they came to, and nobody shares a place', () => {
  empty(); const desks: number[] = [], where = new Map<number, unknown>();
  for (let n = 1; n <= FULL + 8; n++) { desks.push(n * 7); settle([0, ...desks], n); for (const [d, h] of where) assert.strictEqual(houseOf(d), h); where.set(n * 7, houseOf(n * 7)); assert.strictEqual(placeOf(n * 7), n - 1); const h = houseOf(n * 7); if (h) assert.ok(standing().includes(h)); }
  assert.strictEqual(houseOf((FULL + 1) * 7), null); assert.strictEqual(houseOf(7), HOMES[0]);
});
test('somebody who changes desks takes the free place, not a new house', () => {
  empty(); settle([1, 2, 3], 3); const h = placeOf(2); settle([1, 9, 3], 3); assert.strictEqual(placeOf(9), h); assert.strictEqual(placeOf(2), undefined);
});
test('a big lab loaded afresh, drawn with some of its staff, is spread over all its places', () => {
  empty(); const desks = Array.from({ length: 40 }, (_, i) => i + 1); settle(desks, 180); const k = desks.map(d => placeOf(d)!);
  assert.strictEqual(new Set(k).size, 40); assert.ok(Math.min(...k) < PER * 2 && Math.max(...k) >= 170); assert.ok(desks.some(d => !houseOf(d)) && desks.some(d => houseOf(d)));
});
test('no house, door or way home is in the water, and no two houses stand in each other', () => {
  for (const h of HOMES) { for (const [x, y] of [[h.x, h.y], ...doorWay(h)]) assert.ok(!wet(x, y, -.1), `${h.x}, ${h.y}: ${x}, ${y} is wet`);
    for (const o of [...HOMES, CHURCH]) if (o !== h) assert.ok(Math.abs(o.x - h.x) > 2.1 || Math.abs(o.y - h.y) > 2, `${h.x}, ${h.y} and ${o.x}, ${o.y}`); }
  assert.ok(!wet(...STOP, -.5));
  for (const h of HOMES) for (const [id, r] of Object.entries(PLOTS)) assert.ok(h.x + .75 < r.x || h.x - .75 > r.x + r.w || h.y + 1.6 < r.y - 1.35 /* a wall stands a tile high, and more at a round corner */ || h.y - 1.6 > r.y + r.h, `${id}'s wall hides the house at ${h.x}, ${h.y}`);
});
test('a garden fills with the time a house has been lived in, and never stands in the water, on the line or in a room', () => {
  const at = (n: number) => { empty(); settle(Array.from({ length: Math.min(n, 5) }, (_, i) => i + 1), n); return HOMES.map((_, i) => lived(i)); };
  let was = at(0); assert.ok(was.slice(FIRST).every(v => v === 0)); for (let n = 2; n < 120; n += 2) { const now = at(n); now.forEach((v, i) => assert.ok(v >= was[i])); for (let i = FIRST + 1; i < HOMES.length; i++) assert.ok(now[i] <= now[i - 1], 'the older the fuller'); was = now; } assert.ok(was.every(v => v === 4));
  let yards = 0; for (const h of HOMES) { const y = yardOf(h); if (!y) continue; yards++; assert.ok(y[1] > RAIL.y + .7); assert.ok(y[0] > RAIL.to || y[0] + y[2] < RAIL.from || y[1] > RAIL.y + 1.6, 'a garden on the platform'); for (const [a, b] of [[y[0], y[1]], [y[0] + y[2], y[1] + y[3]]]) assert.ok(!wet(a, b, -.4)); for (const o of HOMES) if (o !== h) assert.ok(y[0] > o.x + 1 || y[0] + y[2] < o.x - 1 || y[1] > o.y + 1.6 || y[1] + y[3] < o.y - 1.6, `the garden of ${h.x}, ${h.y} is in the house at ${o.x}, ${o.y}`); } assert.ok(yards > HOMES.length * .6, yards + ' gardens');
});
