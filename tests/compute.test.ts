// The compute counter (founder review 2026-12-21-1720, brief H0b): s.flops adds up the lab's compute, and the rules read
// the `flops` and `regulatorLine` triggers from it. Under the shipped release (R1) nothing new fires; with R2 forced, the
// drafted notes, events, milestones and whispers on the counter fire in the order of its marks. One full casual run
// (seed 1, to the ending) is played, and every trigger is read every 10 game seconds.
// Run: node --test tests/compute.test.ts   Covers: src/sim/logic.ts (FLOP, s.flops in tick), src/sim/triggers.ts (flops,
// regulatorLine, COMPUTE_MARKS), src/sim/sim.ts (run's marks), src/data/content.ts (liveAt, WHISPERS)
import test from 'node:test';
import assert from 'node:assert';
import * as L from '../src/sim/logic.ts';
import { run } from '../src/sim/sim.ts';
import { COMPUTE_MARKS, triggered } from '../src/sim/triggers.ts';
import { RELEASE, liveAt, eventsFile, milestonesFile, notesFile, whispersFile } from '../src/data/content.ts';
import type { Item, Release, Trigger, TriggerLeaf } from '../src/data/types.ts';

type Fires = Item & { when?: Trigger };
const ALL: [string, Fires[]][] = [['note', notesFile.notes], ['event', eventsFile.events],
  ['milestone', [...milestonesFile.milestones, ...milestonesFile.achievements]], ['whisper', whispersFile.whispers]];
const leaves = (t: Trigger | undefined, out: TriggerLeaf[] = []): TriggerLeaf[] => {
  if (!t) return out;
  if ('all' in t) t.all.forEach(x => leaves(x, out)); else if ('any' in t) t.any.forEach(x => leaves(x, out));
  else if ('not' in t) leaves(t.not, out); else out.push(t);
  return out;
};
/** The mark an item's trigger waits for ('alexnet'... or 'line'), or null if it doesn't read the counter. */
const markOf = (x: Fires) => { const l = leaves(x.when).find(l => l.on === 'flops' || l.on === 'regulatorLine');
  return !l ? null : l.on === 'flops' ? l.passes : 'line'; };
const items = (r: Release) => ALL.flatMap(([kind, list]) => list.filter(x => x.when && liveAt(x, r)).map(x => ({ kind, x })));

// one casual run; at each sample, every item whose trigger holds for the first time is noted, for R1 and R2, and for R1
// again with the counter at zero (what the game read before the counter existed)
const R1 = items(RELEASE), R2 = items('R2'), fired = { r1: new Map<string, number>(), r1Zero: new Map<string, number>(), r2: new Map<string, number>() };
const marks: [number, string][] = [];
const note = (m: Map<string, number>, list: typeof R1, s: L.State, G: L.Derived) => {
  for (const { kind, x } of list) { const id = kind + ' ' + x.id; if (!m.has(id) && triggered(x.when!, s, G)) m.set(id, s.t); } };
const end = run('casual', 12, { seed: 1, marks, watch: s => {
  if (Math.round(s.t) % 10) return;
  const G = L.derive(s); note(fired.r1, R1, s, G); note(fired.r2, R2, s, G);
  note(fired.r1Zero, R1, { ...s, flops: 0 }, G);
} });

test('the shipped release has no item on the counter, and a full casual run under it fires nothing new', () => {
  assert.strictEqual(RELEASE, 'R1');
  assert.deepStrictEqual(R1.filter(({ x }) => markOf(x)).map(({ x }) => x.id), [], 'every item on the counter is drafted for R2');
  assert.ok(end.ended, 'the run reaches the ending');
  assert.ok(fired.r1.size > 20, 'the run fires the shipped content');
  assert.deepStrictEqual([...fired.r1], [...fired.r1Zero], 'the same items fire at the same moments, counter or not');
});

test('the counter passes every mark, in order, and the sim says when', () => {
  assert.deepStrictEqual(COMPUTE_MARKS().map(m => m[0]), ['alexnet', 'gpt3', 'line', 'frontier', 'beyond']);
  assert.deepStrictEqual(marks.map(m => m[1]), ['alexnet', 'gpt3', 'line', 'frontier', 'beyond'], 'a casual run passes all five');
  for (let i = 1; i < marks.length; i++) assert.ok(marks[i][0] >= marks[i - 1][0]);
  assert.ok(end.flops > L.FLOP.marks.beyond);
});

test('with R2 forced, the notes, events, milestones and whispers on the counter fire in the order of its marks', () => {
  const on = R2.filter(({ x }) => markOf(x)), order = COMPUTE_MARKS().map(m => m[0]);
  const kinds = new Set(on.map(o => o.kind));
  for (const k of ['note', 'event', 'milestone']) assert.ok(kinds.has(k), 'R2 drafts a ' + k + ' on the counter');
  assert.ok(R2.some(o => o.kind === 'whisper') && R2.length > R1.length, 'R2 whispers are read through liveAt too');
  const at = new Map(marks.map(([t, m]) => [m, t]));
  for (const { kind, x } of on) {
    const t = fired.r2.get(kind + ' ' + x.id), m = markOf(x)!;
    assert.ok(t != null, kind + ' ' + x.id + ' fires'); if (t == null) continue;
    assert.ok(t >= at.get(m)! && t < at.get(m)! + 10.5, kind + ' ' + x.id + ' fires at its mark (' + m + '), not before');
  }
  const seq = on.map(({ kind, x }) => [fired.r2.get(kind + ' ' + x.id)!, order.indexOf(markOf(x)!)]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  for (let i = 1; i < seq.length; i++) assert.ok(seq[i][1] >= seq[i - 1][1], 'in the order of the marks');
});
