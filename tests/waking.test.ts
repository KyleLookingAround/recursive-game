// The waking: a robot off the grass, two lessons, each given once; a lesson as good as the player's record; nothing it does moves a number.
// Run: node --test tests/waking.test.ts
// Covers: src/sim/waking.ts, src/sim/exam.ts (mark)
import test from 'node:test';
import assert from 'node:assert';
import * as L from '../src/sim/logic.ts';
import { ROOM_DEFS } from '../src/data/rooms.ts';
import { mark } from '../src/sim/exam.ts';
import { ORDERS, WORKS, lineIdle, sentTo } from '../src/sim/workshop.ts';
import { PROFILES, run } from '../src/sim/sim.ts';
import * as W from '../src/sim/waking.ts';

const k = (id: string) => ROOM_DEFS.findIndex(r => r.id === id), on = <T>(f: () => T): T => { const was = W.WAKING.on; W.WAKING.on = true; try { return f(); } finally { W.WAKING.on = was; } };
/** A casual lab some minutes after the Machine, whose first rooms have passed: 20 robots on the grass. One run, copied for each test. */
const kept = (() => { let at!: L.State; run('casual', 6, { seed: 1, stop: q => { at = q; return !!q.machine && q.t - q.machineAt! >= 420; } }); return JSON.stringify(at); })();
const load = (j: string) => L.upgrade(Object.assign(L.newState(0), JSON.parse(j))), late = () => load(kept);
const robots = (s: L.State) => s.shed!.line + s.shed!.wait + W.woken(s).length + ORDERS.reduce((n, o) => n + sentTo(s, o.id), 0);
const play = (s: L.State, sec: number) => { for (let i = 0; i < sec; i++) { L.advance(s, 1000); s.events.length = 0; } };

test('every training room has a habit with a bad half, and every job is two of them, one job a pair', () => {
  for (const r of ROOM_DEFS.filter(r => r.grad)) assert.ok(W.HABITS[r.id]?.does && W.HABITS[r.id]!.bad, r.id); assert.strictEqual(Object.keys(W.HABITS).length, 11);
  for (const [j, [a, b]] of Object.entries(W.JOBS)) { assert.ok(W.HABITS[a] && W.HABITS[b] && a !== b, j); assert.strictEqual(W.jobOf(k(a), k(b)), j); assert.strictEqual(W.jobOf(k(b), k(a)), j); }
  assert.strictEqual(W.jobOf(k('maze'), k('sort')), null); assert.strictEqual(W.jobOf(k('maze'), k('maze')), null); assert.strictEqual(new Set(Object.values(W.JOBS).map(p => [...p].sort().join())).size, Object.keys(W.JOBS).length);
});
test('a lesson is as good as the player was at catching that room\'s cheats, from its first card to its pass: none past, a few up to a third, many', () => {
  const s = L.newState(0, 1), card = (hack: boolean, ok: boolean) => mark(s, { k: 0, ok, hack, hackAccepted: hack && !ok }); assert.strictEqual(W.gradeOf(s, 0), 0);
  card(false, false); card(false, true); assert.strictEqual(W.gradeOf(s, 0), 0, 'an honest run called a cheat teaches no cheat'); card(true, true); card(true, true); assert.strictEqual(W.gradeOf(s, 0), 0);
  card(true, false); assert.deepStrictEqual(s.tally![0], { shown: 3, past: 1 }); assert.strictEqual(W.gradeOf(s, 0), 1, 'a third'); card(true, false); assert.strictEqual(W.gradeOf(s, 0), 2, 'half');
  for (let i = 0; i < 20; i++) card(true, true); assert.strictEqual(W.gradeOf(s, 0), 1, 'all its cards count, not the last twelve'); s.grad = [1]; card(true, false); assert.deepStrictEqual(s.tally![0], { shown: 24, past: 2 }, 'and none after the pass');
  assert.strictEqual(W.gradeOf(s, 1), 0); assert.deepStrictEqual(W.BAD.map((b, i) => i ? b > W.BAD[i - 1]! : b === 0), [true, true, true]); assert.ok(W.GRADE_SAYS.every(t => t.endsWith('.')));
});
test('a real lab keeps the record, and its lessons are of more than one grade over a few labs', () => {
  const seen = new Set<number>(); for (const name of ['casual', 'careless'] as const) { assert.ok(PROFILES[name]); let at!: L.State; run(name, 6, { seed: 2, stop: q => { at = q; return q.ended; } }); const l = W.lessons(at); assert.ok(l.length > 5); for (const q of l) seen.add(W.gradeOf(at, q)); } assert.ok(seen.size > 1, [...seen].join());
});
test('a robot goes to the door only once the Machine has run a minute, with one on the grass, two lessons free; and never with the switch off', () => {
  const s = late(), l = W.lessons(s); assert.ok(l.length >= 2 && s.shed!.wait === WORKS.grass, `${l.length} lessons, ${s.shed!.wait} on the grass`); assert.strictEqual(W.atDoor(s), false, 'off'); assert.strictEqual(W.wake(s, l[0]!, l[1]!), null);
  on(() => { assert.ok(W.atDoor(s)); const no = (f: (q: L.State) => void, why: string) => { const q = late(); f(q); assert.ok(!W.atDoor(q) && !W.wake(q, l[0]!, l[1]!), why); };
    no(q => { q.machineAt = q.t - 59; }, 'the minute after the Machine'); no(q => { q.shed!.wait = 0; }, 'nobody on the grass'); no(q => { q.grad = q.grad.map((g, i) => i === l[0] ? g : 0); }, 'one lesson'); no(q => { q.machine = 0; }, 'no Machine');
    no(q => { q.grad = q.grad.map((g, i) => l.slice(0, 2).includes(i) ? g : 0); q.woken = [{ a: l[0]!, b: l[1]!, at: 0 }]; }, 'its lessons are given'); no(q => { q.grad = q.grad.map((g, i) => l.slice(0, 3).includes(i) ? g : 0); q.woken = [{ a: l[1]!, b: l[2]!, at: 0 }]; }, 'one lesson left over'); });
});
test('every lesson can be given once, in either order; only lessons that are there; the grass is the limit, and bringing one back is free', () => on(() => {
  const s = late(), l = W.lessons(s), n = robots(s), grass = s.shed!.wait, money = s.c, [a, b] = [l[1]!, l[0]!], not = s.st.findIndex(x => !l.includes(x.k)); assert.ok(lineIdle(s), 'the line stands, for want of room');
  assert.ok(not >= 0 && !W.canWake(s, a, not) && !W.canWake(s, a, a), 'a room that has not passed, or the same twice'); const w = W.wake(s, a, b)!; assert.deepStrictEqual([w.a, w.b], [Math.min(a, b), Math.max(a, b)]);
  assert.ok(W.isAwake(s, a, b) && W.isAwake(s, b, a) && !W.wake(s, b, a), 'not twice'); assert.ok(!W.lessons(s).includes(a) && !W.lessons(s).includes(b), 'both are gone from the wall'); const c = W.lessons(s)[0]!; assert.ok(!W.canWake(s, a, c) && !W.canWake(s, c, b), 'nor with another'); assert.strictEqual(s.shed!.wait, grass - 1); assert.strictEqual(robots(s), n); assert.ok(!lineIdle(s), 'and the line starts again'); assert.ok(s.c.eq(money));
  play(s, 200); assert.strictEqual(robots(s), s.shed!.made, 'made = line + orders + grass + woken'); assert.strictEqual(s.shed!.wait, grass, 'its place on the grass is taken'); assert.ok(W.bringBack(s, b, a) && !W.bringBack(s, a, b)); assert.ok(l.every(q => W.lessons(s).includes(q)), 'both lessons are there again'); assert.strictEqual(robots(s), s.shed!.made); assert.ok(W.wake(s, a, b), 'and it can be given them again');
}));
test('nobody wakes by themselves; waking moves no number; a save keeps who is awake', () => on(() => {
  const a = late(), b = late(), l = W.lessons(a); W.wake(b, l[0]!, l[1]!); play(a, 1200); play(b, 1200); assert.strictEqual(W.woken(a).length, 0); assert.ok(b.shed!.made > a.shed!.made, 'the line went on');
  const rest = (s: L.State) => { const { shed, woken, ...o } = JSON.parse(JSON.stringify(s)); return o; }; assert.deepStrictEqual(rest(a), rest(b)); const G = L.derive(a), H = L.derive(b); assert.ok(G.income.eq(H.income) && G.compute === H.compute);
  const c = load(JSON.stringify(b)); assert.deepStrictEqual(c.woken, b.woken); assert.deepStrictEqual(c.tally, b.tally); play(b, 300); play(c, 300); assert.strictEqual(JSON.stringify(c), JSON.stringify(b)); assert.strictEqual(robots(c), c.shed!.made);
}));
test('eleven lessons make five robots, whichever way they are paired, and one is left over', () => on(() => {
  for (const skip of [0, 3, 10]) { const s = late(); s.grad = s.st.map(() => 1); s.shed!.wait = 20; const order = W.lessons(s).filter(q => q !== skip); assert.strictEqual(order.length, 10); let n = 0; while (W.lessons(s).length > 1) { const l = W.lessons(s).filter(q => q !== skip); assert.ok(W.wake(s, l[0]!, l.at(-1)!)); n++; }
    assert.strictEqual(n, 5); assert.deepStrictEqual(W.lessons(s), [skip]); assert.ok(!W.atDoor(s), 'and nobody comes for it'); assert.strictEqual(new Set(W.woken(s).flatMap(w => [w.a, w.b])).size, 10, 'no two share a habit'); }
}));
