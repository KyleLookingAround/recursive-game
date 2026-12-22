// Room loops: depth grows once a room improves itself, and the Mazes and Sorting loops change their numbers.
// Run: node --test tests/loops.test.ts   Covers: src/sim/logic.ts (LOOP, loopDepth, derive), content/rooms.json (each room's loop), src/sim/triggers.ts (roomLoop)
import test from 'node:test';
import assert from 'node:assert';
import * as L from '../src/sim/logic.ts';
import { D } from '../src/sim/num.ts';
import { triggered } from '../src/sim/triggers.ts';

const lab = (auto: number) => { const s = L.newState(0, 1); for (const k of [0, 1, 2]) { const x = s.st[k]; x.built = true; x.auto = auto; x.T = D(1e8); x.agents = 4; } return s; };

test('depth is 0 until a room improves itself, then grows with its level', () => {
  assert.strictEqual(L.loopDepth(lab(2).st[0]), 0);
  const s = lab(3); assert.strictEqual(L.loopDepth(s.st[0]), 5);
  s.st[0].T = D(1e40); assert.strictEqual(L.loopDepth(s.st[0]), L.LOOP.max);
});

test('the Mazes and Sorting loops change their numbers', () => {
  const off = lab(2), on = lab(3), Go = L.derive(off), G = L.derive(on);
  assert.ok(G.sd[0]!.pressure / Go.sd[0]!.pressure > G.sd[2]!.pressure / Go.sd[2]!.pressure, 'Mazes draws mazes it can game');
  const noSort = lab(3); noSort.st[1].auto = 2;
  assert.ok(L.derive(noSort).sd[2]!.g < G.sd[2]!.g, "Sorting's routine helps every room learn");
});

test('Arithmetic invents number systems: harder to fake, hungrier for data', () => {
  const off = lab(3), on = lab(3); off.st[2].auto = 2; on.st[2].T = off.st[2].T = D(1e12);
  const Go = L.derive(off), G = L.derive(on);
  assert.ok(G.sd[2]!.S > Go.sd[2]!.S, 'a sum in its own base is harder to fake');
  assert.ok(L.loopDepth(on.st[2]) > 0 && G.loops[2] === L.loopDepth(on.st[2]));
});

test('Circuits designs its own chips: more compute, more pressure in its room', () => {
  const off = lab(3), on = lab(3); for (const s of [off, on]) { s.st[4].built = true; s.st[4].T = D(1e12); s.rooms.servers = 1; s.racks = 6; s.engineers = 1; s.st[4].agents = 4; }
  off.st[4].auto = 2; on.st[4].auto = 3;
  const Go = L.derive(off), G = L.derive(on);
  assert.ok(G.compute > Go.compute, 'its chips add compute');
  assert.ok(G.sd[4]!.pressure / Go.sd[4]!.pressure > 1.4 * 1.1, 'it tunes them to its own benchmark');
});

test('Block towers builds a crane: faster agents, more power drawn', () => {
  const off = lab(3), on = lab(3); for (const s of [off, on]) { s.st[3].built = true; s.st[3].T = D(1e12); s.st[3].agents = 4; }
  off.st[3].auto = 2; on.st[3].auto = 3;
  const Go = L.derive(off), G = L.derive(on);
  assert.ok(G.sd[3]!.agentRate > Go.sd[3]!.agentRate, 'the crane speeds its agents');
  assert.strictEqual(G.eDemand - Go.eDemand, L.loopOf(3, 'mw') * L.loopDepth(on.st[3]), 'the crane draws power');
});

test('Protein folding folds its own sensors: stronger judging in the room, and a wet lab that drinks', () => {
  const off = lab(3), on = lab(3); for (const s of [off, on]) { s.st[5].built = true; s.st[5].T = D(1e12); s.racks = 6; }
  off.st[5].auto = 2; on.st[5].auto = 3;
  const Go = L.derive(off), G = L.derive(on);
  assert.ok(G.sd[5]!.S > Go.sd[5]!.S && G.sd[0]!.S === Go.sd[0]!.S, 'better sensors judge its own runs');
  assert.ok(G.wDemand > Go.wDemand, 'the wet lab draws water');
});

test('Drawing draws its own images: less data, more pressure', () => {
  const off = lab(3), on = lab(3); for (const s of [off, on]) { s.st[6].built = true; s.st[6].T = D(1e12); s.st[6].agents = 4; s.st[6].res = 2; }
  off.st[6].auto = 2; on.st[6].auto = 3;
  const Go = L.derive(off), G = L.derive(on);
  assert.ok(G.sd[6]!.pressure / Go.sd[6]!.pressure > 1.4 * 1.1, 'its pictures drift toward its own style');
  const loop = L.ROOM_DEFS[6].loop, keep = loop.data; delete loop.data; const without = L.derive(on).dNeed; loop.data = keep;
  assert.ok(G.dNeed < without, 'it needs less data');
});

test('GPU kernels rewrites its kernels: agents use less compute, more pressure in its room', () => {
  const off = lab(3), on = lab(3); for (const s of [off, on]) { s.st[7].built = true; s.st[7].T = D(1e12); s.st[7].agents = 4; }
  off.st[7].auto = 2; on.st[7].auto = 3;
  const Go = L.derive(off), G = L.derive(on);
  assert.ok(G.demand < Go.demand, 'faster kernels: less compute per agent');
  assert.ok(G.sd[7]!.pressure / Go.sd[7]!.pressure > 1.4 * 1.1, 'a rare kernel gives wrong results');
});

test('the echo fires when the loop starts', () => {
  const s = lab(2), t = { on: 'roomLoop', room: 'maze' } as const;
  assert.ok(!triggered(t, s, L.derive(s), {})); s.st[0].auto = 3; assert.ok(triggered(t, s, L.derive(s), {}));
});
