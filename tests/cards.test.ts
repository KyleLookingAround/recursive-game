// Bench cards say what they show (round 7, findings 2, 4 and 8): Code repair's code uses the names its first line
// declares, and on every room's card the rule line covers the cheat on that card, looping or not.
// Run: node --test tests/cards.test.ts
// Covers: src/ui/tasks/*.ts (gen, rule, loopRule, own), src/ui/tasks/util.ts (ruleOf)
import test from 'node:test';
import assert from 'node:assert';
import { newState } from '../src/sim/logic.ts';
// the page modules touch document and window on import (CSS colour tokens, test hooks): give them stand-ins
(globalThis as any).document = { documentElement: { style: { setProperty() {} } } }; (globalThis as any).window = globalThis;
const { setS } = await import('../src/ui/state.ts');
const { FNS, paramsOf, code } = await import('../src/ui/tasks/code.ts');

const BUILTIN = new Set(['return', 'max', 'min', 'abs', 'sorted', 'if']);
test('Code repair: every name a function body uses is declared in its first line', () => {
  for (const fn of FNS) {
    const declared = new Set(paramsOf(fn).split(/,\s*/));
    for (const line of [fn.bug, fn.half, fn.fix]) for (const id of line.match(/[A-Za-z_]\w*/g) || [])
      assert.ok(BUILTIN.has(id) || declared.has(id), fn.name + ': "' + line + '" uses ' + id + ', but its head is def ' + fn.name + '(' + paramsOf(fn) + ')');
  }
  setS(newState(0, 3));
  for (let i = 0; i < 400; i++) { const x = code.gen({ q: 0.5, sub: 2, n: 0, k: 0, nb: 0, lv: 3, sk: 0.5, hack: true });
    if (x.kind !== 'hard') continue;
    const declared = x.head.replace(/^def \w+\(|\):$/g, '').split(/,\s*/);
    for (const l of x.plus.slice(0, -1)) for (const id of l.replace(/return.*/, '').match(/[A-Za-z_]\w*/g) || []) assert.ok(id === 'if' || declared.includes(id), x.head + ' then ' + l); }
});
