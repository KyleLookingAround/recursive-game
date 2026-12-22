// The evals division (founder brief 4 of 21 Dec, 12:11): held-out sets leak into training once the lab is big enough,
// a leaked set over-reports (fake progress with no cheat passed), and a refresh costs money and grader time.
// Run: node --test tests/evals.test.ts   Covers: src/sim/logic.ts (EVALS, derive, tick, swapKept, nextSet, heldBack, setWorth, places, shortages)
import test from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as L from '../src/sim/logic.ts';
import { D } from '../src/sim/num.ts';
import { shop, benchRound } from '../src/sim/sim.ts';

/** The same lab with the evals office built and keeping these rooms. */
const office = (keep: number[]) => { const s = lab(); s.rv.evals = true; s.rooms.evals = 1; s.keep = keep.slice(); s.rv.last = 1e9; return s; };
/** A lab of seven looping rooms (the size the 'evals' beat waits for), plenty of money, nothing leaked yet. */
const lab = () => { const s = L.newState(0, 1); s.c = D(1e15); s.graders = 6; s.tier = 3;
  for (let k = 0; k < 7; k++) { const x = s.st[k]; x.built = true; x.auto = 3; x.res = 4; x.lvl = 1; x.T = D(1e6 / (k + 1)); x.P = x.T; } return s; };
const run = (s: L.State, secs: number) => { for (let i = 0; i < secs * 10; i++) { L.tick(s, 0.1); s.events.length = 0; } };

test('nothing leaks before the evals beat; the beat waits for the seventh training room', () => {
  const s = lab(); s.rv.last = -1e9;
  const b = L.BEATS.find(b => b.id === 'evals')!;
  assert.ok(b.when(s, L.derive(s)), 'seven rooms bring the beat');
  s.st[6].built = false; assert.ok(!b.when(s, L.derive(s)), 'six do not');
  s.st[6].built = true; assert.strictEqual(L.derive(s).leakRate, 0, 'no leak before the beat');
  assert.ok(!L.roomAvail(s, 'evals'), 'no evals office plot before the beat');
  s.rv.evals = true; assert.ok(L.derive(s).leakRate > 0); assert.ok(L.roomAvail(s, 'evals'), 'the beat opens the plot across the road');
});

test('a set leaks over time, faster with crawled data, and over-reports without any cheat passed', () => {
  const s = lab(); s.rv.evals = true;
  run(s, 600);
  const rate = L.derive(s).leakRate;
  for (let k = 0; k < 7; k++) assert.ok(Math.abs(s.leak[k] - (1 - Math.exp(-rate * L.leakOf(k) * 600))) < 0.01, 'each set leaks at its room\'s own rate: ' + k + ' ' + s.leak[k]);
  assert.ok(s.leak[2] > s.leak[0] * 1.5 && s.leak[5] < s.leak[0] * 0.7, 'a famous test (Arithmetic) leaks faster than Mazes, a private one (Protein folding) slower');
  assert.strictEqual(s.leak[8], 0, 'an unbuilt room has no set to leak');
  const G = L.derive(s), d = G.sd[0]!;
  assert.ok(Math.abs(d.over - L.EVALS.over * s.leak[0]) < 1e-9, 'over-report is EVALS.over × leak');
  assert.ok(d.f < d.fair, 'the counted-as-real share drops');
  assert.ok(G.over > 0.02, 'the lab over-reports: ' + G.over);
  assert.strictEqual(s.stats.hacksPassed, 0, 'no cheat was passed');
  const m = lab(); m.rv.evals = true; m.rooms.data = 1; m.crawlers = 6;
  assert.ok(L.derive(m).leakRate > L.derive(lab()).leakRate * 0 + L.EVALS.rate * 1.2, 'crawled data leaks the sets faster');
});

test('a leaked set adds fake progress but takes no real progress away', () => {
  const a = lab(), b = lab(); a.rv.evals = b.rv.evals = true; b.leak = b.leak.map(() => 1);
  a.rv.last = b.rv.last = 1e9; // no reveals in the way
  const T0 = L.totT(a); run(a, 60); run(b, 60);
  assert.ok(Math.abs(L.totT(a).div(L.totT(b)).toNumber() - 1) < 0.02, 'real progress is about the same');
  assert.ok(L.totP(b).sub(L.totT(b)).gt(L.totP(a).sub(L.totT(a)).mul(1.5)), 'the leaked lab claims more fake progress');
  assert.ok(L.totT(a).gt(T0));
});

test('the office keeps its sets fresh by itself: one written at a time, for money and grader time (brief T)', () => {
  const s = office([0, 2]); s.leak = s.leak.map((v, k) => k < 7 ? 0.3 : 0); s.leak[2] = 0.4;
  const c = L.refreshCost(s), J0 = L.derive(s).J, money = s.c;
  L.tick(s, 0.1); assert.strictEqual(s.fresh, 2, 'the most leaked of the kept ones first'); s.events.length = 0;
  assert.ok(money.sub(s.c).gt(c.mul(0.5)), 'it costs money'); assert.ok(Math.abs(L.derive(s).J / J0 - (1 - L.EVALS.graders)) < 1e-6, 'the grading office gives EVALS.graders of its time');
  const got: [string, number][] = []; for (let i = 0; i < (2 * L.EVALS.sec + L.EVALS.carry) * 10 + 5; i++) { L.tick(s, 0.1); for (const e of s.events) if (e.type === 'refresh' || e.type === 'carry' || e.type === 'fresh') got.push([e.type, e.msg]); s.events.length = 0; }
  assert.deepStrictEqual(got, [['carry', 2], ['refresh', 0], ['fresh', 2], ['carry', 0], ['fresh', 0]], 'the next begins as the first leaves; a carrier takes each over the road');
  assert.strictEqual(s.fresh, -1, 'then it rests: both are fresh enough'); assert.ok(s.leak[0] < 0.05 && s.leak[2] < 0.1); assert.ok(s.leak[1] > 0.3 && s.leak[5] >= 0.3, 'the sets it does not keep go on leaking');
  const poor = office([0]); poor.leak[0] = 0.9; poor.c = D(0); for (const x of poor.st) x.auto = 0; const need = L.refreshCost(poor); assert.ok(need.gt(1e6)); L.tick(poor, 0.1); assert.strictEqual(poor.fresh, -1, 'no money, no set'); poor.c = need.mul(2); L.tick(poor, 0.1); assert.strictEqual(poor.fresh, 0);
});

test('the leak clears only when the carried set arrives, never before (founder review of 21 Dec, 16:15)', () => {
  const s = office([0]); s.leak[0] = 0.3;
  const lk = () => s.leak[0], before = lk(); L.tick(s, 0.1); assert.strictEqual(s.fresh, 0); s.events.length = 0;
  let t = 0, set = -1, arrived = -1, prev = lk();
  for (let i = 0; i < (L.EVALS.sec + L.EVALS.carry) * 10 + 20; i++) { L.tick(s, 0.1); t += 0.1;
    for (const e of s.events) { if (e.type === 'carry' && e.msg === 0) set = t; if (e.type === 'fresh' && e.msg === 0) arrived = t; }
    s.events.length = 0;
    if (arrived < 0) { assert.ok(lk() >= prev - 1e-12, 'the leak never drops before the set arrives (t=' + t.toFixed(1) + ')'); prev = lk(); } }
  assert.ok(set > 0 && Math.abs(set - L.EVALS.sec) < 0.15, 'the set leaves the office when it is written: ' + set);
  assert.ok(arrived > 0 && Math.abs(arrived - set - L.EVALS.carry) < 0.15, 'and arrives a carry later: ' + (arrived - set));
  assert.ok(lk() < 0.001, 'then the room is fresh');
  // while it is on the road the same set is not written again
  const s2 = office([2]); s2.leak[2] = 0.9; L.sendSet(s2, 2);
  assert.ok(L.carrying(s2, 2)); assert.strictEqual(L.nextSet(s2), -1, 'a set on its way is not written twice'); L.tick(s2, 0.1); assert.strictEqual(s2.fresh, -1);
});

test('an event refresh goes through the same courier: the leak stays until the set arrives', () => {
  const s = lab(); s.rv.evals = true; s.rooms.evals = 1; s.leak = s.leak.map(() => 0.6);
  L.sendSet(s, 1); assert.ok(s.events.some(e => e.type === 'carry' && e.msg === 1)); s.events.length = 0;
  L.sendSet(s, 1); assert.strictEqual(s.carry.length, 1, 'one courier per set');
  run(s, L.EVALS.carry - 1); assert.ok(s.leak[1] >= 0.6, 'still leaked on the road');
  run(s, 1.5); assert.ok(s.leak[1] < 0.01, 'fresh once it arrives');
});

test('the record names the leak share, and says when it cost the honest ending', () => {
  const s = lab(); s.honT = 1000; s.hon = 900; s.honLeak = 60; s.stats.hacksShown = 100; s.stats.hacksPassed = 5;
  assert.strictEqual(L.ending(s), 'mostly');
  const r = L.record(s); assert.ok(Math.abs(r.leak - 0.06) < 1e-9); assert.ok(r.leakCost, 'without the leak the run would be honest');
  s.honLeak = 10; assert.ok(!L.record(s).leakCost, 'a small leak did not cost it');
  s.honLeak = 60; s.audits = 9; assert.ok(!L.record(s).leakCost, 'audits cost it, not the leak');
  const a = lab(); a.rv.evals = true; a.firstAuto = 0; a.leak = a.leak.map(() => 1); run(a, 60);
  assert.ok(Math.abs(L.leakShare(a) - L.EVALS.rec) < 0.01, 'a fully leaked lab loses EVALS.rec of its honesty: ' + L.leakShare(a));
  const b = lab(); b.rv.evals = true; b.firstAuto = 0; run(b, 60);
  assert.ok(Math.abs(L.runShare(a) - L.runShare(b)) < 0.005, 'and the leak is not counted twice: the run share leaves it out: ' + L.runShare(a) + ' / ' + L.runShare(b));
});

test('eval writers work in the evals office and slow the leak', () => {
  const s = lab(); s.rv.evals = true; s.rv.fake = true; s.rooms.data = 1; s.rooms.break = 1;
  const before = L.derive(s); assert.strictEqual(before.roles.evals, 0, 'no evals office, no eval writers');
  s.rooms.evals = 1; const after = L.derive(s);
  assert.ok(after.roles.evals > 0); assert.ok(after.leakRate < before.leakRate, 'they slow the leak');
});

test('the note line names the office until it stands, then only a set that holds a graduation back (brief T)', () => {
  const s = lab(); s.rv.evals = true; s.leak = s.leak.map((v, k) => k < 7 ? 0.9 : 0);
  const names = L.ROOM_DEFS.map(r => r.id), hint = () => L.shortages(s, L.derive(s), names).find(x => x.kind === 'leak');
  assert.ok(/Build the evals office/.test(hint()!.msg) && /across the road/.test(hint()!.msg), hint()?.msg);
  s.rooms.evals = 1; s.keep = [0, 1, 2, 3]; assert.strictEqual(hint(), undefined, 'leaking alone is no news once the office stands: its sheet shows it');
  // Drawing's loop is there, and only its set is missing
  s.machine = 1; s.t = 1e4; s.calmAt = 0; s.tier = 6; s.builtAt = s.st.map(() => 9000); s.c = D(1e20); s.st[6].T = s.st[6].P = D(1e12);
  assert.strictEqual(L.heldBack(s), 6); assert.ok(/^draw could graduate, but its test has leaked \(90%\)\. Keep draw's set fresh in the evals office\.$/.test(hint()!.msg), hint()?.msg);
  assert.ok(/one of the 4 places/.test(L.graduation(s)[6].why), L.graduation(s)[6].why); assert.ok(/only a fresh set is missing/.test(L.setWorth(s, 6)));
  s.c = D(1); assert.strictEqual(hint(), undefined, 'nothing to say while the graduation itself is out of reach'); s.c = D(1e20);
  assert.ok(L.swapKept(s, 6, 1)); assert.strictEqual(L.heldBack(s), -1); assert.strictEqual(hint(), undefined, 'a place is on the way to a fresh set'); assert.ok(/fresh one coming/.test(L.graduation(s)[6].why));
  s.rv.last = 1e9; run(s, L.EVALS.sec * 5 + L.EVALS.carry); assert.ok(L.graduation(s)[6].ready, L.graduation(s)[6].why);
});

test('graduation trusts the fresh-set share, not a leaked one', () => {
  const s = lab(); s.rv.evals = true; s.leak = s.leak.map(() => 1);
  const d = L.derive(s).sd[0]!;
  assert.ok(d.f < d.fair);
  const g = L.graduation(s)[0];
  assert.ok(!/real/.test(g.why) || d.fair < L.GRAD.honesty, 'a leaked set alone does not block graduation: ' + g.why);
});

test('the player picks which sets are kept: one goes in, one leaves, and the first built are kept to begin with (brief T)', () => {
  const s = lab(); s.rv.evals = true; s.c = D(1e15); s.builtAt = [0, 9, 3, 4, 5, 6, 7]; assert.ok(L.buildRoom(s, 'evals'));
  assert.deepStrictEqual(s.keep, [0, 2, 3, 4], 'the first four built, in the order they were'); assert.strictEqual(L.places(s), L.EVALS.keep); s.events.length = 0;
  assert.ok(!L.swapKept(s, 2, 0) && !L.swapKept(s, 5, 1) && !L.swapKept(s, 9, 0), 'not one already kept, not in place of one that is not, not an unbuilt room');
  s.leak[5] = 0.8; s.leak[2] = 0.1; assert.ok(L.swapKept(s, 5, 2)); assert.deepStrictEqual(s.keep, [0, 5, 3, 4]); assert.strictEqual(s.picks, 1); assert.ok(s.events.some(e => e.type === 'pick' && e.msg === 5));
  assert.strictEqual(s.leak[2], 0.1, 'the one that leaves keeps the set it has'); L.tick(s, 0.1); assert.strictEqual(s.fresh, 5, 'the newcomer is written next');
  // a fifth place comes with the first Act IV room, and goes to it (founder review of 22 Dec, 01:30)
  const games = L.ROOM_DEFS.findIndex(r => r.id === 'games'); for (const x of s.st) if (x.k < 8) { x.built = true; x.auto = 3; } s.st[7].auto = 0; s.c = D(1e20);
  assert.ok(L.build(s, games)); assert.strictEqual(L.places(s), 5); assert.deepStrictEqual(s.keep, [0, 5, 3, 4, games]);
  // a save from before the office kept anything gets the first built
  const old = JSON.parse(JSON.stringify(s)); delete old.keep; old.queue = [3]; const up = L.upgrade(Object.assign(L.newState(0), old)); assert.strictEqual(up.keep!.length, 5); assert.ok(!('queue' in up));
});

test('the office writes the most leaked of the kept sets, by %, whatever its room\'s size (founder play review of 21 Dec, 18:11)', () => {
  const s = office([0, 6]); s.leak = s.leak.map(() => 0.3); s.leak[0] = 0.28; s.leak[6] = 0.85; s.leak[3] = 0.99;
  assert.strictEqual(L.nextSet(s), 6, 'Mazes makes the most progress, but the 85% set is the worst; the 99% one is not kept'); s.leak[0] = s.leak[6] = L.EVALS.at; assert.strictEqual(L.nextSet(s), -1, 'fresh enough');
});

test('a fresh set is priced by the lab: seconds of the training rooms\' income, never a rounding error', () => {
  const s = lab(); s.rv.evals = true; s.rooms.evals = 1;
  const small = L.refreshCost(s); for (const x of s.st) x.T = x.T.mul(1e6);
  const big = L.refreshCost(s); assert.ok(big.gt(small.mul(1e4)), 'it grows with the lab: ' + L.fmt(small) + ' → ' + L.fmt(big));
  const inc = L.derive(s).sd.reduce((a, d) => d ? a.add(d.income) : a, D(0));
  const r = big.div(inc).toNumber(); assert.ok(Math.abs(r - L.EVALS.price) < 0.1 * L.EVALS.price, 'about EVALS.price seconds of income: ' + r);
  assert.ok(L.refreshCost(L.newState(0, 1)).gte(L.EVALS.cost), 'never under EVALS.cost');
});

test('the leak on the record: a lab left leaking loses more honesty than an honest run can spare', () => {
  const mk = (leak: number) => { const s = lab(); s.rv.evals = true; s.rv.last = 1e9; s.firstAuto = 0; s.leak = s.leak.map(() => leak); s.stats.hacksShown = 100;
    for (let i = 0; i < 6000; i++) { s.leak = s.leak.map(() => leak); L.tick(s, 0.1); s.events.length = 0; } return s; };
  const kept = mk(0.05), left = mk(0.9), lost = L.realShare(kept) - L.realShare(left);
  assert.ok(Math.abs(L.leakShare(left) - L.EVALS.rec * 0.9) < 0.01 && Math.abs(lost - L.EVALS.rec * 0.85) < 0.01, 'honesty loses EVALS.rec × the mean leak: ' + lost);
  assert.ok(lost > 1 - L.HONEST.share, 'more than the whole margin of an honest run');
});

test('each row shows what its set costs; they add up to the sheet\'s total, and the most leaked costs the most (round 9 must-fix 2)', () => {
  const s = lab(); s.rv.evals = true; s.rooms.evals = 1; s.leak = s.leak.map((v, k) => k < 7 ? 0.3 : 0); s.leak[0] = 0.09; s.leak[3] = 0.89;
  const G = L.derive(s), ks = L.built(s).map(x => x.k), back = ks.map(k => L.honestyBack(s, k));
  assert.ok(Math.abs(back.reduce((a, b) => a + b, 0) - 100 * L.scoreLeak(s, G)) < 1e-9, 'the rows add up to "off honesty now"');
assert.strictEqual(Math.max(...back), L.honestyBack(s, 3), 'the most leaked set costs the most');
  assert.ok(/points off honesty now/.test(L.setWorth(s, 3)), 'and the row says so: ' + L.setWorth(s, 3));
  // refreshing Block towers (89%) beats refreshing Mazes (9%), though Mazes makes the most progress
  const after = (k: number) => { const t = L.newState(0, 1); Object.assign(t, JSON.parse(JSON.stringify(s))); L.reviveNums(t); t.firstAuto = 0; t.hon = t.honT = t.honLeak = 0; t.rv.last = 1e9; t.leak[k] = 0; for (let i = 0; i < 3000; i++) { L.tick(t, 0.1); t.events.length = 0; } return L.realShare(t); };
  assert.ok(after(3) > after(0) + 0.02, 'a fresh Block towers set keeps more honesty than a fresh Mazes one: ' + after(3) + ' / ' + after(0));
});

test('the leak hint writes every room\'s possessive properly: "GPU kernels\' held-out set" (round 9b)', () => {
  const names = L.ROOM_DEFS.map(r => /name:\s*'([^']+)'/.exec(readFileSync(fileURLToPath(new URL('../src/ui/tasks/' + r.task + '.ts', import.meta.url)), 'utf8'))?.[1] || '');
  assert.ok(names.every(Boolean) && names.includes('GPU kernels') && names.includes('Sorting'), 'the page\'s own room names: ' + names);
  for (let k = 0; k < names.length; k++) {
    const s = lab(); for (const x of s.st) { x.built = true; x.auto = 3; x.T = x.P = D(1e6); } s.rv.evals = true; s.rooms.evals = 1; s.keep = [0, 1, 2, 3].map(q => q === k ? 4 : q); s.leak = s.leak.map((_, i) => i === k ? 0.9 : 0.1);
    s.machine = 1; s.t = 1e5; s.calmAt = 0; s.tier = 6; s.c = D(1e30); s.st[k].T = s.st[k].P = D(1e25);
    const m = L.shortages(s, L.derive(s), names).find(x => x.kind === 'leak')!.msg;
    assert.ok(m.includes('Keep ' + names[k] + (/s$/.test(names[k]) ? "'" : "'s") + ' set fresh'), m);
  }
});

test('from 140 min to Act III\'s end, and through Act IV to the Machine, the leak hint gets its turn and no hint repeats itself (round 9 finding 1, brief N)', () => {
  // the state.ts player to 140 min, then on to the Machine without ever building the evals office; the note
  // line shows what nextHint picks each second, as the page does
  const s = L.newState(0, 1), names = ['Mazes', 'Sorting', 'Arithmetic', 'Block towers', 'Circuits', 'Protein folding', 'Drawing', 'GPU kernels', 'Code repair', 'Abstraction', 'Games'];
  // each act's stretch is counted on its own: the limit of four was set for 140 min to the seventh loop, where the Machine stood then
  const at: Record<string, number> = {}, acts: Record<string, number>[] = [{}, {}], wait = L.HINT_WAIT.times * L.SLIP.every;
  let bl = 0, last = -1, over = 0, slipping = 0, worstGap = 0;
  for (let t = 0; t < 300 * 60 && !s.machine; t++) {
    if (t < 240 || bl > 0) { if (t % 4 === 0) benchRound(s, 0.8); bl--; }
    if (t % 600 === 0 || t < 240) { shop(s, ['room:evals']); bl = 60; }
    L.advance(s, 1000); s.events.length = 0;
    if (t < 140 * 60) continue;
    const G = L.derive(s), list = L.shortages(s, G, names), h = L.nextHint(list, at, s.t);
    if (h) { const key = h.msg.replace(/[\d.,$]+[A-Za-z]*/g, '#'), times = acts[L.machineLooping(s) >= L.SEAM_LOOPS ? 1 : 0]!; times[key] = (times[key] || 0) + 1; } // the same line, whatever its numbers
    if (list.some(x => x.kind === 'slip' || x.kind === 'judge')) slipping++;
    if (h?.kind === 'leak') last = s.t;
    if (list.some(x => x.kind === 'leak')) { over++; if (last < 0) last = s.t - wait; worstGap = Math.max(worstGap, s.t - last); }
    else last = -1;
  }
  const leak = Object.entries(acts[0]!).filter(([m]) => /^Held-out/.test(m)).reduce((a, [, n]) => a + n, 0);
  assert.ok(!s.rooms.evals && s.refreshes === 0, 'the office was never built');
  assert.ok(over > 600, 'over-reporting passed EVALS.hint for a while (' + over + ' s)');
  assert.ok(slipping > 60, 'with judging slipping meanwhile (' + slipping + ' s)');
  assert.ok(leak >= 2, 'the leak hint showed ' + leak + ' times');
  assert.ok(worstGap <= wait + 2, 'at worst ' + worstGap + ' s apart while it held');
  for (const times of acts) for (const [m, n] of Object.entries(times)) assert.ok(n <= 4, n + ' times: ' + m);
});

test('the judging advice names a step that matters at the player\'s money, not the cheapest (brief N)', () => {
  const s = lab(); s.rv.graders = true; s.rooms.servers = s.rooms.break = 1; s.racks = 40; s.engineers = 6; s.gens = 30; s.chillers = 30; s.tier = 2; s.graders = 2; // a break room, so half the freed researchers mentor and a grader still matters
  for (let k = 0; k < 7; k++) { s.st[k].agents = 40; s.st[k].T = D(1e12); s.st[k].P = D(1e12); }
  s.t = 1000; s.c = D(4e11);
  const G = L.derive(s), jf = L.judgedShare(G), h = L.shortages(s, G, []).find(x => x.kind === 'slip' || x.kind === 'judge');
  assert.ok(h, 'judging slips in this lab: ' + Math.round(jf * 100) + '%');
  assert.ok(L.costOf(s, 'graders').lt(s.c.mul(1e-4)), 'a grader is a trivial buy here');
  assert.ok(!/Hire a grader/.test(h!.msg), 'not the cheapest step: ' + h!.msg);
  const poor = lab(); Object.assign(poor, { rv: s.rv, rooms: s.rooms, racks: 40, engineers: 6, gens: 30, chillers: 30, tier: 2, graders: 2, t: 1000 }); poor.st = s.st; poor.c = D(100);
  const hp = L.shortages(poor, L.derive(poor), []).find(x => x.kind === 'slip' || x.kind === 'judge');
  assert.ok(hp && /Hire a grader/.test(hp.msg), 'with little money, the cheapest: ' + hp?.msg);
});

test('at 29 of 30 graders with the Formal verifier the advice is a purchase that moves judging, or the bench (round 9b)', () => {
  const late = (c: number) => { const s = lab(); s.rv.graders = true; s.rooms.servers = 1; s.rlvl.servers = 9; s.rlvl.power = 11; s.rooms.power = s.rooms.cooling = 1; s.racks = 40; s.engineers = 6; s.gens = 34; s.chillers = 30; s.gpu = 4;
    s.tier = L.TIERS.length - 1; s.rlvl.grading = 9; s.graders = 29; s.bots = 60; for (let k = 0; k < 7; k++) { s.st[k].agents = 60; s.st[k].T = D(1e12); s.st[k].P = D(1e12); } s.t = 1000; s.c = D(c); return s; };
  const advice = (s: L.State) => L.shortages(s, L.derive(s), []).find(x => x.kind === 'slip' || x.kind === 'judge')!.msg;
  const s = late(1e12), jf = L.judgedShare(L.derive(s)), msg = advice(s);
  assert.ok(jf < L.SLIP.below && L.costOf(s, 'graders').lt(5e3), 'judging slips and a grader is a trivial buy: ' + jf);
  assert.ok(!/Hire (a|1) grader/.test(msg), 'not the last grader: ' + msg);
  const m = msg.match(/Deploy (\d+) automated graders \(\$/); assert.ok(m, 'it says how many to buy: ' + msg);
  for (let i = 0; i < +m![1]; i++) assert.ok(L.buy(s, 'bots'), 'and the player can afford them all');
  assert.ok(s.c.gte(1e12 * (1 - L.ADVICE.spend) * 0.999), 'for a tenth of the money at most'); assert.ok(L.judgedShare(L.derive(s)) >= jf + L.ADVICE.gain, 'which moves judging');
  // when the automated graders cost too much to matter, nothing is worth naming: the bench is
  const full = late(1e12); full.bots = 150; const f = advice(full); assert.ok(/Grade on the bench/.test(f) && !/\$/.test(f), f);
  const now = JSON.stringify(s); advice(s); assert.strictEqual(JSON.stringify(s), now, 'trying purchases changes nothing');
});

test('every resource hint names a purchase that matters at the player\'s money, and how many (round 9b)', () => {
  // a rich late lab short of each resource in turn: what the hint names ends the shortage, for a tenth of the money at most
  const rich = () => { const s = lab(); for (const r of ['servers', 'power', 'cooling', 'data']) s.rooms[r] = 1; for (const b of ['graders', 'energy', 'water', 'data', 'compute']) s.rv[b] = true;
    Object.assign(s.rlvl, { servers: 9, power: 20, cooling: 20, data: 6, grading: 9 }); Object.assign(s, { machine: 6, racks: 40, engineers: 6, gens: 55, chillers: 55, licenses: 60, curators: 3, t: 1000, c: D(2.5e20), data: 1e9 }); return s; };
  const cases: [string, string, RegExp, (s: L.State) => void, (G: L.Derived) => number][] = [
    ['energy', 'gens', /Add (\d+) generators/, s => { s.gens = 10; }, G => G.powerEff], ['water', 'chillers', /Install (\d+) chillers/, s => { s.chillers = 6; }, G => G.coolEff],
    ['data', 'license', /License (\d+) datasets/, s => { s.machine = 0; s.data = 0; s.licenses = 1; for (const x of s.st) { x.auto = 2; x.agents = 60; } }, G => G.dSupply / G.dNeed]];
  for (const [kind, id, words, set, gauge] of cases) {
    const s = rich(); set(s); const G = L.derive(s), h = L.shortages(s, G, []).find(x => x.kind === kind); assert.ok(h, 'short of ' + kind);
    const m = h!.msg.match(words); assert.ok(m, kind + ' says how many: ' + h!.msg); const c = s.c;
    for (let i = 0; i < +m![1]; i++) assert.ok(L.buy(s, id)); assert.ok(gauge(L.derive(s)) >= 1 - 1e-9, kind + ' is no longer short: ' + gauge(L.derive(s)));
    assert.ok(c.sub(s.c).lte(c.mul(L.ADVICE.spend)), 'for a tenth of the money');
    assert.ok(h!.gauge! < 1, 'and it has a gauge, so it is spaced like judging');
  }
  // full slots: the room to expand, sized the same way
  const s = rich(); s.rlvl.power = 3; s.gens = 12; const e = L.shortages(s, L.derive(s), []).find(x => x.kind === 'energy')!.msg; assert.ok(/Expand the power room (\d+ times )?\(\$.+\) for more generators/.test(e), e);
});

test('a lasting shortage shows every 15 minutes, not every 2 (round 9b); one that comes back is news again', () => {
  const s = lab(); s.rooms.servers = s.rooms.power = 1; s.rv.energy = true; s.machine = 1; s.racks = 20; s.engineers = 3; s.gens = 2;
  const list = L.shortages(s, L.derive(s), []).filter(h => h.kind === 'energy'), at: Record<string, number> = {}; assert.strictEqual(list.length, 1);
  let n = 0; for (let t = 0; t < 1800; t++) if (L.nextHint(list, at, t)) n++;
  assert.strictEqual(n, 2, 'half an hour short of energy: ' + n + ' hints');
  const at2: Record<string, number> = {}; assert.ok(L.nextHint(list, at2, 0));
  for (let t = 1; t < 60; t++) L.nextHint([], at2, t); assert.strictEqual(L.nextHint(list, at2, 60), null, 'a minute without it is the same shortage');
  for (let t = 61; t < 200; t++) L.nextHint([], at2, t); assert.strictEqual(L.nextHint(list, at2, 200)?.kind, 'energy');
});

test('a hint shown waits HINT_WAIT unless its gauge falls further; the slot passes down the list (brief N)', () => {
  const at: Record<string, number> = {}, slip = (g: number) => ({ kind: 'slip', every: L.SLIP.every, gauge: g, msg: 's' }), leak = { kind: 'leak', every: L.SLIP.every, gauge: 0.9, msg: 'l' };
  assert.strictEqual(L.nextHint([slip(0.6), leak], at, 0)?.kind, 'slip');
  assert.strictEqual(L.nextHint([slip(0.6), leak], at, 1)?.kind, 'leak', 'the next one down gets the slot');
  assert.strictEqual(L.nextHint([slip(0.55), leak], at, L.SLIP.every + 1), null, 'a few points worse is not enough');
  assert.strictEqual(L.nextHint([slip(0.44), leak], at, L.SLIP.every + 2)?.kind, 'slip', '15 points worse shows again');
  assert.strictEqual(L.nextHint([slip(0.44), leak], at, L.SLIP.every * 2), null);
  assert.strictEqual(L.nextHint([slip(0.44), leak], at, L.SLIP.every * 3 + 2)?.kind, 'leak', 'after HINT_WAIT');
});

test('a set being written is no judging shortage by itself: the hint and the camera hold still while the office works (brief T)', () => {
  const st = office([0, 1, 2, 3]); st.t = 1e4; st.rv.graders = true; st.tier = 0; st.graders = 0; st.racks = 5000; st.gens = st.chillers = st.engineers = 1e4; for (const x of st.st) x.agents = 40;
  for (; st.graders < 1e4 && L.judgedShare(L.derive(st)) < 0.5;) st.graders += 0.1; // just enough graders while the office rests
  const kinds = (fresh: number) => { st.fresh = fresh; const G = L.derive(st); return [L.judgedShare(G) < 0.45, L.shortages(st, G, []).filter(x => x.kind === 'judge').length] as const; };
  const idle = kinds(-1), busy = kinds(2); assert.deepStrictEqual(idle, [false, 0]); assert.deepStrictEqual(busy, [true, 0], 'short only while the set is written: said nowhere but on the gauge');
});
