// Founder brief O (review 21 Dec, 20:00): a plot opened by a shortage skips the beat gap, and a shortage hint never
// shows before its gauge and plot. Round 9 saw a data-starved player at 15.6 min with no data gauge: the archive's
// plot came at 16.3, because the power plot had taken the two-minute reveal slot.
// Run: node --test tests/shortbeats.test.ts
// Covers: src/sim/logic.ts (BEATS' `short`, revealStep, shortages)
import test from 'node:test';
import assert from 'node:assert';
import * as L from '../src/sim/logic.ts';
import { PROFILES, benchRound, graduateShop, shop } from '../src/sim/sim.ts';

/** Each shortage kind's gauge beat, and the room whose plot answers it (if any). */
const GAUGE: Record<string, string> = { data: 'data', energy: 'energy', water: 'water', compute: 'compute', judge: 'graders', slip: 'graders', collapse: 'data', leak: 'evals' };
const PLOT: Record<string, string> = { data: 'data', energy: 'power', water: 'cooling' };
/** The shortage behind each beat that a shortage opens. */
const SHORT: [string, (s: L.State, G: L.Derived) => boolean][] = [['data', L.dataShort], ['energy', (s, G) => G.powerEff < 1], ['water', (s, G) => G.coolEff < 1]];

for (const name of Object.keys(PROFILES)) for (const seed of [1, 2, 3]) {
  test(`${name}, seed ${seed}: the first hour, no shortage before its gauge and plot`, () => {
    const P = PROFILES[name], s = L.newState(0, seed); let bl = 0;
    const late: Record<string, number> = {};
    for (let t = 0; t < 60 * 60; t++) {
      // the sims' own loop (src/sim/sim.ts, run)
      if (t < 240 || bl > 0 || P.bench >= 1e9 || P.always) { if (t % 4 === 0) benchRound(s, t < 240 ? 0.8 : P.acc || 0.8); }
      if (bl > 0) bl--;
      if (t % P.every === 0 || t < 240) { if (P.grad) graduateShop(s); shop(s); bl = P.bench; }
      if (P.cheat) L.crunch(s);
      L.advance(s, 1000); s.events.length = 0;
      const G = L.derive(s), at = (t / 60).toFixed(1) + ' min';
      for (const h of L.shortages(s, G)) {
        if (h.kind === 'goal') continue; // what to save for next: no gauge of its own
        assert.ok(s.rv[GAUGE[h.kind]], `${at}: "${h.msg}" before its gauge (${GAUGE[h.kind]})`);
        const id = PLOT[h.kind];
        if (id && !s.rooms[id] && /plot/.test(h.msg)) assert.ok(L.siteOpen(s, id), `${at}: "${h.msg}" names a plot that is not open`);
      }
      // a shortage that lasts a second has its gauge and plot by then, whatever the reveal clock says
      for (const [b, short] of SHORT) {
        if (short(s, G) && !s.rv[b]) late[b] = (late[b] || 0) + 1; else late[b] = 0;
        assert.ok((late[b] || 0) < 2, `${at}: short of ${b} for ${late[b]} s with its gauge and plot still hidden`);
      }
    }
  });
}

test('a shortage opens its beat inside the reveal gap, and the next beat still waits the gap', () => {
  const s = L.newState(0, 1); s.rv.last = s.t = 1000; s.rv.money = true;
  s.racks = 9; s.rooms.servers = 1; // 45 MW of racks on a 30 MW grid
  const G = L.derive(s); assert.ok(G.powerEff < 1, 'not short of power');
  s.t = 1010; L.revealStep(s, G);
  assert.ok(s.rv.energy && s.rv['short:energy'], 'the energy beat waited for the gap');
  assert.ok(L.roomAvail(s, 'power'), "the power room's plot did not open");
  s.racks = 1; s.rooms.servers = 1; const shown = () => L.BEATS.filter(b => s.rv[b.id]).length, n = shown();
  s.t = 1020; L.revealStep(s, L.derive(s)); // nothing short now: the server room's beat is due, but waits out the gap
  assert.strictEqual(shown(), n, 'an ordinary beat came inside the gap after the shortage');
  s.t = 1010 + L.REVEAL_GAP; L.revealStep(s, L.derive(s));
  assert.strictEqual(shown(), n + 1, 'no ordinary beat once the gap was over');
});
