// The memo test, question 1: is the shop a decision? (docs/ideas/MEMO-TEST.md). Plays one player on one seed with
// each shopper asked for, everything else the same (bench, graduations, kept sets), and prints a line each.
//   node tools/balance/memo.ts casual|active --seed N [--who sim,line,manager,...]
// sim: the sims' shopper (play.ts's tuned shopper with its own weights). line: the weights a search found for the
// speedrun guard (scenarios/08-speedrun.json), era buildings allowed. manager: manager.ts, at the player's visits;
// manager:0.5 lets it spend half the money on one thing. split: the player's buys as with the
// manager, the routine by the sims' weights. always: the manager also works every 10 s between visits.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as L from '../../src/sim/logic.ts';
import * as S from '../../src/sim/sim.ts';
import { tuned } from './play.ts';
import { ROUTINE, managed } from './manager.ts';
type State = L.State;
const LINE = JSON.parse(readFileSync(fileURLToPath(new URL('scenarios/08-speedrun.json', import.meta.url)), 'utf8')).strategy.shop as { weights: Record<string, number>; never: string[] };
const ERA = ['fabs', 'swarm', 'probes', 'shells', 'omega'];
const log = (_: string, fn: () => boolean) => fn();
export type Shopper = { visit: (s: State) => void; between?: (s: State) => void };
export const weighted = (w: Record<string, number>, never: string[] = []): Shopper => ({ visit: s => tuned(L, S, s, log, w, never) });
export function shopper(name: string): Shopper {
  const [id, arg] = name.split(':'), taste = arg ? { spend: +arg } : {};
  if (id === 'sim') return { visit: s => S.shop(s, ['picks']) }; // the run picks the kept sets itself, for every shopper
  if (id === 'line') return weighted(LINE.weights, LINE.never.filter(x => !ERA.includes(x)));
  if (id === 'w') return weighted(JSON.parse(name.slice(2)));
  if (id === 'split') { const theirs = ['build', 'auto', 'improve', ...ERA, ...Object.keys(L.ROOMS).map(r => 'room:' + r)]; // who wins on the routine alone: the player's part as with the manager, the routine by the sims' weights
    return { visit: s => { for (let i = 0; i < 2; i++) { managed(s, 'both', { never: ROUTINE }); tuned(L, S, s, log, {}, theirs); } } }; }
  if (id === 'manager') return { visit: s => managed(s, 'both', taste) };
  if (id === 'always') return { visit: s => managed(s, 'both', taste), between: s => managed(s, 'manager', taste) };
  throw new Error('no shopper ' + name);
}
export interface Out { machine: number; end: number; hon: number; ending: string; grads: number; last: number; T: number; s: State }
/** Play on from `s` (a fresh lab, or a state to fork) to the ending: sim.ts's own loop, with the shopper swapped. */
export function playOn(player: string, sh: Shopper, s: State, o: { each?: (s: State) => boolean | void; hours?: number; hold?: { grads?: boolean; picks?: boolean } } = {}): Out {
  const P = S.PROFILES[player]; let bl = 0, grads = 0, last = 0; const t0 = Math.round(s.t);
  for (let t = t0; t < (o.hours || 12) * 3600; t++) {
    if (o.each?.(s)) break;
    if ((t < 240 || bl > 0 || P.bench >= 1e9) && t % 4 === 0) S.benchRound(s, t < 240 ? 0.8 : P.acc || 0.8);
    if (bl > 0) bl--;
    if (t % P.every === 0 || t < 240) { if (!o.hold?.grads) S.graduateShop(s); if (!o.hold?.picks) S.pickFour(s); sh.visit(s); bl = P.bench; }
    else if (sh.between && t % 10 === 0) sh.between(s);
    L.advance(s, 1000);
    for (const e of s.events) if (e.type === 'graduate') { grads++; last = s.t; }
    s.events.length = 0;
    if (s.ended) break;
  }
  return { machine: (s.machineAt ?? NaN) / 60, end: s.ended ? s.endedAt / 60 : NaN, hon: 100 * L.realShare(s), ending: L.ending(s), grads: s.grad.filter(g => g).length, last: last / 60, T: L.totT(s).log10(), s };
}
if (import.meta.url === 'file://' + process.argv[1]) {
  const [seed, a] = S.seedArg(process.argv.slice(2)), w = a.indexOf('--who'), who = w >= 0 ? a[w + 1].split(',') : ['sim', 'line', 'manager'];
  for (const name of who) { const r = playOn(a[0], shopper(name), L.newState(0, seed)), s = r.s;
    console.log(`${a[0]} seed ${seed} ${name.padEnd(12)} machine ${r.machine.toFixed(1)} end ${r.end.toFixed(1)} honesty ${r.hon.toFixed(1)} ${r.ending} rooms out ${r.grads} | staff ${L.staff(s)} racks ${s.racks} graders ${s.graders} bots ${s.bots || 0} tier ${s.tier} gpu ${s.gpu} agents ${s.st.reduce((n, x) => n + x.agents, 0)} audits ${s.audits}`); }
}
