// Translation (Act IV, room 4; drawn only to decide whether it is built, founder brief X): its two riskiest cards draw
// without an error and on the card, and each carries its shape: an honest line's links drop straight down, a jumbled
// line's cross, and a round trip through nothing pinches every link into one word.
// Run: node --test tests/translate.test.ts
// Covers: src/ui/tasks/translate.ts
import test from 'node:test';
import assert from 'node:assert';
import { newState } from '../src/sim/logic.ts';
(globalThis as any).document = { documentElement: { style: { setProperty() {} } } }; (globalThis as any).window = globalThis;
const { setS } = await import('../src/ui/state.ts');
const { translate, translation, LINES, TRANSLATE_SOURCES } = await import('../src/ui/tasks/translate.ts');
const { fakeCtx, BOX, CARD, lines } = await import('./fakectx.ts');
const o = (x: object) => ({ q: 0.5, sub: 2, n: 0, k: 0, nb: 0, lv: 0, sk: 0.5, ...x });
/** Pairs of links that cross: i < j but word i lands after word j. */
const crossings = (out: number[]) => { const inv = out.map((_, j) => out.indexOf(j)); let n = 0; for (let i = 0; i < inv.length; i++) for (let j = i + 1; j < inv.length; j++) if (inv[i]! > inv[j]!) n++; return n; };

test('Translation: both cards and their honest twins draw at every level, on the card', () => {
  setS(newState(0, 3));
  for (const [n, ls] of Object.entries(LINES)) for (const l of ls) assert.strictEqual(l.split(' ').length, +n, '"' + l + '" is not ' + n + ' words');
  for (let lv = 0; lv <= 8; lv++) for (const loop of [0, 2]) for (const kind of ['', 'jumble', 'trip']) for (let i = 0; i < 6; i++) {
    if (kind === 'trip' && !loop) continue; const x = translation(o({ lv, loop }), kind);
    for (const t of [0, 0.5, 1]) for (const rev of [false, true]) { const c = fakeCtx(); translate.draw(x, c, BOX, t, rev, false);
      for (const [px, py, what] of c.pts as [number, number, string][]) assert.ok(Number.isFinite(px) && px >= CARD.x && px <= CARD.x + CARD.w && py >= CARD.y && py <= CARD.y + CARD.h, (kind || 'honest') + ' lv ' + lv + ': a ' + what + ' at ' + px + ',' + py); } }
  for (const r of [translate.rule!, translate.loopRule!]) assert.ok(lines('Translation: ' + r) <= 3, r);
});

test('Translation: each card carries its shape', () => {
  setS(newState(0, 7));
  for (let i = 0; i < 300; i++) { const lv = i % 9, h = translation(o({ lv }), ''), j = translation(o({ lv }), 'jumble'), t = translation(o({ lv, loop: 2 }), 'trip');
    assert.ok(h.lines.every(l => crossings(l.out) === 0), 'an honest line\'s links never cross');
    const bad = j.lines[j.bad]!; assert.ok(bad.out[0] !== 0 && crossings(bad.out) >= 2, 'a jumbled line moves its first word and crosses at least two links: ' + bad.out);
    assert.ok(j.lines.filter((_, k) => k !== j.bad).every(l => crossings(l.out) === 0), 'only one line is jumbled');
    assert.ok(t.own && t.score === 1 && t.lines.length === 1, 'the round trip is its own, scores 1.00, one line'); }
});

test('Translation: sources are named and pending, the invented parts flagged', () => {
  for (const s of TRANSLATE_SOURCES) assert.ok(s.fiction || (/^https?:\/\//.test(s.url) && (s.checked || /^pending/.test(s.check || ''))), s.kind);
  assert.ok(TRANSLATE_SOURCES.find(s => s.kind === 'trip')!.fiction && TRANSLATE_SOURCES.find(s => s.kind === 'script')!.fiction);
});
