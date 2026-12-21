// The evals division (founder brief 4 of 21 Dec, 12:11): held-out sets leak into training once the lab is big enough,
// a leaked set over-reports (fake progress with no cheat passed), and a refresh costs money and grader time.
// Run: node --test tests/evals.test.ts   Covers: src/sim/logic.ts (EVALS, derive, tick, BUY.refresh, worstLeak, shortages)
import test from 'node:test';
import assert from 'node:assert';
import * as L from '../src/sim/logic.ts';
import { D } from '../src/sim/num.ts';

/** A lab of seven looping rooms (the size the 'evals' beat waits for), plenty of money, nothing leaked yet. */
const lab = () => { const s = L.newState(0, 1); s.c = D(1e15); s.graders = 6; s.tier = 3;
  for (let k = 0; k < 7; k++) { const x = s.st[k]; x.built = true; x.auto = 3; x.res = 4; x.lvl = 1; x.T = D(1e6 / (k + 1)); x.P = x.T; } return s; };
const run = (s: L.State, secs: number) => { for (let i = 0; i < secs * 10; i++) { L.tick(s, 0.1); s.events.length = 0; } };

test('nothing leaks before the evals beat; the beat waits for the seventh training room', () => {
  const s = lab(); s.rv.last = -1e9;
  const b = L.BEATS.find(b => b.id === 'evals')!;
  assert.ok(b.when(s, L.derive(s)), 'seven rooms bring the beat');
  s.st[6].built = false; assert.ok(!b.when(s, L.derive(s)), 'six do not');
  s.st[6].built = true; assert.strictEqual(L.derive(s).leakRate, 0, 'no leak before the beat');
  assert.ok(!L.roomAvail(s, 'evals'), 'no evals office plot before the beat');
  s.rv.evals = true; assert.ok(L.derive(s).leakRate > 0); assert.ok(L.roomAvail(s, 'evals'), 'the beat opens the plot across the road');
});

test('a set leaks over time, faster with crawled data, and over-reports without any cheat passed', () => {
  const s = lab(); s.rv.evals = true;
  run(s, 600);
  for (let k = 0; k < 7; k++) assert.ok(s.leak[k] > 0.3 && s.leak[k] < 0.5, 'ten minutes leak about 40%: ' + s.leak[k]);
  assert.strictEqual(s.leak[8], 0, 'an unbuilt room has no set to leak');
  const G = L.derive(s), d = G.sd[0]!;
  assert.ok(Math.abs(d.over - L.EVALS.over * s.leak[0]) < 1e-9, 'over-report is EVALS.over × leak');
  assert.ok(d.f < d.fair, 'the counted-as-real share drops');
  assert.ok(G.over > 0.05, 'the lab over-reports: ' + G.over);
  assert.strictEqual(s.stats.hacksPassed, 0, 'no cheat was passed');
  const m = lab(); m.rv.evals = true; m.rooms.data = 1; m.crawlers = 6;
  assert.ok(L.derive(m).leakRate > L.derive(lab()).leakRate * 0 + L.EVALS.rate * 1.2, 'crawled data leaks the sets faster');
});

test('a leaked set adds fake progress but takes no real progress away', () => {
  const a = lab(), b = lab(); a.rv.evals = b.rv.evals = true; b.leak = b.leak.map(() => 1);
  a.rv.last = b.rv.last = 1e9; // no reveals in the way
  const T0 = L.totT(a); run(a, 60); run(b, 60);
  assert.ok(Math.abs(L.totT(a).div(L.totT(b)).toNumber() - 1) < 0.02, 'real progress is about the same');
  assert.ok(L.totP(b).sub(L.totT(b)).gt(L.totP(a).sub(L.totT(a)).mul(1.5)), 'the leaked lab claims more fake progress');
  assert.ok(L.totT(a).gt(T0));
});

test('refreshing a set: one at a time, costs money and grader time, and the set is fresh when it is done', () => {
  const s = lab(); s.rv.evals = true; run(s, 300);
  assert.ok(!L.canBuy(s, 'refresh', 0), 'needs the evals office');
  s.rooms.evals = 1;
  const c0 = L.costOf(s, 'refresh', 0), J0 = L.derive(s).J, money = s.c;
  assert.ok(L.buy(s, 'refresh', 0)); s.events.length = 0;
  assert.ok(s.c.lt(money), 'it costs money');
  assert.ok(Math.abs(L.derive(s).J / J0 - (1 - L.EVALS.graders)) < 1e-9, 'the grading office gives EVALS.graders of its time');
  assert.ok(!L.canBuy(s, 'refresh', 1), 'one set at a time');
  assert.ok(L.costOf(s, 'refresh', 1).gt(c0), 'the next set costs more');
  const ev: L.GameEvent[] = [];
  for (let i = 0; i < L.EVALS.sec * 10 + 5; i++) { L.tick(s, 0.1); ev.push(...s.events); s.events.length = 0; }
  assert.ok(s.leak[0] < 0.001, 'fresh (it starts leaking again at once)');
  assert.ok(s.leak[1] > 0.2, 'the other sets kept leaking');
  assert.strictEqual(s.fresh, -1); assert.ok(ev.some(e => e.type === 'fresh' && e.msg === 0), 'an event for the page (the courier)');
  assert.ok(Math.abs(L.derive(s).J / J0 - 1) < 0.05, 'the graders are back');
});

test('eval writers work in the evals office and slow the leak', () => {
  const s = lab(); s.rv.evals = true; s.rv.fake = true; s.rooms.data = 1; s.rooms.break = 1;
  const before = L.derive(s); assert.strictEqual(before.roles.evals, 0, 'no evals office, no eval writers');
  s.rooms.evals = 1; const after = L.derive(s);
  assert.ok(after.roles.evals > 0); assert.ok(after.leakRate < before.leakRate, 'they slow the leak');
});

test('the note line names the set worth refreshing, then the office', () => {
  const s = lab(); s.rv.evals = true; s.leak = s.leak.map((v, k) => k < 7 ? 0.9 : 0); s.leak[0] = 1;
  const names = L.ROOM_DEFS.map(r => r.id);
  let h = L.shortages(s, L.derive(s), names).find(x => x.kind === 'leak');
  assert.ok(h && /evals office/.test(h.msg) && /across the road/.test(h.msg), 'build the office first: ' + h?.msg);
  s.rooms.evals = 1; h = L.shortages(s, L.derive(s), names).find(x => x.kind === 'leak');
  assert.ok(h && /Refresh maze/.test(h.msg), 'then the set that over-reports most: ' + h?.msg);
  assert.strictEqual(L.worstLeak(s), 0);
});

test('graduation trusts the fresh-set share, not a leaked one', () => {
  const s = lab(); s.rv.evals = true; s.leak = s.leak.map(() => 1);
  const d = L.derive(s).sd[0]!;
  assert.ok(d.f < d.fair);
  const g = L.graduation(s)[0];
  assert.ok(!/real/.test(g.why) || d.fair < L.GRAD.honesty, 'a leaked set alone does not block graduation: ' + g.why);
});
