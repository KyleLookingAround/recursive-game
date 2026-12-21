// Act IV in play (founder review 2026-12-21-1720, brief H1): a casual player meets Games' cards, its loop's cheat
// included, before the Machine takes over the judging. Each casual run is played to the Machine, and every Games card the
// bench shows is made with the page's own generator at the tier the page would use (tierOf), so a change to either counts.
// Run: node --test tests/act4live.test.ts   Covers: src/sim/logic.ts (benchRooms, BENCH_FRONTIER), src/ui/tasks/index.ts
// (tierOf, genTask), src/ui/tasks/games.ts, content/rooms.json (games, machine)
import test from 'node:test';
import assert from 'node:assert';
import * as L from '../src/sim/logic.ts';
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
      const x = genTask(K, { hack: !!it.hack, sub: tierOf(K) }); n[x.kind || 'honest'] = (n[x.kind || 'honest'] || 0) + 1; } } });
  assert.ok(end.machineAt, 'the run reaches the Machine'); return { cards, looping, n };
}

test('the bench shows a frontier room more often until the Machine is built, and every other room as before', () => {
  const s = L.newState(0, 1); for (const k of [0, 1, 2]) s.st[k].built = true;
  assert.deepStrictEqual(L.benchRooms(s), [0, 1, 2]);
  s.st[K].built = true; assert.deepStrictEqual(L.benchRooms(s), [0, 1, 2, ...Array(L.BENCH_FRONTIER).fill(K)]);
  s.machine = 1; assert.deepStrictEqual(L.benchRooms(s), [0, 1, 2, K]);
});

const all: Record<string, number> = {};
for (const seed of [1, 2, 3]) test('casual, seed ' + seed + ': enough Games cards before the Machine to meet every cheat', () => {
  const m = met(seed); for (const k in m.n) all[k] = (all[k] || 0) + m.n[k];
  assert.ok(m.cards >= 20, m.cards + ' Games cards before the Machine'); // the cheats follow the cards seen: about 15 bring them all
  assert.ok(m.looping >= 5, m.looping + ' of them once it races itself');
  assert.ok(m.n.rival >= 1, 'its loop\'s cheat (the parked rival) never came: ' + JSON.stringify(m.n));
});
test('every Games cheat reaches a casual player before the Machine', () => {
  for (const k of ['bonus', 'pause', 'crash', 'rival']) assert.ok(all[k] >= 2, k + ': ' + JSON.stringify(all));
});
