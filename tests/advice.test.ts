// The note line's advice: it names a purchase that matters at the player's money, says how many, and no hint nags.
// Run: node --test tests/advice.test.ts   Covers: src/sim/logic.ts (shortages, nextHint, ADVICE, SLIP, HINT_WAIT)
import test from 'node:test';
import assert from 'node:assert';
import * as L from '../src/sim/logic.ts';
import { D } from '../src/sim/num.ts';
import { shop, benchRound } from '../src/sim/sim.ts';

/** A lab of seven looping rooms and plenty of money. */
const lab = () => { const s = L.newState(0, 1); s.c = D(1e15); s.graders = 6; s.tier = 3;
  for (let k = 0; k < 7; k++) { const x = s.st[k]; x.built = true; x.auto = 3; x.res = 4; x.lvl = 1; x.T = D(1e6 / (k + 1)); x.P = x.T; } return s; };

test('from 140 min to Act III\'s end, and through Act IV to the Machine, no hint repeats itself (round 9 finding 1, brief N)', () => {
  // the shopping player to 140 min, then on to the Machine; the note line shows what nextHint picks each second, as the page does
  const s = L.newState(0, 1), names = ['Mazes', 'Sorting', 'Arithmetic', 'Block towers', 'Circuits', 'Protein folding', 'Drawing', 'GPU kernels', 'Code repair', 'Abstraction', 'Games'];
  // each act's stretch is counted on its own: the limit of four was set for 140 min to the seventh loop, where the Machine stood then
  const at: Record<string, number> = {}, acts: Record<string, number>[] = [{}, {}]; let bl = 0, slipping = 0;
  for (let t = 0; t < 300 * 60 && !s.machine; t++) {
    if (t < 240 || bl > 0) { if (t % 4 === 0) benchRound(s, 0.8); bl--; }
    if (t % 600 === 0 || t < 240) { shop(s); bl = 60; }
    L.advance(s, 1000); s.events.length = 0;
    if (t < 140 * 60) continue;
    const list = L.shortages(s, L.derive(s), names), h = L.nextHint(list, at, s.t);
    if (h) { const key = h.msg.replace(/[\d.,$]+[A-Za-z]*/g, '#'), times = acts[L.machineLooping(s) >= L.SEAM_LOOPS ? 1 : 0]!; times[key] = (times[key] || 0) + 1; } // the same line, whatever its numbers
    if (list.some(x => x.kind === 'slip' || x.kind === 'judge')) slipping++;
  }
  assert.ok(slipping > 60, 'judging slips meanwhile (' + slipping + ' s)');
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
  const full = late(1e12); full.bots = 150; const f = advice(full); assert.ok(/Grade a round on the bench/.test(f) && !/\$/.test(f), f);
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
  const at: Record<string, number> = {}, slip = (g: number) => ({ kind: 'slip', every: L.SLIP.every, gauge: g, msg: 's' }), next = { kind: 'data', every: L.SLIP.every, gauge: 0.9, msg: 'd' };
  assert.strictEqual(L.nextHint([slip(0.6), next], at, 0)?.kind, 'slip');
  assert.strictEqual(L.nextHint([slip(0.6), next], at, 1)?.kind, 'data', 'the next one down gets the slot');
  assert.strictEqual(L.nextHint([slip(0.55), next], at, L.SLIP.every + 1), null, 'a few points worse is not enough');
  assert.strictEqual(L.nextHint([slip(0.44), next], at, L.SLIP.every + 2)?.kind, 'slip', '15 points worse shows again');
  assert.strictEqual(L.nextHint([slip(0.44), next], at, L.SLIP.every * 2), null);
  assert.strictEqual(L.nextHint([slip(0.44), next], at, L.SLIP.every * 3 + 2)?.kind, 'data', 'after HINT_WAIT');
});
