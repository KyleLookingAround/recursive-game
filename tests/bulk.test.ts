// Buying in tens: when a press buys ten, the top-up to a whole ten, and that it never does more than single presses would.
// Run: node --test tests/bulk.test.ts
// Covers: src/sim/logic.ts (bulk, buyMany). tests/ui_check.py (buy_tens) presses the row.
import test from 'node:test';
import assert from 'node:assert';
import * as L from '../src/sim/logic.ts';
import { D } from '../src/sim/num.ts';

const lab = () => { const s = L.newState(0, 1); s.rv.graders = 1 as never; s.rooms.servers = true as never; s.rlvl.grading = 9; s.rlvl.servers = 9; s.graders = 7; s.racks = 20; return s; };
const price = (s: L.State, id: string, n: number) => { let c = D(0); const t = { ...s, st: s.st.map(x => ({ ...x })), rlvl: { ...s.rlvl }, events: [] } as L.State; for (let i = 0; i < n; i++) { c = c.add(L.costOf(t, id)); L.BUY[id].buy(t, null as never); } return c; };

test('ten at a time from the moment the purse holds ten times the next ten, and not before', () => {
  const s = lab(), at = price(s, 'racks', 10).mul(10);
  s.c = at.mul(0.999); assert.strictEqual(L.bulk(s, 'racks').n, 1);
  s.c = at.mul(1.001); assert.strictEqual(L.bulk(s, 'racks').n, 10);
});
test('the first press tops up to a whole ten, then tens; each item for itself', () => {
  const s = lab(); s.c = price(s, 'graders', 10).mul(1e4);
  const b = L.bulk(s, 'graders'); assert.strictEqual(b.n, 3); assert.ok(b.cost.sub(price(s, 'graders', 3)).abs().lt(1e-6));
  const c = s.c; assert.strictEqual(L.buyMany(s, 'graders', undefined, b.n), 3); assert.strictEqual(s.graders, 10); assert.ok(c.sub(s.c).sub(b.cost).abs().lt(1e-3), 'it charges what it showed');
  assert.strictEqual(L.bulk(s, 'graders').n, 10);
  s.c = L.costOf(s, 'racks').mul(1.5); assert.strictEqual(L.bulk(s, 'racks').n, 1);
});
test('never more than there is room for, and looking changes nothing', () => {
  const s = lab(); s.graders = L.cap.graders(s) - 4; s.graders -= s.graders % 10 === 0 ? 1 : 0; s.c = D(1e30);
  const left = L.cap.graders(s) - s.graders, want = 10 - s.graders % 10, was = JSON.stringify(s);
  assert.strictEqual(L.bulk(s, 'graders').n, Math.max(1, Math.min(left, want))); assert.strictEqual(JSON.stringify(s), was);
});
test('steps of the story go one at a time', () => {
  const s = lab(); s.c = D('1e300'); for (const id in L.BUY) { const u = L.BUY[id]; if (u.st) continue; if (u.era || L.BULK.single.includes(id)) assert.strictEqual(L.bulk(s, id).n, 1, id); }
});
