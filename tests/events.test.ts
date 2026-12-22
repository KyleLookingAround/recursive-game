// Every lab event of the shipped release can happen (the memo test, docs/ideas/MEMO-TEST.md: three of the eight never could,
// because they used effects the game skipped), and what an event leaves running does what it says and then stops.
// Run: node --test tests/events.test.ts
// Covers: content/events.json, src/sim/effects.ts, src/sim/logic.ts (addBuff, riskAudit). tests/ui_check.py (event_price) presses every choice.
import test from 'node:test';
import assert from 'node:assert';
import * as L from '../src/sim/logic.ts';
import { D } from '../src/sim/num.ts';
import { run } from '../src/sim/sim.ts';
import { triggered } from '../src/sim/triggers.ts';
import { playable, supported } from '../src/sim/effects.ts';
import { EVENT_DEFS } from '../src/data/content.ts';

test('the game can carry out every effect of every event it ships', () => {
  assert.ok(EVENT_DEFS.length >= 8);
  for (const e of EVENT_DEFS) for (const c of e.choices) for (const f of c.effects) assert.ok(supported(f), `${e.id}, "${c.label}": the game has no ${f.do}${f.do === 'buff' ? ' of ' + f.stat : ''}`);
  assert.ok(EVENT_DEFS.every(playable));
});

test('every event it ships comes up in a run: its moment arrives while events are on', () => {
  const left = new Set(EVENT_DEFS.map(e => e.id));
  // the careless player first: they meet the suspicious jump, which a careful one hardly ever does
  for (const p of ['careless', 'casual', 'active']) { if (!left.size) break;
    run(p, 12, { seed: 1, stop: () => !left.size, watch: s => { if (Math.round(s.t) % 10 || !s.rv.events) return; const G = L.derive(s);
      for (const e of EVENT_DEFS) if (left.has(e.id) && triggered(e.when, s, G) && (e.room !== 'unkept' || L.built(s).some(x => !L.kept(s, x.k) && !L.ordered(s, x.k)))) left.delete(e.id); } }); }
  assert.deepStrictEqual([...left], [], 'events no player ever meets');
});

/** A lab with a grading office that can't keep up. */
const lab = () => { const s = L.newState(0, 1); s.t = 5000; s.graders = 10; s.tier = 2; s.st[0].res = 6; s.st[0].auto = 1; s.st[0].agents = 60; s.racks = 30; s.engineers = 6; s.gens = 9; s.rooms.servers = s.rooms.power = 1; s.c = D(1e6); s.data = 1e6; return s; };
const at = (s: L.State, t: number) => { const was = s.t; s.t = t; const G = L.derive(s); s.t = was; return G; };
test('a buff holds for its time, starts late when it says so, and never stacks on itself', () => {
  const s = lab(), t = s.t, d0 = L.derive(s);
  L.addBuff(s, 'pressure', 1.15, 900); L.addBuff(s, 'pressure', 1.15, 900);
  assert.ok(Math.abs(at(s, t + 1).sd[0]!.pressure / d0.sd[0]!.pressure - 1.15) < 1e-9, 'bought twice, it is still 15%'); assert.strictEqual(at(s, t + 901).sd[0]!.pressure, d0.sd[0]!.pressure);
  L.addBuff(s, 'humanJudging', 0.5, 300); L.addBuff(s, 'humanJudging', 1.2, 1800, 300); // the day off, then sharp eyes
  assert.ok(at(s, t + 1).J < d0.J && at(s, t + 301).J > d0.J && at(s, t + 2101).J === d0.J, 'half, then more, then as before');
  L.addBuff(s, 'humanAccuracy', 0.9, 1200); assert.ok(Math.abs(at(s, t + 1000).sd[0]!.S / d0.sd[0]!.S - 0.9) < 1e-9);
});
test('a risked audit is drawn once, a little later, at its odds, and a save keeps it', () => {
  let came = 0; const n = 400;
  for (let i = 0; i < n; i++) { let s = lab(); s.rng = L.mix32(i); L.riskAudit(s, 0.25); assert.ok(!s.audits, 'at once');
    s = L.upgrade(JSON.parse(JSON.stringify(s))); for (let t = 0; t < L.RISK_AFTER + 1; t++) L.advance(s, 1000);
    assert.ok(!s.risk, 'still waiting'); came += s.audits; }
  assert.ok(Math.abs(came / n - 0.25) < 0.07, `${came} of ${n} audited`);
});
