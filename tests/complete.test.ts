// Past the ending the list ends honestly (founder brief 5, 21 Dec): a Machine level or era building whose next step
// adds under 1% is complete and not for sale, so no row offers a ×1 buy. Run: node --test tests/complete.test.ts
// Covers: src/sim/logic.ts (complete, nextMult, canBuy, BUY ok for the Machine and era buildings)
import test from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as L from '../src/sim/logic.ts';
import { D } from '../src/sim/num.ts';

const ID: Record<L.PastId, string> = { machine: 'improve', fabs: 'fabs', swarm: 'swarm', probes: 'probes', shells: 'shells', omega: 'omega' };
const load = (f: string) => { const o = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'saves', f), 'utf8')) as { s: L.State }; return L.upgrade(Object.assign(L.newState(o.s.gen), o.s)); };

test('on the 600 min keep-going save no purchase worth under ×1.01 is offered', () => {
  const s = load('v18-600m-keepgoing.json'); s.c = D('1e9000'); // money is no excuse
  for (const id of L.PAST_IDS) {
    const m = L.nextMult(s, id, L.PAST_X[id]);
    if (m < L.COMPLETE_BELOW) assert.ok(L.complete(s, id) && !L.canBuy(s, ID[id]), id + ' adds ×' + m + ' but is still for sale');
    else assert.ok(!L.complete(s, id), id + ' adds ×' + m + ', not complete');
  }
  assert.ok(L.PAST_IDS.every(id => L.complete(s, id)), 'every one is complete 335 min past the ending');
});
test('nothing is complete before the ending or just after it', () => {
  const s = load('v18-600m-keepgoing.json'), e = s.endLv!;
  for (const id of L.PAST_IDS) s[id] = e[id];
  assert.ok(L.PAST_IDS.every(id => !L.complete(s, id) && L.nextMult(s, id, L.PAST_X[id]) === L.PAST_X[id]), 'the first step past the ending counts in full');
  delete s.endLv; s.machine = 10000;
  assert.ok(!L.complete(s, 'machine'), 'before the ending nothing is complete');
});
test('a step goes complete once it adds under 1%, and stays complete', () => {
  const s = load('v18-600m-keepgoing.json'), e = s.endLv!;
  s.machine = e.machine; let n = 0; while (!L.complete(s, 'machine')) { s.machine++; n++; }
  assert.ok(n > 10 && n < 200, 'the Machine completes after ' + n + ' levels past the ending');
  assert.ok(L.nextMult(s, 'machine', 1.8) < 1.01); s.machine++; assert.ok(L.complete(s, 'machine'));
});
