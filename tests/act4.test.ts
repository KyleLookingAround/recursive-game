// Act IV groundwork (founder review 2026-12-21-1720, brief H0a): a room may carry its act and its rank. A room of Act IV is
// left out of the `1 + 0.15·looping` self-improvement term and is priced by its rank, not its index; the Machine's need
// and price are data (content/rooms.json, `machine`). A test-only Act IV room is added before the rules load.
// Run: node --test tests/act4.test.ts   Covers: src/data/check.ts (rank, act, machineRules), src/data/rooms.ts,
// src/sim/logic.ts (RANK, ACT, BUILD, CS, VAL, termLooping, lateBuilt, machineRooms, derive().sd[k].selfRate)
import test from 'node:test';
import assert from 'node:assert';
import { FACILITIES, MACHINE, ROOM_DEFS, addRooms } from '../src/data/rooms.ts';
import { derivedAct, machineRules, roomRules } from '../src/data/check.ts';
import type { MachineDef, TrainingRoomDef } from '../src/data/types.ts';
import { D } from '../src/sim/num.ts';

const SHIPPED = ROOM_DEFS.length, RANK = 5, SHIPPED_DEFS = ROOM_DEFS.slice(); // the tests run once the module (and its addRooms) has loaded
const throws = (f: () => unknown, re: RegExp) => { try { f(); } catch (e) { return re.test(String(e)); } return false; };
const ACT4 = { id: 'frontier', since: 'R2', act: 4, rank: RANK, task: 'sort', screen: 'sort', plot: { x: 0, y: 35, w: 6, h: 4, door: 'top' as const }, loop: {} };

test('a bad rank or act is refused', () => {
  assert.ok(throws(() => addRooms([{ ...ACT4, rank: -1 }]), /rank must be/));
  assert.ok(throws(() => addRooms([{ ...ACT4, rank: 'five' }]), /rank/));
  assert.ok(throws(() => addRooms([{ ...ACT4, act: 0 }]), /act must be 1 to/));
  assert.ok(throws(() => addRooms([{ ...ACT4, act: 6 }]), /act must be 1 to/));
  assert.ok(throws(() => addRooms([{ ...ACT4, act: 3.5 }]), /integer/));
  const { act: _, ...noAct } = ACT4, rooms = [...SHIPPED_DEFS, { ...noAct, id: 'hand' } as TrainingRoomDef];
  assert.ok(roomRules(rooms, true, FACILITIES).some(e => /needs its act/.test(e)), 'a shipped room after the tenth says its act');
  assert.strictEqual(ROOM_DEFS.length, SHIPPED + 1, 'nothing refused was added (only the Act IV room below)');
});

test('a bad machine is refused', () => {
  const ok: MachineDef = { need: 7, cost: 3e12, built: 0, early: 7 }, bad = (m: Partial<MachineDef>) => machineRules({ ...ok, ...m }, SHIPPED_DEFS);
  assert.deepStrictEqual(machineRules(ok, SHIPPED_DEFS), []);
  assert.ok(bad({ need: 0 }).length && bad({ need: 9 }).length, 'need is 1 to the loops it can count before the Machine: 7 of Acts I to III and Games');
  assert.ok(bad({ early: 0 }).length && bad({ early: 9 }).length, 'early is 1 to the rooms of Acts I to III that count (8 today)');
  assert.ok(bad({ cost: 0 }).length && bad({ cost: Infinity }).length);
  assert.ok(bad({ built: 2 }).length && bad({ built: -1 }).length, 'one room after Act III is in the shipped list');
  assert.deepStrictEqual(machineRules({ ...ok, built: 2 }, [...SHIPPED_DEFS, ACT4 as TrainingRoomDef]), [], 'with a second Act IV room, built 2 is fine');
});

test('the first ten rooms are Acts I to III, priced by their index; Games is Act IV; and the Machine is data', () => {
  assert.deepStrictEqual({ need: MACHINE.need, built: MACHINE.built, early: MACHINE.early }, { need: 8, built: 1, early: 7 }); // seven rooms of Acts I to III, and Games
  assert.ok(MACHINE.cost > 3e12, 'priced for Act IV');
  assert.deepStrictEqual(SHIPPED_DEFS.map((r, k) => r.act ?? derivedAct(k)), [1, 1, 1, 2, 2, 2, 3, 3, 3, 3, 4]);
  assert.ok(SHIPPED_DEFS.slice(0, 10).every(r => r.rank === undefined && r.act === undefined), 'the first ten need neither');
});

addRooms([ACT4]);
const L = await import('../src/sim/logic.ts'); // after addRooms: the rules read the room list when they load
const K = SHIPPED;

test('an Act IV room is priced by its rank, not its index', () => {
  assert.strictEqual(L.ACT[K], 4); assert.strictEqual(L.RANK[K], RANK);
  assert.strictEqual(L.BUILD(K), L.BUILD(RANK)); assert.strictEqual(L.BUILD(K), 50 * Math.pow(40, RANK - 1));
  assert.strictEqual(L.CS(K), L.CS(RANK)); assert.strictEqual(L.VAL(K), L.VAL(RANK));
  const s = L.newState(0, 1); assert.strictEqual(L.autoCost(s.st[K]), L.autoCost(s.st[RANK]));
  for (let k = 0; k < 10; k++) { assert.strictEqual(L.RANK[k], k); assert.ok(L.ACT[k] <= 3); }
});

test('an Act IV room is left out of the self-improvement term', () => {
  const s = L.newState(0, 1); s.c = D(1e40); s.machine = 1;
  for (const x of s.st) { x.built = true; x.auto = 3; x.T = D(1e6); }
  const off = L.newState(0, 1); Object.assign(off, s, { st: s.st.map(x => x.k === K ? { ...x, auto: 2 } : { ...x }) });
  assert.strictEqual(L.looping(s), L.looping(off) + 1, 'it loops');
  assert.strictEqual(L.termLooping(s), L.termLooping(off), 'but the term does not count it');
  assert.strictEqual(L.termLooping(s), 10, 'nor Games');
  const a = L.derive(s), b = L.derive(off);
  for (let k = 0; k < SHIPPED; k++) assert.strictEqual(a.sd[k]!.selfRate, b.sd[k]!.selfRate, 'room ' + k + "'s self-improvement is the same");
  // the same room as Act III would raise it
  const asAct3 = L.ACT[K]; L.ACT[K] = 3;
  try { assert.ok(L.derive(s).sd[0]!.selfRate > a.sd[0]!.selfRate, 'an Act III room in its place would count'); } finally { L.ACT[K] = asAct3; }
});

test('the Machine waits for Games to loop: an eighth loop from Acts I to III is no stand-in, and the lab says what is missing', () => {
  const games = L.ROOM_DEFS.findIndex(r => r.id === 'games'), s = L.newState(0, 1); s.rooms.hall = 1; s.c = D(1e40); s.rv.machine = true;
  for (let k = 0; k < 7; k++) { s.st[k].built = true; s.st[k].auto = 3; }
  assert.strictEqual(L.machineLooping(s), 7); assert.ok(!L.machineRooms(s) && !L.derive(s).machineReady, 'seven loops were enough in Act III');
  s.st[7].built = true; s.st[7].auto = 3;
  assert.strictEqual(L.looping(s), 8); assert.strictEqual(L.machineLooping(s), 7, 'at most seven of Acts I to III count'); assert.strictEqual(L.lateBuilt(s), 0);
  assert.deepStrictEqual(L.machineToBuild(s), [games], 'Games is still to build'); assert.strictEqual(L.machineToLoop(s), -1);
  s.st[games].built = true; s.st[games].auto = 2;
  assert.ok(!L.machineRooms(s), 'Games stands, but does not loop, so its loop\'s cheat has not been seen'); assert.deepStrictEqual(L.machineToBuild(s), []); assert.strictEqual(L.machineToLoop(s), games);
  s.st[games].auto = 3; assert.ok(L.machineRooms(s) && L.derive(s).machineReady); assert.strictEqual(L.machineToLoop(s), -1);
  s.rv.machine = false; assert.ok(!L.derive(s).machineReady && !L.buildMachine(s), 'not before its beat has said it can be built'); s.rv.machine = true;
  s.st[6].auto = s.st[7].auto = 2; assert.ok(!L.machineRooms(s), 'Games and six more are not enough');
});

test('a frontier room\'s next step comes before saving for the Machine in the next goal', () => {
  const games = L.ROOM_DEFS.findIndex(r => r.id === 'games'), s = L.newState(0, 1); s.rooms.hall = s.rooms.servers = 1; s.c = D(1e13); for (const b of L.AUTO_BEAT) if (b) s.rv[b] = true;
  for (let k = 0; k < 8; k++) { s.st[k].built = true; s.st[k].auto = 3; } s.st[games].built = true; s.st[games].auto = 2; s.st[games].T = D(4e5);
  const names = L.ROOM_DEFS.map(r => r.id), g = L.nextGoal(s, names)!; assert.ok(/automate the loop in games, \$2\.28T: you can afford it now\.$/.test(g), g);
  s.st[games].T = D(5e3); assert.ok(/^Next goal: more progress in games \(5\.00K of 300K\).*Deploy AI agents there\.$/.test(L.nextGoal(s, names)!), L.nextGoal(s, names)!);
  s.st[games].auto = 3; assert.ok(/build the Machine/.test(L.nextGoal(s, names)!));
});
