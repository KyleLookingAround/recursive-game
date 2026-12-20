// Weather from the rules: rain tops up the water, a heatwave strains the chillers, a tanker cancels the heat.
// Run: node --test tests/weather.test.ts   Covers: src/sim/logic.ts (WEATHER, weather, derive, tick), src/sim/triggers.ts (weather)
import test from 'node:test';
import assert from 'node:assert';
import * as L from '../src/sim/logic.ts';
import { triggered } from '../src/sim/triggers.ts';

const at = (s: L.State, kind: 'rain' | 'heat') => { for (let t = 600; t < 600 * 400; t += 60) { s.t = t; if (L.weather(s)[kind] > 0.6) return true; } return false; };

test('weather is clear in the first spell, then varies, and draws nothing from the game\'s randomness', () => {
  const s = L.newState(0, 1), r0 = s.rng; s.t = 100; assert.deepStrictEqual([L.weather(s).rain, L.weather(s).heat], [0, 0]);
  assert.ok(at(s, 'rain') && at(L.newState(0, 1), 'heat'), 'rain and heatwaves both come'); assert.strictEqual(s.rng, r0);
  const a = L.newState(0, 7), b = L.newState(0, 7); a.t = b.t = 5000; assert.deepStrictEqual(L.weather(a), L.weather(b), 'same seed, same weather');
});

test('rain tops up the water supply', () => {
  const s = L.newState(0, 1); s.rooms.cooling = 1; s.chillers = 3; s.t = 100; const dry = L.derive(s).wSupply;
  assert.ok(at(s, 'rain')); const G = L.derive(s); assert.ok(G.rain > 0.6 && G.wSupply > dry && G.rainL > 0);
  assert.ok(triggered({ on: 'weather', is: 'rain', gt: 0.5 }, s, G, {}));
});

test('a heatwave strains the chillers, and a tanker cancels it', () => {
  const s = L.newState(0, 1); s.rooms.cooling = 1; s.chillers = 6; s.t = 100; const cool = L.derive(s).wSupply;
  assert.ok(at(s, 'heat')); const G = L.derive(s); assert.ok(G.heat > 0.6 && G.heatLoss > 0 && G.wSupply < cool);
  s.tanker = 600; assert.strictEqual(L.derive(s).heatLoss, 0); assert.strictEqual(L.derive(s).wSupply, cool);
  L.tick(s, 0.1); assert.ok(s.tanker < 600);
});
