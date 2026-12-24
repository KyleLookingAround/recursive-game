// The orange tag's words (docs/design/PANELS.md, "The tag"): it says why, not what, in four words at most, for everything the lab
// can buy; it is orange only with the money in hand; and it is never at the Machine, in your office or on a plot.
// Run: node --test tests/tag.test.ts
// Covers: src/ui/tag.ts
import test from 'node:test';
import assert from 'node:assert';
import * as L from '../src/sim/logic.ts';
import { D } from '../src/sim/num.ts';
import { ROOMUPS, STATION_UPS } from '../src/sim/offers.ts';
const g = globalThis as any; g.window = g; g.document = g.document || { getElementById: () => null, documentElement: { style: { setProperty() {} } }, addEventListener() {} };
const { setS } = await import('../src/ui/state.ts'), { WHY, WHY_AUTO, inTime, tagOf } = await import('../src/ui/tag.ts');

const LONGEST = (w: string) => w.replace('{room}', 'Protein folding');
const G = (income: number) => ({ income: D(income) }) as L.Derived;
test('everything a room other than the Machine\'s sells has a reason, in four words at most, which is not its name', () => {
  const ids = [...STATION_UPS, ...Object.entries(ROOMUPS).filter(([r]) => r !== 'hall').flatMap(([, u]) => u)]; assert.ok(ids.length > 15);
  for (const id of new Set(ids)) { const w = WHY[id]; assert.ok(w, id + ' has no reason'); assert.ok(LONGEST(w!).split(' ').length <= 4, id + ': "' + w + '" is over four words'); const n = L.BUY[id]!.name; assert.ok(w !== n, id + ' says its own name'); }
  for (const id of Object.keys(WHY)) assert.ok(ids.includes(id), id + ' is sold nowhere');
  assert.strictEqual(WHY_AUTO.length, L.AUTO.length); for (const w of WHY_AUTO) { const l = LONGEST(w); assert.ok(l.split(' ').length <= 4 && l.length <= 32, l); }
});
test('orange with the money in hand; until then the share saved and the time; in the same words', () => {
  const s = L.newState(0, 1); setS(s); const st = { long: '', short: '', at: 'grading', btn: 'u_tier' };
  s.c = D(6e6); assert.deepStrictEqual(tagOf(st, D(6e6), G(1e4)), { id: 'grading', text: 'Graders judge faster\n$6.00M', ok: true, share: 1, btn: 'u_tier' });
  s.c = D(3e6); const t = tagOf(st, D(6e6), G(1e5))!; assert.strictEqual(t.text, 'Graders judge faster\n$6.00M in 30 s'); assert.ok(!t.ok && Math.abs(t.share - .5) < 1e-9);
  assert.strictEqual(tagOf(st, D(6e6), G(0))!.text, 'Graders judge faster\n$6.00M', 'no time when no money comes'); assert.strictEqual(tagOf(st, D(6e6), G(-5))!.ok, false);
  assert.strictEqual(tagOf({ ...st, at: 's0', btn: 'aBtn' }, D(10), G(1))!.text, 'Mazes runs itself\n$10');
});
test('no tag for a step that buys nothing, a level to reach, a plot, your office or the Machine', () => {
  const s = L.newState(0, 1); setS(s); s.c = D(1e30); const st = { long: '', short: '', at: 'grading', btn: 'u_tier' }, none = (x: object, c = D(1)) => assert.strictEqual(tagOf({ ...st, ...x }, c, G(1)), null, JSON.stringify(x));
  assert.strictEqual(tagOf(null, null, G(1)), null); none({ btn: undefined }); none({ need: 15 }); none({ at: 'data', btn: 'siteBtn' }); none({ at: 'office', btn: 'bReal' }); none({ at: 'hall', btn: 'u_improve' });
});
test('a time is short, and never a promise further than an hour', () => { assert.deepStrictEqual([0.2, 23, 59.5, 60, 61, 3599, 3600, Infinity].map(inTime), [' in 1 s', ' in 23 s', ' in 60 s', ' in 1 min', ' in 2 min', ' in 60 min', '', '']); });
