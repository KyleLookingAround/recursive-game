// Every fixture save in tests/saves/ must load through upgrade() and keep playing. Saves from every release
// must load forever: when the save shape changes, add a fixture from the old version here (name it v<ver>-<what>.json).
// Run: node --test tests/saves.test.js   (test.py runs every tests/*.test.js)
// Covers: logic.js (newState, upgrade, derive, tick), tests/saves/
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const L = require('../logic.js');
const DIR = path.join(__dirname, 'saves');
const files = fs.readdirSync(DIR).filter(f => f.endsWith('.json')).sort();

test('there are fixture saves', () => assert.ok(files.length >= 2));
const finite = (v, what) => assert.ok(Number.isFinite(v), what + ' is ' + v);
for (const f of files) {
  test('loads ' + f, () => {
    const o = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
    assert.ok(o.s && o.s.ver >= 7, 'has a state from v7 or later');
    // the same steps the page takes on load
    const s = L.upgrade(Object.assign(L.newState(o.s.gen), o.s));
    assert.strictEqual(s.ver, 9);
    assert.ok(Number.isInteger(s.rng) && s.rng >= 0 && s.rng < 2 ** 32, 'has a 32-bit seed');
    const t0 = s.t;
    for (let i = 0; i < 120; i++) { L.tick(s, 0.5); s.events.length = 0; }
    assert.ok(s.t > t0, 'the clock advances');
    const G = L.derive(s);
    for (const k of ['c', 'data', 'R', 'hacked']) finite(s[k], k);
    for (const k of ['income', 'compute', 'realRate', 'share', 'dSupply', 'dNeed']) finite(G[k], k);
    s.st.forEach(x => { finite(x.T, 'T'); finite(x.P, 'P'); });
  });
}
