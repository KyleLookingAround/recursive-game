// The look's rules a machine can check (docs/ART.md): text and floor contrast from the colour tokens, a smallest text
// size in the page's CSS, and the campus's plan: what fits the home view, and the lawn nothing is built on.
// Run: node --test tests/art.test.ts   Covers: src/ui/colours.ts, src/ui/theme.ts, src/styles.css, content/rooms.json
import test from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { FACILITIES, RESERVED, ROOM_DEFS } from '../src/data/rooms.ts';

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
    for (const shirt of ['or2', 'slate', 'steel', 'data']) assert.ok(contrast(shirt, f) >= 3, `${shirt} on ${f}: ${contrast(shirt, f).toFixed(2)}`);
  }
});

test('no text on the page is smaller than 9.5 px, and the type scale starts at 11', () => {
  const css = read('src/styles.css');
  // sizes written out (the bench's own, until it joins the scale) and the scale's tokens, which every other rule uses
  const sizes = [...css.matchAll(/font(?:-size)?:[^;}]*?([\d.]+)px/g)].map(m => +m[1]);
  const scale = [...css.matchAll(/--f\d:([\d.]+)px/g)].map(m => +m[1]);
  assert.ok(sizes.length > 5 && scale.length >= 4); assert.ok(Math.min(...sizes) >= 9.5, 'smallest is ' + Math.min(...sizes));
  assert.ok(Math.min(...scale) >= 11, 'the scale goes down to ' + Math.min(...scale));
  // a size outside the bench is one of the scale's
  const own = css.split('\n').filter(l => !/^\.(bench|bhd|bt|bs|bbody|bq|bnews|bc|rules|bbtns|bb|bres)\b/.test(l) && !/^(html|:root)/.test(l)).join('\n');
  const loose = [...own.matchAll(/font(?:-size)?:[^;}]*?([\d.]+)px/g)].map(m => m[0]);
  assert.deepStrictEqual(loose, [], 'sizes written outside the type scale');
});

const PLOTS = [...ROOM_DEFS.map(r => ({ id: r.id, p: r.plot, training: true })), ...FACILITIES.map(f => ({ id: f.id, p: f.plot, training: false }))];
const HOME = Object.fromEntries([...(read('src/ui/layout.ts').match(/HOME=\{([^}]*)\}/) as RegExpMatchArray)[1].matchAll(/(\w+):(-?[\d.]+)/g)].map(m => [m[1], +m[2]])) as { x0: number; x1: number; y0: number; y1: number };
test('nothing is ever built on the lawn beside the Machine hall', () => {
  const lawn = { x: 10.4, y: 11.9, w: 10.6, h: 8.6 }; // the green: in the home view, with the table, the pond and the cart on it
  assert.ok(lawn.x >= HOME.x0 && lawn.x + lawn.w <= HOME.x1 && lawn.y >= HOME.y0 && lawn.y + lawn.h <= HOME.y1, 'the lawn is in the home view');
  for (const { id, p } of [...PLOTS, ...Object.entries(RESERVED).map(([id, p]) => ({ id, p }))]) assert.ok(p.x + p.w <= lawn.x || p.x >= lawn.x + lawn.w || p.y + p.h <= lawn.y || p.y >= lawn.y + lawn.h, id + ' stands on the lawn');
});
test('a room is wholly in the home view, walls and all, or wholly out of it', () => {
  let home = 0; for (const { id, p } of PLOTS) { const m = .55, over = p.x < HOME.x1 && p.x + p.w > HOME.x0 && p.y < HOME.y1 && p.y + p.h > HOME.y0; if (!over) continue; home++;
    assert.ok(p.x - m >= HOME.x0 - .2 && p.x + p.w + m <= HOME.x1 + .01 && p.y + p.h <= HOME.y1, id + ' is cut by the edge of the home view'); }
  assert.ok(home >= 13, 'the home view holds ' + home + ' rooms');
});
test('the ground kept for rooms to come is clear', () => {
  const all = [...PLOTS.map(q => ({ id: q.id, p: q.p as { x: number; y: number; w: number; h: number } })), ...Object.entries(RESERVED).map(([id, p]) => ({ id, p }))];
  for (const [id, r] of Object.entries(RESERVED)) for (const q of all) if (q.id !== id) assert.ok(q.p.x + q.p.w <= r.x + 1e-9 || q.p.x >= r.x + r.w - 1e-9 || q.p.y + q.p.h <= r.y + 1e-9 || q.p.y >= r.y + r.h - 1e-9, q.id + ' stands on the ground kept for ' + id);
});
test('rooms differ in size by what they do', () => {
  const T = PLOTS.filter(q => q.training).map(q => q.p), area = T.map(p => p.w * p.h), w = T.map(p => p.w); assert.ok(Math.max(...area) / Math.min(...area) >= 1.6 && Math.max(...w) / Math.min(...w) >= 1.4, 'the widest and the smallest training room differ clearly');
  for (const { id, p } of PLOTS) assert.ok(p.w >= 4.8 && p.h >= 3.8, id + ' is under 44 px at the home view');
  const by = Object.fromEntries(PLOTS.map(q => [q.id, q.p])); assert.ok(PLOTS.every(q => q.id === 'hall' || q.p.w * q.p.h < by.hall.w * by.hall.h), 'the Machine hall is the grandest');
});
