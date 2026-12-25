// The Code repair cards and cheats the sims' casual player meets, from the labs the page's walks left (nextstep.py writes tests/out/nextstep/*.end at the first loop) on to the Machine: whether a change to
// how the advice is followed costs a player those cheats. For comparing builds with each other; the real bars are met.ts's.
//   node tools/balance/playedon.ts nfB- nfSignB-      (the names the walks were given)
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as L from '../../src/sim/logic.ts';
import { mix32 } from '../../src/sim/logic.ts';
import { benchRound, shop } from '../../src/sim/sim.ts';
import type { Show } from '../../src/sim/sim.ts';
import { ROOM_DEFS } from '../../src/data/rooms.ts';
(globalThis as any).document = { documentElement: { style: { setProperty() {} } } }; (globalThis as any).window = globalThis;
const { setS } = await import('../../src/ui/state.ts'), { genTask, tierOf } = await import('../../src/ui/tasks/index.ts');
const DIR = fileURLToPath(new URL('../../tests/out/nextstep/', import.meta.url)), CODE = ROOM_DEFS.findIndex(r => r.id === 'code'), FOUR = ROOM_DEFS[CODE]!.cheats!.tiers[2]!;
for (const name of process.argv.slice(2)) for (const f of readdirSync(DIR).filter(q => q.startsWith(name) && q.endsWith('.end')).sort()) {
  const s = L.upgrade(Object.assign(L.newState(0), JSON.parse(readFileSync(DIR + f, 'utf8')))), seed = +f.split('-').pop()!.split('.')[0]!, had = s.st[CODE]!.built, from = s.t, met = new Set<string>(); let cards = 0, k = 0, bench = 0;
  const show: Show = (q0, q) => { setS({ ...q0, rng: mix32(seed * 1000 + ++k) }); const x = genTask(q.k, { hack: true, sub: tierOf(q.k), tamper: !!q.tamper, loud: !!q.loud }, q.tamper ? undefined : q.kind); if (q.k === CODE && x.kind) met.add(x.kind); return x.kind; };
  for (let t = 0; t < 8 * 3600 && !s.machine; t++) { if (t % 600 === 0) { shop(s); bench = 60; } if (bench > 0) { if (t % 4 === 0) for (const it of benchRound(s, 0.7, show)) if (it.k === CODE) cards++; bench--; } L.advance(s, 1000); s.events.length = 0; }
  console.log(`${f.slice(0, -4)}: first loop at ${(from / 60).toFixed(1)} min, Code repair ${had ? 'built' : 'not built'} by then; the Machine at ${(s.t / 60).toFixed(0)} min, ${cards} Code repair cards, ${FOUR.filter(q => met.has(q)).length} of its ${FOUR.length} cheats`);
}
