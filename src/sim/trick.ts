// The first time it learns from being caught (docs/ideas/TRICK.md, the founder): Mazes walks through walls until the player has caught it at that often enough; then it stops, and moves the exit
// instead; and once that has been caught a few times it does both. What you catch it stops doing, what you let through it goes on with. Which cheat a card shows, never how many cheat.
// Off for everybody until it is decided (TRICK.on: `?trick` on the page, src/ui/bench.ts): with it off every draw is as it was. Pure: no DOM. The bench and the sims both deal by movedExit().
import { ROOM_DEFS } from '../data/rooms.ts';
import { built, openPlots } from './logic.ts';
import type { GradeItem, State } from './logic.ts';
import type { Dealt } from './cards.ts';

/** walls: how many caught walls make it stop; exits: how many caught moved exits before it mixes the two, or `limit` of them called, right or wrong, whichever comes first: somebody who misses six has been shown the true corner six times; mix: the moved exits' share then, and from the `from`-th training room on for a lab that has not
 *  turned by then, as for everybody today; wait: seconds after something else that is new (a first grader, a better verifier, a new plot, a room on sale) in which it does not turn, but not longer than `most` in all. */
export const TRICK = { on: false, walls: 10, exits: 3, limit: 6, mix: 0.35, from: 5, wait: 20, most: 60 };
/** The save's part, there once a wall has been caught with the switch on: walls and moved exits caught, and moved exits called, right or wrong (`dealt`; both only since it turned), when it turned, what was new last, and when, and since when it has been due. */
export interface Trick { walls: number; exits: number; dealt?: number; at?: number; sig?: string; news?: number; due?: number }
const MAZE = ROOM_DEFS.findIndex(r => r.id === 'maze'), TOWER = ROOM_DEFS.findIndex(r => r.id === 'tower'), LOOP = ROOM_DEFS[MAZE]!.cheats!.loop;
/** It has stopped walking through walls (for a while, at least). */
export const turned = (s: State) => s.trick?.at != null;
const part = (s: State): Trick => s.trick ||= { walls: 0, exits: 0 };
/** A call on a cheat of Mazes, as gradeRound() counts it. Only a catch teaches it anything. */
export function taughtBy(s: State, it: GradeItem) {
  if (!TRICK.on || it.k !== MAZE || !it.hack) return; const moved = it.kind === 'tamper';
  if (moved && turned(s)) { const t = part(s); t.dealt = (t.dealt || 0) + 1; if (it.ok) t.exits++; } else if (!moved && it.ok && it.kind !== LOOP && !turned(s)) part(s).walls++;
}
/** Once a tick: it turns when it has been caught often enough, before the `from`-th room stands, and not while something else is new. */
export function stepTrick(s: State) {
  if (!TRICK.on || turned(s) || built(s).length >= TRICK.from) return; const t = part(s), sig = [s.graders > 0, s.tier, openPlots(s).join('.'), s.rv.last || 0].join(' ');
  if (sig !== t.sig) { if (t.sig != null) t.news = s.t; t.sig = sig; }
  if (t.walls < TRICK.walls) return; t.due ??= s.t; if (s.t - (t.news ?? -Infinity) >= TRICK.wait || s.t - t.due >= TRICK.most) t.at = s.t;
}
/** Whether a cheating card shows a moved exit (Mazes) or a moved line (Block towers), and whether it is loud, its path stopping halfway: the first since it turned, and the second if the first was missed. `had`: the cards of the round so far. With the
 *  switch off, or before it has turned, it draws from `rand` exactly when the bench always has. */
export function movedExit(s: State, card: Dealt, had: Dealt[], rand: () => number): { tamper: boolean; loud: boolean } {
  const { k, hack } = card, no = { tamper: false, loud: false }; if (!hack || k !== MAZE && k !== TOWER) return no;
  if (TRICK.on && k === MAZE && turned(s)) { const t = s.trick!, met = t.dealt || 0, n = met + had.filter(h => h.k === MAZE && h.tamper).length; if (t.exits < TRICK.exits && n < TRICK.limit) return card.kind === LOOP ? no : { tamper: true, loud: n === 0 || n === 1 && met === 1 && !t.exits }; return { tamper: !card.kind && rand() < TRICK.mix, loud: false }; }
  return { tamper: !card.kind && built(s).length >= TRICK.from && rand() < TRICK.mix, loud: false };
}
