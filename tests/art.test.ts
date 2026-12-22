// The look's rules a machine can check (docs/ART.md): text and floor contrast from the colour tokens, and a smallest
// text size in the page's CSS.
// Run: node --test tests/art.test.ts   Covers: src/ui/colours.ts, src/ui/theme.ts, src/styles.css
import test from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (p: string) => readFileSync(fileURLToPath(new URL('../' + p, import.meta.url)), 'utf8');
const COL: Record<string, string> = Object.fromEntries([...read('src/ui/colours.ts').matchAll(/(\w+):'(#[0-9a-f]{3,6})'/gi)].map(m => [m[1], m[2]]));
const lum = (t: string) => { const h = COL[t]; assert.ok(h, 'no token ' + t); const x = h.length === 4 ? [...h.slice(1)].map(c => c + c).join('') : h.slice(1);
  const [r, g, b] = [0, 2, 4].map(i => parseInt(x.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

test('text reads on every panel it is set on', () => {
  for (const t of ['tx', 'soft', 'mu', 'or', 'or2', 'bad', 'good', 'real']) for (const on of ['bg', 'card', 'void', 'screen'])
    assert.ok(contrast(t, on) >= 4.5, `${t} on ${on}: ${contrast(t, on).toFixed(2)}`);
  for (const on of ['bg', 'card', 'foundation']) assert.ok(contrast('dim', on) >= 4.3, `dim on ${on}: ${contrast('dim', on).toFixed(2)}`); // the quietest text: a price line, a hint
  assert.ok(contrast('onOr', 'or') >= 4.5);
});

test('every floor stands out from the corridor, and people stand out from every floor', () => {
  const floors = new Set([...read('src/ui/theme.ts').matchAll(/ a: '(\w+)'/g)].map(m => m[1]));
  assert.ok(floors.size >= 8, 'the floors are read from theme.ts');
  for (const f of floors) {
    assert.ok(lum(f) > lum('corridor') * 1.1, f + ' is as dark as the corridor');
    assert.ok(lum(f) < .035, f + ' is too bright for a dark lab');
    for (const shirt of ['or2', 'slate', 'steel', 'data', 'gold']) assert.ok(contrast(shirt, f) >= 3, `${shirt} on ${f}: ${contrast(shirt, f).toFixed(2)}`);
  }
});

test('no text on the page is smaller than 9.5 px', () => {
  const sizes = [...read('src/styles.css').matchAll(/font(?:-size)?:[^;}]*?([\d.]+)px/g)].map(m => +m[1]);
  assert.ok(sizes.length > 20); assert.ok(Math.min(...sizes) >= 9.5, 'smallest is ' + Math.min(...sizes));
});
