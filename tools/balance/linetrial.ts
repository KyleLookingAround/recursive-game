// What a change to the "next:" line's rule would do, before anybody changes it (docs/PLAYTESTS.md, "The advice and a player who pauses"): nextline.ts's player follows the line alone,
// reading each step for a while and pressing it if it is still the one named (`reads`, as the page's walk does), under today's rule and under each trial. Minutes to the first room that improves itself, taps, and then, played on to the Machine by the sims' casual
// player from the lab the line left, the Code repair cards and cheats that player meets (tools/balance/met.ts holds the real bars; these counts are for comparing the rows with each other only).
// The taps are counted on a second play that goes on to minute 60 whatever happens.
//   node tools/balance/linetrial.ts [--seeds 20] [--pauses 0.33,2.5] [--trials today,learn,all,free] [--fives 10]   (--fives: AI agents and robots are sold in fives from this many on; 10 is the game's)
import { mix32 } from '../../src/sim/logic.ts';
import * as L from '../../src/sim/logic.ts';
import { benchRound, shop } from '../../src/sim/sim.ts';
import type { Show } from '../../src/sim/sim.ts';
import { ROOM_DEFS } from '../../src/data/rooms.ts';
import { follow } from './nextline.ts';
import type { Trial } from './nextline.ts';
(globalThis as any).document = { documentElement: { style: { setProperty() {} } } }; (globalThis as any).window = globalThis;
const { setS } = await import('../../src/ui/state.ts'), { genTask, tierOf } = await import('../../src/ui/tasks/index.ts');

const CODE = ROOM_DEFS.findIndex(r => r.id === 'code'), FOUR = ROOM_DEFS[CODE]!.cheats!.tiers[2]!;
const args = process.argv.slice(2), opt = (n: string, d: string) => { const i = args.indexOf(n); return i < 0 ? d : args[i + 1]!; }, seeds = +opt('--seeds', '20');
const mid = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1]!, span = (a: number[]) => `${mid(a).toFixed(0)} (${Math.min(...a).toFixed(0)} to ${Math.max(...a).toFixed(0)})`;
L.FIVES.from = +opt('--fives', String(L.FIVES.from));
for (const pause of opt('--pauses', '0.33,2.5').split(',').map(Number)) for (const trial of opt('--trials', 'today,learn,all,free').split(',').map(q => q === 'today' ? '' : q) as Trial[]) {
  const loop: number[] = [], six: number[] = [], thirty: number[] = [], code: number[] = [], cards: number[] = [], four: number[] = [], machine: number[] = []; let never = 0;
  for (let seed = 1; seed <= seeds; seed++) { let end!: L.State, n6 = 0, n30 = 0, bought = 0;
    const r = follow(seed, 180, undefined, true, pause, trial, s => { end = s; }, undefined, true), h = follow(seed, 60, s => { if (s.t < 360) n6 = bought; if (s.t < 1800) n30 = bought; }, false, pause, trial, undefined, () => { bought++; }, true);
    if (r.loop >= 179.9) never++; loop.push(r.loop); six.push(n30 - n6); thirty.push(h.mid); code.push(end.st[CODE]!.built ? 1 : 0);
    // on to the Machine, as the sims' casual player: a visit every ten minutes, a minute at the bench
    const met = new Set<string>(); let c = 0, k = 0, bench = 0; const show: Show = (s, q) => { setS({ ...s, rng: mix32(seed * 1000 + ++k) }); const x = genTask(q.k, { hack: true, sub: tierOf(q.k), tamper: !!q.tamper, loud: !!q.loud }, q.tamper ? undefined : q.kind); if (q.k === CODE && x.kind) met.add(x.kind); return x.kind; };
    for (let t = 0; t < 8 * 3600 && !end.machine; t++) { if (t % 600 === 0) { shop(end); bench = 60; } if (bench > 0) { if (t % 4 === 0) for (const it of benchRound(end, 0.7, show)) if (it.k === CODE) c++; bench--; } L.advance(end, 1000); end.events.length = 0; }
    cards.push(c); four.push(FOUR.filter(q => met.has(q)).length); machine.push(end.t / 60); }
  console.log(`pause ${pause} s, ${trial ? 'trial "' + trial + '"' : "today's rule"}: improves itself at ${span(loop)} min, ${loop.filter(q => q <= 60).length} of ${seeds} within the hour${never ? `, never within 180 on ${never}` : ''}; taps 6 to 30 min ${span(six)}, 30 to 60 min ${span(thirty)}; Code repair built by then on ${code.reduce((a, b) => a + b, 0)} of ${seeds}; by the Machine (${span(machine)} min) ${span(cards)} Code repair cards, three or more of its four cheats on ${four.filter(q => q >= 3).length} of ${seeds}`);
}
