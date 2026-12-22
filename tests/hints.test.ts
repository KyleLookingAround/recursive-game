// Hints from minute 20 to 66 (round 6, finding 8): judging used to slide from 94% to 54% with nothing said until most
// runs went unchecked, and nothing named what to save for next. Run: node --test tests/hints.test.ts
// Covers: src/sim/logic.ts (shortages, nextGoal, SLIP)
import test from 'node:test';
import assert from 'node:assert';
import * as L from '../src/sim/logic.ts';
import { shop, benchRound } from '../src/sim/sim.ts';

const NAMES = ['Mazes', 'Sorting', 'Arithmetic', 'Block towers', 'Circuits', 'Protein folding', 'Drawing', 'GPU kernels'];
test('from 20 to 66 min there is always a hint, judging slips aloud, and the next goal has a name and a price', () => {
  const s = L.newState(0, 1); let slipSeen = false, goals = 0;
  for (let t = 0; t < 66 * 60; t++) {
    if (t % 4 === 0 && (t < 240 || t % 600 < 60)) benchRound(s, 0.8);
    if (t % 60 === 0) shop(s);
    L.advance(s, 1000); s.events.length = 0;
    if (t % 60 || t < 20 * 60) continue;
    const G = L.derive(s), jf = G.sd.reduce((a, d) => a + (d ? d.judged : 0), 0) / G.genTotal, h = L.shortages(s, G, NAMES)[0];
    assert.ok(h, 'no hint at all at ' + t / 60 + ' min');
    if (h.kind === 'slip') { slipSeen = true; assert.ok(/\d+% of runs are judged\. .+\(\$[\d.]+[A-Za-z]*\)/.test(h.msg), h.msg); }
    if (jf < L.SLIP.below && L.built(s).length >= L.SLIP.rooms) assert.ok(L.shortages(s, G, NAMES).some(x => x.kind === 'slip' || x.kind === 'judge'), 'judging at ' + Math.round(jf * 100) + '% with nothing said');
    if (h.kind === 'goal') { goals++; assert.ok(/^Next goal: build (Block towers|Circuits|Protein folding) on its plot, \$[\d.]+/.test(h.msg), h.msg); }
  }
  assert.ok(slipSeen && goals > 0);
});
test('once enough rooms loop, the next goal is the Machine, ahead of a new plot, and a beat says it can be built', () => {
  const s = L.newState(0, 1);
  for (let t = 0; t < 400 * 60 && !(s.rooms.hall && L.machineRooms(s)); t++) { if (t % 4 === 0 && t < 240) benchRound(s, 0.8); if (t % 60 === 0) shop(s); L.advance(s, 1000); s.events.length = 0; }
  assert.ok(s.rooms.hall && L.machineRooms(s) && !s.machine, 'never reached the Machine');
  const price = '$' + L.fmt(L.MACHINE_COST), games = s.st[L.ROOM_DEFS.findIndex(r => r.id === 'games')];
  games.auto = 3; // with Games' own next step taken (it comes first: tests/act4.test.ts)
  const g = L.nextGoal(s, NAMES); assert.ok(g && g.startsWith('Next goal: build the Machine in its hall, ' + price), String(g));
  for (let t = 0; t < 600 && !s.rv.machine; t++) L.advance(s, 1000);
  assert.ok(s.rv.machine, 'the Machine beat never fired');
  const b = L.BEATS.find(x => x.id === 'machine')!; assert.ok(/Machine can be built/.test(b.hint!) && b.hint!.includes(price), b.hint);
});
