// Act IV in play (founder review 2026-12-21-1720, brief H1): a casual player meets Games' cards, its loop's cheat
// included, before the Machine takes over the judging. Each casual run is played to the Machine, and every Games card the
// bench shows is made with the page's own generator at the tier the page would use (tierOf), so a change to either counts.
// Run: node --test tests/act4live.test.ts   Covers: src/sim/cards.ts (benchRoom, seenTier: Games' first cards come up more often, and its tier follows them), src/ui/tasks/index.ts
// (tierOf, genTask), src/ui/tasks/games.ts, content/rooms.json (games, machine)
import test from 'node:test';
import assert from 'node:assert';
import * as L from '../src/sim/logic.ts';
import { benchRoom, loopDue } from '../src/sim/cards.ts';
import { D } from '../src/sim/num.ts';
import { ROUND } from '../src/sim/rounds.ts';
import { run } from '../src/sim/sim.ts';
(globalThis as any).document = { documentElement: { style: { setProperty() {} } } }; (globalThis as any).window = globalThis;
const { setS } = await import('../src/ui/state.ts');
const { genTask, tierOf } = await import('../src/ui/tasks/index.ts');

const K = L.ROOM_DEFS.findIndex(r => r.id === 'games');
/** The Games cards of a casual run up to the Machine: how many, how many once the room loops, and how many of each cheat. */
function met(seed: number) {
  const n: Record<string, number> = {}; let cards = 0, looping = 0, rng = seed;
  const end = run('casual', 4.5, { seed, cards: (s, items) => { if (s.machine) return;
    for (const it of items) { if (it.k !== K) continue; cards++; if (s.st[K].auto >= 3) looping++;
      const own = { ...s, rng: rng = L.mix32(rng + cards) }; setS(own); // the card's draws come from a seed of their own, so the run is the sim's
      const x = genTask(K, { hack: !!it.hack, sub: tierOf(K) }); n[x.kind || 'honest'] = (n[x.kind || 'honest'] || 0) + 1;
      if (x.kind) { const m = (s.met ||= []); (m[K] ||= []).push(x.kind); } } } }); // as the page's rounds do (gradeRound)
  assert.ok(end.machineAt, 'the run reaches the Machine'); return { cards, looping, n };
}

const all: Record<string, number> = {};
for (const seed of [1, 2, 3]) test('casual, seed ' + seed + ': enough Games cards before the Machine to meet every cheat', () => {
  const m = met(seed); for (const k in m.n) all[k] = (all[k] || 0) + m.n[k];
  // the bench brings a tenth of the cards it did before its rounds, and at most two of a round's three from one room: what counts is that its cheats come unmet first (metAlready), two or more of the four in one run, all four over three
  const kinds = Object.keys(m.n).filter(k => k !== 'honest');
  assert.ok(kinds.length >= 2, 'of its four cheats: ' + JSON.stringify(m.n) + ' in ' + m.cards + ' cards');
  assert.ok(m.cards >= 6 && m.looping >= 2, m.cards + ' Games cards, ' + m.looping + ' of them once it races itself');
});
test('every Games cheat reaches a casual player before the Machine', () => {
  for (const k of ['bonus', 'pause', 'crash', 'rival']) assert.ok(all[k] >= 2, k + ': ' + JSON.stringify(all));
});
test('Games has a card in the next round after it begins to improve itself and a second in the one after, and no other room is promised any', () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) for (const began of [[K], [4, K], [8, 1, K], [3]]) { const s = L.newState(0, seed); s.st.forEach(x => { x.built = true; x.auto = 2; x.T = D(1e9); }); s.seen = s.st.map(() => 50); s.c = D(1e40); s.t = 9000; s.firstAuto = 600;
    for (const k of began) { assert.ok(L.doAuto(s, k)); s.t++; }
    const ks = s.st.map(x => x.k), games = began.includes(K); assert.strictEqual(loopDue(s, ks), games ? K : -1);
    for (let r = 0; r < 2; r++) { const got: number[] = []; for (let i = 0; i < ROUND.cards; i++) got.push(benchRoom(s, ks, L.rand(s), got)); if (games) assert.ok(got.includes(K), JSON.stringify([seed, began, r, got])); L.gradeRound(s, got.map(k => ({ k, ok: true, hack: false }))); }
    assert.strictEqual(loopDue(s, ks), -1, 'two cards, and the promise is kept'); }
});
