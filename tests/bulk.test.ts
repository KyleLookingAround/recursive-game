// Buying in tens: when a press buys ten, the top-up to a whole ten, and that it never does more than single presses would.
// Run: node --test tests/bulk.test.ts
// Covers: src/sim/logic.ts (bulk, buyMany, racksFit, rackWarn). tests/ui_check.py (buy_tens) presses the row.
import test from 'node:test';
import assert from 'node:assert';
import * as L from '../src/sim/logic.ts';
import { D } from '../src/sim/num.ts';
import { PROFILES, run } from '../src/sim/sim.ts';

const lab = () => { const s = L.newState(0, 1); s.rv.graders = 1 as never; s.rooms.servers = true as never; s.rlvl.grading = 9; s.rlvl.servers = 9; s.graders = 7; s.racks = 20; return s; };
const price = (s: L.State, id: string, n: number) => { let c = D(0); const t = { ...s, st: s.st.map(x => ({ ...x })), rlvl: { ...s.rlvl }, events: [] } as L.State; for (let i = 0; i < n; i++) { c = c.add(L.costOf(t, id)); L.BUY[id].buy(t, null as never); } return c; };

test('ten at a time from the moment the purse holds ten times the next ten, and not before', () => {
  const s = lab(), at = price(s, 'racks', 10).mul(10);
  s.c = at.mul(0.999); assert.strictEqual(L.bulk(s, 'racks').n, 1);
  s.c = at.mul(1.001); assert.strictEqual(L.bulk(s, 'racks').n, 10);
});
test('the first press tops up to a whole ten, then tens; each item for itself', () => {
  const s = lab(); s.c = price(s, 'graders', 10).mul(1e4);
  const b = L.bulk(s, 'graders'); assert.strictEqual(b.n, 3); assert.ok(b.cost.sub(price(s, 'graders', 3)).abs().lt(1e-6));
  const c = s.c; assert.strictEqual(L.buyMany(s, 'graders', undefined, b.n), 3); assert.strictEqual(s.graders, 10); assert.ok(c.sub(s.c).sub(b.cost).abs().lt(1e-3), 'it charges what it showed');
  assert.strictEqual(L.bulk(s, 'graders').n, 10);
  s.c = L.costOf(s, 'racks').mul(1.5); assert.strictEqual(L.bulk(s, 'racks').n, 1);
});
test('never more than there is room for, and looking changes nothing', () => {
  const s = lab(); s.graders = L.cap.graders(s) - 4; s.graders -= s.graders % 10 === 0 ? 1 : 0; s.c = D(1e30);
  const left = L.cap.graders(s) - s.graders, want = 10 - s.graders % 10, was = JSON.stringify(s);
  assert.strictEqual(L.bulk(s, 'graders').n, Math.max(1, Math.min(left, want))); assert.strictEqual(JSON.stringify(s), was);
});
test('steps of the story go one at a time', () => {
  const s = lab(); s.c = D('1e300'); for (const id in L.BUY) { const u = L.BUY[id]; if (u.st) continue; if (u.era || L.BULK.single.includes(id)) assert.strictEqual(L.bulk(s, id).n, 1, id); }
});

/** The purse's rule as it stood before the fives: ten (or the top-up to one) from ten times the next ten's price, else one. */
const tens = (s: L.State, id: string, k?: number) => { const u = L.BUY[id], own = u.n!(s, (k == null ? null : s.st[k]) as L.Station), t = { ...s, st: s.st.map(x => ({ ...x })), rlvl: { ...s.rlvl }, events: [] } as L.State, x = (k == null ? null : t.st[k]) as L.Station;
  let ten = D(0), room = 0, open = true; for (let i = 0; i < 10; i++) { open = open && i < 10 - own % 10 && !!u.ok(t, x) && !!u.room!(t, x); if (open) room++; ten = ten.add(L.costOf(t, id, k)); u.buy(t, x); } return s.c.gte(ten.mul(10)) ? room : 1; };
/** Whether n more agents in the first room would leave runs there unjudged once data flows. */
const unjudged = (s: L.State, n: number) => L.derive({ ...s, data: 1e6, st: s.st.map((x, k) => k ? x : { ...x, agents: x.agents + n }) }).sd[0]!.gradingFull;
const crowd = (id: string, own: number, racks: number) => { const s = lab(); s.tier = 2; s.racks = racks; s.engineers = 99; s.gens = 99; s.rooms.power = s.rooms.cooling = true as never; s.chillers = 99; s.graders = 60; s.st[0].auto = 1; s.st[0].res = 3; if (id === 'agents') s.st[0].agents = own; else s.bots = own; return s; };
test('fives: ten when a hundred can be paid for, otherwise five once ten stand, otherwise one; the row waits for all five', () => {
  const seen = { one: 0, five: 0, ten: 0, held: 0 };
  for (const [id, k] of [['agents', 0], ['bots', undefined]] as [string, number | undefined][]) for (let own = 0; own <= 60; own++) for (const purse of [0.5, 1.5, 4.9, 8, 60, 400, 3e3, 1e5]) {
    const s = crowd(id, own, 40), one = L.costOf(s, id, k), was = JSON.stringify({ ...s, c: 0 }); s.c = one.mul(purse); const G = L.derive(s), b = L.bulk(s, id, k), ten = L.canBuy(s, id, k) ? tens(s, id, k) : 1, at = `${id} ${own}, ${purse} times the next`;
    if (id === 'agents' && G.sd[0]!.gradingFull) continue;
    if (b.held) { assert.ok(id === 'agents' && unjudged(s, ten > 1 ? ten : 5) && !(b.n > 1 && unjudged(s, b.n)), at + ': held only for want of graders'); seen.held++; }
    else if (s.c.gte(one.mul(100)) && ten > 1) { assert.strictEqual(b.n, ten, at + ': the tens as they were'); seen.ten++; }
    else if (own < L.FIVES.from) { assert.strictEqual(b.n, 1, at); seen.one++; }
    else if (ten === 1 && b.n > 1) { assert.strictEqual(b.n, 5, at); seen.five++; }
    assert.ok(b.cost.gt(0)); assert.strictEqual(JSON.stringify({ ...s, c: 0 }), was, 'looking changes nothing');
    const c = s.c, can = L.canPress(s, id, k), n = can ? L.buyMany(s, id, k, b.n) : 0; if (can) { assert.strictEqual(n, b.n, at + ': a press buys what the row says'); assert.ok(c.sub(s.c).sub(b.cost).abs().lte(b.cost.mul(1e-9)), at + ': for the price it says'); } else assert.ok(!L.canBuy(crowdAgain(s, c), id, k) || c.lt(b.cost), at);
  }
  assert.ok(seen.one > 50 && seen.five > 50 && seen.ten > 50, JSON.stringify(seen));
});
const crowdAgain = (s: L.State, c: L.State['c']) => { s.c = c; return s; };
test('fives never go past the compute there is', () => {
  for (const left of [1, 2, 3, 4, 5, 9]) { const s = crowd('bots', 0, 40); s.bots = Math.floor(L.derive(s).compute) - left; s.c = L.costOf(s, 'bots').mul(50); const b = L.bulk(s, 'bots'); assert.strictEqual(b.n, Math.min(5, left), left + ' left'); assert.strictEqual(L.buyMany(s, 'bots', undefined, b.n), b.n); }
});
test('a five of agents never leaves runs unjudged by itself: one at a time, and marked held, when the graders cannot judge all five', () => {
  const seen = { five: 0, held: 0 };
  for (let own = 10; own <= 60; own += 2) for (let graders = 0; graders <= 60; graders++) { const s = crowd('agents', own, 40); s.graders = graders; s.c = L.costOf(s, 'agents', 0).mul(20); if (L.derive(s).sd[0]!.gradingFull) { assert.strictEqual(L.bulk(s, 'agents', 0).n, 1); continue; }
    const b = L.bulk(s, 'agents', 0), at = `${own} agents, ${graders} graders`; L.buyMany(s, 'agents', 0, b.held ? 5 : b.n); assert.strictEqual(L.derive(s).sd[0]!.gradingFull, !!b.held, at); assert.strictEqual(b.n, b.held ? 1 : 5, at); seen[b.held ? 'held' : 'five']++; }
  assert.ok(seen.five > 50 && seen.held > 20, JSON.stringify(seen));
});
test('whoever can have a ten finds a five small change: no dot or line speaks for the tens', () => {
  for (const [id, k] of [['agents', 0], ['bots', undefined]] as [string, number | undefined][]) for (let own = 10; own <= 60; own++) { const s = crowd(id, own, 40), t = { ...s, st: s.st.map(x => ({ ...x })), events: [] } as L.State; let ten = D(0);
    for (let i = 0; i < 10; i++) { ten = ten.add(L.costOf(t, id, k)); L.BUY[id].buy(t, (k == null ? null : t.st[k]) as L.Station); } s.c = ten.mul(10); assert.ok(L.weighed(s, id, k).lt(s.c.mul(0.05)), `${id} ${own}`); assert.ok(L.weighed(s, 'racks').eq(L.costOf(s, 'racks'))); }
});
test('everything else is untouched by the fives', () => {
  for (const id in L.BUY) { const u = L.BUY[id]; if (L.FIVES.items.includes(id) || u.st) continue; const s = crowd('bots', 0, 20); s.graders = 20; s.c = L.costOf(s, id).mul(50); assert.strictEqual(L.bulk(s, id).n, 1, id); }
});
test('a ten of agents waits for the graders (the owner, 24 Dec 2026): ten only if they can judge all ten, else five or one, held', () => {
  const seen = { ten: 0, five: 0, one: 0 };
  for (const own of [0, 4, 10, 13, 20, 22, 30, 31, 40]) for (let graders = 0; graders <= 60; graders++) { const s = crowd('agents', own, 40); s.graders = graders; s.tier = 0; s.data = 1e4; s.c = D(1e12); const at = `${own} agents, ${graders} graders`; if (L.derive(s).sd[0]!.gradingFull) { assert.strictEqual(L.bulk(s, 'agents', 0).n, 1, at); continue; }
    const want = 10 - own % 10, b = L.bulk(s, 'agents', 0); if (!unjudged(s, want)) { assert.deepStrictEqual([b.n, b.held], [want, undefined], at); seen.ten++; } else { assert.ok(b.held, at); const five = own >= 10 && !unjudged(s, 5); assert.strictEqual(b.n, five ? 5 : 1, at); seen[five ? 'five' : 'one']++; }
    if (b.n > 1) { L.buyMany(s, 'agents', 0, b.n); assert.ok(!L.derive(s).sd[0]!.gradingFull, at + ': the press leaves every run there judged'); } }
  assert.ok(seen.ten > 50 && seen.five >= 5 && seen.one > 20, JSON.stringify(seen));
});
test('a lab short of data does not hide its runs from the question: casual seed 2 at minute 20, eight agents, the archive and curators next', () => {
  const P = PROFILES.casual!, was = P.acc; let s!: L.State; try { P.acc = 1; run('casual', 1, { seed: 2, stop: q => { s = q; return q.t >= 1200; } }); } finally { P.acc = was; }
  const G = L.derive(s); assert.ok(G.dataEff < .5 && G.share === 1 && s.st[0].agents === 8, `the lab this is about: data at ${G.dataEff}, judged ${G.share}, ${s.st[0].agents} agents`);
  const two = { ...s, st: s.st.map(x => ({ ...x })), events: [] } as L.State; L.buyMany(two, 'agents', 0, 2); assert.ok(!L.derive(two).sd[0]!.gradingFull, 'today the graders keep up with ten');
  assert.ok(L.buildRoom(two, 'data')); for (let i = 0; i < 3; i++) assert.ok(L.buy(two, 'curators')); assert.ok(L.derive(two).sd[0]!.gradingFull, 'with data they do not'); const b = L.bulk(s, 'agents', 0); assert.deepStrictEqual([b.n, b.held], [1, true]);
});
test('the rack\'s row says, before the press, that there is no power or water for it, names the one that runs out first, and only when that is so', () => {
  const s = lab(), after = (n: number) => { const G = L.derive({ ...s, racks: s.racks + n } as L.State); return { power: G.powerEff >= 1, water: G.coolEff >= 1 }; };
  const said: Record<string, number> = {}; let quiet = 0;
  for (const loops of [0, 12]) for (const rich of [1, 1e30]) for (let gens = 0; gens < 16; gens += 3) for (let chillers = 0; chillers < 12; chillers += 2) for (let racks = 1; racks < 40; racks++) {
    s.st[5]!.built = loops > 0; s.st[5]!.auto = loops ? 3 : 0; s.st[5]!.T = D(loops ? 1e12 : 1); s.gens = gens; s.chillers = chillers; s.racks = racks; s.c = D(rich); if (racks >= L.cap.racks(s)) { assert.strictEqual(L.rackWarn(s), '', 'a full room says so itself'); continue; }
    const w = L.rackWarn(s), all = after(L.bulk(s, 'racks').n), at = `${racks} racks, ${gens} generators, ${chillers} chillers: "${w}"`; assert.strictEqual(!w, all.power && all.water, at); assert.ok(L.BUY.racks!.desc(s, null as never, null as never).startsWith(w)); if (!w) { quiet++; continue; }
    const m = /^(?:No (power|water) for another rack|(Power|Water) for only (\d+) more)/.exec(w)!; assert.ok(m, at); const of = (m[1] || m[2]!).toLowerCase() as 'power' | 'water', n = +(m[3] || 0), first = after(n + 1); assert.ok(!first[of], at + ', and one more has it'); if (n) assert.ok(after(n).power && after(n).water, at + ', and that many do not fit');
    const key = of + (n ? ' some' : ' none'); said[key] = (said[key] || 0) + 1; }
  for (const k of ['power none', 'power some', 'water none', 'water some']) assert.ok((said[k] || 0) > 5, k + ': ' + JSON.stringify(said)); assert.ok(quiet > 20);
});
