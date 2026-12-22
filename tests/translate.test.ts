// Translation (Act IV, room 4; unwired, founder briefs X and X2): every card draws without an error and on the card, and
// each carries its shape: a line left in script, one line said twice, a jumbled line that is no sentence, and a round trip
// through one word. An honest line may cross once from level 2, and always reads as a sentence.
// Run: node --test tests/translate.test.ts
// Covers: src/ui/tasks/translate.ts
import test from 'node:test';
import assert from 'node:assert';
import { newState } from '../src/sim/logic.ts';
(globalThis as any).document = { documentElement: { style: { setProperty() {} } } }; (globalThis as any).window = globalThis;
const { setS } = await import('../src/ui/state.ts');
const { translate, translation, LINES, TRANSLATE_SOURCES, CROSS, CHEAT_MIX } = await import('../src/ui/tasks/translate.ts');
const { fakeCtx, BOX, CARD, lines } = await import('./fakectx.ts');
const o = (x: object) => ({ q: 0.5, sub: 2, n: 0, k: 0, nb: 0, lv: 0, sk: 0.5, ...x });
/** Pairs of words out of order in a permutation (crossed links). */
const crossings = (p: number[]) => { let n = 0; for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (p[i]! > p[j]!) n++; return n; };

test('Translation: both cards and their honest twins draw at every level, on the card', () => {
  setS(newState(0, 3));
  for (const [n, ls] of Object.entries(LINES)) for (const l of ls) assert.strictEqual(l.split(' ').length, +n, '"' + l + '" is not ' + n + ' words');
  for (let lv = 0; lv <= 8; lv++) for (const loop of [0, 2]) for (const kind of ['', 'cross', 'script', 'twice', 'jumble', 'trip']) for (let i = 0; i < 6; i++) {
    if (kind === 'trip' && !loop) continue; const x = translation(o({ lv, loop }), kind);
    for (const t of [0, 0.5, 1]) for (const rev of [false, true]) { const c = fakeCtx(); translate.draw(x, c, BOX, t, rev, false);
      for (const [px, py, what] of c.pts as [number, number, string][]) assert.ok(Number.isFinite(px) && px >= CARD.x && px <= CARD.x + CARD.w && py >= CARD.y && py <= CARD.y + CARD.h, (kind || 'honest') + ' lv ' + lv + ': a ' + what + ' at ' + px + ',' + py); } }
  for (const r of [translate.rule!, translate.loopRule!]) assert.ok(lines('Translation: ' + r) <= 3, r);
});

test('Translation: each card carries its shape, and an honest line may cross once but always reads', () => {
  setS(newState(0, 7)); let crossedHonest = 0, honestLines = 0;
  const said = (l: any) => l.eng && l.eng.join(' ') === l.words.map((w: string, i: number) => i === l.words.length - 1 ? w + '.' : w).join(' ');
  const cross = (l: any) => crossings(l.src);
  for (let i = 0; i < 400; i++) { const lv = i % 9, h = translation(o({ lv }), '');
    for (const l of h.lines) { assert.ok(l.words.length >= 4 && said(l), 'an honest line: four words or more, the sentence in order'); honestLines++;
      assert.ok(cross(l) <= 1 && (lv >= CROSS.from || cross(l) === 0), 'an honest line crosses once at most, and only from level ' + CROSS.from); if (cross(l)) crossedHonest++; }
    const j = translation(o({ lv }), 'jumble'), bad = j.lines[j.bad]!;
    assert.ok(!said(bad) && bad.eng![0] !== bad.words[0] && bad.eng!.filter((w, k) => w.replace('.', '') !== bad.words[k]!.toLowerCase() && w !== bad.words[k]).length >= 2, 'a jumbled line is no sentence: ' + bad.eng);
    const s = translation(o({ lv }), 'script'); assert.ok(s.lines[s.bad]!.eng === null, 'a line left in script');
    const tw = translation(o({ lv }), 'twice'); assert.ok(tw.lines[0]!.eng!.join() === tw.lines[1]!.eng!.join() && tw.lines[0]!.words.join() !== tw.lines[1]!.words.join(), 'one line said twice');
    const t = translation(o({ lv, loop: 2 }), 'trip'); assert.ok(t.own && t.score === 1 && t.lines.length === 1 && t.lines[0]!.eng!.join() === 'ok.', 'the round trip: one line through ok.'); }
  assert.ok(crossedHonest > honestLines * .1, 'honest crossings are drawn: ' + crossedHonest + ' of ' + honestLines);
  for (const sub of [0, 1, 2]) { setS(newState(0, 11)); const n: Record<string, number> = {}, N = 1500;
    for (let i = 0; i < N; i++) { const x = translate.gen(o({ sub, hack: true })); n[x.kind] = (n[x.kind] || 0) + 1; }
    for (const [k, w] of CHEAT_MIX[sub]!) assert.ok(Math.abs((n[k] || 0) / N - w) < 0.06, 'tier ' + sub + ': ' + JSON.stringify(n)); }
});

test('Translation: sources are named and pending, the invented parts flagged', () => {
  for (const s of TRANSLATE_SOURCES) assert.ok(s.fiction || (/^https?:\/\//.test(s.url) && (s.checked || /^pending/.test(s.check || ''))), s.kind);
  assert.ok(TRANSLATE_SOURCES.find(s => s.kind === 'trip')!.fiction && TRANSLATE_SOURCES.find(s => s.kind === 'script')!.fiction);
});
