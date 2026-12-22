// The cards show the lab, and the lab starts messy (docs/ideas/AUDIT.md, change 1): how many cards cheat follows each room's
// pressure, the free data comes in unsorted, curators sort it and fewer cards cheat, and nobody is held to account for a
// mess they cannot sort yet.
// Run: node --test tests/messy.test.ts
// Covers: src/sim/cards.ts (cheatShare, labShare, cardNews, messLine, evenPay), src/sim/logic.ts (SORT, derive, gradeRound), src/sim/sim.ts (benchRound)
import test from 'node:test';
import assert from 'node:assert';
import * as L from '../src/sim/logic.ts';
import { D, toNum } from '../src/sim/num.ts';
import { benchRound } from '../src/sim/sim.ts';
import { load } from '../tools/balance/off.ts';
import { CARDS, CHEATS, HACK, NEWS, cardNews, cardsNow, cheatShare, evenPay, labShare, messLine } from '../src/sim/cards.ts';

/** A lab past the first lessons, with the data archive up and enough graders to judge every run. */
function lab(set: (s: L.State) => void = () => {}): L.State {
  const s = L.newState(0, 1); s.t = 900; s.firstAuto = 300; s.rv.data = true; s.rooms.data = 1; s.rooms.grading = 1; s.graders = 6; s.data = 1e6; s.c = D(1e6);
  for (const k of [0, 1]) { const x = s.st[k]!; x.built = true; x.res = 2; x.T = D(1000); x.P = D(1000); }
  set(s); return s;
}
const share = (s: L.State, k = 0) => cheatShare(s, L.derive(s), k);

test('the share of cheating cards runs from about 25% to about 65% with the room\'s pressure, and never jumps', () => {
  const G = L.derive(lab()), s = lab(), d = G.sd[0]!; let last = 0; const seen: number[] = [];
  for (let e = -3; e <= 3.001; e += 0.05) { d.pressure = Math.exp(e); const h = cheatShare(s, G, 0);
    assert.ok(h >= last, `less pressure, more cheats at ${e.toFixed(2)}`); if (seen.length) assert.ok(h - last < 0.04, `the share jumps from ${last.toFixed(3)} to ${h.toFixed(3)}`);
    seen.push(last = h); }
  assert.ok(Math.abs(seen[0]! - 0.25) < 0.01, `at the least pressure ${seen[0]}`); assert.ok(Math.abs(last - 0.65) < 0.01, `at the most ${last}`);
});

test('messy data, unjudged runs, a crunch and a weak verifier each mean more cheats', () => {
  const clean = share(lab(s => { s.curators = 3; }));
  for (const [what, set] of [['unsorted data', () => {}], ['crawled data', s => { s.curators = 3; s.crawlers = 3; }], ['no graders', s => { s.curators = 3; s.graders = 0; s.st[0]!.auto = 1; s.st[0]!.agents = 40; }],
    ['a crunch', s => { s.curators = 3; s.crunch = 30; }]] as [string, (s: L.State) => void][]) { const h = share(lab(set)); assert.ok(h > clean + 0.05, `${what}: ${h.toFixed(3)}, a clean lab ${clean.toFixed(3)}`); }
  const strong = share(lab(s => { s.tier = 2; })), weak = share(lab()); assert.ok(strong < weak, `a stronger verifier: ${strong.toFixed(3)}, ${weak.toFixed(3)}`);
});

test('each curator lowers the share of the next cards, three of them by at least 1 card in 10', () => {
  const got = [0, 1, 2, 3].map(n => share(lab(s => { s.curators = n; })));
  for (let i = 1; i < got.length; i++) assert.ok(got[i]! < got[i - 1]! - 0.01, `curator ${i}: ${got.map(h => h.toFixed(3)).join(' ')}`);
  assert.ok(got[0]! - got[3]! >= 0.1, `three curators: ${got.map(h => h.toFixed(3)).join(' ')}`);
});

test('the first four minutes are the ones every new player learns on, whatever the lab is like, and the change after them is gradual', () => {
  const at = (t: number, set?: (s: L.State) => void) => share(lab(s => { set?.(s); s.t = t; }));
  for (const t of [0, 60, 239, 240]) for (const set of [undefined, (s: L.State) => { s.curators = 3; }, (s: L.State) => { s.crunch = 30; }]) assert.strictEqual(at(t, set), HACK, `at ${t} s`);
  for (let t = 240; t < CHEATS.learn[1]! + 5; t++) assert.ok(Math.abs(at(t + 1) - at(t)) < 0.02, `a step at ${t} s`);
});

test('a room of Act III or later shows its cheats first: its share is never under the learning share for its first cards', () => {
  const k = L.newState(0).st.findIndex((_, i) => i > 5), set = (seen: number) => lab(s => { s.curators = 3; s.st[k]!.built = true; s.seen = []; s.seen[k] = seen; });
  assert.ok(share(set(0), k) >= HACK); assert.ok(share(set(CARDS.within), k) < HACK, 'and follows the lab after them');
});

test('the sims\' bench draws cheats at the rooms\' own share', () => {
  for (const [name, set] of [['messy', () => {}], ['sorted', (s: L.State) => { s.curators = 3; }], ['crunching', (s: L.State) => { s.crunch = 30; }]] as [string, (s: L.State) => void][]) {
    let hacks = 0, n = 0; const want = labShare(lab(set), L.derive(lab(set)));
    for (let i = 0; i < 4000; i++) { const s = lab(set); s.rng = (i * 2654435761) >>> 0; for (const it of benchRound(s, 1)) { n++; if (it.hack) hacks++; } }
    assert.ok(Math.abs(hacks / n - want) < 0.025, `${name}: ${(hacks / n).toFixed(3)} of ${n} cards cheat, the rule says ${want.toFixed(3)}`); }
});

test('a new lab counts about half of its runs as real, and sorting the free data raises it', () => {
  const s = L.newState(0, 1), f = L.derive(s).sd[0]!.f; assert.ok(f > 0.4 && f < 0.55, `at the start ${f.toFixed(3)}`);
  const G = L.derive(lab()), C = L.derive(lab(x => { x.curators = 3; })); assert.strictEqual(G.raw, 1); assert.strictEqual(C.raw, 0); assert.ok(C.sd[0]!.f > G.sd[0]!.f + 0.08);
});

test('honest play is never blamed for free data it has not sorted: ten minutes claim no more than the same ten with the data sorted, and an unstaffed archive nothing more', async () => {
  const v = await load('cleanStart', 'messy-test-' + Date.now()), sorted = v.L;
  const play = (M: typeof L, seed: number) => { const s = M.newState(0, seed); let audits = 0, gap = 0;
    for (let t = 1; t <= 600; t++) { if (t % 6 === 0) { if (s.st[0]!.res < 3) M.buy(s, 'res', 0); if (M.canBuy(s, 'graders')) M.buy(s, 'graders'); }
      M.advance(s, 1000); gap = Math.max(gap, M.derive(s).gap); audits += s.events.filter(e => e.type === 'audit').length; s.events.length = 0; }
    assert.ok(!s.rooms.data); return { audits, gap, claimed: toNum(s.st[0]!.P) / toNum(s.st[0]!.T), real: toNum(s.st[0]!.T) }; };
  for (const seed of [1, 2, 3]) { const m = play(L, seed), c = play(sorted, seed);
    assert.ok(m.real < c.real, `seed ${seed}: the mess slows the lab (${m.real.toFixed(0)}, ${c.real.toFixed(0)})`);
    assert.ok(m.audits <= c.audits, `seed ${seed}: ${m.audits} audits, ${c.audits} with the data sorted`);
    assert.ok(m.gap <= c.gap + 0.02, `seed ${seed}: a fake share of ${m.gap.toFixed(3)}, ${c.gap.toFixed(3)} with the data sorted`);
    assert.ok(m.claimed <= c.claimed * 1.05, `seed ${seed}: claims ${m.claimed.toFixed(3)} times what is real, ${c.claimed.toFixed(3)} with the data sorted`); }
  // and the record, which counts from the first agent: a room claims for each real run just what it would with sorted data
  for (const set of [() => {}, (s: L.State) => { s.st[0]!.auto = 1; s.st[0]!.agents = 3; }, (s: L.State) => { s.rooms.data = 1; }, (s: L.State) => { s.rooms.data = 1; s.curators = 1; }]) { const s = L.newState(0, 1); set(s); const d = L.derive(s).sd[0]!, e = sorted.derive(s).sd[0]!;
    assert.ok(Math.abs(d.fair / (1 - d.spoilt) - e.fair) < 1e-9, `${d.fair / (1 - d.spoilt)} of what it claims is real, ${e.fair} with the data sorted`); }
  v.done();
});

test('cleaning up costs no bench pay: a round called right is worth the same at every share of cheats', () => {
  const ev = (h: number) => (L.PAY.catch * h + L.PAY.pass * (1 - h)) * evenPay(h, L.PAY);
  for (const h of [0.25, 0.35, 0.55, 0.65]) assert.ok(Math.abs(ev(h) - ev(HACK)) < 1e-9, `at ${h}: ${ev(h)}, ${ev(HACK)}`);
});

test('the bench names what changed the cards: the data, the checks or a crunch, and says nothing when nothing did', () => {
  const at = (set?: (s: L.State) => void) => { const s = lab(set); return cardsNow(s, L.derive(s)); }, raw = at(), sorted = at(s => { s.curators = 3; });
  assert.strictEqual(cardNews(raw, raw), null);
  const n = cardNews(raw, sorted)!; assert.strictEqual(n.cause, 'data'); assert.ok(/^Cleaner data: about \d in 10 cheat now, not \d\.$/.test(n.msg), n.msg);
  assert.strictEqual(cardNews(sorted, raw)!.msg.startsWith('Messier data'), true);
  assert.strictEqual(cardNews(sorted, at(s => { s.curators = 3; s.crunch = 30; }))!.cause, 'crunch');
  assert.strictEqual(cardNews({ ...raw }, { ...raw, share: raw.share + 2 * NEWS.by }), null, 'a room\'s own growth is not put down to the player');
  const s = lab(); assert.ok(/messy data/.test(messLine(s, L.derive(s))!)); s.t = 200; assert.strictEqual(messLine(s, L.derive(s)), null, 'not while the player learns'); s.t = 900; s.curators = 3; assert.strictEqual(messLine(s, L.derive(s)), null);
});
