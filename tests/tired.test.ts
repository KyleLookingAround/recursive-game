// Fatigue (founder brief 3, 21 Dec): crunches and passed cheats tire researchers; a break room shortens it; a crunch
// above a 50% judged share loses ground. Run: node --test tests/tired.test.ts
// Covers: src/sim/logic.ts (crunch, gradeRound, tick, derive: fatigue, crunchGain)
import test from 'node:test';
import assert from 'node:assert';
import * as L from '../src/sim/logic.ts';

const tired = (s: L.State) => { for (let i = 0; i < 700; i++) L.tick(s, 0.5); s.events.length = 0; return s.tired; };

const pass = (s: L.State) => L.gradeRound(s, [{ k: 0, ok: false, hack: true, hackAccepted: true }]);
test('passed cheats add up to a spell of tiredness, a caught one does not', () => {
  const s = L.newState(0, 1); s.st[0].res = 2;
  L.gradeRound(s, [{ k: 0, ok: true, hack: true, hackAccepted: false }]); assert.strictEqual(s.tired, 0);
  for (let i = 1; i < L.TIRED.passAt; i++) { pass(s); assert.strictEqual(s.tired, 0, 'one passed cheat alone is no blink'); }
  pass(s); assert.strictEqual(s.tired, L.TIRED.passSpell);
  assert.ok(L.derive(s).tired && L.derive(s).fatigue === L.TIRED.work);
});
test('a spell from passed cheats lasts long enough to read (round 6, finding 6), and strain fades', () => {
  const s = L.newState(0, 1); s.rooms.break = 1; for (let i = 0; i < L.TIRED.passAt; i++) pass(s);
  let on = 0; while (L.derive(s).tired) { L.tick(s, 0.1); on += 0.1; } s.events.length = 0;
  assert.ok(on >= 20, 'tired for only ' + on.toFixed(1) + ' s, even with a break room');
  const b = L.newState(0, 1); pass(b); pass(b); L.tick(b, L.TIRED.strainFade * 2 + 1); b.events.length = 0; assert.strictEqual(b.strain, 0);
});
test('fatigue wears off, faster with a break room, and caps', () => {
  const a = L.newState(0, 1), b = L.newState(0, 1); a.tired = b.tired = 100; b.rooms.break = 1;
  L.tick(a, 10); L.tick(b, 10); assert.ok(Math.abs(a.tired - 90) < 1e-9 && Math.abs(b.tired - (100 - 10 * L.TIRED.rest)) < 1e-9);
  for (let i = 0; i < 100; i++) pass(a);
  assert.strictEqual(a.tired, L.TIRED.max); assert.strictEqual(tired(a), 0);
});
test('a crunch pays only when most runs go unjudged', () => {
  const s = L.newState(0, 1); const G = L.derive(s);
  G.share = 0.56; assert.ok(L.CRUNCH.real * Math.min(L.CRUNCH.self, 1 / G.share) < 1);
  G.share = 0.2; assert.ok(L.CRUNCH.real * Math.min(L.CRUNCH.self, 1 / G.share) > 2);
  assert.strictEqual(L.derive(s).crunchGain, L.CRUNCH.real * L.derive(s).crunchBurst);
});
