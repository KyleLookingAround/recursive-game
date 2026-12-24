// The robot workshop (docs/founder/PLAN.md, part 3): what it costs and when it opens, robots made while playing and from banked
// time, the first four on the line, the pairs of orders, what a finished one gives, and no robot ever lost or made up.
// Run: node --test tests/workshop.test.ts
// Covers: src/sim/workshop.ts, src/sim/logic.ts (derive, tick, BEATS, reviveNums), src/sim/sim.ts (point)
import test from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as L from '../src/sim/logic.ts';
import type { State } from '../src/sim/logic.ts';
import { ORDERS, WORKS, buildShed, builtGain, canShed, firstOut, lineIdle, lineRate, machineLearns, nextRobot, onOffer, orderDone, orderOf, pointAt, sentTo, shedOpen } from '../src/sim/workshop.ts';
import type { OrderId } from '../src/sim/workshop.ts';
import { accrue, newBank, spend } from '../src/ui/bank.ts';
import { nonFinite } from '../src/sim/sim.ts';
import { holds } from '../src/sim/triggers.ts';

/** The 90-minute fixture with Mazes' exam passed `ago` seconds ago and no shed yet. */
const lab = (ago = 0): State => { const o = JSON.parse(readFileSync(fileURLToPath(new URL('./saves/v19-90m.json', import.meta.url)), 'utf8')) as { s: State };
  const s = L.upgrade(Object.assign(L.newState(0), o.s)); delete s.shed; delete s.rv.shed; s.grad[0] = 1; s.job = { at: s.t - ago, wait: 120, n: 1, right: 3 }; s.rv.last = -1e9; s.events.length = 0; return s; };
/** Plays `sec` seconds; returns what happened. */
const play = (s: State, sec: number) => { const E: State['events'] = []; for (let i = 0; i < sec; i++) { L.advance(s, 1000); E.push(...s.events); s.events.length = 0; } return E; };
const load = (s: State): State => L.upgrade(Object.assign(L.newState(0), JSON.parse(JSON.stringify(s))));
/** A lab whose shed stands since now. */
const works = () => { const s = lab(WORKS.after); play(s, 2); s.c = s.shed!.price; assert.ok(buildShed(s)); s.events.length = 0; return s; };
/** Every robot is somewhere: on the line, in an order or on the grass. */
const whole = (s: State) => { const w = s.shed!, sent = ORDERS.reduce((a, o) => a + sentTo(s, o.id), 0);
  assert.strictEqual(w.made, w.line + sent + w.wait); assert.ok(w.line <= WORKS.crew && w.wait <= WORKS.grass && w.part >= 0 && w.part < 1); for (const o of ORDERS) assert.ok(sentTo(s, o.id) <= o.need); };
const robots = (s: State, n: number) => { const to = s.shed!.made + n; for (let i = 0; s.shed!.made < to; i++) { assert.ok(i < 1e5); play(s, 1); whole(s); } };

test('the ground opens five minutes after Mazes passes, for five minutes of the lab\'s income, and the price stays', () => {
  const s = lab(); play(s, WORKS.after - 5); assert.ok(!s.shed && !s.rv.shed); const E = play(s, 10);
  assert.ok(E.some(e => e.type === 'reveal' && e.msg === 'shed') && shedOpen(s)); const p = s.shed!.price, five = L.derive(s).income.mul(300);
  assert.ok(p.div(five).toNumber() > .9 && p.div(five).toNumber() < 1.1, p + ' against ' + five); play(s, 300); assert.ok(s.shed!.price.eq(p));
  s.c = p.mul(.99); assert.ok(!canShed(s) && !buildShed(s)); s.c = p; assert.ok(buildShed(s) && s.c.eq(0) && !shedOpen(s) && !buildShed(s), 'once');
});
test('no exam, no ground; and never while an audit holds the income back', () => {
  const s = lab(); delete s.job; play(s, 600); assert.ok(!s.shed && !s.rv.shed);
  const a = lab(WORKS.after); a.pause = 20; play(a, 15); assert.ok(!a.shed); play(a, 10); assert.ok(a.shed!.price.gt(1e3));
});
test('the first robot takes four minutes; the first four stay and each makes the line 35% faster', () => {
  const s = works(); assert.strictEqual(nextRobot(s), 240); const at: number[] = [s.t]; for (let i = 0; i < 6; i++) { robots(s, 1); at.push(s.t); }
  const took = at.slice(1).map((t, i) => t - at[i]!), want = [0, 1, 2, 3, 4, 4].map(n => 240 / Math.pow(1.35, n));
  took.forEach((t, i) => assert.ok(Math.abs(t - want[i]!) <= 2, 'robot ' + (i + 1) + ': ' + t + ' s, not ' + want[i]));
  assert.strictEqual(s.shed!.line, 4); assert.strictEqual(s.shed!.wait, 2);
});
test('with nothing chosen robots wait on the grass until it is full; then they walk to what is chosen', () => {
  const s = works(); play(s, 4 * 3600); whole(s); assert.strictEqual(s.shed!.wait, WORKS.grass); assert.ok(lineIdle(s) && nextRobot(s) === Infinity); const made = s.shed!.made;
  assert.ok(pointAt(s, 'jetty')); whole(s); assert.strictEqual(s.shed!.wait, WORKS.grass - 3); assert.ok(orderDone(s, 'jetty') && s.shed!.on === undefined); robots(s, 1); assert.strictEqual(s.shed!.made, made + 1);
});
test('orders come in pairs: the other one stays on offer, and the next pair waits for both', () => {
  const s = works(), ids = () => onOffer(s).map(o => o.id); assert.deepStrictEqual(ids(), ['jetty', 'canopy']); assert.ok(!pointAt(s, 'maze'));
  assert.ok(pointAt(s, 'canopy') && !pointAt(s, 'canopy')); robots(s, 5); assert.strictEqual(sentTo(s, 'canopy'), 1);
  assert.ok(pointAt(s, 'jetty')); robots(s, 1); assert.strictEqual(sentTo(s, 'canopy'), 1, 'what it has had it keeps'); assert.ok(pointAt(s, 'canopy')); robots(s, 2);
  assert.ok(orderDone(s, 'canopy')); assert.deepStrictEqual(ids(), ['jetty']); assert.ok(!pointAt(s, 'canopy')); pointAt(s, 'jetty'); robots(s, 2); assert.deepStrictEqual(ids(), ['maze', 'glasshouse']);
  pointAt(s, 'maze'); robots(s, 10); pointAt(s, 'glasshouse'); robots(s, 10); assert.deepStrictEqual(ids(), [], 'nothing else is open yet'); assert.ok(!pointAt(s, 'tower'));
  opened(['tower'], () => { assert.deepStrictEqual(ids(), ['tower'], 'one alone is fine'); pointAt(s, 'tower'); robots(s, 20); assert.deepStrictEqual(ids(), []); });
});
/** Runs `f` with more things open to build. */
const opened = (ids: OrderId[], f: () => void) => { const was = WORKS.open; WORKS.open = [...was, ...ids]; try { f(); } finally { WORKS.open = was; } };
test('what opens later takes its place in the order: the station beside or after the tower, then the clinic and the school', () => {
  const s = works(), ids = () => onOffer(s).map(o => o.id); s.shed!.sent = { jetty: 3, canopy: 3, maze: 10, glasshouse: 10 };
  opened(['tower', 'station'], () => assert.deepStrictEqual(ids(), ['tower', 'station'])); s.shed!.sent.tower = 20; assert.deepStrictEqual(ids(), []);
  opened(['tower', 'station', 'clinic', 'school'], () => { assert.deepStrictEqual(ids(), ['station']); s.shed!.sent.station = 20; assert.deepStrictEqual(ids(), ['clinic', 'school']); });
});
test('once its ground is free, robots with nothing chosen build the great hall; an order tapped comes first; it is never on offer', () => {
  const s = works(); play(s, 3600); const w = s.shed!, was = w.wait; assert.ok(was > 0 && sentTo(s, 'greathall') === 0);
  opened(['greathall'], () => { play(s, 1); whole(s); assert.strictEqual(sentTo(s, 'greathall'), was, 'those on the grass go too'); assert.strictEqual(w.wait, 0); assert.ok(!onOffer(s).some(o => o.id === 'greathall') && !pointAt(s, 'greathall'));
    pointAt(s, 'jetty'); robots(s, 3); assert.ok(orderDone(s, 'jetty')); assert.strictEqual(sentTo(s, 'greathall'), was); robots(s, 1); assert.strictEqual(sentTo(s, 'greathall'), was + 1);
    const m = builtGain(s), E = play(s, 41 * 73); whole(s); assert.ok(orderDone(s, 'greathall')); assert.strictEqual(E.filter(e => e.type === 'order').length, 1); assert.ok(Math.abs(builtGain(s) / m - 1.02) < 1e-9); assert.ok(w.wait > 0, 'then they wait'); });
});
test('both of a pair ask as many robots and pay the same: 1, 2, 3 and 3% on the rooms that improve themselves, half of it before the Machine, and nothing else', () => {
  for (const p of [0, 1, 2, 3]) { const [a, b] = ORDERS.filter(o => o.pair === p); assert.strictEqual(a!.need, b!.need); assert.strictEqual(a!.gain, b!.gain); }
  const s = works(), G = L.derive(s), k = s.st.findIndex(x => x.auto >= 3); assert.ok(k >= 0);
  for (const id of ['jetty', 'canopy'] as const) { s.shed!.sent = { [id]: 2 }; assert.strictEqual(builtGain(s), 1, 'not before it is finished'); s.shed!.sent = { [id]: 3 };
    const H = L.derive(s); assert.ok(Math.abs(H.sd[k]!.selfRate / G.sd[k]!.selfRate - 1.005) < 1e-9); assert.ok(H.income.eq(G.income)); assert.strictEqual(H.compute, G.compute); assert.strictEqual(H.sd[k]!.f, G.sd[k]!.f); }
  assert.ok(!s.machine); s.shed!.sent = Object.fromEntries(ORDERS.map(o => [o.id, o.need])); assert.ok(Math.abs(builtGain(s) - (1.005 * 1.01 * 1.015 * 1.015) ** 2 * 1.02) < 1e-9);
  s.machine = 1; assert.ok(Math.abs(builtGain(s) - (1.01 * 1.02 * 1.03 * 1.03) ** 2 * 1.04) < 1e-9, 'all of it once the Machine stands');
});
test('how long until a robot sets out is told exactly, and the line cannot make it a lie', () => {
  const s = works(); pointAt(s, 'jetty'); const said = [firstOut(s)], from = s.t; assert.ok(Math.abs(said[0]! - 720) < 15, 'about twelve minutes: ' + said[0]);
  while (!sentTo(s, 'jetty')) { play(s, 1); if (!sentTo(s, 'jetty')) { const left = firstOut(s); assert.ok(Math.abs(said.at(-1)! - left - 1) < .2, 'a second a second'); said.push(left); } }
  assert.ok(Math.abs(s.t - from - said[0]!) < 3, 'promised ' + said[0] + ', took ' + (s.t - from)); s.shed!.wait = 2; assert.strictEqual(firstOut(s), 0, 'one on the grass goes at once');
});
test('a finished order says so once', () => {
  const s = works(); pointAt(s, 'jetty'); const E = play(s, 1500); assert.deepStrictEqual(E.filter(e => e.type === 'order').map(e => e.msg), ['jetty']); assert.strictEqual(E.filter(e => e.type === 'robot').length, s.shed!.made);
});
test('a save in the middle of it loads as it was, and plays on the same', () => {
  const s = works(); pointAt(s, 'canopy'); robots(s, 5); play(s, 30); const o = load(s); assert.deepStrictEqual(JSON.parse(JSON.stringify(o.shed)), JSON.parse(JSON.stringify(s.shed))); assert.ok(o.shed!.price.eq(s.shed!.price));
  play(s, 900); play(o, 900); whole(o); assert.strictEqual(JSON.stringify(o), JSON.stringify(s)); assert.deepStrictEqual(nonFinite(o), []);
});
test('time away is banked and spent: the same robots as the same time played', () => {
  const a = works(), b = load(a); pointAt(a, 'jetty'); pointAt(b, 'jetty'); play(a, 1800);
  const bank = newBank(0); assert.strictEqual(b.shed!.made, 0); accrue(bank, 1e9); bank.bank = 1800 - 1800 / 20; for (let t = 0; t < 1800 / 20; t++) L.advance(b, spend(bank, 1, 20) * 1000);
  whole(b); assert.ok(Math.abs(a.t - b.t) < .2); assert.strictEqual(b.shed!.made, a.shed!.made); assert.deepStrictEqual(b.shed!.sent, a.shed!.sent);
});
test('the line goes no faster than four hands make it, and stands before the shed does', () => {
  const s = lab(WORKS.after); play(s, 60); assert.strictEqual(s.shed!.made + s.shed!.part, 0); assert.strictEqual(nextRobot(s), Infinity); s.shed!.at = 0; s.shed!.line = 4; assert.ok(Math.abs(1 / lineRate(s) - 72.26) < .01); assert.strictEqual(orderOf('maze').need, 10);
});
test('the Machine learns from what the robots built: said a few minutes after it was switched on, only if something stands, and the log says it once', () => {
  const s = works(), said = () => machineLearns(s), fires = () => holds({ on: 'machineLearns' }, s); s.shed!.sent = { jetty: 3 }; assert.ok(!said() && !fires(), 'no Machine');
  s.machine = 1; s.machineAt = s.t; assert.ok(!said(), 'its own scene'); s.t += WORKS.told - 1; assert.ok(!said()); s.t += 1; assert.ok(said() && fires()); s.shed!.sent = { jetty: 2 }; assert.ok(!said(), 'nothing finished'); s.shed!.sent = {}; assert.ok(!said());
});
