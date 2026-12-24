// BEFORE YOU TOUCH the cards' choice or pace (cheatFirst(), CARDS.pace), or anything that moves the Machine's minute: two of these bars have nothing to spare (24 Dec 2026, with the workshop at half
// pay until the Machine). "Three or more" of Code repair's cheats is met on 79 of 80 where 78 are asked, and the fewest Code repair cards on any seed is 7 where 7 are asked; the fewest cheats, 2 where 2 are asked,
// too. The bars stay where they are: a change that breaks one is mended or dropped. Why the workshop pays half: docs/BALANCE.md.
// Which cheats a casual player has met by the Machine, over many seeds (the founder, 24 Dec 2026; docs/founder/DIRECTION.md, 2). Every cheat's card is made by the page's own generator at the tier the page
// would use, from a seed of its own, so the run stays the sim's and the count is what a player sees. The guard in `test.py --sims` runs this in legs and holds the sum to MET.
//   node tools/balance/met.ts [--from 1] [--to 40]     the table and the verdict
//   node tools/balance/met.ts --leg 0                  one leg's seeds as JSON (--legs: how many legs)
//   node tools/balance/met.ts --judge                  the verdict on the legs' lines, from standard input
import { readFileSync } from 'node:fs';
import { mix32 } from '../../src/sim/logic.ts';
import { run } from '../../src/sim/sim.ts';
import type { Show } from '../../src/sim/sim.ts';
import { ROOM_DEFS, roomAct } from '../../src/data/rooms.ts';
(globalThis as any).document = { documentElement: { style: { setProperty() {} } } }; (globalThis as any).window = globalThis;
const { setS } = await import('../../src/ui/state.ts');
const { genTask, tierOf } = await import('../../src/ui/tasks/index.ts');

/** What a casual player must have met by the Machine (the founder's bars): on how many of seeds 1 to `seeds` Games' rival, three or more of Code repair's four cheats, and all four; the fewest of
 *  the four on any seed (`least`), the fewest Code repair cards, and each of Games' other cheats (`games`: a floor, live's own number for the rarest, "crash"; say so before one gets there). Live before the rule: see docs/BALANCE.md. The rule was tuned on seeds 1 to 40 and the bars rest on all 80,
 *  and the workshop's pay was chosen on 1 to 160, so those are spent: if any of these is ever tuned again, judge it on seeds from 161 (`--from 161 --to 240`). */
export const MET = { seeds: 80, rival: 76, three: 78, least: 2, four: 68, cards: 7, games: 55 };
const LEGS = 8, CODE = ROOM_DEFS.findIndex(r => r.id === 'code'), GAMES = ROOM_DEFS.findIndex(r => r.id === 'games'), FOUR = ROOM_DEFS[CODE]!.cheats!.tiers[2]!;
/** One run: the cheats met, as "room kind"; each room's cards; and each late room's cards and cheats among its first ten. */
interface Run { seed: number; met: string[]; cards: number[]; ten: Record<number, [number, number]> }
export function one(seed: number): Run {
  const met = new Set<string>(), cards = ROOM_DEFS.map(() => 0), ten: Record<number, [number, number]> = {}; let n = 0;
  const show: Show = (s, c) => { setS({ ...s, rng: mix32(seed * 1000 + ++n) }); const x = genTask(c.k, { hack: true, sub: tierOf(c.k), tamper: !!c.tamper, loud: !!c.loud }, c.tamper ? undefined : c.kind); if (c.kind && !c.tamper && x.kind !== c.kind) throw new Error(`seed ${seed}: ${ROOM_DEFS[c.k]!.id} never dealt "${c.kind}"`); if (!s.machine) met.add(ROOM_DEFS[c.k]!.id + ' ' + x.kind); return x.kind; };
  run('casual', 6, { seed, show, stop: s => !!s.machine, cards: (s, items) => { if (s.machine) return; for (const it of items) { if (++cards[it.k]! <= 10 && roomAct(it.k) >= 3) { const t = ten[it.k] ||= [0, 0]; t[0]++; if (it.hack) t[1]++; } } } });
  return { seed, met: [...met], cards, ten };
}
export function verdict(runs: Run[]): { ok: boolean; lines: string[] } {
  const four = runs.map(r => FOUR.filter(k => r.met.includes('code ' + k)).length), low = Math.min(...runs.map(r => r.cards[CODE]!));
  const bars: [string, number, number][] = [['Games\' rival met', runs.filter(r => r.met.includes('games rival')).length, MET.rival], ['three or more of Code repair\'s cheats', four.filter(n => n >= 3).length, MET.three], ['fewest of the four on a seed', Math.min(...four), MET.least], ['all four of them', four.filter(n => n === 4).length, MET.four], ['fewest Code repair cards on a seed', low, MET.cards],
    ...ROOM_DEFS[GAMES]!.cheats!.tiers[2]!.map((k): [string, number, number] => [`Games' "${k}" met`, runs.filter(r => r.met.includes('games ' + k)).length, MET.games])];
  const ok = runs.length === MET.seeds && bars.every(([, got, want]) => got >= want);
  return { ok, lines: [`cheats met by the Machine, casual, ${runs.length} seeds: ${ok ? 'ok' : 'FAIL'}`, ...bars.map(([what, got, want]) => `  ${what}: ${got} (${want} or more)${got < want ? ' FAIL' : ''}`)] };
}
const args = process.argv.slice(2), val = (n: string, d: number) => { const i = args.indexOf(n); return i < 0 ? d : +args[i + 1]!; };
if (args.includes('--legs')) console.log(Array.from({ length: LEGS }, (_, i) => i).join(' '));
else if (args.includes('--leg')) { const per = MET.seeds / LEGS, at = val('--leg', 0) * per; console.log(JSON.stringify(Array.from({ length: per }, (_, i) => one(at + i + 1)))); }
else if (args.includes('--judge')) { const v = verdict(readFileSync('/dev/stdin', 'utf8').split('\n').filter(Boolean).flatMap(l => JSON.parse(l) as Run[])); console.log(v.lines.join('\n')); process.exitCode = v.ok ? 0 : 1; }
else if (process.argv[1]?.endsWith('met.ts')) {
  const runs: Run[] = []; for (let seed = val('--from', 1); seed <= val('--to', MET.seeds); seed++) runs.push(one(seed)); const v = verdict(runs); console.log(v.lines.join('\n'));
  ROOM_DEFS.forEach((r, k) => { const kinds = [...new Set([...r.cheats!.tiers.flat(), r.cheats!.loop])], t = runs.reduce((a, q) => [a[0] + (q.ten[k]?.[0] || 0), a[1] + (q.ten[k]?.[1] || 0)], [0, 0]);    console.log(`  ${r.id}: ${(runs.reduce((a, q) => a + q.cards[k]!, 0) / runs.length).toFixed(1)} cards${t[0] ? `, ${(100 * t[1]! / t[0]).toFixed(1)}% of its first ten cheat` : ''}; runs that met ${kinds.map(x => x + ' ' + runs.filter(q => q.met.includes(r.id + ' ' + x)).length).join(', ')}`); });
}
