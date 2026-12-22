// What a shortage shows in the lab: the rooms it really holds back, and the room it comes from (docs/ART.md); and which
// empty sockets the Machine hall lights.
// Run: node --test tests/supply.test.ts   Covers: src/ui/supply.ts, src/ui/sockets.ts
import test from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as L from '../src/sim/logic.ts';
import { socketsOf } from '../src/ui/sockets.ts';
import { HOLD, cause, held, heldBack, shortage, stepMark, stepSupply } from '../src/ui/supply.ts';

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
test('a mark follows the size of the shortage, eases in, and clears', () => {
  const s = starve(lab()), G = L.derive(s); stepSupply(s, G, .1); assert.ok(cause.data.v > 0 && cause.data.v < .5);
  for (let i = 0; i < 100; i++) stepSupply(s, G, .1); assert.strictEqual(cause.data.v, shortage(s, G).v);
  const f = lab(), F = L.derive(f); for (let i = 0; i < 200; i++) stepSupply(f, F, .1); assert.strictEqual(cause.data.v, 0); assert.ok(held.every(m => m.v === 0));
});
test('a shortage that comes and goes every 1.5 s changes the lab at most once in 5 s', () => {
  for (const [on, off] of [[1.5, 1.5], [.1, 6], [1, 5.2]]) { const m = { on: false, v: 0, size: 0, since: HOLD, quiet: 0 }, at: number[] = []; let was = false;
    for (let t = 0; t < 120; t += .05) { stepMark(m, t % (on + off) < on ? .12 : 0, .05); if (m.on !== was) { at.push(t); was = m.on; } }
    assert.ok(at.length > 0); for (let i = 1; i < at.length; i++) assert.ok(at[i] - at[i - 1] >= HOLD - 1e-6, `${on}/${off}: changes ${(at[i] - at[i - 1]).toFixed(2)} s apart`); }
});
test('the hall lights only the rooms that would bring the Machine nearer', () => {
  const s = load('v16-200m.json'), can = socketsOf(s), left = L.MACHINE_NEED - L.machineLooping(s);
  assert.ok(left > 0 && can.filter(Boolean).length >= left, 'enough lit sockets to finish'); s.st.forEach((x, k) => { if (x.auto >= 3) assert.ok(!can[k], 'a looping room is no empty socket'); });
  L.ROOM_DEFS.forEach((r, k) => { if (r.open?.machine || r.open?.counts === false) assert.ok(!can[k], r.id + ' cannot count'); });
  const must = L.ROOM_DEFS.map((_, k) => k).filter(k => can[k] === 2); assert.deepStrictEqual(must.map(k => L.ROOM_DEFS[k].id), ['games'], 'the Machine cannot do without Games');
  for (let k = 0; k < L.NS; k++) if (can[k] === 1) { s.st[k].built = true; s.st[k].auto = 3; if (L.machineLooping(s) >= L.MACHINE_NEED - 1) break; }
  assert.deepStrictEqual(socketsOf(s).map((v, k) => v ? L.ROOM_DEFS[k].id : '').filter(Boolean), ['games'], 'at one short, only Games is lit');
  s.machine = 1; assert.ok(!socketsOf(s).some(Boolean), 'none once the Machine stands');
});
