// The river's bus (src/river/bus.ts): out only for somebody, one at a time; in from the right by day, home again to the right.
// Run: node --test tests/bus.test.ts   Covers: src/river/bus.ts
import test from 'node:test';
import assert from 'node:assert';
import { DOORS, EVENING, LONG, at, bus, clearRoad, driver, eveningDriver, expected, fetch, leavesIn, onlyThese, stepBus } from '../src/river/bus.ts';
import { wet } from '../src/river/plan.ts';
import { nobody, setOut, under } from '../src/river/vehicles.ts';
import { CHURCH, HOMES, ROAD, STOP } from '../src/river/village.ts';

const DT = 1 / 60, fresh = () => { clearRoad(); nobody(); };
/** Runs until the road is clear. `there`: how many wait at the stop. */
function run(there = 0) { const off: { desk: number; x: number }[] = [], xs: number[] = []; let got = 0, t = 0, was = false; for (; t < 60; t += DT) { stepBus(DT, () => there, desk => off.push({ desk, x: at(bus()!.d)[0] }), () => { const n = there; got += n; there = 0; return n; }); const r = bus(); if (r) { was = true; xs.push(at(r.d)[0]); } else if (was) break; } return { off, got, xs, t }; }

test('no bus without somebody due or somebody waiting', () => { fresh(); const r = run(); assert.strictEqual(r.xs.length, 0); assert.deepStrictEqual(under(), []); });
test('in the morning it comes from the right, sets everybody down at the stop, and drives on to the left', () => {
  fresh(); fetch(7); fetch(9); fetch(7); assert.ok(expected(7) && !expected(8)); const r = run(); assert.deepStrictEqual(r.off.map(q => q.desk), [7, 9]); for (const q of r.off) assert.ok(Math.abs(q.x - STOP[0]) < .3);
  assert.ok(r.xs[0] > 75 && r.xs[r.xs.length - 1] < -55); for (let i = 1; i < r.xs.length; i++) assert.ok(r.xs[i] <= r.xs[i - 1] + 1e-6); assert.ok(!expected(7)); assert.deepStrictEqual(under(), []); assert.ok(r.t < 32, 'it took ' + r.t); });
test('it takes home whoever waits, and leaves to the right', () => { fresh(); const r = run(3); assert.strictEqual(r.got, 3); assert.ok(r.xs[0] < -55 && r.xs[r.xs.length - 1] > 75); assert.strictEqual(r.off.length, 0); });
test('the evening bus stands its twenty seconds, whoever drives, and takes on whoever comes meanwhile', () => { for (const who of ['villager', 'robot'] as const) { fresh(); eveningDriver(who); let there = 1, got = 0, stood = 0, down = 0, first = 0;
  for (let t = 0; t < 60; t += DT) { stepBus(DT, () => there, () => {}, () => { const n = there; got += n; there = 0; return n; }); const r = bus(), l = leavesIn(); if (!r) { if (t > 1) break; continue; } if (l != null) { if (!first) first = l; stood += DT; assert.strictEqual(at(r.d)[0].toFixed(1), DOORS.bus[0].toFixed(1)); if (l < 10 && got === 1) there = 1; } const w = driver()!; assert.strictEqual(w.who, who); if (w.down) { down += DT; assert.ok(l! > 2); } }
  assert.strictEqual(got, 2); assert.ok(Math.abs(stood - EVENING) < .1 && down > 15, `${stood}, ${down}`); } eveningDriver('robot'); fresh(); fetch(3); stepBus(DT, () => 0, () => {}, () => 0); assert.strictEqual(driver()!.who, 'villager', 'the morning run stays theirs'); eveningDriver('villager'); });
test('who is no longer wanted is not fetched, and it waits its turn', () => { fresh(); fetch(1); onlyThese(new Set([2])); assert.strictEqual(run().xs.length, 0);
  fetch(2); setOut('boat', true); setOut('van', true); for (let i = 0; i < 60; i++) stepBus(DT, () => 0, () => {}, () => 0); assert.strictEqual(bus(), null, 'the home view shows two'); assert.ok(expected(2)); nobody(); assert.strictEqual(run().off.length, 1); });
test('its road is dry, unbroken and clear of the houses', () => { for (let i = 1; i < ROAD.length; i++) assert.ok(Math.hypot(ROAD[i][0] - ROAD[i - 1][0], ROAD[i][1] - ROAD[i - 1][1]) < 1.2, 'a gap at ' + ROAD[i]);
  for (let d = 0; d < LONG; d += .25) { const [x, y] = at(d); assert.ok(!wet(x, y, -.5), `${x}, ${y} is wet`); for (const h of [...HOMES, { ...CHURCH, model: 1 }]) assert.ok(Math.abs(h.x - x) > 1.1 || y < h.y - (h.model === 2 ? 1.95 : 1.6) || y > h.y + 1.05, `at ${x.toFixed(1)}, ${y.toFixed(1)} it is in the house, or over the roof, at ${h.x}, ${h.y}`); } });
