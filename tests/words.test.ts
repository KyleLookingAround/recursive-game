// On the river no line may speak of today's map: its middle of the lab, its hallways, the road to the exam room, the pillars, the
// railway by the shed, the pond (src/river/words.ts). Every string of the content files is read as it is said there, and every
// string in the code that holds such words must go through a function that says it there.
import assert from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

(globalThis as { __q?: string }).__q = '?river'; (globalThis as { location?: unknown }).location ??= { search: '?river' };
const { said } = await import('../src/river/words.ts');
const TODAY = /middle of the lab|solid pillar|over the road|across the road|south of the lab|\bhallways?\b|by the railway|\bthe pond\b(?! for| to)|this building|in the building|\blong walk\b|\bfirst house\b|west wing|east house/i;
const HIDDEN = new Set(['detail', 'plain', 'source', 'why', 'comment', 'id']); // notes for whoever writes, never shown

test('no line of the content names a place that is not on the river', () => {
  const walk = (o: unknown, at: string) => { if (typeof o === 'string') assert.ok(!TODAY.test(said(o)), at + ': ' + said(o)); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (!HIDDEN.has(k)) walk(v, at + '.' + k); };
  for (const f of readdirSync('content')) if (f.endsWith('.json')) walk(JSON.parse(readFileSync('content/' + f, 'utf8')), f);
});
test('no line of the code does, once it has been said', () => {
  for (const d of ['src/ui', 'src/sim', 'src/study']) for (const f of readdirSync(d)) { if (!f.endsWith('.ts')) continue; const t = readFileSync(d + '/' + f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '');
    for (const m of t.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)) if (/ /.test(m[1]!) && f !== 'layout.ts') assert.ok(!TODAY.test(said(m[1]!)), d + '/' + f + ': ' + said(m[1]!)); }
});
