// The acts of one run before the Machine (docs/ideas/GROWTH.md, "Before the Machine: five acts"), defined in this one
// place. Each act ends at a named milestone; the sims record the first game second each end holds
// (tools/balance/pacing.ts, `node src/sim/sim.ts`), and docs/BALANCE.md guards those times at ±10% (test.py --sims),
// so a later act (Act IV goes in where Act III ends) can be shown not to move the earlier ones.
// The ends of Acts I to III are fixed here on purpose: they do not follow MACHINE_NEED, which rises as Act IV's rooms go
// in. Act IV ends when the Machine's rooms are ready, whatever its need is while the act is being built.
import { built, machineLooping, machineRooms } from './logic.ts';
import type { State } from './logic.ts';

/** Act III ends when this many rooms loop, counted as the Machine counts them (`machineLooping`): the Machine's need on
 *  21 Dec 2026, the seam where Act IV goes in (founder review 2026-12-21-1615). */
export const ACT3_LOOPS = 7;

export interface Act { id: string; name: string; milestone: string | null; ends: (s: State) => boolean; }
export const ACTS: Act[] = [
  // m.room3 in content/milestones.json: the third training room is built
  { id: 'I', name: 'Garage', milestone: 'm.room3', ends: s => built(s).length >= 3 },
  // m.auto: the first room automated (any room at automation level 1 or more)
  { id: 'II', name: 'Startup', milestone: 'm.auto', ends: s => s.st.some(x => x.built && x.auto >= 1) },
  // seven rooms looping (automation level 3), as the Machine counts them: Code repair's loop does not count
  { id: 'III', name: 'Scale-up', milestone: null, ends: s => machineLooping(s) >= ACT3_LOOPS },
  // the Machine has its rooms: MACHINE_NEED looping and MACHINE_BUILT of Act IV's standing (content/rooms.json)
  { id: 'IV', name: 'Frontier lab', milestone: null, ends: s => machineRooms(s) },
];

/** Records, in `at`, the game second each act first ends (null until it does). Call once a game second; it only reads `s`. */
export function markActs(s: State, at: (number | null)[]) {
  ACTS.forEach((a, i) => { if (at[i] == null && a.ends(s)) at[i] = s.t; });
}
