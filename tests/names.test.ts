// No line on the player's screen names a thing that no longer stands on the campus (the founder, 24 Dec 2026: what passed
// rooms built is gone from the lawn). Reads every string in content/*.json every string in src/ and the page itself.
// Run: node --test tests/names.test.ts
// Covers: content/*.json, src/**/*.ts, src/index.html
import test from 'node:test';
import assert from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseSync } from 'vite';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
/** What was taken away, and every name it went by. */
const GONE: [string, RegExp][] = [
  ['the proof checker', /proof.?checker/i], ['the CI booth', /\bCI\b|\bbooth/i], ['the wet lab', /wet.?lab/i], ['the studio', /\bstudio/i],
  ['the fab', /\bfabs?\b/i], ['the arena', /\barena|\bstadium/i], ['the puzzle board', /puzzle.?board/i], ['the crane', /\bcranes?\b/i],
  ['a building for what a room made', /gave it a building|left its room/i],
];
/** Lines that may use one of the words, because they mean something else that is there. */
const ALLOWED: [string, string][] = [
  ['content/notes.json', 'Block towers built a crane'], // the crane its own wall screen draws, stacking the tower
  ['src/ui/tasks/tower.ts', "its crane's hook is off the tower"], ['src/ui/tasks/tower.ts', 'crane · d'], ['src/ui/tasks/tower.ts', 'the crane is holding it'], // the same crane, on its cards
  ['src/ui/modals.ts', 'Chip fabs unlock'], ['src/sim/logic.ts', 'chip fabs'], ['src/sim/logic.ts', 'Automated chip fabs'], // an era project the player buys, not the works by the walk
];
const wrong = (s: string) => GONE.filter(([, re]) => re.test(s)).map(([n]) => n);

const lines: [string, string][] = [];
const walk = (file: string, v: unknown): void => { if (typeof v === 'string') lines.push([file, v]); else if (v && typeof v === 'object') for (const x of Object.values(v)) walk(file, x); };
for (const f of readdirSync(join(ROOT, 'content')).filter(f => f.endsWith('.json'))) walk('content/' + f, JSON.parse(readFileSync(join(ROOT, 'content', f), 'utf8')));
for (const f of readdirSync(join(ROOT, 'src'), { recursive: true }).filter(f => f.endsWith('.ts'))) {
  const file = 'src/' + f.replaceAll('\\', '/'), got = parseSync(file, readFileSync(join(ROOT, file), 'utf8')); assert.deepStrictEqual(got.errors, [], file);
  // every string and every fixed part of a template; comments are not in the tree
  const see = (n: unknown): void => { if (!n || typeof n !== 'object') return; const o = n as { type?: string; value?: unknown }; if (o.type === 'Literal' && typeof o.value === 'string') lines.push([file, o.value]); else if (o.type === 'TemplateElement') lines.push([file, (o.value as { cooked: string }).cooked]); for (const x of Object.values(n)) see(x); };
  see(got.program);
}
lines.push(['src/index.html', readFileSync(join(ROOT, 'src/index.html'), 'utf8').replace(/<!--[\s\S]*?-->/g, '')]);
/** One lower-case word is a key or a picture's name ('fab', 'crane'), not a line. */
const isLine = (s: string) => !/^[a-z0-9_]*$/.test(s);

test('no line names a thing that is gone from the campus', () => {
  assert.ok(lines.length > 3000, 'the reader finds the lines: ' + lines.length);
  const bad = lines.filter(([f, s]) => isLine(s) && wrong(s).length && !ALLOWED.some(([g, a]) => g === f && s.includes(a))).map(([f, s]) => `${f}: "${s.slice(0, 120)}" names ${wrong(s)}`);
  assert.deepStrictEqual(bad, []);
});
test('every allowed line is still there, so the list cannot go stale', () => {
  for (const [f, a] of ALLOWED) assert.ok(lines.some(([g, s]) => g === f && s.includes(a)), `${f}: "${a}" is gone: take it off the list`);
});
test('the check knows a bad line when it sees one', () => {
  for (const s of ['A proof checker stands by the office.', 'Circuits passed: the fab doubles compute.', 'We gave it a building.', 'the CI booth', 'its wet lab', 'The arena is open']) assert.ok(wrong(s).length, s);
  assert.deepStrictEqual(wrong('Its light is on in the grading office.'), []);
});
