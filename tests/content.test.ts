// Every content file loads against the types in src/data/types.ts and keeps the rules in content/README.md.
// The game doesn't load content yet; this keeps the files and the types in step until it does.
// Run: node --test tests/content.test.ts   (npm test and test.py run every tests/*.test.ts)
// Covers: content/*.json, src/data/types.ts, src/data/check.ts
import test from 'node:test';
import assert from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FILES, crossCheck, trigger } from '../src/data/check.ts';
import type { Content } from '../src/data/types.ts';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'content');
const names = Object.keys(FILES) as (keyof Content)[];
const loaded: Record<string, unknown> = {};

test('every content/*.json has a type', () => {
  const json = readdirSync(DIR).filter(f => f.endsWith('.json')).map(f => f.replace(/\.json$/, '')).sort();
  assert.deepStrictEqual(json, [...names].sort());
});
for (const k of names) {
  test(`content/${k}.json matches its type`, () => {
    loaded[k] = JSON.parse(readFileSync(join(DIR, k + '.json'), 'utf8'));
    const out: string[] = [];
    FILES[k](loaded[k], k, out);
    assert.deepStrictEqual(out, []);
  });
}
test('content keeps the rules across items and files', () => {
  assert.strictEqual(Object.keys(loaded).length, names.length, 'every file loaded');
  assert.deepStrictEqual(crossCheck(loaded as unknown as Content), []);
});
test('the checker rejects bad content', () => {
  const bad = (v: unknown) => { const out: string[] = []; trigger(v, 'when', out); return out; };
  assert.deepStrictEqual(bad({ on: 'money', gte: 40 }), []);
  assert.deepStrictEqual(bad({ all: [{ on: 'machine' }, { not: { on: 'audits', gte: 1 } }] }), []);
  assert.ok(bad({ on: 'moneyy', gte: 40 }).length, 'unknown trigger');
  assert.ok(bad({ on: 'hired', gte: 1 }).length, 'missing field');
  assert.ok(bad({ on: 'money', gte: '40' }).length, 'wrong type');
  assert.ok(bad({ on: 'roomBuilt', room: 'maze' }).length, 'a training room is not a room');
  assert.ok(bad({ any: [{ on: 'machine', extra: 1 }] }).length, 'unknown field, nested');
});
test('every event card asks something: two choices, never one button', () => {
  const c = structuredClone(loaded) as unknown as Content; assert.ok(c.events.events.length); c.events.events[0]!.choices.pop(); c.events.events[0]!.default = 0;
  assert.ok(crossCheck(c).some(m => /two choices/.test(m)));
});
test('an event that costs money says money, not compute (round 6, finding 4)', () => {
  const ev = JSON.parse(readFileSync(join(DIR, 'events.json'), 'utf8')) as { events: { id: string; body: string; choices: { effects: { do: string; incomeSec?: number; price?: string }[] }[] }[] };
  for (const e of ev.events) for (const c of e.choices) for (const f of c.effects) if (f.do === 'spend') {
    assert.ok(!/costs? compute|enough compute/i.test(e.body), e.id + ': a spend of income is described as compute');
    assert.ok((f.incomeSec == null) !== (f.price == null), e.id + ': a spend has one price'); }
  for (const e of ev.events) assert.ok(e.choices.some(c => !c.effects.some(f => f.do === 'spend')), e.id + ': no free choice, so a lab short of money could answer nothing');
});
