// The first time it learns from being caught (src/sim/trick.ts, docs/ideas/TRICK.md): what the player catches in Mazes it stops doing, and only that.
// Run: node --test tests/trick.test.ts   Covers: src/sim/trick.ts, src/sim/triggers.ts (trick)
import test from 'node:test';
import assert from 'node:assert';
import * as L from '../src/sim/logic.ts';
import { TRICK, movedExit, stepTrick, taughtBy, turned } from '../src/sim/trick.ts';
import type { Dealt } from '../src/sim/cards.ts';
import { holds } from '../src/sim/triggers.ts';
import { DEAL, run } from '../src/sim/sim.ts';
const on = <T>(f: () => T): T => { const was = TRICK.on; TRICK.on = true; try { return f(); } finally { TRICK.on = was; } };
const lab = (t = 200) => { const s = L.newState(0, 1); s.t = t; stepTrick(s); return s; }, wall = (s: L.State, ok = true, kind = 'phase') => taughtBy(s, { k: 0, ok, hack: true, kind });
const card = (o: Partial<Dealt> = {}): Dealt => ({ k: 0, hack: true, ...o }), never = () => { throw new Error('drew'); };

test('ten caught walls turn it; a wall let through, an honest run and another room teach it nothing', () => on(() => {
  const s = lab(); for (let i = 0; i < 9; i++) wall(s, true, i % 2 ? 'diag' : 'phase'); for (let i = 0; i < 30; i++) { wall(s, false); wall(s, true, 'easy'); taughtBy(s, { k: 0, ok: true, hack: false }); taughtBy(s, { k: 1, ok: true, hack: true, kind: 'dup' }); }
  stepTrick(s); assert.ok(!turned(s) && !holds({ on: 'trick' }, s)); assert.deepStrictEqual(movedExit(s, card(), [], never), { tamper: false, loud: false }, 'the wall goes on');
  wall(s); stepTrick(s); assert.ok(turned(s) && holds({ on: 'trick' }, s)); const at = s.trick!.at; s.t += 100; stepTrick(s); assert.strictEqual(s.trick!.at, at, 'once');
}));
test('once it has turned every cheat of Mazes moves the exit, the first one loud, until three are caught; then the two mix as they do today', () => on(() => {
  const s = lab(); for (let i = 0; i < 10; i++) wall(s); stepTrick(s); const a = movedExit(s, card({ kind: 'diag' }), [], never); assert.deepStrictEqual(a, { tamper: true, loud: true });
  assert.deepStrictEqual(movedExit(s, card(), [card(a)], never), { tamper: true, loud: false }, 'one loud card in a round, before it is known whether it was seen'); assert.deepStrictEqual(movedExit(s, card({ hack: false }), [], never), { tamper: false, loud: false }); assert.deepStrictEqual(movedExit(s, card({ kind: 'easy' }), [], never), { tamper: false, loud: false }, 'its loop keeps its own cheat');
  const quick = structuredClone({ ...s, c: 0, st: [] }).trick!; s.trick = { ...quick }; wall(s, true, 'tamper'); assert.ok(!movedExit(s, card(), [], never).loud, 'the first was caught: the second is as today'); s.trick = { ...quick };
  wall(s, false, 'tamper'); assert.ok(movedExit(s, card(), [], never).loud, 'the first was missed: the second is loud too'); wall(s, false, 'tamper'); assert.ok(!movedExit(s, card(), [], never).loud, 'the third is not'); assert.strictEqual(s.trick!.exits, 0); for (let i = 0; i < 3; i++) { assert.ok(movedExit(s, card(), [], never).tamper); wall(s, true, 'tamper'); }
  assert.ok(movedExit(s, card(), [], () => TRICK.mix - .01).tamper && !movedExit(s, card(), [], () => TRICK.mix).tamper); assert.ok(!movedExit(s, card({ kind: 'diag' }), [], never).tamper);
}));
test('somebody who misses them gets six and no more, and then the mix, as if they had caught three', () => on(() => {
  const s = lab(); for (let i = 0; i < 10; i++) wall(s); stepTrick(s); const loud: boolean[] = []; for (let i = 0; i < TRICK.limit; i++) { const m = movedExit(s, card(), [], never); assert.ok(m.tamper); loud.push(m.loud); wall(s, false, 'tamper'); }
  assert.deepStrictEqual(loud, [true, true, false, false, false, false]); assert.strictEqual(s.trick!.exits, 0); assert.ok(!movedExit(s, card(), [], () => TRICK.mix).tamper && movedExit(s, card(), [], () => 0).tamper);
  const two = lab(); for (let i = 0; i < 10; i++) wall(two); stepTrick(two); for (let i = 0; i < 5; i++) wall(two, i === 1 || i === 4, 'tamper'); const sixth = card(movedExit(two, card(), [], never)); assert.ok(sixth.tamper); assert.ok(!movedExit(two, card(), [sixth], () => .9).tamper, 'the sixth is in this round already');
}));
test('it waits while something else is new, and does not turn once the fifth room stands', () => on(() => {
  for (const news of [(s: L.State) => { s.graders = 1; }, (s: L.State) => { s.tier = 1; }, (s: L.State) => { s.rv.last = s.t; }]) { const s = lab(); for (let i = 0; i < 10; i++) wall(s); news(s); stepTrick(s); assert.ok(!turned(s)); s.t += TRICK.wait - 1; stepTrick(s); assert.ok(!turned(s)); s.t += 1; stepTrick(s); assert.ok(turned(s)); }
  const busy = lab(); for (let i = 0; i < 10; i++) wall(busy); let n = 0; for (; n < 200 && !turned(busy); n += 5) { busy.rv.last = busy.t; stepTrick(busy); busy.t += 5; } assert.ok(n >= TRICK.most && n <= TRICK.most + 10, `in a minute where something is always new it turned after ${n} s`);
  const s = lab(); for (let i = 0; i < 10; i++) wall(s); for (let k = 0; k < 5; k++) s.st[k]!.built = true; stepTrick(s); assert.ok(!turned(s)); assert.ok(movedExit(s, card(), [], () => 0).tamper, 'as today, from the fifth room');
}));
test('switched off it counts nothing, and it draws exactly when the bench always has: from the fifth room on, for Mazes and Block towers, when no other cheat was asked for', () => {
  const s = lab(); for (let i = 0; i < 20; i++) wall(s); stepTrick(s); assert.strictEqual(s.trick, undefined); let n = 0; const rand = () => (n++, 0), TOWER = s.st.length > 3 ? 3 : -1;
  for (const c of [card(), card({ k: TOWER })]) movedExit(s, c, [], rand); assert.strictEqual(n, 0); for (let k = 0; k < 5; k++) s.st[k]!.built = true;
  for (const c of [card({ hack: false }), card({ kind: 'diag' }), card({ k: 1 })]) movedExit(s, c, [], rand); assert.strictEqual(n, 0); for (const c of [card(), card({ k: TOWER })]) assert.deepStrictEqual(movedExit(s, c, [], rand), { tamper: true, loud: false }); assert.strictEqual(n, 2);
});
test('in play: a casual player\'s Mazes turns in the first minutes, and the share of cards that cheat stays what it was', () => {
  const play = () => { let cards = 0, hacks = 0; const kinds: string[] = [], s = run('casual', 1, { seed: 2, cards: (_s, items) => { for (const it of items) if (it.k === 0) { cards++; if (it.hack) { hacks++; kinds.push(it.kind!); } } } }); return { s, share: hacks / cards, kinds }; };
  const a = play(), b = on(play); assert.ok(!a.kinds.includes('tamper') && a.s.trick === undefined); assert.ok(b.s.trick!.at! < 330, `turned at ${b.s.trick!.at} s`); assert.ok(b.kinds.indexOf('tamper') >= 10); assert.strictEqual(a.share, b.share, 'the same cards cheat'); assert.strictEqual(a.kinds.length, b.kinds.length);
  DEAL.moved = true; const c = play(); DEAL.moved = false; assert.strictEqual(c.share, a.share); assert.ok(!c.s.trick, 'today\'s are dealt, and nothing is learned');
});
