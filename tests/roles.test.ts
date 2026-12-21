// Researchers move to new roles as agents take their runs, and each role does something real.
// Run: node --test tests/roles.test.ts   Covers: src/sim/logic.ts (roles, roleCount, derive)
import test from 'node:test';
import assert from 'node:assert';
import * as L from '../src/sim/logic.ts';

const lab = () => { const s = L.newState(0, 1); s.rv.fake = true; s.rv.evals = true; s.rooms.data = 1; s.rooms.break = 1; s.rooms.evals = 1;
  for (const k of [0, 1, 2]) { s.st[k].built = true; s.st[k].res = 8; s.st[k].lvl = 3; } return s; };

test('no automation: everyone runs training by hand', () => {
  const s = lab(); assert.strictEqual(L.roleCount(s).runs, 24);
  assert.strictEqual(L.roles(s).length, L.researchers(s), 'one entry per researcher');
});

test('automation frees researchers into every open role', () => {
  const s = lab(); for (const k of [0, 1, 2]) s.st[k].auto = 3;
  const c = L.roleCount(s);
  assert.ok(c.runs <= 3, 'a looping room keeps about one in ten on hand runs');
  for (const r of ['grading', 'redteam', 'evals', 'curating', 'interp', 'mentoring'] as const) assert.ok(c[r] > 0, r + ' gets people');
  assert.strictEqual(c.watching, 0, 'watching opens with the Machine');
  s.rooms.evals = 0; assert.strictEqual(L.roleCount(s).evals, 0, 'writing evals is the evals division\'s work: it opens with the evals office');
  s.machine = 1; assert.strictEqual(L.roleCount(s).runs, 0); assert.ok(L.roleCount(s).watching > 0);
});

test('the roles change the numbers', () => {
  const s = lab(); for (const k of [0, 1, 2]) s.st[k].auto = 3;
  const G = L.derive(s), base = L.newState(0, 1); Object.assign(base, JSON.parse(JSON.stringify(s))); L.reviveNums(base);
  for (const x of base.st) x.res = 0; const B = L.derive(base);
  assert.ok(G.J > B.J, 'grading adds judged runs'); assert.ok(G.leakRate < B.leakRate, 'eval writers slow the leak');
  assert.ok(G.sd[0]!.pressure < B.sd[0]!.pressure, 'red-teaming lowers pressure'); assert.ok(G.curTB > B.curTB, 'curating adds data');
  assert.ok(G.groundRate > B.groundRate, 'interpretability earns grounding');
});
