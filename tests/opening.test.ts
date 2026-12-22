// The first minutes (round 10): money comes with its first use, a hire; desks are never on sale before the people
// who would sit at them; and the first rack opens automation.
// Run: node --test tests/opening.test.ts
// Covers: src/sim/logic.ts (BEATS, BUY.res, BUY.desks, autoOpen, beatIn, hudShown, shortages)
import test from 'node:test';
import assert from 'node:assert';
import * as L from '../src/sim/logic.ts';
import { D } from '../src/sim/num.ts';
import { benchRound } from '../src/sim/sim.ts';
import { offers } from '../src/sim/offers.ts';
import { opening } from '../tools/balance/opening.ts';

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

test('the first automation opens within two minutes of the first rack (seeds 1 to 3)', () => {
  for (const seed of SEEDS) {
    const { bought } = opening(seed), at = (id: string) => bought.find(b => b[1] === id)?.[0] ?? Infinity, rack = at('racks'), auto = at('auto');
    assert.ok(auto - rack <= 120, `seed ${seed}: the first rack at ${(rack / 60).toFixed(1)} min, the first automation at ${(auto / 60).toFixed(1)}`);
  }
});

test('automation never opens without a rack, and opens with the first one once the bar is full', () => {
  const s = L.newState(0, 1); s.c = D(1e6); s.st[0].T = D(40); s.rooms.servers = 1;
  assert.ok(!L.autoOpen(s, s.st[0]), 'open with no racks: agents would have nothing to run on');
  const lit = () => [...offers(s, 's0')].some(o => o.button === 'aBtn'); assert.ok(!lit(), 'the sheet and the dot offer it with no rack');
  assert.ok(L.buy(s, 'racks')); assert.ok(lit(), 'the sheet and the dot offer it with the first rack'); assert.ok(L.canAuto(s, 0), 'the first rack is in, the bar is full and the money is there');
  s.st[0].T = D(20); assert.ok(!L.canAuto(s, 0), 'the bar is not full');
});

test('a button that waits for its beat knows about how long', () => {
  const s = L.newState(0, 1); s.t = s.rv.last = 5000; s.rv.search = false; s.rooms.servers = 1; s.racks = 1; s.st[0].auto = 1; s.st[0].agents = 1; s.st[0].T = D(4000); s.firstAuto = 1000; s.rounds = 9;
  const said = L.beatIn(s, 'search'); assert.ok(said > 0);
  let t = 0; while (!s.rv.search && t < 3600) { L.advance(s, 1000); s.events.length = 0; t++; }
  assert.ok(t >= said - 5 && t - said <= 2 * L.REVEAL_GAP, `said ${said} s, took ${t} s`); // a beat or a shortage that comes due meanwhile takes a turn
  assert.strictEqual(L.beatIn(s, 'search'), 0);
});

test('the road to omega shows with the first automation, ahead of every gauge that waits its turn', () => {
  const s = L.newState(0, 1); s.rooms.servers = 1; s.racks = 1; s.st[0].T = D(40); s.c = D(1e4); s.rv.last = s.t;
  assert.ok(!L.hudShown(s).track); assert.ok(L.doAuto(s, 0)); assert.ok(L.hudShown(s).track);
});

test('judging that sinks at five minutes is said aloud (an impatient new player went from 44% to 32% unsaid)', () => {
  const s = L.newState(0, 1); s.t = 303; s.rv.money = s.rv.graders = true; s.st[0].res = 4; s.st[0].lvl = 1; s.c = D(200);
  const G = L.derive(s); assert.ok(L.judgedShare(G) < 0.45, 'the check needs a lab that judges little');
  const h = L.shortages(s, G).find(h => h.kind === 'judge'); assert.ok(h && /Hire/.test(h.msg), h?.msg);
});

test('the second room comes with the first automation: a card that is not a maze by six minutes, and no hole after it (seeds 1 to 3)', () => {
  for (const seed of SEEDS) {
    const { bought } = opening(seed), first = bought.find(b => b[1] === 'build')?.[0] ?? Infinity;
    assert.ok(first <= 355, `seed ${seed}: the second room at ${(first / 60).toFixed(2)} min`);
    const times = [300, ...bought.map(b => b[0]).filter(t => t > 300 && t < 480), 480];
    for (let i = 1; i < times.length; i++) assert.ok(times[i] - times[i - 1] <= 60, `seed ${seed}: nothing worth buying from ${(times[i - 1] / 60).toFixed(1)} to ${(times[i] / 60).toFixed(1)} min`);
  }
});
