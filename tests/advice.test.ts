// The note line's advice: it names a purchase that matters at the player's money, says how many, and no hint nags.
// Run: node --test tests/advice.test.ts   Covers: src/sim/logic.ts (shortages, together, nextHint, ADVICE, SLIP, HINT_WAIT)
import test from 'node:test';
import assert from 'node:assert';
import * as L from '../src/sim/logic.ts';
import { D } from '../src/sim/num.ts';
import { shop, benchRound } from '../src/sim/sim.ts';
import { follow } from '../tools/balance/nextline.ts';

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

/** Three rooms at work, every gauge up and every support room built, and enough of everything: each case takes away what it is about. */
const plain = () => { const s = L.newState(0, 1); for (const b of ['graders', 'energy', 'water', 'data', 'compute', 'money']) s.rv[b] = true; for (const r of ['servers', 'power', 'cooling', 'data']) s.rooms[r] = 1;
  for (let k = 0; k < 3; k++) { const x = s.st[k]!; x.built = true; x.auto = 1; x.res = 2; x.T = D(1e4); x.P = x.T; }
  Object.assign(s.rlvl, { grading: 9, servers: 14, power: 20, cooling: 20, data: 8 }); return Object.assign(s, { graders: 30, tier: 4, t: 1000, gens: 60, chillers: 60, engineers: 10, racks: 10, data: 1e12 }); };
/** Up to three buys of `kit` the player can pay for that together move the gauge as far as a hint asks (ADVICE), found by trying them all. */
const mends = (s: L.State, kit: string[], gauge: (G: L.Derived) => number): string => { const was = gauge(L.derive(s)); let found = '';
  const go = (t: L.State, left: number, path: string[]) => { for (const id of kit) { if (found) return; const u = L.BUY[id]!; if (!L.canBuy(t, id)) continue; const q = { ...t, rlvl: { ...t.rlvl }, events: [] } as L.State; q.c = q.c.sub(u.cost(q, null as never)); u.buy(q, null as never);
    const now = gauge(L.derive(q)); if (now >= 1 || (now > was + 1e-6 && now - was >= Math.min(L.ADVICE.gain, L.ADVICE.part * was))) { found = [...path, id].join(' + '); return; } if (left > 1) go(q, left - 1, [...path, id]); } };
  go(s, 3, []); return found; };

test('two racks, no engineer and plenty of money: the hint names the engineer, then the rack, never fewer agents (the founder, 24 Dec 2026)', () => {
  const s = plain(); Object.assign(s, { racks: 2, engineers: 0, gens: 0, chillers: 0, c: D(352e3) }); s.rlvl.servers = 0; s.st[0]!.agents = 10; const hint = () => L.shortages(s, L.derive(s), []).find(h => h.kind === 'compute');
  const at = (more: object) => L.derive({ ...s, ...more } as L.State).computeRatio; assert.ok(Math.abs(at({ racks: 3 }) - at({})) < 1e-9 && Math.abs(at({ engineers: 1 }) - at({})) < 1e-9, 'neither helps alone');
  assert.ok(hint()!.msg.endsWith('Hire an engineer ($50): the next rack needs one.'), hint()!.msg); assert.strictEqual(hint()!.buy, 'engineers'); assert.ok(L.buy(s, 'engineers')); assert.strictEqual(hint()!.buy, 'racks'); while (hint()) assert.ok(L.buy(s, hint()!.buy!)); assert.ok(L.derive(s).computeRatio >= 1);
});

test('whenever the lab is short and buys the player can pay for would mend it, together or alone, the hint names one, and following it gets there', () => {
  let short = 0, pairs = 0; const gave = new Set<string>();
  const look = (kind: string, s: L.State, kit: string[], gauge: (G: L.Derived) => number) => { const hint = () => L.shortages(s, L.derive(s), []).find(h => h.kind === kind), h = hint(); if (!h) return; short++; if (h.msg.includes('Build a power room')) gave.add('plot'); const way = mends(s, kit, gauge), was = gauge(L.derive(s)); if (!way) return; if (way.includes('+')) pairs++;
    assert.ok(h.buy || h.msg.includes('Build a power room'), `${kind}: ${way} would do it, but: ${h.msg} (${s.racks} racks, ${s.engineers} engineers, ${s.gens} generators, $${s.c})`); if (!h.buy) return; gave.add(kind + ' ' + h.buy);
    for (let i = 0; i < 40 && gauge(L.derive(s)) <= was + 1e-9; i++) { const b = hint()?.buy; if (!b || !L.canBuy(s, b)) break; assert.ok(L.buy(s, b)); } assert.ok(gauge(L.derive(s)) > was + 1e-9 || !hint()?.buy || !L.canBuy(s, hint()!.buy!), `${kind}: following the hint from ${h.msg} moves nothing`); };
  for (const agents of [6, 400]) for (const servers of [0, 2]) for (const power of [-1, 0, 2]) for (const cash of [100, 1e3, 1e4, 1e6]) for (let racks = 1; racks <= 6 + 6 * servers; racks++) for (const engineers of [0, 1, 2]) for (const gens of power < 0 ? [0] : [0, 1, 3]) {
    const s = plain(); if (power < 0) s.rooms.power = 0; else s.rlvl.power = power; s.rlvl.servers = servers; Object.assign(s, { racks, engineers, gens, c: D(cash) }); s.st[0]!.agents = agents; look('compute', s, ['racks', 'engineers', 'gens', 'serverRoom', 'powerRoom', 'gpu'], G => G.computeRatio); }
  for (const lvl of [0, 1, 3, 8]) for (const racks of [10, 30, 80]) for (const full of [1, .6]) for (const cash of [100, 1e3, 1e4, 3e4, 1e5, 1e6, 1e8]) { const n = Math.floor((3 + 3 * lvl) * full), at = (o: object) => Object.assign(plain(), { racks, c: D(cash) }, o);
    const e = at({ gens: n }); e.rlvl.power = lvl; look('energy', e, ['gens', 'powerRoom'], G => G.powerEff); // an expansion dearer than a tenth of the money used to be tried without the generator it is for, as if it did nothing
    for (const recyc of [0, 4]) { const w = at({ chillers: n, recyc }); w.rlvl.cooling = lvl; look('water', w, ['chillers', 'recyc', 'coolRoom'], G => G.coolEff); }
    for (const licenses of [1, L.RES.licMax]) { const d = at({ curators: n, licenses, data: 0 }); d.rlvl.data = lvl; d.st[0]!.agents = 400; look('data', d, ['license', 'curators', 'dataRoom', 'crawler'], G => G.dNeed > 0 ? Math.min(1, G.dSupply / G.dNeed) : 1); } }
  assert.ok(short > 1000 && pairs > 100, `${short} short, ${pairs} that need two`); for (const w of ['plot', 'compute engineers', 'compute racks', 'compute gens', 'energy powerRoom', 'water coolRoom', 'data license']) assert.ok(gave.has(w), w + ' was never named: ' + [...gave].join(', '));
});

test('following only the "next:" line for an hour, at a buy every 20 s, no gauge stays short for five minutes (the founder: compute, from 12 to 36 minutes)', () => {
  for (const seed of [1, 3, 6]) { const since = new Map<string, number>(); let seen = 0;
    follow(seed, 60, (s, G) => { const now = new Map(L.shortages(s, G).filter(h => h.kind !== 'goal').map(h => [h.kind === 'slip' ? 'judge' : h.kind as string, h.msg])); for (const k of [...since.keys()]) if (!now.has(k)) since.delete(k);
      for (const [k, msg] of now) { const at = since.get(k) ?? s.t; since.set(k, at); seen++; assert.ok(s.t - at < 300, `seed ${seed}, minute ${(s.t / 60).toFixed(0)}: ${k} short since ${(at / 60).toFixed(0)}: ${msg}`); } }, false, 20); assert.ok(seen > 3, 'the lab was never short'); }
});
