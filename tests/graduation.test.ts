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

test('one graduation at a time: the next ordered leaves once the lab has settled the last one in (founder brief 5 of 21 Dec, 12:11; review of 21 Dec, 20:00)', () => {
  const s = lab(); s.machine = 1; assert.ok(L.graduate(s, 4)); assert.ok(s.grad[4], 'the first leaves at once');
  const g = L.graduation(s)[3]; assert.ok(g.can && g.later, 'the next can be ordered now, to leave later');
  s.c = D(1e18); const c0 = s.c; assert.ok(L.graduate(s, 3)); assert.ok(s.c.lt(c0), 'paid when ordered'); assert.ok(!s.grad[3]); assert.deepStrictEqual(s.gradQ, [3]);
  assert.ok(L.graduation(s)[3].queued && !L.canGraduate(s, 3), 'not ordered twice'); assert.ok(L.graduate(s, 2)); assert.deepStrictEqual(s.gradQ, [3, 2]);
  s.events.length = 0; const at: [number, number][] = []; for (let i = 0; i < (2 * L.GRAD.gap + 5) * 10; i++) { L.tick(s, 0.1); for (const e of s.events) if (e.type === 'graduate') at.push([s.t, e.msg]); s.events.length = 0; }
  assert.deepStrictEqual(at.map(a => a[1]), [3, 2], 'in the order ordered');
  assert.ok(Math.abs(at[1][0] - at[0][0] - L.GRAD.gap) < 0.2, 'a gap apart: ' + (at[1][0] - at[0][0]));
  assert.ok(L.GRAD.gap >= 60, 'a show\'s length and a breath (about 90 s)');
});

test('a room graduates only while its held-out set is under EVALS.warn (founder review of 21 Dec, 20:00, call 3)', () => {
  const s = lab(); s.machine = 1; s.rv.evals = true; s.leak[5] = L.EVALS.warn + 0.01;
  const g = L.graduation(s)[5]; assert.ok(!g.can && g.leak && g.leakOnly && /leaked test/.test(g.why) && /keeps fresh/.test(g.why), g.why);
  s.leak[5] = L.EVALS.warn - 0.01; assert.ok(L.graduation(s)[5].can);
});

test('a late room needs less depth, so every room can graduate before Omega (founder review of 21 Dec, 20:00, call 1)', () => {
  const s = lab(); s.builtAt = [0, 600, 3600, 7200, 10800, 14400];
  assert.deepStrictEqual(s.builtAt.map((t, k) => L.gradDepth(k, s)), [10, 10, 8, 6, 4, 4]);
  s.builtAt[L.GRAD_K.ci] = 0; assert.strictEqual(L.gradDepth(L.GRAD_K.ci, s), 6, 'never past the room\'s own grad.depth');
});

test('what each graduation gives, and what it costs', () => {
  const base = L.derive(lab());
  const fab = lab(); L.graduate(fab, 4); const Gf = L.derive(fab);
  assert.ok(Gf.compute > 1.5 * base.compute && Gf.eDemand > base.eDemand, 'the fab: compute x2, and it draws power');
  assert.ok(Gf.sd[4]!.pressure < base.sd[4]!.pressure, 'Circuits stops adding loop pressure in the room');
  const crew = lab(); L.graduate(crew, 3); assert.ok(L.costOf(crew, 'serverRoom').lt(L.costOf(lab(), 'serverRoom')), 'the crew builds cheaper');
  const wet = lab(); L.graduate(wet, 5); const Gw = L.derive(wet); assert.ok(Gw.sd[0]!.S > base.sd[0]!.S && Gw.wDemand > base.wDemand, 'the wet lab checks every room\'s runs, and drinks');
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
  // the next room can be ordered while the lab settles the last one in (it waits in s.gradQ), so it is named at once; an ordered room is not
  const g = L.nextGoal(s, names); assert.ok(g && /^Next goal: graduate Room10, \$/.test(g), String(g));
  assert.ok(L.graduate(s, 10)); assert.deepStrictEqual(s.gradQ, [10]); assert.ok(!/Room(0|10),/.test(L.nextGoal(s, names) || ''), 'neither the settling room nor the ordered one: ' + L.nextGoal(s, names));
  const at: Record<string, number> = {}, list = L.shortages(s, L.derive(s), names);
  assert.ok(list.some(x => x.kind === 'goal'), 'the goal is on the list, whatever else is short: ' + list.map(x => x.kind));
  let seen = 0; for (let t = 0; t < 900; t++) if (L.nextHint(list, at, s.t + t)?.kind === 'goal') seen++;
  assert.ok(seen >= 3, 'named every ' + L.SLIP.every + ' s: ' + seen + ' times in 15 min');
});

test('the newest ready room is named first, and every graduation makes the next dearer, whichever room it is (founder review of 22 Dec, 01:30)', () => {
  const names = L.ROOM_DEFS.map((r, k) => 'Room' + k), s = lab(); s.machine = 1; s.builtAt = s.st.map((x, k) => k * 60); s.builtAt[3] = 5000;
  assert.strictEqual(L.newestFirst(s)[0], 3); assert.ok(/graduate Room3,/.test(L.nextGoal(s, names)!), 'the last built, not the last in the list');
  const c0 = L.gradCost(s); assert.ok(L.graduation(s).every(g => g.cost === c0), 'one price for every room');
  assert.ok(L.graduate(s, 3)); assert.strictEqual(L.gradCost(s), c0 * L.GRAD.costG); assert.ok(L.graduate(s, 5)); assert.strictEqual(L.gradCost(s), c0 * L.GRAD.costG ** 2, 'one ordered counts too');
});

test('the Machine gets a moment of its own: the first three eras wait their turn after it, however far along the lab is', () => {
  const s = lab(); s.machine = 1; s.machineAt = s.t; for (const x of s.st) x.T = x.P = D(1e26); const at: number[] = [];
  for (let i = 0; i < 1500 * 10; i++) { L.tick(s, 0.1); for (const e of s.events) if (e.type === 'era') at.push(s.t - s.machineAt!); s.events.length = 0; }
  L.ERA_HOLD.forEach((h, i) => assert.ok(Math.abs(at[i]! - h) < 0.2, String(at))); assert.ok(L.ERA_HOLD[0] >= 600);
});
