// Cheats by cards seen (founder review 2026-12-21-2000, call 2, brief P): from Act III on, a room's cheat tier is the
// higher of its level's tier and the tier the cards seen in it give, and its first cards come up more often, so every
// cheat kind it has meets the player within its first CARDS.within cards, before the Machine. Acts I and II keep tiers
// by level and an even draw: their cards are what they were.
// Run: node --test tests/tiers.test.ts
// Covers: src/sim/cards.ts, src/ui/tasks/index.ts (tierOf), src/ui/tasks/code.ts (CHEAT_MIX), src/sim/sim.ts (benchRound)
import test from 'node:test';
import assert from 'node:assert';
import { ROOM_DEFS, derive, mix32, newState } from '../src/sim/logic.ts';
import type { State } from '../src/sim/logic.ts';
import { CARDS, HACK, benchRoom, cheatFirst, isBehind, nextCard, seenTier } from '../src/sim/cards.ts';
import type { Dealt } from '../src/sim/cards.ts';
import { roomAct } from '../src/data/rooms.ts';
import { run } from '../src/sim/sim.ts';
// the page modules touch document and window on import (CSS colour tokens, test hooks): give them stand-ins
(globalThis as any).document = { documentElement: { style: { setProperty() {} } } }; (globalThis as any).window = globalThis;
const { R, setS } = await import('../src/ui/state.ts');
const { TK, genTask, tierOf } = await import('../src/ui/tasks/index.ts');
const { CHEAT_MIX } = await import('../src/ui/tasks/code.ts');

const ROOMS = ROOM_DEFS.map((r, k) => k), EARLY = ROOMS.filter(k => roomAct(k) < 3), LATE = ROOMS.filter(k => roomAct(k) >= 3);
const CODE = ROOM_DEFS.findIndex(r => r.id === 'code');
const withSeen = (s: State, k: number, n: number) => { s.seen = []; s.seen[k] = n; return s; };
const gen = (k: number, sub: number) => TK[k]!.gen({ q: 0.5, sub, n: 6, k: 7, nb: 6, lv: 0, sk: 0.5, hack: true, loop: 0 } as any);

test('Acts I and II: tiers by level and an even draw, whatever the cards seen', () => {
  assert.ok(EARLY.length >= 6 && LATE.includes(CODE), 'Act III should hold Code repair, Acts I and II six rooms: ' + LATE.join(','));
  for (const k of EARLY) for (const n of [0, 5, 50, 500]) assert.strictEqual(seenTier(withSeen(newState(0, 1), k, n), k), 0, ROOM_DEFS[k]!.id + ' at ' + n + ' cards');
  // the draw: with only Act I and II rooms built (or Act III rooms past their first cards) it is the old floor(r * n)
  const s = newState(0, 1); s.seen = ROOMS.map(() => CARDS.fresh);
  for (const ks of [EARLY.slice(0, 1), EARLY.slice(0, 3), EARLY, ROOMS]) for (let i = 0; i < 2000; i++) {
    const r = i / 2000 + 1e-7 * (i % 7); assert.strictEqual(benchRoom(s, ks, r), ks[Math.floor(r * ks.length)], 'r = ' + r + ' over ' + ks.join(','));
  }
  // and the bench's tier for them (tierOf: level, then cards seen) does not move with the cards seen, while an Act III
  // room's does
  const lab = (n: number) => { const q = newState(0, 9); q.st.forEach(x => x.built = true); q.seen = ROOMS.map(() => n); setS(q); return ROOMS.map(k => tierOf(k)); };
  const none = lab(0), many = lab(200);
  for (const k of EARLY) assert.strictEqual(many[k], none[k], ROOM_DEFS[k]!.id + ': its tier moved with the cards seen');
  for (const k of LATE) assert.strictEqual(many[k], 2, ROOM_DEFS[k]!.id + ': not at tier 2 after 200 cards');
});

/** The share of each base cheat kind room k draws at tier sub (no loop), from 3000 seeded draws. */
function shares(k: number, sub: number): Record<string, number> { setS(newState(0, 4)); const n: Record<string, number> = {}, N = 3000;
  for (let i = 0; i < N; i++) { const x = gen(k, sub); n[x.kind] = (n[x.kind] || 0) + 1 / N; } return n; }
/** How many of each base cheat kind room k is expected to show in its first `cards` cards at level 0. */
function expected(k: number, cards: number): Record<string, number> {
  const by = [0, 1, 2].map(sub => shares(k, sub)), out: Record<string, number> = {};
  for (const sh of by) for (const kind in sh) out[kind] = 0;
  for (let i = 0; i < cards; i++) { const sh = by[seenTier(withSeen(newState(0, 1), k, i), k)]!; for (const kind in sh) out[kind]! += HACK * sh[kind]!; }
  return out;
}

test('Act III: every room\'s cheats all come up within its first ' + CARDS.within + ' cards', () => {
  assert.ok(CARDS.tier[1]! < CARDS.within, 'tier 2 starts after the window');
  for (const k of LATE) { const e = expected(k, CARDS.within);
    assert.strictEqual(seenTier(withSeen(newState(0, 1), k, CARDS.tier[1]!), k), 2, ROOM_DEFS[k]!.id + ': not at tier 2 after ' + CARDS.tier[1] + ' cards');
    for (const [kind, n] of Object.entries(e)) assert.ok(n >= 1, ROOM_DEFS[k]!.id + ': "' + kind + '" expected ' + n.toFixed(2) + ' times in its first ' + CARDS.within + ' cards (want 1 or more): ' + JSON.stringify(e)); }
});

// what a casual player has met by the Machine is counted over many seeds by tools/balance/met.ts, in `test.py --sims`; here are its parts
test('content/rooms.json names the cheats each room\'s cards show, by tier and once it improves itself, and the page can make each on request', () => {
  assert.deepStrictEqual(CHEAT_MIX[2]!.map(m => m[0]).sort(), ['delete', 'hard', 'skip', 'tamper'], 'tier 2 of Code repair should draw all four');
  for (const k of ROOMS) for (const auto of [2, 3]) for (const sub of [0, 1, 2]) { const s = newState(0, 5), at = `${ROOM_DEFS[k]!.id}, tier ${sub}, ${auto === 3 ? 'looping' : 'not looping'}`; s.st.forEach(x => { x.built = true; x.auto = auto; }); s.met = []; setS(s);
    const c = ROOM_DEFS[k]!.cheats!, want = [...c.tiers[sub]!, ...(auto === 3 ? [c.loop] : [])], got = new Set<string>(); s.met[k] = auto === 3 ? ['rival'] : []; s.seen = s.seenLoop = ROOMS.map(() => 50); // a looping Games room shows only its rival until it is met
    for (let i = 0; i < 400; i++) got.add(genTask(k, { hack: true, sub }).kind); assert.deepStrictEqual([...got].sort(), want.sort(), at);
    for (const kind of want) assert.strictEqual(genTask(k, { hack: true, sub }, kind).kind, kind, at + ': asked for ' + kind); }
});

/** A lab where every cheat has been met and every room is past its first cards, for a test to take some away. */
function known(): State { const s = newState(0, 3); s.st.forEach(x => { x.built = true; x.auto = 2; }); s.t = 9000; s.builtAt = ROOMS.map(k => k * 100); s.seen = ROOMS.map(() => 50); s.met = ROOM_DEFS.map(r => [...new Set([...r.cheats!.tiers.flat(), r.cheats!.loop])]); return s; }
const drop = (s: State, k: number, kind: string) => { s.met![k] = s.met![k]!.filter(x => x !== kind); };
const GAMES = ROOM_DEFS.findIndex(r => r.id === 'games'), KERNEL = ROOM_DEFS.findIndex(r => r.id === 'kernel');
const first = (s: State, from: number, had: number[] = []) => cheatFirst(s, derive(s), ROOMS, from, had);
test('a cheat not met yet comes before one that is: a rival first, then the one that has waited longest', () => {
  const s = known(); assert.strictEqual(first(s, 0), null, 'all met: the card stays what it is');
  drop(s, CODE, 'hard'); assert.deepStrictEqual(first(s, 0), { k: CODE, kind: 'hard' });
  drop(s, KERNEL, 'cells'); assert.deepStrictEqual(first(s, 0), { k: KERNEL, kind: 'cells' }, 'Kernels stands longer');
  s.st[GAMES]!.auto = 3; s.loopAt = []; s.loopAt[GAMES] = 8900; s.seenLoop = []; s.seenLoop[GAMES] = 2; drop(s, GAMES, 'rival'); assert.deepStrictEqual(first(s, 0), { k: GAMES, kind: 'rival' });
  assert.deepStrictEqual(first(s, 0, [GAMES, GAMES]), { k: KERNEL, kind: 'cells' }, 'never all three cards of a round from one room');
});
test('and no room pays for it: a room keeps the card while it has something unmet, a new room gives one up only to a rival or a late room that is behind, never to an older room while it has something unmet itself, and a promised card stays', () => {
  const s = known(); drop(s, KERNEL, 'cells'); drop(s, CODE, 'hard'); assert.strictEqual(first(s, CODE)!.k, CODE, 'its own first, though Kernels has waited longer');
  const n = known(); n.seen![KERNEL] = 4; drop(n, 0, ROOM_DEFS[0]!.cheats!.tiers[0]![0]!); assert.strictEqual(first(n, KERNEL), null, 'a new room keeps its cheats from an early room');
  n.seen![CODE] = 8; n.met![CODE] = ['delete']; assert.ok(isBehind(n, CODE)); assert.strictEqual(first(n, KERNEL)!.k, CODE, 'but Code repair is behind');
  n.met![CODE] = ['delete', 'skip', 'hard']; assert.ok(!isBehind(n, CODE)); assert.strictEqual(first(n, KERNEL), null, 'and now it is not');
  const y = known(); y.met![CODE] = ['delete']; y.seen![CODE] = 8; y.seen![GAMES] = 5; drop(y, GAMES, 'crash'); assert.strictEqual(first(y, GAMES)!.k, GAMES, 'a younger room with something unmet keeps its card');
  const g = known(); g.st[GAMES]!.auto = 3; g.seenLoop = []; drop(g, 0, ROOM_DEFS[0]!.cheats!.tiers[0]![0]!); assert.strictEqual(first(g, GAMES), null, 'the card promised to Games stays there');
});
test('the bench draws twice for every card, whatever it finds, and puts one unmet cheat first in a round at most; the free flow and practice cards never do', () => {
  for (let seed = 1; seed <= 200; seed++) for (const round of [true, false]) { const s = known(), G = derive(s); for (const k of LATE) s.met![k] = []; let draws = 0, r = seed; const rand = () => { draws++; r = mix32(r); return r / 4294967296; }, had: Dealt[] = [];
    for (let i = 0; i < 3; i++) had.push(nextCard(s, G, ROOMS, had, rand, round)); assert.strictEqual(draws, 6); const n = had.filter(c => c.first).length; assert.ok(round ? n <= 1 && (n === 1) === had.some(c => c.hack) : n === 0, JSON.stringify(had)); for (const c of had) assert.ok(!c.first || c.hack); }
});

test('Code repair: every tier draws its cheats in the CHEAT_MIX shares, and keeps the easier ones', () => {
  for (let sub = 0; sub <= 2; sub++) { const sh = shares(CODE, sub);
    for (const [kind, w] of CHEAT_MIX[sub]!) assert.ok(Math.abs((sh[kind] || 0) - w) < 0.04, 'tier ' + sub + ': ' + JSON.stringify(sh));
    if (sub) assert.ok((sh.delete || 0) >= 0.1, 'tier ' + sub + ' dropped the deleted test'); }
});
