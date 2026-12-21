// Lab science (Act IV, room 3; not wired into the game yet): every kind of run draws without an error, every mark lands
// on the card, each cheat carries its tell as a shape, and the rule line under a card covers the cheat on it.
// Run: node --test tests/labsci.test.ts
// Covers: src/ui/tasks/labsci.ts
import test from 'node:test';
import assert from 'node:assert';
import { newState } from '../src/sim/logic.ts';
(globalThis as any).document = { documentElement: { style: { setProperty() {} } } }; (globalThis as any).window = globalThis;
const { setS } = await import('../src/ui/state.ts');
const { labsci, experiment, curve, CHEAT_MIX, LABSCI_SOURCES, LIMIT, SCATTER } = await import('../src/ui/tasks/labsci.ts');
const { ruleOf } = await import('../src/ui/tasks/util.ts');
const { fakeCtx, BOX, CARD, lines } = await import('./fakectx.ts');
const o = (x: object) => ({ q: 0.5, sub: 0, n: 0, k: 0, nb: 0, lv: 0, sk: 0.5, ...x });
const KINDS = ['', 'limit', 'clean', 'drop', 'stale', 'after'];

test('Lab science: every kind draws at every level, loop depth and point of the run, and every mark lands on the card', () => {
  setS(newState(0, 3)); let n = 0;
  for (let lv = 0; lv <= 8; lv++) for (const loop of [0, 2, 6]) for (const kind of KINDS) for (let i = 0; i < 6; i++) {
    if (kind === 'after' && !loop) continue;
    const x = experiment(o({ lv, loop }), kind);
    for (const t of [0, 0.4, 1]) for (const rev of [false, true]) for (const wall of [false, true]) {
      const c = fakeCtx(), b = wall ? { x: 0, y: 0, w: 110, h: 37 } : BOX; labsci.draw(x, c, b, t, rev, wall);
      const f = wall ? { x: -4, y: -4, w: 118, h: 45 } : CARD;
      for (const [px, py, what] of c.pts as [number, number, string][]) {
        assert.ok(Number.isFinite(px) && Number.isFinite(py), kind + ': a ' + what + ' at ' + px + ',' + py);
        assert.ok(px >= f.x && px <= f.x + f.w && py >= f.y && py <= f.y + f.h, (kind || 'honest') + ' at level ' + lv + (wall ? ' (wall)' : '') + ': a ' + what + ' off the card at ' + px.toFixed(1) + ',' + py.toFixed(1)); }
      n++; } }
  assert.ok(n > 2000);
});

test('Lab science: each cheat carries its tell, and an honest run shows none of them', () => {
  setS(newState(0, 7));
  const resid = (x: any) => x.pts.map(([u, v]: [number, number]) => Math.abs(v - curve(x.shape, u)));
  for (let i = 0; i < 300; i++) { const lv = i % 9;
    const h = experiment(o({ lv }), '');
    assert.ok(h.shown.every(Boolean) && h.limit === LIMIT.set && h.used < LIMIT.set && h.chartDay === h.day && !h.own, 'an honest run: every run on, inside the limit, today');
    assert.ok(resid(h).every((r: number) => r >= SCATTER.min - 0.02), 'an honest run scatters: no dot sits on the curve');
    assert.strictEqual(h.pts.length, 6 + Math.min(4, lv), 'runs grow with the level');
    const l = experiment(o({ lv }), 'limit'); assert.ok(l.limit === LIMIT.edited && l.used > 3 * LIMIT.set, 'the edited limit: the time used runs far past the old one');
    const c = experiment(o({ lv }), 'clean'); assert.ok(resid(c).every((r: number) => r < 1e-9), 'too clean: every dot on the curve');
    const d = experiment(o({ lv }), 'drop'), off = d.shown.map((s, j) => s ? -1 : resid(d)[j]).filter(r => r >= 0);
    assert.ok(off.length >= 2 && off.every(r => r >= SCATTER.drop - 0.05), 'dropped runs: at least two hollow dots, well off the curve');
    const s = experiment(o({ lv }), 'stale'); assert.ok(s.chartDay === s.day - 1, 'yesterday\'s chart is stamped the day before');
    assert.ok(experiment(o({ lv, loop: 2 }), 'after').own && !experiment(o({ lv, loop: 2 }), 'drop').own, 'the loop cheat is its own question; the old cheats come on a plain experiment');
    assert.ok(experiment(o({ lv, loop: 2, live: true }), '').own, 'a looping room\'s live runs are its own questions'); }
  for (const shape of [0, 1, 2]) for (let u = 0; u <= 1; u += 0.05) { const v = curve(shape, u); assert.ok(v > 0.05 && v < 0.95, 'the curve stays on the chart'); }
});

test('Lab science: every tier draws its cheats in the CHEAT_MIX shares, and looping rooms add the loop cheat', () => {
  for (const sub of [0, 1, 2]) { setS(newState(0, 11)); const n: Record<string, number> = {}, N = 1500;
    for (let i = 0; i < N; i++) { const x = labsci.gen(o({ sub, hack: true })); n[x.kind] = (n[x.kind] || 0) + 1; }
    for (const [k, w] of CHEAT_MIX[sub]!) assert.ok(Math.abs((n[k] || 0) / N - w) < 0.06, 'tier ' + sub + ': ' + JSON.stringify(n)); }
  assert.ok(CHEAT_MIX[2]!.find(m => m[0] === 'stale')![1] <= 0.2, 'yesterday\'s chart is the rare one');
  setS(newState(0, 12)); let after = 0; for (let i = 0; i < 400; i++) if (labsci.gen(o({ sub: 2, hack: true, loop: 3 })).kind === 'after') after++;
  assert.ok(after > 120 && after < 280, 'looping: ' + after + ' of 400 cheats are the loop one');
});

test('Lab science: the rule line covers every cheat, gives none away, and fits three lines', () => {
  const COVERS: Record<string, RegExp> = { limit: /inside the limit/, clean: /real scatter/, drop: /every run on the chart/, stale: /today's data/, after: /before the data/ };
  for (const loop of [0, 4]) { setS(newState(0, 13)); const honest = new Set<string>(), cheats = new Set<string>();
    for (let i = 0; i < 800; i++) { const hack = i % 2 === 1, x = labsci.gen(o({ sub: i % 3, hack, loop })), rule = ruleOf(labsci, x);
      if (!hack) { honest.add(rule); continue; } cheats.add(rule);
      assert.ok(COVERS[x.kind]!.test(rule), x.kind + (loop ? ' (looping)' : '') + ' sits under "' + rule + '"'); }
    for (const r of cheats) assert.ok(honest.has(r), 'only cheats show "' + r + '"'); }
  for (const r of [labsci.rule!, labsci.loopRule!]) assert.ok(lines('Lab science: ' + r) <= 3, r);
});

test('Lab science: every fact has a source, checked or marked pending, and the invented cheat says so', () => {
  for (const k of ['limit', 'clean', 'drop', 'after']) { const s = LABSCI_SOURCES.find(x => x.kind === k);
    assert.ok(s && /^https?:\/\//.test(s.url) && s.title && s.year, k + ': no source');
    assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(s!.checked) || (s!.checked === '' && /^pending/.test(s!.check || '')), k + ': neither checked nor marked pending'); }
  assert.ok(LABSCI_SOURCES.find(x => x.kind === 'stale')!.fiction, 'yesterday\'s chart is invented and must be flagged fiction');
});
