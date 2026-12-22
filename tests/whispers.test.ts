// The notes log's quiet lines (docs/ideas/WHISPER.md, founder review 2026-12-22-0410, brief W1): only this release's,
// word for word, once per save, never two within 45 game minutes, never once its moment has passed, and never a change to
// how a run plays.
// Run: node --test tests/whispers.test.ts
// Covers: src/sim/whispers.ts, src/data/content.ts (RELEASE, WHISPERS), content/whispers.json, tools/balance/quiet.ts
import test from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as L from '../src/sim/logic.ts';
import { RELEASE, WHISPERS, liveAt, whispersFile } from '../src/data/content.ts';
import { QUIET, dueQuiet, inLog } from '../src/sim/whispers.ts';
import { IMPLEMENTED, triggered } from '../src/sim/triggers.ts';
import { run } from '../src/sim/sim.ts';
import { quietRun } from '../tools/balance/quiet.ts';

const GAP = 45; // game minutes: at most one line in any stretch this long
type Seen = { k: string; t: number }[];
/** A lab far enough on for every line of any release that the rules can trigger. */
const late = () => { const s = L.newState(0, 1); s.t = 5000 * 60; s.graded = 1e6; s.era = 5; s.machine = 1; s.rooms.hall = 1; s.leak.fill(1);
  s.st.forEach(x => { x.built = true; x.auto = 3; }); return s; };
/** The same lab with every line of this release due: no room improves itself yet, and no Machine. */
const ripe = () => { const s = late(); s.era = 0; s.machine = 0; s.st.forEach(x => { x.auto = 2; }); return s; };
/** Every line filed if lab `s` stood like that for good, a minute at a time. */
const fileAll = (s: L.State, lines?: typeof QUIET) => { const seen: Seen = []; for (let i = 0; i < 40 * 60; i++) { const w = dueQuiet(seen, s, undefined, lines); if (w) seen.push({ k: w.id, t: s.t }); s.t += 60; } return seen; };

test('lines from later releases stay off', () => {
  assert.strictEqual(RELEASE, 'R1');
  const later = whispersFile.whispers.filter(w => !liveAt(w, 'R1')).map(w => w.id);
  assert.ok(later.length > 10);
  assert.deepStrictEqual(WHISPERS.filter(w => later.includes(w.id)), []);
  assert.deepStrictEqual(QUIET.map(w => w.id), ['w.hand100', 'w.agents', 'w.leak'], 'the first release\'s log lines, no picture, Stats, bench or credits ones');
  assert.deepStrictEqual(fileAll(ripe()).map(n => n.k), QUIET.map(w => w.id), 'a lab with all of them due files these and no more');
  const r3 = inLog(whispersFile.whispers.filter(w => liveAt(w, 'R3')));
  assert.ok(fileAll(late(), r3).some(n => later.includes(n.k)), 'a lab at the very end would file later lines if they shipped (the check above means something)');
});
test('each line can be filed as it stands: its trigger exists, it needs nothing filled in, and its gap keeps the rate', () => {
  for (const w of QUIET) {
    assert.ok('on' in w.when && IMPLEMENTED.has(w.when.on), w.id + ': its trigger is not in the game');
    assert.ok(!w.fill && !/[{}<>&]/.test(w.text!), w.id + ' needs filling in');
    assert.ok(w.text!.length <= 140, w.id + ' is longer than a note');
    assert.ok((w.minGap ?? whispersFile.rules.minGapDefault) >= GAP, w.id);
  }
});
test('the gap holds when several are due at once, over a new universe, and each comes once', () => {
  const seen = fileAll(ripe()); assert.strictEqual(seen.length, QUIET.length);
  for (let i = 1; i < seen.length; i++) assert.ok(seen[i]!.t - seen[i - 1]!.t >= GAP * 60);
  const s = ripe(), last: Seen = [{ k: 'w.hand100', t: 300 * 60 }, { k: 'money', t: 301 * 60 }];
  s.t = 30 * 60; assert.strictEqual(dueQuiet(last, s), null, 'a new universe is 30 minutes old: the last line may be as recent');
  s.t = 60 * 60; assert.strictEqual(dueQuiet(last, s)?.id, 'w.agents');
  assert.strictEqual(dueQuiet(QUIET.map(w => ({ k: w.id, t: 0 })), s), null, 'all seen: nothing left, whatever the universe');
});
test('a line whose moment has passed stays silent: the hand-grading one once a room improves itself, the others once the Machine stands', () => {
  for (const w of QUIET) assert.ok(w.until && 'on' in w.until && IMPLEMENTED.has(w.until.on), w.id + ': the log needs to know when its moment has passed');
  const due = (s: L.State) => fileAll(s).map(n => n.k), loops = ripe(); loops.st[0]!.auto = 3;
  assert.deepStrictEqual(due(loops), ['w.agents', 'w.leak']);
  const built = ripe(); built.machine = 1;
  assert.deepStrictEqual(due(built), ['w.hand100'], 'the Machine alone; in play a room improves itself long before it');
  assert.deepStrictEqual(due(late()), []);
});
test('a late save with an empty log is given none of them: 280 minutes, and past the ending', () => {
  const s = run('casual', 12, { seed: 1, stop: s => s.t >= 280 * 60 });
  assert.ok(s.t >= 280 * 60 && s.machine && !s.ended && s.graded >= 100, 'the save this is about: the Machine running, a hundred runs graded');
  assert.ok(QUIET.some(w => triggered(w.when, s, L.derive(s))), 'their triggers still hold: only the moment has passed');
  assert.deepStrictEqual(fileAll(s), []);
  const o = JSON.parse(readFileSync(fileURLToPath(new URL('./saves/v16-265m-ended.json', import.meta.url)), 'utf8')) as { s: L.State };
  assert.deepStrictEqual(fileAll(L.upgrade(Object.assign(L.newState(o.s.gen), o.s))), []);
});
test('asking changes nothing in the lab, its random draws included', () => {
  const s = ripe(), before = JSON.stringify(s); dueQuiet([], s); assert.strictEqual(JSON.stringify(s), before);
});
for (const p of ['casual', 'active']) for (const seed of [1, 2, 3]) test(`${p}, seed ${seed}: every line comes, once, never two in ${GAP} minutes`, () => {
  const got = quietRun(p, seed);
  assert.deepStrictEqual(got.map(g => g[1]).sort(), QUIET.map(w => w.id).sort());
  for (let i = 1; i < got.length; i++) assert.ok(got[i]![0] - got[i - 1]![0] >= GAP * 60, `${got[i]![1]} ${((got[i]![0] - got[i - 1]![0]) / 60).toFixed(0)} min after ${got[i - 1]![1]}`);
});
