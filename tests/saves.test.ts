// Every fixture save in tests/saves/ must load through upgrade() and keep playing. Saves from every release
// must load forever: when the save shape changes, add a fixture from the old version here (name it v<ver>-<what>.json).
// Run: node --test tests/saves.test.ts   (npm test and test.py run every tests/*.test.ts)
// Covers: src/sim/logic.ts (newState, upgrade, derive, tick), tests/saves/
import test from 'node:test';
import assert from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as L from '../src/sim/logic.ts';
import { isFiniteNum } from '../src/sim/num.ts';
import { nonFinite } from '../src/sim/sim.ts';
import type { Num } from '../src/sim/num.ts';

const DIR = join(dirname(fileURLToPath(import.meta.url)), 'saves');
const files = readdirSync(DIR).filter(f => f.endsWith('.json')).sort();

test('there are fixture saves', () => assert.ok(files.length >= 2));
const finite = (v: Num, what: string) => assert.ok(isFiniteNum(v), what + ' is ' + v);
for (const f of files) {
  test('loads ' + f, () => {
    const o = JSON.parse(readFileSync(join(DIR, f), 'utf8')) as { s: L.State };
    assert.ok(o.s && o.s.ver >= 7, 'has a state from v7 or later');
    // the same steps the page takes on load
    const s = L.upgrade(Object.assign(L.newState(o.s.gen), o.s));
    assert.strictEqual(s.ver, L.SAVE_VER);
    assert.ok(Number.isInteger(s.rng) && s.rng >= 0 && s.rng < 2 ** 32, 'has a 32-bit seed');
    const t0 = s.t;
    for (let i = 0; i < 120; i++) { L.tick(s, 0.5); s.events.length = 0; }
    assert.ok(s.t > t0, 'the clock advances');
    const G = L.derive(s);
    for (const k of ['c', 'data', 'R', 'hacked'] as const) finite(s[k], k);
    for (const k of ['income', 'compute', 'realRate', 'share', 'dSupply', 'dNeed'] as const) finite(G[k], k);
    s.st.forEach(x => { finite(x.T, 'T'); finite(x.P, 'P'); });
    assert.deepStrictEqual(nonFinite(s), [], 'every number in the state and in derive() is finite'); // v12-600m-keepgoing: 335 min past the ending
  });
}
