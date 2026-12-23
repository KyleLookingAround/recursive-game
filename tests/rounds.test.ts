// The bench as an event (the owner, 22 Dec 2026; docs/ideas/ROBOTS.md): the bench flows freely until the first room runs
// itself; from then a round of three comes every 2 minutes, then every minute, then every 30 s, by verifier step, and a
// finished one makes the whole lab faster, 40 s for each right call and up to five minutes banked. It never stacks, waits as long as it has to, and grading is
// worth it: a player who keeps at it beats the same player who stops at minute 4, and an ordinary one ends honest.
// Run: node --test tests/rounds.test.ts
// Covers: src/sim/rounds.ts, src/sim/logic.ts (gradeRound, derive, tick, realShare), src/sim/sim.ts (benchRound, PROFILES)
import test from 'node:test';
import assert from 'node:assert';
import * as L from '../src/sim/logic.ts';
import type { State } from '../src/sim/logic.ts';
import { ROUND, boostLeft, boostOf, clock, finishRound, roundEvery, roundIn, roundReady, roundsOn, times } from '../src/sim/rounds.ts';
import { PROFILES, benchRound, run } from '../src/sim/sim.ts';

const near = (a: number, b: number, tol: number, msg: string) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a}, not ${b}`);
const copy = (s: State): State => L.upgrade(Object.assign(L.newState(s.gen), JSON.parse(JSON.stringify(s))));
const cache = new Map<number, State>();
/** A casual lab at this minute, no prize running. */
const at = (min: number) => { if (!cache.has(min)) cache.set(min, run('casual', 6, { seed: 1, stop: (s: State) => s.t >= min * 60 })); const s = copy(cache.get(min)!); delete s.boostT; s.roundT = 0; return s; };
const real = (s: State) => L.totT(s).toNumber(), claimed = (s: State) => L.totP(s).toNumber();
const three = (right: number, hack = false) => Array.from({ length: 3 }, (_, i) => ({ k: 0, ok: i < right, hack, hackAccepted: hack && i >= right }));

test('until a room runs itself the bench flows freely; then only a round that waits can be graded', () => {
  const s = L.newState(0, 1); assert.ok(!roundsOn(s));
  for (let i = 0; i < 5; i++) { assert.strictEqual(benchRound(s, 1).length, 1, 'the free flow stopped'); assert.ok(!s.boostT && !s.roundT, 'a free card started a round'); }
  s.firstAuto = s.t; assert.ok(roundReady(s), 'the first round is there as the free flow ends');
  assert.strictEqual(benchRound(s, 1).length, 3); assert.ok(!roundReady(s));
  const before = JSON.stringify(s); assert.strictEqual(benchRound(s, 1).length, 0, 'a second round before its time'); assert.strictEqual(JSON.stringify(s), before, 'asking for one changed the lab');
});
test('every 2 minutes, then every minute, then every 30 seconds, as the verifier steps are bought', () => {
  const s = L.newState(0, 1); s.firstAuto = 0; const every = L.TIERS.map((_, i) => roundEvery(s, i));
  assert.deepStrictEqual([...new Set(every)], [120, 60, 30]); assert.strictEqual(every.length, ROUND.every.length, 'a verifier step without its own wait');
  for (let i = 1; i < every.length; i++) assert.ok(every[i]! <= every[i - 1]!);
  finishRound(s, 3); near(roundIn(s), 120, 0, 'the wait'); s.tier = 2; near(roundIn(s), 60, 0, 'a better verifier did not bring the next round closer');
  assert.deepStrictEqual([clock(119.2), clock(60), clock(4.01), clock(0)], ['2:00', '1:00', '0:05', '0:00']);
  assert.strictEqual(times(ROUND.x), '×1.5');
});
test('a right call speeds up the whole lab, the rooms that improve themselves too, real and claimed progress alike', () => {
  const s = at(100); assert.ok(L.looping(s) >= 2, 'the lab this is about'); const G = L.derive(s), rate = G.realRate.toNumber();
  for (const right of [3, 2, 1, 0]) { const x = right ? 1.5 : 1;
    const q = copy(s); L.gradeRound(q, three(right)); q.st.forEach((r, k) => r.labels = s.st[k]!.labels); // the labels' own effect aside
    near(L.derive(q).realRate.toNumber() / rate, x, 1e-6, right + ' right'); near(boostLeft(q), right * 40, 1e-9, right + ' right, in seconds');
    const a = real(s), was = copy(s); L.tick(q, 0.1); L.tick(was, 0.1); near((real(q) - a) / (real(was) - a), x, 1e-3, right + ' right, as it is learned');
    near((claimed(q) - claimed(s)) / (claimed(was) - claimed(s)), x, 1e-3, right + ' right: the claimed progress goes with the real, so honesty stands still');
  }
});
/** The lab's clock, a second at a time (one advance() runs a minute at most). */
const pass = (s: State, sec: number) => { for (let i = 0; i < sec; i++) L.advance(s, 1000); };
test('the prize is one clock: 40 s a right call, five minutes at most, never above ×1.5, and it outlasts the wait', () => {
  const s = at(30), every = roundEvery(s); assert.ok(every < 3 * ROUND.each, 'a perfect round outlasts the wait');
  L.gradeRound(s, three(3)); pass(s, every); assert.ok(roundReady(s)); near(boostOf(s), 1.5, 0, 'still running as the next round comes'); near(boostLeft(s), 120 - every, 1e-3, 'what is left');
  near(finishRound(s, 2), 80, 1e-9, 'two more right'); near(boostLeft(s), 200 - every, 1e-3, 'added to what was left'); near(boostOf(s), 1.5, 0, 'stacked');
  const none = boostLeft(s); finishRound(s, 0); near(boostLeft(s), none, 0, 'a round with none right takes nothing away');
  for (let i = 0; i < 3; i++) finishRound(s, 3); near(boostLeft(s), ROUND.most, 0, 'more than five minutes banked'); near(boostOf(s), 1.5, 0, 'stacked'); near(finishRound(s, 3), 0, 0, 'added past the most');
  pass(s, ROUND.most - 1); near(boostOf(s), 1.5, 0, 'a second before the end'); pass(s, 2); assert.strictEqual(boostOf(s), 1, 'the end');
  pass(s, 1800); assert.ok(roundReady(s), 'a waiting round went away');
});
test('it all runs on the lab\'s clock: kept in the save, still while away, and fast-forward buys no extra rounds', () => {
  const s = at(30); L.gradeRound(s, three(2)); L.advance(s, 20e3); const q = copy(s);
  near(roundIn(q), roundIn(s), 0, 'the wait, after a reload'); near(boostOf(q), 1.5, 0, 'the prize, after a reload'); near(boostLeft(q), boostLeft(s), 0, 'its time');
  for (let i = 0; i < 60; i++) L.advance(q, 500); L.advance(s, 30e3); // the same half minute, frame by frame and in one spend of the bank
  near(roundIn(q), roundIn(s), 0.11, 'fast-forward'); near(boostLeft(q), boostLeft(s), 0.11, 'fast-forward'); near(real(q) / real(s), 1, 1e-6, 'fast-forward');
  const n = L.newState(1); assert.ok(!roundsOn(n) && !roundReady(n) && boostOf(n) === 1, 'a new universe starts with the free flow');
});
test('in a round a passed cheat pays nothing, fakes nothing and goes on the record', () => {
  const s = at(30), P = claimed(s), T = real(s), c = s.c.toNumber(), h = s.stats.hacksPassed; s.grace = 1e9;
  L.gradeRound(s, three(0, true));
  near(claimed(s), P, 0, 'fake progress'); near(real(s), T, 0, 'real progress'); near(s.c.toNumber(), c, 0, 'money'); assert.strictEqual(boostOf(s), 1); assert.strictEqual(s.stats.hacksPassed, h + 3);
});
test('a round is never three cards from one room while another has work waiting', () => {
  const mixed = (s: State, i: number) => { const q = copy(s); q.rng = (i * 2654435761) >>> 0; q.roundT = 0; const ks = benchRound(q, 1).map(x => x.k); assert.strictEqual(ks.length, ROUND.cards); return ks; };
  for (const min of [30, 100, 210]) { const s = at(min), n = L.built(s).length, first = Array<number>(L.NS).fill(0); assert.ok(n >= 3, 'the lab this is about');
    for (let i = 0; i < 400; i++) { const ks = mixed(s, i); assert.ok(new Set(ks).size > 1, `${min} min, draw ${i}: ${ks.join(',')}`); first[ks[0]!]!++; }
    if (min <= 100) assert.ok(L.built(s).every(x => first[x.k]! > 0), 'every room still sends work'); } // (later, a new room's first cards come up far more often: CARDS.weight)
  const one = at(30); one.st.forEach((x, k) => x.built = k === 0); assert.deepStrictEqual(mixed(one, 1), [0, 0, 0], 'a lab with one room still gets its round');
});
test('grading on beats stopping at minute 4: sooner, and at most a point less honest (casual, seeds 1 to 8)', () => {
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) { const on = ends('casual', seed), P = PROFILES.casual!, bench = P.bench; let off: State; try { P.bench = 0; off = run('casual', 12, { seed }); } finally { P.bench = bench; }
    assert.ok(on.endedAt! < off.endedAt! - 60, `seed ${seed}: ${(on.endedAt! / 60).toFixed(0)} min grading, ${(off.endedAt! / 60).toFixed(0)} min not`);
    assert.ok(L.realShare(on) > L.realShare(off) - 0.01, `seed ${seed}: ${L.realShare(on).toFixed(3)} honest grading, ${L.realShare(off).toFixed(3)} not`); }
});
const runs = new Map<string, State>(); function ends(p: string, seed: number) { const k = p + seed; if (!runs.has(k)) runs.set(k, run(p, 12, { seed })); return runs.get(k)!; }
test('a casual player right seven times in ten ends honest with 3 points to spare on seeds 1 to 8; a careless one ends fooled', () => {
  for (let seed = 1; seed <= 8; seed++) { const s = ends('casual', seed), h = L.realShare(s); assert.strictEqual(L.ending(s), 'honest', `seed ${seed}: ${h.toFixed(3)}`); assert.ok(h >= L.HONEST.share + 0.03, `seed ${seed}: only ${h.toFixed(3)}`); }
  for (const seed of [1, 2, 3]) assert.strictEqual(L.ending(ends('careless', seed)), 'fooled', `careless, seed ${seed}: ${L.realShare(ends('careless', seed)).toFixed(3)}`);
});
