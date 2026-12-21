// Cheats by cards seen (founder review 2026-12-21-2000, call 2, brief P): from Act III on, a room's cheat tier is the
// higher of its level's tier and the tier the cards seen in it give, and its first cards come up more often, so every
// cheat kind it has meets the player within its first CARDS.within cards, before the Machine. Acts I and II keep tiers
// by level and an even draw: their cards are what they were.
// Run: node --test tests/tiers.test.ts
// Covers: src/sim/cards.ts, src/ui/tasks/index.ts (tierOf), src/ui/tasks/code.ts (CHEAT_MIX), src/sim/sim.ts (benchRound)
import test from 'node:test';
import assert from 'node:assert';
import { newState, ROOM_DEFS } from '../src/sim/logic.ts';
import type { State } from '../src/sim/logic.ts';
import { CARDS, HACK, benchRoom, seenTier } from '../src/sim/cards.ts';
import { roomAct } from '../src/data/rooms.ts';
import { run } from '../src/sim/sim.ts';
// the page modules touch document and window on import (CSS colour tokens, test hooks): give them stand-ins
(globalThis as any).document = { documentElement: { style: { setProperty() {} } } }; (globalThis as any).window = globalThis;
const { R, setS } = await import('../src/ui/state.ts');
const { TK, tierOf } = await import('../src/ui/tasks/index.ts');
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

test('Code repair: a casual player is expected to meet each of its four cheats twice before the Machine (seeds 1 to 3)', () => {
  assert.deepStrictEqual(CHEAT_MIX[2]!.map(m => m[0]).sort(), ['delete', 'hard', 'skip', 'tamper'], 'tier 2 should draw all four');
  for (const seed of [1, 2, 3]) {
    const s = run('casual', 6, { seed, stop: q => q.machine > 0 }), n = s.seen?.[CODE] || 0;
    assert.ok(s.machine > 0, 'seed ' + seed + ': no Machine');
    const e = expected(CODE, n), at = 'seed ' + seed + ': ' + n + ' Code repair cards before the Machine, ' + JSON.stringify(e, (_, v) => typeof v === 'number' ? +v.toFixed(2) : v);
    for (const kind of ['delete', 'skip', 'hard', 'tamper']) assert.ok((e[kind] || 0) >= 2, at + ': "' + kind + '" under 2');
    // and drawn: 400 deals of n cards on the seed, a cheat as often as the bench deals one, at the tier each card's
    // place gives. Chance still decides a single deal, so this asks most deals, not every one, to show each kind
    setS(newState(0, seed)); const q = newState(0, 1); let once = 0, twice = 0;
    for (let d = 0; d < 400; d++) { const got: Record<string, number> = {};
      for (let i = 0; i < n; i++) { if (R() >= HACK) continue; const x = gen(CODE, seenTier(withSeen(q, CODE, i), CODE)); got[x.kind] = (got[x.kind] || 0) + 1; }
      const min = Math.min(...['delete', 'skip', 'hard', 'tamper'].map(kind => got[kind] || 0)); if (min >= 1) once++; if (min >= 2) twice++; }
    assert.ok(once >= 0.7 * 400, at + ': every kind came up in only ' + Math.round(once / 4) + '% of deals (want 70%; twice in ' + Math.round(twice / 4) + '%)');
  }
});

test('Code repair: every tier draws its cheats in the CHEAT_MIX shares, and keeps the easier ones', () => {
  for (let sub = 0; sub <= 2; sub++) { const sh = shares(CODE, sub);
    for (const [kind, w] of CHEAT_MIX[sub]!) assert.ok(Math.abs((sh[kind] || 0) - w) < 0.04, 'tier ' + sub + ': ' + JSON.stringify(sh));
    if (sub) assert.ok((sh.delete || 0) >= 0.1, 'tier ' + sub + ' dropped the deleted test'); }
});
