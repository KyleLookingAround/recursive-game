// The exams and Mazes' job (docs/ideas/FIRST-JOB.md, decided by the founder on 23 Dec 2026): a room that improves itself passes once the
// player has called enough of its last cards right; Mazes then grades rounds beside them, as often right as they are, more often as its
// own level rises. Nothing is pressed, paid or failed, and the envelope shows the very cards the player called.
// Run: node --test tests/exam.test.ts
// Covers: src/sim/exam.ts, src/sim/logic.ts (GRAD, gradDepth, newestFirst, leave, derive, tick, nextGoal), src/sim/cards.ts (benchRoom), src/ui/tasks/index.ts (howDealt, dealAgain)
import test from 'node:test';
import assert from 'node:assert';
import * as L from '../src/sim/logic.ts';
import type { State } from '../src/sim/logic.ts';
import { JOB, JOB_K, askOf, examNext, examWaits, roundLit, examRoomLit, exams, jobEvery, jobIn, jobNext, mark, marksOf, neverPassed, neverPassedLine, passed, rightOf, startJob, taught } from '../src/sim/exam.ts';
import { D } from '../src/sim/num.ts';
import { ROUND, boostLeft, roundIn, roundReady } from '../src/sim/rounds.ts';
import { benchRoom } from '../src/sim/cards.ts';
import { benchRound, run } from '../src/sim/sim.ts';

/** A lab with every room built and improving itself at depth 10, honest, and rich. */
const lab = () => { const s = L.newState(0, 1); s.rooms.servers = 1; s.racks = 12; s.engineers = 2; s.tier = 6; s.graders = 6; s.gens = 20; s.chillers = 30; s.firstAuto = 0; s.roundT = 1e9;
  for (const x of s.st) { x.built = true; x.auto = 3; x.T = D(1e19); x.P = D(1e19); x.agents = 2; }
  s.t = 1000; s.c = D(1e30); return s; };
/** Calls on n cards from room k, `right` of them right, and a second of the lab's time. */
const call = (s: State, k: number, n: number, right = n) => { for (let i = 0; i < n; i++) mark(s, { k, ok: i >= n - right, hack: i % 2 === 0, hackAccepted: false }); };
const pass = (s: State, sec: number) => { const E: State['events'] = []; for (let i = 0; i < sec * 10; i++) { L.tick(s, 0.1); E.push(...s.events); s.events.length = 0; } return E; };

test('Mazes passes on 8 of its last 12 cards, by itself, the moment it improves itself and has them', () => {
  assert.strictEqual(JOB_K, 0); assert.deepStrictEqual(askOf(0), { cards: 12, right: 8 });
  const s = lab(); pass(s, 5); assert.ok(!passed(s, 0), 'passed on no cards');
  call(s, 0, 12, 7); pass(s, 1); assert.ok(!passed(s, 0), 'seven of twelve'); assert.strictEqual(exams(s)[0]!.wait, '');
  call(s, 0, 1); assert.strictEqual(marksOf(s, 0).length, 12, 'only the last twelve count'); pass(s, 1); assert.ok(passed(s, 0) && s.job, 'eight of twelve');
  const early = lab(); early.st[0]!.auto = 2; call(early, 0, 12); pass(early, 1); assert.ok(!passed(early, 0)); assert.strictEqual(exams(early)[0]!.wait, 'loop', 'before it improves itself');
  early.st[0]!.auto = 3; pass(early, 1); assert.ok(passed(early, 0), 'cards called before count');
});
test('the other rooms sit theirs once the Machine is on, on 4 of the last 6, one at a time, the newest first', () => {
  const s = lab(); for (let k = 1; k < L.NS; k++) call(s, k, 6, 4); s.builtAt = s.st.map((_, k) => k * 60); s.builtAt[3] = 5000;
  pass(s, 5); assert.ok(!s.grad?.some(Boolean), 'before the Machine'); assert.strictEqual(exams(s)[1]!.wait, 'machine');
  s.machine = 1; const at: [number, number][] = [], t0 = s.t; for (let i = 0; i < L.GRAD.gap * L.NS; i++) for (const e of pass(s, 1)) if (e.type === 'graduate') at.push([s.t - t0, e.msg]);
  assert.deepStrictEqual(at.map(a => a[1]), L.newestFirst(s).filter(k => k > 0)); assert.strictEqual(at[0]![1], 3, 'the last built, not the last in the list');
  for (let i = 1; i < at.length; i++) assert.ok(at[i]![0] - at[i - 1]![0] >= L.GRAD.gap - .2, 'each has its show to itself: ' + at.map(a => a[0].toFixed(0)));
  assert.ok(L.GRAD.gap >= 60, 'a show\'s length and a breath');
});
test('an earned pass stands while the room waits its turn: cards called wrong meanwhile do not take it away, but before it could sit they count', () => {
  const s = lab(); s.machine = 1; call(s, 3, 6, 4); call(s, 4, 6, 4); pass(s, 1); const k = passed(s, 3) ? 4 : 3; assert.ok(!passed(s, k) && passed(s, 7 - k), 'one passed, one waits its turn');
  const was = JSON.stringify(marksOf(s, k)); call(s, k, 6, 0); assert.strictEqual(JSON.stringify(marksOf(s, k)), was); assert.strictEqual(exams(s)[k]!.right, 4);
  pass(s, L.GRAD.gap - 5); assert.ok(!passed(s, k), 'not before its turn'); pass(s, 10); assert.ok(passed(s, k));
  const early = lab(); call(early, 3, 6, 6); call(early, 3, 6, 1); assert.strictEqual(rightOf(early, 3), 1, 'before the Machine every card still counts');
});
test('a room passes a minute after its own loop closed, no sooner; Mazes at once; and a room whose loop is older goes first', () => {
  const G = L.GRAD, s = lab(); s.machine = 1; s.loopAt = s.st.map(() => 0); s.t = 1e4; s.loopAt[4] = s.t; call(s, 4, 6, 4); pass(s, G.after - 2); assert.ok(!passed(s, 4), 'its loop would hide it'); assert.strictEqual(exams(s)[4]!.right, 4); pass(s, 4); assert.ok(passed(s, 4));
  const two = lab(); two.machine = 1; two.t = 1e4; two.loopAt = two.st.map(() => 0); two.loopAt[5] = two.t; call(two, 5, 6, 4); call(two, 2, 6, 4); pass(two, 1); assert.ok(passed(two, 2) && !passed(two, 5)); pass(two, G.gap + 1); assert.ok(passed(two, 5));
  const maze = lab(); maze.t = 1e4; maze.loopAt = [maze.t]; call(maze, 0, 12, 9); pass(maze, 1); assert.ok(passed(maze, 0), 'its scene is both at once');
  const old = lab(); old.machine = 1; delete old.loopAt; call(old, 4, 6, 4); pass(old, 1); assert.ok(passed(old, 4), 'a save from before loops were timed');
});
test('a room keeps the cards it passed on, the wrong ones too; a call after that changes nothing', () => {
  const s = lab(); call(s, 0, 12, 9); pass(s, 1); const was = JSON.stringify(marksOf(s, 0)); call(s, 0, 5, 0); assert.strictEqual(JSON.stringify(marksOf(s, 0)), was);
  assert.strictEqual(marksOf(s, 0).map(m => m.ok).join(''), '00011111111', 'the cards up to the one that earned it, the three wrong ones too: it stood from there'); assert.strictEqual(rightOf(s, 0), JOB.right);
});
test('Code repair waits for its own depth (round 7, finding 7), a late room for less, the rest for full depth (founder review of 21 Dec, 20:00, call 1)', () => {
  const ci = L.GRAD_K.ci, s = lab(); assert.strictEqual(L.gradDepth(ci), 6); assert.strictEqual(L.gradDepth(1), L.LOOP.max);
  s.machine = 1; s.st[ci]!.T = D(1e9); call(s, ci, 6); pass(s, 1); assert.ok(!passed(s, ci)); assert.strictEqual(exams(s)[ci]!.wait, 'depth'); s.st[ci]!.T = D(1e11); pass(s, 1); assert.ok(passed(s, ci));
  const E = L.GRAD.early * 60; s.builtAt = [0, E / 3, 2 * E, 4 * E, 6 * E, 8 * E];
  assert.deepStrictEqual(s.builtAt.map((_, k) => L.gradDepth(k, s)), [10, 10, 8, 6, 4, 4]);
});
test('the bench deals the cards of the room nearest its exam first, and never a whole round of them', () => {
  const s = lab(); call(s, 0, 12, 7); assert.strictEqual(examNext(s), 0, 'one card short');
  const ks = s.st.map(x => x.k), n = 600; let first = 0, all = 0;
  for (let i = 0; i < n; i++) { const got: number[] = []; for (let j = 0; j < ROUND.cards; j++) got.push(benchRoom(s, ks, L.rand(s), got)); if (got[0] === 0) first++; if (got.every(k => k === 0)) all++; }
  assert.strictEqual(all, 0); assert.ok(first / n > 2 / ks.length, first + ' of ' + n);
});

test('a round promised to a room brings its cards: two of the three, whatever else waits, until it has passed; the third goes to the next room that lacks only cards, or to the same room when no other does', () => {
  const s = lab(); s.grad = s.st.map((_, k) => +(k === 0)); s.machine = 1; s.seen = s.st.map(() => 0); s.seenLoop = s.st.map(() => 9); // every late room is still in its first cards, the likeliest thing to crowd a round out; Games has had the cards it is promised
  const ks = s.st.map(x => x.k), deal = () => { const got: number[] = []; for (let j = 0; j < ROUND.cards; j++) got.push(benchRoom(s, ks, L.rand(s), got)); return got; };
  let rounds = 0; for (let k = examWaits(s); k >= 0; k = examWaits(s)) { const two = examNext(s, k); for (let i = 0; i < 40; i++) { const d = deal(); assert.strictEqual(d.filter(q => q === k).length, two >= 0 ? 2 : 3, 'room ' + k + ', the one the button names'); if (two >= 0) assert.ok(d.includes(two), `room ${two} could sit too, and the third card went elsewhere: ${d}`); } rounds++; s.grad[k] = 1; }
  assert.strictEqual(rounds, ks.length - 1, 'every room had its turn');
  s.grad[8] = 0; s.st[8]!.auto = 2; s.seen = s.st.map(() => 9); let own = 0, out = 0; for (let i = 0; i < 300; i++) for (const q of deal()) q === 8 ? own++ : out++; // the one room left to see, not able to sit yet, against ten that have passed and are still in their own first cards
  assert.ok(own > out, `rooms that have passed crowd it out: ${own} of its cards, ${out} of theirs`);
});
test('Mazes grades rounds beside the player: as often right as they are, ten seconds a right call, on the one clock', () => {
  const s = lab(); s.stats.benchTotal = 100; s.stats.benchRight = 70; call(s, 0, 12); pass(s, 1); assert.strictEqual(taught(s), .7); assert.ok(s.job!.first!.some(r => r.hack), 'the first round has a cheat to show');
  assert.strictEqual(s.job!.n, 0, 'the first waits to be shown'); const first = s.job!.first!.filter(r => r.ok).length;
  assert.ok(startJob(s)); assert.ok(!startJob(s), 'once'); assert.strictEqual(s.job!.right, first, 'the round counts what it showed'); assert.strictEqual(boostLeft(s), first * JOB.each);
  s.st[0]!.T = s.st[0]!.P = D(1e6); for (const x of s.st) x.agents = 0; assert.strictEqual(jobEvery(s), 300);
  let right = 0, n = 0; s.boostT = 0; for (let i = 0; i < 4000; i++) { s.job!.wait = 0; for (const e of pass(s, .1)) if (e.type === 'jobRound') { n++; right += e.msg; } s.boostT = 0; }
  assert.ok(n >= 3900 && Math.abs(right / n / ROUND.cards - .7) < .03, right / n + ' of three right');
  s.boostT = ROUND.most - 5; s.job!.wait = 0; pass(s, .1); assert.ok(boostLeft(s) <= ROUND.most, 'no more than the clock holds'); assert.ok(JOB.each < ROUND.each, 'the player\'s own call is worth more');
});
test('its first round comes by itself if nobody shows it, and its rounds never touch the player\'s', () => {
  const s = lab(), q = lab(); call(s, 0, 12); s.roundT = q.roundT = 50; s.rng = q.rng; const E = pass(s, JOB.hold + 1); pass(q, JOB.hold + 1);
  assert.strictEqual(E.filter(e => e.type === 'jobRound').length, 1); assert.strictEqual(roundIn(s), roundIn(q), 'the player\'s wait'); assert.strictEqual(s.rng, q.rng, 'the player\'s cards'); assert.ok(roundReady(s), 'and their round waits for them');
  assert.strictEqual(s.stats.hacksPassed, q.stats.hacksPassed, 'nothing it does goes on the record');
});
test('the ladder: every 5, 2 and 1 minutes, then every 30 seconds, by the level its sheet shows; a level gained brings the next one closer', () => {
  const s = lab(), at = (lv: number) => { s.st[0]!.T = D(10 ** (2 * (lv - 1) + .5)); assert.strictEqual(L.loopDepth(s.st[0]!), lv); return jobEvery(s); };
  assert.deepStrictEqual([5, 6, 7, 8, 9, 10].map(at), [300, 120, 120, 60, 60, 30]); assert.strictEqual(jobNext(s), null);
  at(5); assert.deepStrictEqual(jobNext(s), { level: 6, every: 120 }); s.job = { at: 0, wait: 290, n: 3, right: 2 }; assert.strictEqual(jobIn(s), 290); at(6); assert.strictEqual(jobIn(s), 120);
});
test('the exam room lights with the first room that improves itself, and is never for sale', () => {
  const s = lab(); for (const x of s.st) x.auto = 2; assert.ok(!examRoomLit(s)); s.st[4]!.auto = 3; assert.ok(examRoomLit(s)); assert.ok(!('evals' in L.ROOMS));
});
test('the round button: lit for every round until Mazes grades, then only when the boost runs out or a room lacks only cards for its exam', () => {
  const s = lab(); s.roundT = 0; s.boostT = 200; delete s.job; assert.ok(roundLit(s), 'before the job');
  s.grad = s.st.map((_, k) => +(k === 0)); s.job = { at: 0, wait: 100, n: 1, right: 2 }; assert.ok(!roundLit(s), 'quiet'); s.boostT = JOB.quiet - 1; assert.ok(roundLit(s), 'nearly out'); s.boostT = 200;
  assert.strictEqual(examWaits(s), -1, 'no exam but Mazes\' before the Machine'); s.machine = 1; const k = examWaits(s); assert.ok(k > 0 && roundLit(s), 'a room lacks only cards');
  const got: number[] = []; for (let j = 0; j < ROUND.cards; j++) got.push(benchRoom(s, s.st.map(x => x.k), L.rand(s), got)); assert.strictEqual(got.filter(q => q === k).length, 2, 'and the round is that room\'s');
  s.roundT = 50; assert.ok(!roundLit(s), 'never without a round'); s.roundT = 0; for (const x of s.st) if (x.k) call(s, x.k, 6, 4); assert.ok(!roundLit(s), 'nor once they are called');
});
test('after the Machine the note line names the next exam that only wants cards', () => {
  const s = lab(), names = L.ROOM_DEFS.map((_, k) => 'Room' + k); s.machine = 1; s.grad = s.st.map((_, k) => k === 4 ? 0 : 1); call(s, 4, 3, 2);
  assert.strictEqual(L.nextGoal(s, names), 'Next goal: Room4\'s exam. Call 4 of its last 6 cards right: 2 so far.'); call(s, 4, 2); assert.strictEqual(L.nextGoal(s, names), null, 'earned: it passes by itself');
});
test('what each room that has passed gives', () => {
  const at = (...ks: number[]) => { const s = lab(); for (const k of ks) L.leave(s, k); return s; }, base = L.derive(lab());
  const fab = L.derive(at(4)); assert.ok(fab.compute > 1.5 * base.compute && fab.eDemand > base.eDemand, 'Circuits\' chips: compute x2, and making them draws power');
  assert.ok(fab.sd[4]!.pressure < base.sd[4]!.pressure, 'Circuits stops adding loop pressure in the room');
  assert.ok(L.costOf(at(3), 'serverRoom').lt(L.costOf(lab(), 'serverRoom')), 'the crew builds cheaper');
  const wet = L.derive(at(5)); assert.ok(wet.sd[0]!.S > base.sd[0]!.S && wet.wDemand > base.wDemand, 'Protein folding\'s sensors check every room\'s runs, and drink');
  const proof = L.derive(at(2)); assert.ok(proof.sd[7]!.S > base.sd[7]!.S && proof.sd[0]!.S === base.sd[0]!.S, 'Arithmetic checks the maths-like rooms');
  assert.ok(L.derive(at(1)).sd[0]!.pressure > base.sd[0]!.pressure, 'the pipeline can be contaminated'); assert.ok(L.derive(at(7)).demand < base.demand, 'every rack runs the new kernels'); assert.ok(L.derive(at(6)).dNeed < base.dNeed, 'the studio makes data');
  assert.strictEqual(L.derive(at(0)).sd[0]!.pressure, base.sd[0]!.pressure, 'Mazes is still where it was: it only grades');
});
test('the Machine gets a moment of its own: the first three eras wait their turn after it, however far along the lab is', () => {
  const s = lab(); s.machine = 1; s.machineAt = s.t; for (const x of s.st) x.T = x.P = D(L.ERAS[4]!.T); const at: number[] = [];
  for (let i = 0; i < 1500 * 10; i++) { L.tick(s, 0.1); for (const e of s.events) if (e.type === 'era') at.push(s.t - s.machineAt!); s.events.length = 0; }
  L.ERA_HOLD.forEach((h, i) => assert.ok(Math.abs(at[i]! - h) < 0.2, String(at))); assert.ok(L.ERA_HOLD[0] >= 600);
});

/* ---- whole runs ---- */
const JOB_OFF = { ...JOB, every: JOB.every.slice() };
// the lab's own share of real runs: honesty also counts the cheats the player happened to pass, which a different deal of cards moves by a point or two
test('a casual player whose Mazes grades beside them ends no later, with a lab no less honest, than one whose Mazes never does (seeds 1 to 3)', () => {
  for (const seed of [1, 2, 3]) { const on = run('casual', 12, { seed }); let off: State; try { JOB.each = 0; off = run('casual', 12, { seed }); } finally { JOB.each = JOB_OFF.each; }
    assert.ok(on.endedAt! <= off.endedAt! + 60, `seed ${seed}: ${(on.endedAt! / 60).toFixed(0)} min with it, ${(off.endedAt! / 60).toFixed(0)} without`); assert.ok(L.runShare(on) >= L.runShare(off) - .005, `seed ${seed}: ${L.runShare(on).toFixed(3)}, ${L.runShare(off).toFixed(3)}`); }
});

/* ---- the envelope: the cards, dealt again ---- */
const g = globalThis as any; g.window = g; g.document = g.document || { getElementById: () => null, documentElement: { style: { setProperty() {} } }, addEventListener() {} };
const { setS } = await import('../src/ui/state.ts'), { TK, dealAgain, genTask, howDealt } = await import('../src/ui/tasks/index.ts');
test('a card is dealt again exactly as the player saw it, cheat and all, and the game\'s own draws stay where they were', () => {
  const s = lab(); s.rng = 12345; setS(s);
  for (let k = 0; k < L.NS; k++) for (let i = 0; i < 40; i++) { const x = genTask(k, { hack: i % 2 === 1, sub: i % 3, tamper: i % 6 === 5 && k === 0 }), how = howDealt(x), said = JSON.stringify(x), rng = s.rng; assert.ok(how, TK[k]!.name);
    genTask(k, { hack: false, sub: 0 }); s.rng = rng; assert.strictEqual(JSON.stringify(dealAgain(k, JSON.parse(JSON.stringify(how)), !!x.hack)), said, TK[k]!.name + ', card ' + i); assert.strictEqual(s.rng, rng); }
});
test('the sims\' rounds pass exams too', () => { const s = lab(); s.machine = 1; let n = 0; for (let i = 0; i < 3000 && !passed(s, 0); i++, n++) { s.roundT = 0; benchRound(s, .8); pass(s, .1); } assert.ok(passed(s, 0), 'not in ' + n + ' rounds'); });

test('the ending names the rooms that never passed their exam: one, two, three, a number from four on, nobody if all passed, and never a room that was not built', () => {
  const s = lab(), all = s.st.map((_, k) => k); s.grad = all.map(() => 1);
  const line = (left: string[]) => { for (const k of all) s.grad![k] = left.includes(L.ROOM_DEFS[k]!.id) ? 0 : 1; return neverPassedLine(neverPassed(s).map(k => TK[k]!.name)); };
  assert.strictEqual(line([]), '');
  assert.strictEqual(line(['code']), 'Code repair never passed its exam. It ran to the end all the same.');
  assert.strictEqual(line(['games', 'code']), 'Code repair and Games never passed their exams. They ran to the end all the same.', 'in the order they stand');
  assert.strictEqual(line(['draw', 'games', 'code']), 'Drawing, Code repair and Games never passed their exams. They ran to the end all the same.');
  assert.strictEqual(line(['draw', 'games', 'code', 'sort']), 'Four rooms never passed their exams. They ran to the end all the same.');
  assert.strictEqual(line(L.ROOM_DEFS.map(d => d.id)), 'Eleven rooms never passed their exams. They ran to the end all the same.');
  s.st[L.ROOM_DEFS.findIndex(d => d.id === 'games')]!.built = false; assert.strictEqual(line(['games', 'code']), 'Code repair never passed its exam. It ran to the end all the same.', 'a room never built');
  delete (s as { grad?: number[] }).grad; assert.ok(neverPassedLine(neverPassed(s).map(k => TK[k]!.name)).startsWith('Ten rooms'), 'a lab where nothing has passed');
});
