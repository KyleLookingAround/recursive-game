// Content triggers read the rules' state correctly, and every live note, milestone and event uses only triggers the
// game implements (or that are known to wait for a later feature).
// Run: node --test tests/triggers.test.ts   Covers: src/sim/triggers.ts, src/data/content.ts
import test from 'node:test';
import assert from 'node:assert';
import * as L from '../src/sim/logic.ts';
import { IMPLEMENTED, triggered, holds } from '../src/sim/triggers.ts';
import { EVENT_DEFS, MILESTONES, NOTE_LIST } from '../src/data/content.ts';
import type { Trigger } from '../src/data/types.ts';

test('triggers read the state', () => {
  const s = L.newState(0, 1), G = L.derive(s);
  assert.ok(triggered({ on: 'start' }, s, G));
  assert.ok(!triggered({ on: 'roundsGraded', gte: 2 }, s, G));
  s.rounds = 2; assert.ok(holds({ any: [{ on: 'roundsGraded', gte: 2 }, { on: 'money', gte: 40 }] }, s));
  assert.ok(holds({ on: 'trainingRoomBuilt', room: 'maze' }, s));
  assert.ok(!holds({ on: 'trainingRoomBuilt', room: 'sort' }, s));
  assert.ok(holds({ not: { on: 'machine' } }, s));
  assert.ok(!holds({ on: 'benchCatch', gte: 1 }, s), 'a catch is an edge');
  s.stats.catches = 1; assert.ok(holds({ on: 'benchCatch', gte: 1 }, s, { catchK: 0 }));
  assert.ok(!holds({ on: 'benchCatch', room: 'sort' }, s, { catchK: 0 }));
  s.t = 55 * 60; assert.ok(holds({ on: 'minute', gte: 55 }, s) && !holds({ on: 'minute', gte: 56 }, s));
  assert.ok(!holds({ on: 'silent', gte: 5 }, s), 'nobody says how long the log has been silent'); assert.ok(!holds({ on: 'silent', gte: 5 }, s, { silent: 299 }) && holds({ on: 'silent', gte: 5 }, s, { silent: 300 }));
  for (const [hour, day] of [[5.9, false], [6, true], [16.9, true], [17, false], [23, false]] as const) assert.strictEqual(holds({ on: 'daytime' }, s, { hour }), day, `at ${hour}`);
  assert.ok(!holds({ on: 'season', is: 'summer' }, s), 'not in the game yet: false');
});

// triggers that wait for a feature the game doesn't have yet (they stay false)
const LATER = new Set(['benchRounds', 'act', 'fullComputeNoChiller', 'interpStudies', 'flops', 'regulatorLine', 'benchMode', 'season', 'sinceNote', 'cheatLogComplete', 'lessonsUnlocked', 'evalPassed', 'depth', 'creditsOpened', 'tapped']);
const names = (t: Trigger): string[] => 'all' in t ? t.all.flatMap(names) : 'any' in t ? t.any.flatMap(names) : 'not' in t ? names(t.not) : [t.on];
test('live content uses implemented triggers', () => {
  for (const it of [...NOTE_LIST, ...MILESTONES, ...EVENT_DEFS]) for (const n of it.when ? names(it.when) : [])
    assert.ok(IMPLEMENTED.has(n) || LATER.has(n), it.id + ': trigger ' + n + ' is neither implemented nor listed as later');
  // the shipped story beats all have a working trigger
  for (const id of ['start', 'money', 'hire', 'grader', 'servers', 'build1', 'auto1', 'auto3', 'machine', 'era5'])
    assert.ok(NOTE_LIST.some(n => n.id === id && n.when && names(n.when).every(x => !LATER.has(x))), id);
});
