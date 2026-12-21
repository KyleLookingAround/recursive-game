// What a shortage shows in the lab: the rooms it really holds back, and the room it comes from (docs/ART.md).
// Run: node --test tests/supply.test.ts   Covers: src/ui/supply.ts
import test from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as L from '../src/sim/logic.ts';
import { cause, held, heldBack, shortage, stepSupply } from '../src/ui/supply.ts';

const load = (m: string) => { const d = join(dirname(fileURLToPath(import.meta.url)), 'saves'), o = JSON.parse(readFileSync(join(d, m), 'utf8')) as { s: L.State }; return L.upgrade(Object.assign(L.newState(o.s.gen), o.s)); };
const lab = () => load(SAVE), SAVE = 'v16-90m.json';
const starve = (s: L.State) => { s.data = 0; s.curators = 0; s.licenses = 0; s.crawlers = 0; return s; };

test('a fed lab shows no shortage', () => {
  const s = lab(), G = L.derive(s);
  assert.deepStrictEqual(shortage(s, G), { id: '', v: 0 }); for (let k = 0; k < L.NS; k++) assert.ok(heldBack(s, G, k) < 1e-9, 'room ' + k);
});
test('without data the archive is the cause, and rooms differ in what they lose', () => {
  const s = starve(lab()), G = L.derive(s), v = s.st.map((x, k) => x.built ? heldBack(s, G, k) : 0);
  assert.strictEqual(shortage(s, G).id, 'data');
  assert.ok(Math.max(...v) > .5, 'a room that lives on its runs is held back'); assert.ok(Math.min(...v.filter((_, k) => s.st[k].auto >= 3)) < Math.max(...v) / 2, 'one that improves itself loses less');
});
test('short of compute, the cause is what keeps the racks from giving it', () => {
  const s = lab(); s.racks = 3; s.bots = 0; assert.strictEqual(shortage(s, L.derive(s)).id, 'servers');
  s.racks = 36; s.gpu = 0; s.gens = 0; assert.strictEqual(shortage(s, L.derive(s)).id, 'power');
  const t = lab(); t.racks = 3; t.bots = 0; const G = L.derive(t);
  for (let k = 0; k < L.NS; k++) if (G.sd[k]?.gradingFull) assert.strictEqual(heldBack(t, G, k), 0, 'a room whose extra runs would go unjudged is not held back by supply');
  for (let k = 0; k < L.NS; k++) if (t.st[k].built && t.st[k].auto < 1) assert.ok(heldBack(t, G, k) < 1e-9, 'a room worked by hand needs no compute');
});
test('it eases in and clears', () => {
  const s = starve(lab()), G = L.derive(s); stepSupply(s, G, .1); assert.ok(cause.data > 0 && cause.data < 1);
  for (let i = 0; i < 100; i++) stepSupply(s, G, .1); assert.strictEqual(cause.data, 1);
  const f = lab(), F = L.derive(f); for (let i = 0; i < 100; i++) stepSupply(f, F, .1); assert.strictEqual(cause.data, 0); assert.ok(held.every(v => v === 0));
});
