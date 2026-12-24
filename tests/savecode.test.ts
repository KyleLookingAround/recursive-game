// Save export and import: every fixture save round-trips through a save code, and bad input is refused calmly.
// tests/saves-old/ holds saves older than OLDEST_SAVE: they are refused, and the page starts a fresh game instead.
// Run: node --test tests/savecode.test.ts   (test.py runs every tests/*.test.ts)
// Covers: src/ui/savecode.ts, tests/saves/
import test from 'node:test';
import assert from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as L from '../src/sim/logic.ts';
import { readBank } from '../src/ui/bank.ts';
import { decodeSave, encodeSave, loadSave } from '../src/ui/savecode.ts';

const DIR = join(dirname(fileURLToPath(import.meta.url)), 'saves');
const files = readdirSync(DIR).filter(f => f.endsWith('.json')).sort();
const NOW = L.newState(0, 1).ver;

for (const f of files) {
  test('round-trips ' + f, () => {
    const text = readFileSync(join(DIR, f), 'utf8');
    const first = decodeSave(text); // a fixture's raw JSON is accepted too
    assert.ok(first.ok, 'the fixture loads: ' + (!first.ok && first.why));
    if (!first.ok) return;
    assert.strictEqual(first.save.s.ver, NOW);
    const code = encodeSave(first.save.s, first.save.ui);
    assert.ok(/^RCS1\.[A-Za-z0-9_-]+\.[0-9a-f]{8}$/.test(code), 'a compact one-line code');
    const again = decodeSave(code);
    assert.ok(again.ok, 'the code loads');
    if (!again.ok) return;
    assert.deepStrictEqual(again.save.s, first.save.s);
    assert.deepStrictEqual(again.save.ui.notes, first.save.ui.notes);
    assert.deepStrictEqual(again.save.ui.bank, first.save.ui.bank, 'the bank travels with the save');
    // wrapped across lines by a messenger app: still loads
    const wrapped = code.replace(/(.{60})/g, '$1\n  ');
    assert.ok(decodeSave(wrapped).ok, 'line breaks are ignored');
  });
}

test('the banked-time fixture keeps its bank', () => {
  const r = decodeSave(readFileSync(join(DIR, 'v19-45m-bank.json'), 'utf8'));
  assert.ok(r.ok);
  if (r.ok) assert.deepStrictEqual(readBank(r.save.ui.bank, 0), { bank: 5400, lastSeen: 1797768000000 });
});

test('an ending still to show travels with the save; anything else in its place is dropped', () => {
  const s = L.newState(0, 1), due = (v: string) => { const r = decodeSave(encodeSave(s, { due: v })); return r.ok ? r.save.ui.due : 'refused'; };
  assert.strictEqual(due('mostly'), 'mostly'); assert.strictEqual(due('nonsense'), undefined);
  const next = (v: unknown) => { const r = decodeSave(encodeSave(s, { next: v as string[] })); return r.ok ? r.save.ui.next : 'refused'; }; // the sheets that wait for a round (main.ts)
  assert.deepStrictEqual(next(['machine', 'era1']), ['machine', 'era1']); assert.deepStrictEqual(next(['era2', '<b>', 7]), ['era2']); assert.strictEqual(next('era1'), undefined); assert.strictEqual(next([]), undefined);
});

test('a new game round-trips', () => {
  const s = L.newState(0, 42);
  const r = decodeSave(encodeSave(s, { open: false, notes: [{ k: 'start', t: 0 }] }));
  assert.ok(r.ok);
  if (r.ok) { assert.strictEqual(r.save.s.rng, 42); assert.strictEqual(r.save.ui.open, false); }
});

test('bad input is refused with a reason, never thrown', () => {
  const code = encodeSave(L.newState(0, 1), {});
  const body = code.split('.')[1];
  const cases: [string, RegExp][] = [
    ['', /Paste/],
    ['   ', /Paste/],
    ['hello', /isn't a save code/],
    ['RCS1.abc', /isn't a save code/],
    ['RCS2.' + code.slice(5), /isn't a save code/],
    [code.slice(0, 40) + code.slice(44), /missing or changed/],
    ['RCS1.' + body.slice(0, -4) + 'AAAA.' + code.split('.')[2], /missing or changed/],
    ['{not json', /isn't a save code/],
    ['{"x":1}', /doesn't hold a lab/],
    ['{"s":{"ver":3}}', /too old/],
    ['{"s":{"ver":' + (NOW + 1) + '}}', /newer version/],
    ['{"s":{"ver":' + NOW + ',"st":"nope"}}', /damaged/],
  ];
  for (const [text, want] of cases) {
    const r = decodeSave(text);
    assert.ok(!r.ok, 'refused: ' + JSON.stringify(text.slice(0, 40)));
    if (!r.ok) assert.ok(want.test(r.why), JSON.stringify(text.slice(0, 40)) + ' -> ' + r.why);
  }
});

test('a code with a valid checksum but a broken body is refused', () => {
  const r = loadSave(JSON.parse('{"s":{"ver":' + NOW + ',"t":"x","c":1,"st":[]}}'));
  assert.ok(!r.ok);
});

test('a save from when the evals office stood over the road (v18) is refused calmly, so the page starts a fresh game', () => {
  const r = decodeSave(readFileSync(join(DIR, '..', 'saves-old', 'v18-90m.json'), 'utf8'));
  assert.ok(!r.ok, 'refused');
  if (!r.ok) { assert.ok(/too old/.test(r.why), r.why); assert.strictEqual(r.err, undefined, 'not an error: the device loader just starts fresh'); }
});

test('a save from before the bench brought rounds (v17) is refused calmly, so the page starts a fresh game', () => {
  const r = decodeSave(readFileSync(join(DIR, '..', 'saves-old', 'v17-90m.json'), 'utf8'));
  assert.ok(!r.ok, 'refused');
  if (!r.ok) { assert.ok(/too old/.test(r.why), r.why); assert.strictEqual(r.err, undefined, 'not an error: the device loader just starts fresh'); }
});

test('a save from when the lab had a Crunch button (v16) is refused calmly, so the page starts a fresh game', () => {
  const r = decodeSave(readFileSync(join(DIR, '..', 'saves-old', 'v16-90m.json'), 'utf8'));
  assert.ok(!r.ok, 'refused');
  if (!r.ok) { assert.ok(/too old/.test(r.why), r.why); assert.strictEqual(r.err, undefined, 'not an error: the device loader just starts fresh'); }
});

test('a save from before the compute counter (v15) is refused calmly, so the page starts a fresh game', () => {
  const r = decodeSave(readFileSync(join(DIR, '..', 'saves-old', 'v15-90m.json'), 'utf8'));
  assert.ok(!r.ok, 'refused');
  if (!r.ok) { assert.ok(/too old/.test(r.why), r.why); assert.strictEqual(r.err, undefined, 'not an error: the device loader just starts fresh'); }
});

test('a save from before the evals division (v14) is refused calmly, so the page starts a fresh game', () => {
  const r = decodeSave(readFileSync(join(DIR, '..', 'saves-old', 'v14-90m.json'), 'utf8'));
  assert.ok(!r.ok, 'refused');
  if (!r.ok) { assert.ok(/too old/.test(r.why), r.why); assert.strictEqual(r.err, undefined, 'not an error: the device loader just starts fresh'); }
});

test('a save from before rooms were data (v13) is refused calmly, so the page starts a fresh game', () => {
  const r = decodeSave(readFileSync(join(DIR, '..', 'saves-old', 'v13-90m.json'), 'utf8'));
  assert.ok(!r.ok, 'refused');
  if (!r.ok) { assert.ok(/too old/.test(r.why), r.why); assert.strictEqual(r.err, undefined, 'not an error: the device loader just starts fresh'); }
});
