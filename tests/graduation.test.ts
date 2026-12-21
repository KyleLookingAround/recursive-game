// Graduation: a mature room loop leaves its room (docs/ideas/ROOM-LOOPS.md, owner idea 6).
// Run: node --test tests/graduation.test.ts   Covers: src/sim/logic.ts (GRAD, graduation, graduate, derive, tick)
import test from 'node:test';
import assert from 'node:assert';
import * as L from '../src/sim/logic.ts';
import { D } from '../src/sim/num.ts';

/** A lab with every room built and looping at depth 10, honest, calm for ten minutes, and rich. */
const lab = () => { const s = L.newState(0, 1); s.rooms.servers = 1; s.racks = 12; s.engineers = 2; s.tier = 6; s.graders = 6; s.gens = 20; s.chillers = 30;
  for (const x of s.st) { x.built = true; x.auto = 3; x.T = D(1e19); x.P = D(1e19); x.agents = 2; }
  s.t = 1000; s.calmAt = 0; s.c = D(1e30); return s; };

test('a room graduates only at full depth, honest, calm, and by the player\'s choice', () => {
  const s = lab(); assert.ok(L.graduation(s)[0].can, L.graduation(s)[0].why);
  const shallow = lab(); shallow.st[0].T = D(1e10); assert.ok(/depth/.test(L.graduation(shallow)[0].why));
  const stormy = lab(); stormy.calmAt = 900; assert.ok(/collapsed/.test(L.graduation(stormy)[0].why));
  const poor = lab(); poor.c = D(1); assert.ok(L.graduation(poor)[0].ready && !L.graduation(poor)[0].can);
  for (let i = 0; i < 100; i++) L.tick(s, 0.1); assert.ok(!s.grad[0], 'never automatic');
});

test('Code repair graduates at its own depth (round 7, finding 7); the rest at full depth', () => {
  const k = L.GRAD_K.ci, s = lab(); s.machine = 1; assert.strictEqual(L.gradDepth(k), 6); assert.strictEqual(L.gradDepth(0), L.LOOP.max);
  s.st[k].T = D(1e11); s.st[0].T = D(1e11); // depth 6
  assert.ok(L.graduation(s)[k].ready, L.graduation(s)[k].why); assert.ok(/depth 6 of 10/.test(L.graduation(s)[0].why), L.graduation(s)[0].why);
  s.st[k].T = D(1e9); assert.ok(/depth 5 of 6/.test(L.graduation(s)[k].why), L.graduation(s)[k].why);
});

test('only one room graduates before the Machine', () => {
  const s = lab(); assert.ok(L.graduate(s, 4)); assert.ok(!L.graduate(s, 3)); assert.ok(/only one/.test(L.graduation(s)[3].why));
  s.machine = 1; s.t += L.GRAD.gap; assert.ok(L.canGraduate(s, 3));
});

test('one graduation at a time: the next waits while the lab settles the last one in (founder brief 5 of 21 Dec, 12:11)', () => {
  const s = lab(); s.machine = 1; assert.ok(L.graduate(s, 4));
  assert.ok(!L.canGraduate(s, 3) && /settling in the last one \(4 min\)/.test(L.graduation(s)[3].why), L.graduation(s)[3].why);
  s.t += L.GRAD.gap - 1; assert.ok(!L.graduate(s, 3), 'not a second early');
  s.t += 1; assert.ok(L.graduate(s, 3), 'then the next');
  assert.ok(L.GRAD.gap >= 180, 'shows at least 3 minutes apart');
});

test('what each graduation gives, and what it costs', () => {
  const base = L.derive(lab());
  const fab = lab(); L.graduate(fab, 4); const Gf = L.derive(fab);
  assert.ok(Gf.compute > 1.5 * base.compute && Gf.eDemand > base.eDemand, 'the fab: compute x2, and it draws power');
  assert.ok(Gf.sd[4]!.pressure < base.sd[4]!.pressure, 'Circuits stops adding loop pressure in the room');
  const crew = lab(); L.graduate(crew, 3); assert.ok(L.costOf(crew, 'serverRoom').lt(L.costOf(lab(), 'serverRoom')), 'the crew builds cheaper');
  const wet = lab(); L.graduate(wet, 5); const Gw = L.derive(wet); assert.ok(Gw.groundRate > base.groundRate && Gw.wDemand > base.wDemand, 'the wet lab grounds and drinks');
  const proof = lab(); L.graduate(proof, 2); const Gp = L.derive(proof); assert.ok(Gp.sd[7]!.S > base.sd[7]!.S && Gp.sd[0]!.S === base.sd[0]!.S, 'the proof checker judges maths-like rooms');
  const pipe = lab(); L.graduate(pipe, 1); assert.ok(L.derive(pipe).sd[0]!.pressure > base.sd[0]!.pressure, 'the pipeline can be contaminated');
  const kern = lab(); L.graduate(kern, 7); assert.ok(L.derive(kern).demand < base.demand, 'every rack runs the new kernels');
  const studio = lab(); L.graduate(studio, 6); assert.ok(L.derive(studio).dNeed < base.dNeed, 'the studio makes data');
});

test('the Mazes sub-lab improves itself and feeds Mazes', () => {
  const s = lab(); L.graduate(s, 0); assert.ok(s.subT.gt(0));
  const T0 = s.st[0].T, sub0 = s.subT; for (let i = 0; i < 600; i++) { L.tick(s, 0.1); s.events.length = 0; }
  assert.ok(s.subT.gt(sub0), 'the sub-lab grows'); assert.ok(L.derive(s).sub.up.gt(0) && s.st[0].T.gt(T0));
});

test('after the Machine a room ready to graduate is named on the note line, in its turn (round 9, finding 4)', () => {
  const names = L.ROOM_DEFS.map((r, k) => 'Room' + k);
  const s = lab(); s.machine = 1; assert.ok(L.graduate(s, 0));
  assert.strictEqual(L.nextGoal(s, names), null, 'nothing ready while the lab settles the last one in');
  s.t += L.GRAD.gap; const g = L.nextGoal(s, names);
  assert.ok(g && /^Next goal: graduate Room1, \$/.test(g), String(g));
  const at: Record<string, number> = {}, list = L.shortages(s, L.derive(s), names);
  assert.ok(list.some(x => x.kind === 'goal'), 'the goal is on the list, whatever else is short: ' + list.map(x => x.kind));
  let seen = 0; for (let t = 0; t < 900; t++) if (L.nextHint(list, at, s.t + t)?.kind === 'goal') seen++;
  assert.ok(seen >= 3, 'named every ' + L.SLIP.every + ' s: ' + seen + ' times in 15 min');
});
