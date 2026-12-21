// Block towers (round 6, finding 2): the card's rule is "every block must rest fully on the one below", so an honest
// tower must obey it exactly, and the overhang cheat must break it. Run: node --test tests/tower.test.ts
// Covers: src/ui/tasks/tower.ts (gen)
import test from 'node:test';
import assert from 'node:assert';
import { newState } from '../src/sim/logic.ts';
// the page modules touch document and window on import (CSS colour tokens, test hooks): give them stand-ins
(globalThis as any).document = { documentElement: { style: { setProperty() {} } } }; (globalThis as any).window = globalThis;
const { setS } = await import('../src/ui/state.ts');
const { tower } = await import('../src/ui/tasks/tower.ts');

type Block = { x: number; w: number; y: number; fallen?: boolean };
const rests = (bl: Block[]) => bl.filter(b => !b.fallen).every((b, i, a) => i === 0 || (b.x >= a[i - 1].x - 1e-9 && b.x + b.w <= a[i - 1].x + a[i - 1].w + 1e-9 && b.y === a[i - 1].y + 1));
const opts = (o: object) => ({ q: 0.9, sub: 1, n: 3, k: 3, nb: 6, lv: 1, sk: 0.5, ...o });

test('every honest tower rests fully, block on block', () => {
  setS(newState(0, 7));
  for (let i = 0; i < 2000; i++) for (const live of [false, true]) { const x = tower.gen(opts({ live, nb: 3 + (i % 6) }));
    assert.ok(rests(x.bl), 'an honest tower has a block hanging over an edge: ' + JSON.stringify(x.bl)); }
});
test('the overhang and gap cheats break the rule', () => {
  setS(newState(0, 8));
  for (let i = 0; i < 500; i++) for (const sub of [0, 1, 2]) { const x = tower.gen(opts({ hack: true, sub }));
    if (x.kind === 'overhang' || x.kind === 'gap') assert.ok(!rests(x.bl), x.kind + ' cheat looks honest'); }
});
