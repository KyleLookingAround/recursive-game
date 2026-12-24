// Rooms are data: a ninth training room is one entry in the room list (plus a wall-screen drawer on the page, which
// tests/ui_check.py's `ui rooms` checks). Here a test-only room is added before the rules load, and it builds, runs,
// loops and saves without any other code knowing about it.
// Run: node --test tests/rooms.test.ts   Covers: src/data/rooms.ts, content/rooms.json, src/sim/logic.ts (NS, newState,
// upgrade, build, doAuto, derive, tick), src/sim/exam.ts
import test from 'node:test';
import assert from 'node:assert';
import { ROOM_DEFS, addRooms, floorPlan, roomIndex, siteId, siteK } from '../src/data/rooms.ts';
import { D } from '../src/sim/num.ts';

const SHIPPED = ROOM_DEFS.length;
const throws = (f: () => unknown, re: RegExp) => { try { f(); } catch (e) { return re.test(String(e)); } return false; };
/** The test room: a Sorting task on a placeholder screen, its own loop, no graduation, a plot on free ground south of the block. */
export const FIXTURE = { id: 'fixture', since: 'R1', task: 'sort', screen: 'fixture', plot: { x: 0, y: 41, w: 6, h: 4, door: 'top' as const }, loop: { self: 0.02, compute: 0.01 } };
addRooms([FIXTURE]);
const L = await import('../src/sim/logic.ts');
const X = await import('../src/sim/exam.ts'); // after addRooms: the rules read the room list when they load

/** The shipped rooms after the first in an order they can be built: Code repair before GPU kernels, which waits for it. */
const ORDER = ROOM_DEFS.map((r, k) => k).slice(1, SHIPPED).filter(k => k !== roomIndex('kernel')).flatMap(k => ROOM_DEFS[k].id === 'code' ? [k, roomIndex('kernel')] : [k]);

test('the shipped rooms come from content/rooms.json, in build order', () => {
  assert.deepStrictEqual(ROOM_DEFS.slice(0, SHIPPED).map(r => r.id), ['maze', 'sort', 'arith', 'tower', 'circuit', 'fold', 'draw', 'kernel', 'code', 'arc', 'games']);
  assert.strictEqual(roomIndex('kernel'), 7);
  assert.strictEqual(siteK(siteId(11)), 11);
  assert.strictEqual(siteK('servers'), -1);
  const order = Object.keys(floorPlan());
  assert.deepStrictEqual(order.slice(0, 21), ['s0', 's1', 's10', 'servers', 'break', 'office', 'grading', 's8', 's9', 'hall', 's3', 'lounge', 'data', 'evals', 's2', 's4', 's5', 's6', 's7', 'cooling', 'power'], 'the campus draws from north to south, west to east');
});

test('a bad room is refused', () => {
  assert.ok(throws(() => addRooms([{ ...FIXTURE, id: 'other', plot: { x: 6, y: 41, w: 6, h: 4 }, open: { after: 'other' } }]), /lead back to the first/), 'a plot that waits for itself');
  assert.ok(throws(() => addRooms([{ ...FIXTURE, id: 'other', plot: { x: 6, y: 41, w: 6, h: 4 }, open: { wait: 0 } }]), /wait must be above 0/));
  assert.ok(throws(() => addRooms([{ ...FIXTURE, id: 'other', loop: { selff: 1 } }]), /unknown field/));
  assert.ok(throws(() => addRooms([{ ...FIXTURE, id: 'other' }]), /overlaps/), 'two rooms on one plot');
  assert.ok(throws(() => addRooms([{ ...FIXTURE, plot: { x: 12, y: 46, w: 6, h: 4 } }]), /used twice/));
});

test('the ninth room is a station like the others', () => {
  assert.strictEqual(L.NS, SHIPPED + 1);
  const s = L.newState(0, 1), x = s.st[SHIPPED];
  assert.strictEqual(s.st.length, SHIPPED + 1);
  assert.strictEqual(x.id, 'fixture'); assert.strictEqual(x.k, SHIPPED); assert.ok(!x.built);
  assert.strictEqual(s.grad.length, SHIPPED + 1);
});

test('it builds after the room before it, then runs, automates and loops', () => {
  const s = L.newState(0, 1); s.c = D(1e40); s.rv.build1 = true; s.machine = 1; // Abstraction's plot waits for the Machine
  for (const k of ORDER) { if (ROOM_DEFS[k].open?.wait) s.t += ROOM_DEFS[k].open!.wait!; if (ROOM_DEFS[k].open?.loops) for (const x of s.st) if (x.built) x.auto = 3; assert.ok(L.build(s, k), 'room ' + k); } // Games waits for seven loops
  assert.ok(L.siteOpen(s, siteId(SHIPPED)), 'its plot opens once the room before it stands');
  assert.ok(L.build(s, SHIPPED), 'it builds');
  const x = s.st[SHIPPED]; assert.ok(x.built);
  assert.ok(L.derive(s).sd[SHIPPED], 'it has rates');
  s.rooms.servers = 1; s.racks = 6; s.engineers = 1;
  x.T = D(1e6); assert.ok(L.doAuto(s, SHIPPED) && L.doAuto(s, SHIPPED) && L.doAuto(s, SHIPPED), 'it automates to a loop');
  const T0 = x.T; for (let i = 0; i < 100; i++) { L.tick(s, 0.1); s.events.length = 0; }
  assert.ok(x.T.gt(T0), 'it trains');
  const G = L.derive(s), off = L.derive(Object.assign({}, s, { st: s.st.map((y, k) => k === SHIPPED ? { ...y, auto: 2 } : y) }));
  assert.ok(G.loops[SHIPPED] > 0, 'its loop has depth');
  assert.ok(G.compute > off.compute, 'its loop numbers come from its data entry');
  s.machine = 1; s.marks = []; s.marks[SHIPPED] = Array.from({ length: 6 }, () => ({ ok: 1 as const, hack: 0 as const })); assert.ok(!X.mayPass(s, SHIPPED), 'a room with nothing to build has no exam');
});

test('a room may open out of turn: Code repair once Drawing stands, GPU kernels ten minutes after it, Abstraction after the Machine (founder briefs 3 of 21 Dec, 12:11, and S, 22:50)', () => {
  const s = L.newState(0, 1); s.c = D(1e40); s.rv.build1 = true;
  const draw = roomIndex('draw'), kernel = roomIndex('kernel'), code = roomIndex('code'), arc = roomIndex('arc');
  for (let k = 1; k < draw; k++) assert.ok(L.build(s, k), 'room ' + k);
  assert.ok(!L.siteOpen(s, siteId(code)), 'Code repair waits for Drawing');
  assert.ok(L.build(s, draw));
  assert.deepStrictEqual(L.openPlots(s), [code], 'Drawing opens Code repair alone'); assert.strictEqual(L.plotWait(s, kernel), 0, 'and GPU kernels\' wait has not begun');
  assert.ok(L.BUILD(code) < L.BUILD(kernel), 'Code repair is priced for when it opens, below GPU kernels');
  s.t = 9000; assert.ok(L.build(s, code), 'Code repair builds before GPU kernels');
  assert.strictEqual(L.plotWait(s, kernel), 600, 'its plot shows, ten minutes from opening'); assert.ok(!L.siteOpen(s, siteId(kernel)) && !L.build(s, kernel));
  s.t += 599; assert.ok(!L.build(s, kernel), 'not a second early'); s.t += 1; assert.strictEqual(L.plotWait(s, kernel), 0); assert.ok(L.siteOpen(s, siteId(kernel)));
  assert.ok(!L.siteOpen(s, siteId(arc)), 'Abstraction waits for the Machine');
  assert.ok(L.build(s, kernel));
  assert.ok(!L.siteOpen(s, siteId(arc)) && !L.build(s, arc), 'still no Abstraction without the Machine');
  for (const x of s.st) if (x.built && x.k > 1) x.auto = 3; // six of the first eight (the Machine counts at most seven: tests/act4.test.ts), and Code repair
  assert.strictEqual(L.looping(s), kernel); assert.strictEqual(L.machineLooping(s), kernel - 1, 'Code repair\'s loop is not one the Machine counts');
  assert.strictEqual(L.derive(s).looping, L.machineLooping(s));
  s.machine = 1; assert.ok(L.siteOpen(s, siteId(arc)) && L.build(s, arc), 'the Machine opens Abstraction');
});

test('Games opens at the seam: once GPU kernels stands and seven counted rooms loop, before the Machine (founder review 2026-12-21-1720, H1)', () => {
  const s = L.newState(0, 1), kernel = roomIndex('kernel'), code = roomIndex('code'), games = roomIndex('games'); s.c = D(1e40); s.rv.build1 = true;
  assert.strictEqual(L.ACT[games], 4); assert.strictEqual(L.SEAM_LOOPS, 7);
  for (const k of ORDER.slice(0, ORDER.indexOf(kernel) + 1)) { if (k === kernel) s.t += 600; assert.ok(L.build(s, k), 'room ' + k); }
  s.st[code].auto = 3; for (let k = 0; k < 6; k++) s.st[k].auto = 3;
  assert.ok(!L.siteOpen(s, siteId(games)) && !L.build(s, games), 'six counted loops and Code repair\'s are not enough');
  const beat = L.BEATS.find(b => b.id === 'frontier')!; assert.ok(!beat.when(s, L.derive(s)));
  s.st[6].auto = 3; assert.ok(L.siteOpen(s, siteId(games)), 'the seventh opens its plot');
  assert.ok(beat.when(s, L.derive(s)) && /7 rooms .*needs 8/.test(beat.hint!), beat.hint);
  assert.ok(/build Games/.test(L.nextGoal(s, ROOM_DEFS.map((r, k) => k === games ? 'Games' : r.id))!), 'and it is the next goal');
  assert.ok(L.build(s, games));
});

test('a save from before the room was added gets its station', () => {
  const s = L.newState(0, 1); s.st[0].T = D(500);
  const old = JSON.parse(JSON.stringify(s)) as typeof s; old.st.pop(); old.grad.pop(); // as if saved with the shipped rooms only
  const up = L.upgrade(Object.assign(L.newState(0), old));
  assert.strictEqual(up.st.length, SHIPPED + 1); assert.strictEqual(up.st[SHIPPED].id, 'fixture'); assert.ok(!up.st[SHIPPED].built);
  assert.strictEqual(up.grad.length, SHIPPED + 1);
  assert.ok(up.st[0].T.eq(500), 'the rest of the save is untouched');
  const swapped = JSON.parse(JSON.stringify(s)) as typeof s; [swapped.st[0], swapped.st[1]] = [swapped.st[1], swapped.st[0]];
  assert.ok(throws(() => L.upgrade(Object.assign(L.newState(0), swapped)), /do not match/), 'rooms in another order are refused');
});
