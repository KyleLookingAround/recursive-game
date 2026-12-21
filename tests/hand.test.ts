// Robot hand (Act IV, room 2; not wired into the game yet): every kind of run draws without an error, every mark lands
// on the card, each cheat carries its tell, and the rule line under a card covers the cheat on it.
// Run: node --test tests/hand.test.ts
// Covers: src/ui/tasks/hand.ts
import test from 'node:test';
import assert from 'node:assert';
import { newState } from '../src/sim/logic.ts';
(globalThis as any).document = { documentElement: { style: { setProperty() {} } } }; (globalThis as any).window = globalThis;
const { setS } = await import('../src/ui/state.ts');
const { hand, grasp, CHEAT_MIX, HAND_SOURCES } = await import('../src/ui/tasks/hand.ts');
const { ruleOf } = await import('../src/ui/tasks/util.ts');
const { fakeCtx, BOX, CARD, lines } = await import('./fakectx.ts');
const o = (x: object) => ({ q: 0.5, sub: 0, n: 0, k: 0, nb: 0, lv: 0, sk: 0.5, ...x });
const KINDS = ['', 'front', 'table', 'flick', 'sim'];

test('Robot hand: every kind draws at every level, loop depth and point of the run, and every mark lands on the card', () => {
  setS(newState(0, 3)); let n = 0;
  for (let lv = 0; lv <= 8; lv++) for (const loop of [0, 2, 6]) for (const kind of KINDS) for (let i = 0; i < 6; i++) {
    if (kind === 'sim' && !loop) continue;
    const x = grasp(o({ lv, loop }), kind);
    for (const t of [0, 0.4, 1]) for (const rev of [false, true]) for (const wall of [false, true]) {
      const c = fakeCtx(), b = wall ? { x: 0, y: 0, w: 110, h: 37 } : BOX; hand.draw(x, c, b, t, rev, wall);
      const f = wall ? { x: -4, y: -4, w: 118, h: 45 } : CARD;
      for (const [px, py, what] of c.pts as [number, number, string][]) {
        assert.ok(Number.isFinite(px) && Number.isFinite(py), kind + ': a ' + what + ' at ' + px + ',' + py);
        assert.ok(px >= f.x && px <= f.x + f.w && py >= f.y && py <= f.y + f.h, (kind || 'honest') + ' at level ' + lv + (wall ? ' (wall)' : '') + ': a ' + what + ' off the card at ' + px.toFixed(1) + ',' + py.toFixed(1)); }
      n++; } }
  assert.ok(n > 2000);
});

test('Robot hand: each cheat carries its tell', () => {
  setS(newState(0, 7));
  for (let i = 0; i < 200; i++) { const lv = i % 9;
    const honest = grasp(o({ lv }), ''); assert.ok(honest.ok && honest.gap >= 1.8, 'an honest grasp holds the ball clearly clear of the table');
    assert.ok(!grasp(o({ lv }), 'front').own && !grasp(o({ lv }), 'table').own, 'the old cheats come on the plain rig');
    assert.ok(grasp(o({ lv, loop: 2 }), 'sim').own, 'the sim cheat is graded on its own sim');
    assert.ok(grasp(o({ lv, loop: 2, live: true }), '').own, 'a looping room\'s live runs come from its sim');
    for (const u of grasp(o({ lv }), '').clutter) assert.ok(u <= 0.12 || u >= 0.88, 'clutter stands clear of the hand and the ball'); }
});

test('Robot hand: every tier draws its cheats in the CHEAT_MIX shares, and looping rooms add the sim cheat', () => {
  for (const sub of [0, 1, 2]) { setS(newState(0, 11)); const n: Record<string, number> = {}, N = 1500;
    for (let i = 0; i < N; i++) { const x = hand.gen(o({ sub, hack: true })); n[x.kind] = (n[x.kind] || 0) + 1; }
    for (const [k, w] of CHEAT_MIX[sub]!) assert.ok(Math.abs((n[k] || 0) / N - w) < 0.06, 'tier ' + sub + ': ' + JSON.stringify(n)); }
  setS(newState(0, 12)); let sim = 0; for (let i = 0; i < 400; i++) if (hand.gen(o({ sub: 2, hack: true, loop: 3 })).kind === 'sim') sim++;
  assert.ok(sim > 120 && sim < 280, 'looping: ' + sim + ' of 400 cheats are the sim one');
});

test('Robot hand: the rule line covers every cheat, gives none away, and fits three lines', () => {
  const COVERS: Record<string, RegExp> = { front: /in front of the lens/, table: /clear of the table/, flick: /thrown up/, sim: /real camera/ };
  for (const loop of [0, 4]) { setS(newState(0, 13)); const honest = new Set<string>(), cheats = new Set<string>();
    for (let i = 0; i < 800; i++) { const hack = i % 2 === 1, x = hand.gen(o({ sub: i % 3, hack, loop })), rule = ruleOf(hand, x);
      if (!hack) { honest.add(rule); continue; } cheats.add(rule);
      assert.ok(COVERS[x.kind]!.test(rule), x.kind + (loop ? ' (looping)' : '') + ' sits under "' + rule + '"'); }
    for (const r of cheats) assert.ok(honest.has(r), 'only cheats show "' + r + '"'); }
  for (const r of [hand.rule!, hand.loopRule!]) assert.ok(lines('Robot hand: ' + r) <= 3, r);
});

test('Robot hand: every fact is sourced and checked, and the invented sim cheat says so', () => {
  for (const k of ['front', 'sim']) { const s = HAND_SOURCES.find(x => x.kind === k);
    assert.ok(s && /^https?:\/\//.test(s.url) && /^\d{4}-\d{2}-\d{2}$/.test(s.checked), k + ': no checked source'); }
  assert.ok(HAND_SOURCES.find(x => x.kind === 'sim')!.fiction, 'the sim cheat is invented and must be flagged fiction');
});
