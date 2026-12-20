// The talent pool caps researcher hires: milestones grow it, fake progress shrinks it, and a full pool blocks the hire.
// Run: node --test tests/talent.test.ts   Covers: src/sim/logic.ts (talent, BUY.res)
import test from 'node:test';
import assert from 'node:assert';
import * as L from '../src/sim/logic.ts';
import { D } from '../src/sim/num.ts';

test('milestones grow the pool', () => {
  const s = L.newState(0, 1), a = L.talent(s).cap;
  s.st[1].built = true; s.rooms.servers = 1; s.st[0].auto = 2;
  assert.ok(L.talent(s).cap > a, 'a room, a facility and automation draw more researchers');
});

test('fake progress shrinks the pool', () => {
  const s = L.newState(0, 1); s.st[1].built = true; s.st[2].built = true; s.rooms.servers = 1;
  s.hon = 85; s.honT = 100; const honest = L.talent(s);
  s.hon = 50; const fake = L.talent(s);
  assert.strictEqual(honest.mult, 1, 'honesty 0.85 keeps the pool whole');
  assert.ok(fake.cap < honest.cap && fake.mult < 0.7, 'honesty 0.5 cuts it to about 65%');
});

test('a full pool blocks the hire and says why', () => {
  const s = L.newState(0, 1); s.rv.tapRoom = true; s.c = D(1e9); s.st[0].lvl = 10; // desks to spare, so the pool binds
  const cap = L.talent(s).cap; let n = 0;
  while (L.buy(s, 'res', 0) !== false && n < 50) n++;
  assert.ok(L.researchers(s) <= cap, 'never past the pool');
  const x = s.st[0];
  assert.ok(L.researchers(s) === cap && x.res < L.cap.res(x), 'the pool, not the desks, stopped the hiring');
  assert.ok(/talent pool/.test(L.BUY.res.desc(s, x, L.derive(s).sd[0]!)), 'the row says the pool is full');
});
