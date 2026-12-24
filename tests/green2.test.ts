// The river's second green (src/river/green2.ts): nothing stands in the robots' field, on a path or in a room.
// Run: node --test tests/green2.test.ts   Covers: src/river/green2.ts
import test from 'node:test';
import assert from 'node:assert';
import { COMES, FIELD, FOOT, WAYIN } from '../src/river/green2.ts';
import { GREENS, NODES, PLOTS, WAYS, smooth } from '../src/river/plan.ts';
import type { P } from '../src/river/plan.ts';

const inField = (x: number, y: number) => x > WAYIN[0] && x < WAYIN[2] && y > WAYIN[1] && y < WAYIN[3] || ((x - FIELD.x) / FIELD.rx) ** 2 + ((y - FIELD.y) / FIELD.ry) ** 2 < 1;
test('seats and lamps keep out of the field, off the paths and on the green', () => {
  const green = GREENS.find(g => g.after === 'fold')!, round = WAYS.find(w => w.a === 'k1' && w.b === 'c1')!; assert.deepStrictEqual(round.with, ['kernel', 'code']);
  const way = smooth<P>([NODES.k1, ...round.via!, NODES.c1]); for (const [x, y] of way) { assert.ok(!inField(x, y - .6), `the way round runs over the field at ${x}, ${y}`); for (const [id, r] of Object.entries(PLOTS)) assert.ok(x < r.x - .4 || x > r.x + r.w + .4 || y < r.y || y > r.y + r.h + .3, `the way round is in ${id}`); }
  for (const { at: [x, y], table, lamps } of COMES) { const w = table ? .85 : .7, h = table ? .7 : .35;
    for (const [dx, dy] of [[-w, -h], [w, -h], [-w, h], [w, h]]) { assert.ok(!inField(x + dx, y + dy), `the seat at ${x}, ${y} reaches into the field`); assert.ok(x + dx > 7.8 && x + dx < 15.75, 'on a side path'); for (const [a, b] of way) assert.ok(Math.hypot(a - x - dx, b - y - dy) > .6, `the seat at ${x}, ${y} is on the way round`); }
    assert.ok(Math.abs(x - green.x) < green.rx && Math.abs(y - green.y) < green.ry); for (const l of [...lamps, FOOT]) assert.ok(!inField(...l), `a lamp in the field: ${l}`); }
});
