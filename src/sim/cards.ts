// Bench cards from Act III on (founder review 2026-12-21-2000, call 2; DIRECTION.md, bet 2). A room of Act III or later
// draws its cheats by the cards seen in it as well as by its level: its tier is the higher of the two, so every cheat
// kind it has comes up within its first CARDS.within cards, while the call is still the player's (before the Machine).
// Its first cards also come up more often on the bench (CARDS.weight), so a room built late is seen before the Machine.
// Acts I and II keep tiers by level and an even draw: their cards are what they were. Pure: no DOM. The bench (src/ui/
// bench.ts) and the sims (sim.ts, tools/balance/play.ts) pick rooms with the same benchRoom(), and gradeRound() counts
// each card it grades in s.seen.
import { ROOM_DEFS } from '../data/rooms.ts';
import type { State } from './logic.ts';

/** The share of bench cards that are cheats (the bench and the sims draw each card's room, then this). */
export const HACK = 0.45;
/** The first act whose rooms draw cheats by cards seen. */
export const SEEN_ACT = 3;
/** tier: the cards seen at which tiers 1 and 2 start; within: every tier's cheats have come up by this many cards (the
 *  founder's "about 15"); fresh, weight: a bench card is `weight` times likelier to come from such a room while it has
 *  shown fewer than `fresh` cards (an even draw is 1). */
export const CARDS = { tier: [3, 6], within: 15, fresh: 25, weight: 6 };
/** Training room k's act: its own `act` in content/rooms.json once rooms carry one, else from its place (the first three
 *  rooms Act I's, the next three Act II's, the rest Act III's, as src/data/check.ts derives it on the Act IV branch). */
export const actOf = (k: number): number => (ROOM_DEFS[k] as { act?: number }).act ?? (k < 3 ? 1 : k < 6 ? 2 : 3);
/** Whether room k's cheats follow the cards seen in it. */
export const bySeen = (k: number) => actOf(k) >= SEEN_ACT;
/** The cards the bench has shown from room k. */
export const seenIn = (s: State, k: number) => s.seen?.[k] || 0;
/** The tier the cards seen give room k: 0 for rooms before Act III. */
export function seenTier(s: State, k: number): number {
  if (!bySeen(k)) return 0; const n = seenIn(s, k);
  return n >= CARDS.tier[1]! ? 2 : n >= CARDS.tier[0]! ? 1 : 0;
}
/** Room k's weight in the bench's draw: CARDS.weight while a room of Act III or later is in its first CARDS.fresh cards, else 1. */
export const benchWeight = (s: State, k: number) => bySeen(k) && seenIn(s, k) < CARDS.fresh ? CARDS.weight : 1;
/** The room a bench card comes from, out of rooms ks, for one random number r in [0, 1). With every weight 1 it is
 *  ks[floor(r * ks.length)], the even draw the bench always made. */
export function benchRoom(s: State, ks: number[], r: number): number {
  const w = ks.map(k => benchWeight(s, k)), x = r * w.reduce((a, b) => a + b, 0); let acc = 0;
  for (let i = 0; i < ks.length; i++) { acc += w[i]!; if (x < acc) return ks[i]!; }
  return ks[ks.length - 1]!;
}
