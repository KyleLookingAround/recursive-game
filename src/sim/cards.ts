// Bench cards from Act III on (founder review 2026-12-21-2000, call 2; DIRECTION.md, bet 2). A room of Act III or later
// draws its cheats by the cards seen in it as well as by its level: its tier is the higher of the two, so every cheat
// kind it has comes up within its first CARDS.within cards, while the call is still the player's (before the Machine).
// Its first cards also come up more often on the bench (CARDS.weight), so a room built late is seen before the Machine.
// Acts I and II keep tiers by level and an even draw: their cards are what they were. Pure: no DOM. The bench (src/ui/
// bench.ts) and the sims (sim.ts, tools/balance/play.ts) pick rooms with the same benchRoom(), and gradeRound() counts
// each card it grades in s.seen.
// The cards show the lab (the audit, docs/ideas/AUDIT.md, change 1): how many of a room's cards cheat follows the room's own
// pressure (cheatShare()): messy data and weak or missing checks mean more, sorting the data and judging better fewer.
import { roomAct } from '../data/rooms.ts';
import { ROUND } from './rounds.ts';
import { examNext, mayPass, passed } from './exam.ts';
import type { Derived, State } from './logic.ts';

/** The share of cards that cheat while a player learns: the first minutes (CHEATS.learn) and, at least, a late room's first cards. */
export const HACK = 0.45;
/** The share of a room's cards that cheat, from `lo` (sorted data, every run judged, a good verifier) to `hi`. It is a smooth
 *  curve of cheatPull(), half-way at `mid` and `slope` steep. `judge`: how much a stronger verifier holds the model back;
 *  `unchecked`: what a room whose runs nobody judges adds. `learn`: until the first of these seconds
 *  the share is HACK whatever the lab is like, and by the second it is the lab's own. */
export const CHEATS = { lo: 0.25, hi: 0.65, mid: -0.45, slope: 5, judge: 0.15, unchecked: 0.6, learn: [240, 300] };
/** The things in the player's hands that move a room's share, in the units of cheatPull(): the data and the checks. */
export interface Pull { data: number; checks: number; all: number; }
/** How hard room k's model leans towards cheating, on a log scale (0 when the room isn't built). */
export function cheatPull(s: State, G: Derived, k: number): Pull {
  const d = G.sd[k]; if (!d) return { data: 0, checks: 0, all: 0 };
  const checks = CHEATS.unchecked * Math.max(0, 1 - d.judged / d.gen) - CHEATS.judge * Math.log(d.S);
  return { data: Math.log(G.dirt), checks, all: Math.log(d.pressure) + checks };
}
const curve = (x: number) => CHEATS.lo + (CHEATS.hi - CHEATS.lo) / (1 + Math.exp(-CHEATS.slope * (x - CHEATS.mid)));
/** The share of room k's bench cards that cheat now. The bench and the sims both draw with it. `pull`: with this pull instead. */
export function cheatShare(s: State, G: Derived, k: number, pull = cheatPull(s, G, k).all): number {
  const [a, b] = CHEATS.learn as [number, number], u = Math.max(0, Math.min(1, (s.t - a) / (b - a))), own = HACK + (curve(pull) - HACK) * u * u * (3 - 2 * u);
  return bySeen(k) && seenIn(s, k) < CARDS.within ? Math.max(HACK, own) : own; // a late room shows every cheat it has first
}
/** The share across the lab's rooms: what a bench round holds, near enough. */
export function labShare(s: State, G: Derived): number { let a = 0, n = 0; for (const x of s.st) if (x.built) { a += cheatShare(s, G, x.k); n++; } return n ? a / n : HACK; }
/** The part of room k's cheats that is there because of messy data: the chance that a caught one learned it there. */
export function fromMess(s: State, G: Derived, k: number): number { const p = cheatPull(s, G, k).all, now = cheatShare(s, G, k, p);
  return Math.max(0, 1 - cheatShare(s, G, k, p - Math.log(1 + G.messBite)) / now); }
/** Where the lab's cards stand: their share of cheats, and what the data and the checks put into it (cheatPull(), a mean over the rooms). */
export interface Cards { share: number; data: number; checks: number; }
export function cardsNow(s: State, G: Derived): Cards { const o: Cards = { share: labShare(s, G), data: 0, checks: 0 }, b = s.st.filter(x => x.built);
  for (const x of b) { const p = cheatPull(s, G, x.k); o.data += p.data / b.length; o.checks += p.checks / b.length; } return o; }
/** A share in words: "about 4 in 10". */
export const inTen = (share: number) => 'about ' + Math.round(share * 10) + ' in 10';
/** NEWS.by: the share has moved enough to say so on the bench; `rounds`: how long the line stays; `pause`: seconds before the checks are named again (they drift by themselves). */
export const NEWS = { by: 0.05, rounds: 3, pause: 240 };
export interface CardNews { cause: 'data' | 'checks'; msg: string; }
/** What to say when the cards have changed since they were last spoken of: how many cheat now, and which of the player's things
 *  did it (the one that moved the same way, the furthest). Null when they haven't, or when only the rooms' own growth did. */
export function cardNews(was: Cards, now: Cards): CardNews | null {
  const d = now.share - was.share; if (Math.abs(d) < NEWS.by) return null;
  const by = (['data', 'checks'] as const).map(c => ({ c, v: (now[c] - was[c]) * Math.sign(d) })).sort((a, b) => b.v - a.v)[0]!; if (by.v < 0.05) return null;
  const why = d < 0 ? { data: 'Cleaner data', checks: 'Better checking' } : { data: 'Messier data', checks: 'More runs go unchecked' };
  const a = Math.round(was.share * 10), b = Math.round(now.share * 10);
  return { cause: by.c, msg: why[by.c] + ': ' + (a === b ? (d < 0 ? 'fewer' : 'more') + ' of these cheat now.' : inTen(now.share) + ' cheat now, not ' + a + '.') };
}
/** The one line that says where the cheats come from, once the player has learned the cards and while the free data is unsorted. */
export const messLine = (s: State, G: Derived): string | null => G.raw > 0.5 && s.t >= CHEATS.learn[1]! ? 'It learns to cheat from your messy data: ' + inTen(labShare(s, G)) + '.' : null;
/** What a call on the bench is worth, by how many of the room's cards cheat: a rarer catch pays more, so a round called right
 *  pays the same in a clean lab as in a messy one, and cleaning up never costs the player bench pay. */
export const evenPay = (share: number, pay: { catch: number; pass: number }) => { const ev = (h: number) => pay.catch * h + pay.pass * (1 - h); return ev(HACK) / ev(share); };
/** The first act whose rooms draw cheats by cards seen. */
export const SEEN_ACT = 3;
/** tier: the cards seen at which tiers 1 and 2 start; within: every tier's cheats have come up by this many cards (the
 *  founder's "about 15"); deal: see metAlready(); least: how much likelier again the late room is that has shown the fewest cards: the last one built has the least time before the Machine; fresh, weight: a bench card is `weight` times likelier to come from such a room while it has
 *  shown fewer than `fresh` cards (an even draw is 1); loop: and again for its first `loop` cards once it improves itself,
 *  so its loop's own cheat comes up before the Machine too; own: the first cards of a looping Games room are all its own
 *  kind of run (self-play), honest or not (games.ts), until its own cheat has been met; soon, late: the cards the bench promises
 *  a room of act `late` or later once it improves itself (loopDue()): the last rooms begin so near the Machine that their loop's own cheat could miss it. */
export const CARDS = { tier: [3, 6], within: 15, fresh: 10, weight: 100, loop: 4, own: 6, deal: 12, least: 4, soon: 2, late: 4 };
/** Whether a cheat of room k is one to deal again: the player has met it, and the room is still in its first cards (or its
 *  first ones since it improves itself). The bench deals up to CARDS.deal times for one not met yet: it shows a tenth of
 *  the cards it did before it brought rounds (rounds.ts), so each new cheat has to come by plan, not by luck. */
export const metAlready = (s: State, k: number, kind: string) => benchWeight(s, k) > 1 && !!s.met?.[k]?.includes(kind);
/** Whether room k's cheats follow the cards seen in it. */
export const bySeen = (k: number) => roomAct(k) >= SEEN_ACT;
/** The cards the bench has shown from room k. */
export const seenIn = (s: State, k: number) => s.seen?.[k] || 0;
/** The tier the cards seen give room k: 0 for rooms before Act III. Each cheat the player has met brings the next tier too, so
 *  a room whose cards come a round at a time still shows them all before the Machine. */
export function seenTier(s: State, k: number): number {
  if (!bySeen(k)) return 0; const n = seenIn(s, k), met = s.met?.[k]?.length || 0;
  return Math.max(Math.min(2, met), n >= CARDS.tier[1]! ? 2 : n >= CARDS.tier[0]! ? 1 : 0);
}
/** The cards the bench has shown from room k since it began to improve itself. */
export const seenLooping = (s: State, k: number) => s.seenLoop?.[k] || 0;
/** The room out of ks that is owed a bench card because it has begun to improve itself (-1: none). A room of the last act (CARDS.late: today
 *  Games) has one of its cards in the round after it began and a second in the next, so its loop's cheat can come up before the Machine. A round keeps one
 *  promise: a room still without a card goes first, then the one that began first (s.loopAt). Not for every room: a casual visit deals six cards, and a
 *  promise to each took them from the rooms that had the fewest (docs/BALANCE.md). */
export function loopDue(s: State, ks: number[]): number {
  const wait = ks.filter(k => roomAct(k) >= CARDS.late && (s.st[k]?.auto ?? 0) >= 3 && seenLooping(s, k) < CARDS.soon), at = (k: number) => s.loopAt?.[k] || 0;
  return wait.sort((a, b) => seenLooping(s, a) - seenLooping(s, b) || at(a) - at(b))[0] ?? -1;
}
/** Room k's weight in the bench's draw: CARDS.weight while a room of Act III or later is in its first CARDS.fresh cards, or
 *  in its first CARDS.loop once it improves itself, else 1. */
export const benchWeight = (s: State, k: number) => bySeen(k) && (seenIn(s, k) < CARDS.fresh || ((s.st[k]?.auto ?? 0) >= 3 && seenLooping(s, k) < CARDS.loop)) ? CARDS.weight : 1;
/** The room a bench card comes from, out of rooms ks, for one random number r in [0, 1). With every weight 1 it is
 *  ks[floor(r * ks.length)], the even draw the bench always made. `had`: the rooms of the round's cards so far. A round's
 *  last card never comes from the one room all the others came from while another room has work waiting. The room nearest its
 *  exam comes first (examNext(), exam.ts), for two of a round's cards at most, and always for a room that lacks only cards, the round's last card then going to the next room that does; one that can't sit it yet lets a late room's first cards by. A room that has passed draws evenly.
 *  The last card is the one promised to a late room that has just begun to improve itself (loopDue()), unless the round holds one of its cards already. */
export function benchRoom(s: State, ks: number[], r: number, had: number[] = []): number {
  if (had.length === ROUND.cards - 1) { const due = loopDue(s, ks); if (due >= 0 && !had.includes(due)) return due; }
  if (had.length === ROUND.cards - 1 && had.every(k => k === had[0]) && ks.some(k => k !== had[0])) ks = ks.filter(k => k !== had[0]);
  const fresh = ks.filter(k => benchWeight(s, k) > 1).sort((a, b) => seenIn(s, a) - seenIn(s, b))[0]; // of the late rooms still showing their first cards, the one that has shown fewest
  const at = examNext(s), can = at >= 0 && mayPass(s, at), mine = ks.includes(at) && had.filter(q => q === at).length < ROUND.cards - 1;
  if (can && mine) return at; // the round is promised to it (the button names the room), so its cards come, not only likely ones
  if (can && had.includes(at)) { const two = examNext(s, at); if (two >= 0 && mayPass(s, two) && ks.includes(two)) return two; } // about five visits are left once the Machine stands, and a room that has passed or can't sit yet has no use for the card
  const next = mine && !ks.some(k => benchWeight(s, k) > 1) ? at : -1, w = ks.map(k => k === next ? CARDS.weight : passed(s, k) ? 1 : benchWeight(s, k) * (k === fresh ? CARDS.least : 1)), x = r * w.reduce((a, b) => a + b, 0); let acc = 0;
  for (let i = 0; i < ks.length; i++) { acc += w[i]!; if (x < acc) return ks[i]!; }
  return ks[ks.length - 1]!;
}
