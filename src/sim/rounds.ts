// The bench as an event (the owner, 22 Dec 2026; docs/ideas/ROBOTS.md, "The bench, as a round"). Until the first room runs
// itself the bench flows freely (gradeRound(), logic.ts). From then on it brings a round of three cards now and then, and a
// finished round makes the whole lab faster until about the next one: the rooms that improve themselves too, which nothing
// else the player does reaches. Everything here runs on the lab's own clock (s.t's): a round waits as long as it has to,
// nothing runs down while the game is closed, and fast-forward speeds up the wait and the prize alike, so banked time buys
// neither. Pure: no DOM. The page and the sims take rounds by the same rules.
import type { State } from './logic.ts';

/** cards: in a round. boost: the lab's speed for each number of right calls. every: the seconds between rounds, by verifier step
 *  (TIERS, logic.ts): a better verifier needs you more often for less time. */
export const ROUND = { cards: 3, boost: [1, 7 / 6, 4 / 3, 1.5], every: [120, 120, 60, 60, 30, 30, 30] };
/** Whether the bench brings rounds: once the first room runs itself. */
export const roundsOn = (s: State) => s.firstAuto != null;
/** Seconds between two rounds, and how long a round's prize lasts. */
export const roundEvery = (s: State, tier = s.tier) => ROUND.every[Math.min(tier, ROUND.every.length - 1)]!;
/** Seconds until the next round; 0 while one waits. A verifier bought meanwhile brings it closer. */
export const roundIn = (s: State) => Math.max(0, Math.min(s.roundT || 0, roundEvery(s)));
export const roundReady = (s: State) => roundsOn(s) && roundIn(s) <= 1e-6;
/** How much faster the whole lab runs now (1: as it does by itself). */
export const boostOf = (s: State) => s.boost && s.boost.t > 1e-6 ? s.boost.x : 1;
/** A boost in words: "×1.5", "×1.33". */
export const times = (x: number) => '×' + +x.toFixed(2);
/** A wait in words: "1:05". */
export const clock = (sec: number) => { const n = Math.ceil(sec - 1e-6); return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'); };
/** A round is done, `right` of its cards called right: the next one is on its way, and its prize runs until then. It never
 *  stacks: a prize still running is replaced, by the better of the two. Whoever grades a round calls this (today only the
 *  player's hand; the Machine's rounds will come through here with their own `every` and a smaller `x`). */
export function finishRound(s: State, right: number, every = roundEvery(s), x = ROUND.boost[Math.min(right, ROUND.boost.length - 1)]!): number {
  s.roundT = every; const b = Math.max(x, boostOf(s)); if (b > 1) s.boost = { x: b, t: every }; else delete s.boost; return x; }
/** The clock: dt seconds of the lab's time. */
export function stepRounds(s: State, dt: number) {
  if (roundsOn(s)) s.roundT = Math.max(0, roundIn(s) - dt);
  if (s.boost && (s.boost.t -= dt) <= 1e-6) delete s.boost; }
