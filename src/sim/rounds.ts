// The bench as an event (the owner, 22 Dec 2026; docs/ideas/ROBOTS.md, "The bench, as a round"). Until the first room runs
// itself the bench flows freely (gradeRound(), logic.ts). From then on it brings a round of three cards now and then, and a
// finished round makes the whole lab faster for a while: the rooms that improve themselves too, which nothing
// else the player does reaches. Everything here runs on the lab's own clock (s.t's): a round waits as long as it has to,
// nothing runs down while the game is closed, and fast-forward speeds up the wait and the prize alike, so banked time buys
// neither. Pure: no DOM. The page and the sims take rounds by the same rules.
import type { State } from './logic.ts';

/** cards: in a round. x: the lab's speed while the prize runs. each: the seconds of it a right call adds, up to `most` banked.
 *  every: the seconds between rounds, by verifier step (TIERS, logic.ts): a better verifier needs you more often. The prize
 *  outlasts the wait (founder review of 22 Dec, 15:00): three good rounds fill it, and the player can go and build. */
export const ROUND = { cards: 3, x: 1.5, each: 40, most: 300, every: [120, 120, 60, 60, 30, 30, 30] };
/** Whether the bench brings rounds: once the first room runs itself. */
export const roundsOn = (s: State) => s.firstAuto != null;
/** Seconds between two rounds. */
export const roundEvery = (s: State, tier = s.tier) => ROUND.every[Math.min(tier, ROUND.every.length - 1)]!;
/** Seconds until the next round; 0 while one waits. A verifier bought meanwhile brings it closer. */
export const roundIn = (s: State) => Math.max(0, Math.min(s.roundT || 0, roundEvery(s)));
export const roundReady = (s: State) => roundsOn(s) && roundIn(s) <= 1e-6;
/** Seconds of the prize left. */
export const boostLeft = (s: State) => s.boostT || 0;
/** How much faster the whole lab runs now (1: as it does by itself). */
export const boostOf = (s: State) => boostLeft(s) > 1e-6 ? ROUND.x : 1;
/** A boost in words: "×1.5". */
export const times = (x: number) => '×' + +x.toFixed(2);
/** A wait in words: "1:05". */
export const clock = (sec: number) => { const n = Math.ceil(sec - 1e-6); return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'); };
/** A round is done, `right` of its cards called right: the next one is on its way, and each right call adds to the prize's one
 *  clock. The speed itself never stacks. Whoever grades a round calls this (today only the player's hand; the Machine's rounds
 *  will come through here with their own `every` and a smaller `each`). Returns the seconds added. */
export function finishRound(s: State, right: number, every = roundEvery(s), each = ROUND.each): number {
  const was = boostLeft(s); s.roundT = every; s.boostT = Math.max(was, Math.min(ROUND.most, was + right * each)); return s.boostT - was; }
/** The clock: dt seconds of the lab's time. */
export function stepRounds(s: State, dt: number) {
  if (roundsOn(s)) s.roundT = Math.max(0, roundIn(s) - dt);
  if (s.boostT) s.boostT = Math.max(0, s.boostT - dt); }
