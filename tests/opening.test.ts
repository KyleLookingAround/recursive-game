// The first minutes (round 10): money comes with its first use, a hire, and desks are never on sale before the people
// who would sit at them.
// Run: node --test tests/opening.test.ts
// Covers: src/sim/logic.ts (BEATS, BUY.res, BUY.desks)
import test from 'node:test';
import assert from 'node:assert';
import * as L from '../src/sim/logic.ts';
import { D } from '../src/sim/num.ts';
import { benchRound } from '../src/sim/sim.ts';

const SEEDS = [1, 2, 3];
/** A first-timer on the bench who reads each card for `every` seconds; `each` is called after every game second. */
function play(seed: number, every: number, minutes: number, each: (s: L.State) => void) {
  const s = L.newState(0, seed);
  for (let t = 1; t <= minutes * 60; t++) { if (t % every === 0) benchRound(s, 0.75); L.advance(s, 1000); each(s); s.events.length = 0; }
  return s;
}

test('a hire is on sale, and affordable, within a minute of money appearing (seeds 1 to 3, quick and slow readers)', () => {
  for (const seed of SEEDS) for (const every of [4, 10, 20]) {
    let money = -1, hire = -1;
    play(seed, every, 6, s => { if (money < 0 && L.hudShown(s).money) money = s.t; if (hire < 0 && L.canBuy(s, 'res', 0)) hire = s.t; });
    assert.ok(money > 0 && hire > 0, `seed ${seed}, a card every ${every} s: money ${money}, hire ${hire}`);
    assert.ok(hire >= money && hire - money <= 60, `seed ${seed}, a card every ${every} s: money at ${money.toFixed(0)} s, the first hire at ${hire.toFixed(0)} s`);
  }
});

test('desks are never on sale in a room before its researchers are', () => {
  for (const seed of SEEDS) for (const every of [4, 20]) play(seed, every, 5, s => { // buys nothing: the shop window as a new player sees it
    assert.ok(!L.BUY.desks.ok(s, s.st[0]), `seed ${seed}: desks on sale at ${s.t.toFixed(0)} s with nobody hired`); });
  const s = L.newState(0, 1); s.c = D(1e12); s.rv.money = true;
  for (const x of s.st) { x.built = true; assert.ok(!L.canBuy(s, 'desks', x.k), `${x.id}: desks with nobody to sit at them`); }
  assert.ok(L.buy(s, 'res', 0)); assert.ok(L.canBuy(s, 'desks', 0), 'a room with a researcher sells desks');
});
