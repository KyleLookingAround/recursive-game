// The river's vehicles (src/river/vehicles.ts): one of each, two in the home view and three on the map at most.
// Run: node --test tests/vehicles.test.ts   Covers: src/river/vehicles.ts
import test from 'node:test';
import assert from 'node:assert';
import { MOST, gone, nobody, setOut, under } from '../src/river/vehicles.ts';

test('one of each, two in the home view, three on the map', () => {
  nobody(); assert.ok(setOut('boat', true)); assert.ok(!setOut('boat', true), 'there is one boat');
  assert.ok(setOut('van', true)); assert.ok(!setOut('cart', true), 'the home view shows two'); assert.ok(setOut('train', false), 'the train is not in it');
  assert.strictEqual(under().length, MOST.all); assert.ok(!setOut('cart', false), 'the map has three');
  gone('boat'); assert.ok(!setOut('bus', true), 'the van is on the street, and it has one lane'); gone('van'); assert.ok(setOut('bus', true), 'one has gone, so the next may come'); nobody(); assert.deepStrictEqual(under(), []);
});
