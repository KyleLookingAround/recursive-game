// ===== RECURSIVE v5 — the lab: stations, staff, compute, power, money (pure, no DOM) =====
// The rules. Node runs this file directly (type stripping), so keep to erasable TypeScript: no enums,
// namespaces or parameter properties. tools/rules.py keeps it free of the DOM and of Math.random.
// Quantities that grow without limit are Decimals from ./num.ts (architecture decision 4); counts and rates are numbers.
import { D as big, ZERO, pow as bigPow, revive, toNum } from './num.ts';
import type { Decimal, Num } from './num.ts';
import { MACHINE, ROOM_DEFS, gradIndex, roomAct, roomRank, siteK } from '../data/rooms.ts';
import type { FlopsMark, GradKind, RoomLoop } from '../data/types.ts';
import { REGULATOR } from '../data/content.ts';
import { boostOf, finishRound, roundsOn, stepRounds } from './rounds.ts';
import { cheatShare, evenPay, inTen, labShare } from './cards.ts';

export interface Station { k: number; id: string; T: Decimal; P: Decimal; auto: number; agents: number; res: number; lvl: number; labels: number; built: boolean; }
export type Ending = 'honest' | 'mostly' | 'fooled';
export type GameEvent =
  | { type: 'auto'; msg: { k: number; auto: number } }
  | { type: 'build'; msg: number }
  | { type: 'graduate'; msg: number }
  | { type: 'room'; msg: string }
  | { type: 'machine'; msg: number }
  | { type: 'audit' | 'selfaudit'; msg: Decimal }
  | { type: 'cycle'; msg: { rsi?: 'grounded' | 'drift' | 'lucky' } }
  | { type: 'era'; msg: number }
  | { type: 'ending'; msg: Ending }
  | { type: 'reveal'; msg: string }
  | { type: 'pick'; msg: number }    // the player gives room k one of the evals office's kept places (EVALS.keep)
  | { type: 'refresh'; msg: number } // a fresh held-out set is begun for room k (EVALS)
  | { type: 'carry'; msg: number }   // it is written and checked: a grader sets off carrying it over the road
  | { type: 'fresh'; msg: number }   // and it has arrived in room k: the room's leak clears
  | { type: 'leak'; msg: number };   // room k's held-out set has passed EVALS.warn
/** What the player has revealed so far: named flags, plus `ups` for upgrade buttons (keyOf(id, k) -> shown). */
export interface Reveals { ups: Record<string, boolean>; [key: string]: boolean | number | Record<string, boolean> | undefined; }
export interface State {
  ver: number; rng: number; t: number; gen: number; c: Decimal; st: Station[];
  rooms: Record<string, number>; rlvl: { grading: number; servers: number; power: number; data: number; cooling: number; lounge?: number };
  data: number; curators: number; licenses: number; crawlers: number; chillers: number; recyc: number; gpu: number;
  graders: number; tier: number; racks: number; gens: number; engineers: number; experts: number; bots?: number;
  machine: number; R: number; rsiS: number; rsiCycles: number; cycleT: number;
  era: number; fabs: number; swarm: number; probes: number; shells: number; omega: number; eraAt: number[]; ended: boolean; endedAt: number;
  endLv?: Record<PastId, number>; endL?: number; // the Machine and era buildings at the ending (lv()), and log10 of capability then (pastSlow())
  pause: number; grace: number; crunch: number; crunchCd: number; audits: number; crunches: number; tired: number;
  /** Passed cheats not yet turned into tiredness (TIRED.passAt of them make a spell; fades over time). */
  strain?: number; hacked: Decimal; graded: number; rounds: number; unpaid: number;
  /** The bench's rounds (rounds.ts): seconds until the next one, and the lab's speed-up with the seconds it has left. */
  roundT?: number; boost?: { x: number; t: number };
  acc?: number; // milliseconds not yet ticked (advance())
  /** What lab events have set going (addBuff): a stat multiplied from one game second to another. Absent: nothing. */
  buffs?: Buff[];
  /** An audit an event has made likelier (riskAudit): its chance, and the game second it is drawn. Absent: none. */
  risk?: { p: number; at: number };
  wseed: number; tanker: number; // the weather's own seed (weather() never draws from rng), and seconds of tanker water left
  /** The evals division (EVALS): each training room's held-out set, the share of it that has leaked into training (0..1);
   *  the room whose fresh set is being written (-1 for none), the seconds it has left, the sets on their way over the road
   *  (room, seconds until it arrives), the rooms whose sets are ordered next (written one at a time, in order), and how
   *  many sets have been refreshed. */
  leak: number[]; fresh: number; freshT: number; carry: Carry[]; refreshes: number;
  /** The rooms whose sets the evals office keeps fresh by itself (EVALS.keep of them, the player's pick; absent until the office
   *  stands), and how many times the player has changed them. */
  keep?: number[]; picks?: number;
  grad: number[]; subT: Decimal; calmAt: number; gradAt?: number; gradQ?: number[]; // gradQ: rooms the player has graduated that wait their turn (GRAD.gap); graduated rooms (1 each), the Mazes sub-lab's capability, when the lab last collapsed, when a room last graduated (graduation())
  /** The record: the share of progress that was real, summed tick by tick over honT seconds; and the share of claimed
   *  progress that was leaked held-out sets (EVALS), summed the same way (leakShare()). */
  /** Bench cards seen from each training room, by room index (gradeRound counts them): from Act III on, a room's cheat tier
   *  follows them (src/ui/tasks/index.ts, tierOf). Absent in older saves: none seen. */
  seen?: number[];
  /** The same, counted from when the room began to improve itself: its loop's own cheat waits for its first ones (cards.ts). */
  seenLoop?: number[];
  /** The kinds of cheat the bench has shown from each training room, by room index (cards.ts, metAlready). */
  met?: (string[] | null)[];
  hon: number; honT: number; honLeak?: number; firstAuto: number | null; machineAt: number | null; builtAt: number[]; rv: Reveals; stats: Stats; events: GameEvent[];
  flops: number; // cumulative training compute, in operations (FLOP): the `flops` and `regulatorLine` triggers read it
}
/** The player's record. Hacks shown and passed count every cheat put in front of the player (bench items, red-team shortcuts). */
/** A fresh held-out set on its way to room k: it arrives (and the room's leak clears) in t seconds (EVALS.carry). */
export interface Carry { k: number; t: number; }
export interface Stats { benchRight: number; benchTotal: number; hacksShown: number; hacksPassed: number; catches: number; }
/** Per-station rates, from derive(). */
export interface StationDerived {
  lt: number; agentRate: number; human: number; ai: number; gen: number; aiShare: number; g: number; labelMult: number; S: number;
  pressure: number; f: number; income: Decimal; level: number; skill: number; selfRate: number;
  /** What the researchers at their desks add to this room's self-improvement (0 until it improves itself). */
  steer: number; synth: number; J: number; judged: number; realRate: Decimal;
  /** The share of this room's judged-real progress its leaked held-out set over-reports (EVALS.over × its leak), and
   *  the share of its runs that would be real on a fresh set (f before the leak: what graduation trusts). */
  over: number; fair: number;
  /** The share of what the room makes that is thrown away unclaimed, because the free data is unsorted (SORT). */
  spoilt: number;
  /** The grading office can't check every run here: another agent adds only unjudged runs, which count for nothing. */
  gradingFull: boolean;
  /** Self-improvement does the lab's work: one more agent here would add under a millionth of the lab's real progress. */
  agentsMoot: boolean;
}
/** Every rate the lab has right now, from derive(). */
export interface Derived {
  genMult: number; transfer: number; mMult: number; morale: number; wages: number; upkeep: number; payEff: number;
  engCap: number; eSupply: number; eDemand: number; powerEff: number; powerCap: number; wSupply: number; wDemand: number; coolEff: number; engEff: number; compute: number;
  licTB: number; crawlTB: number; curTB: number; dSupply: number; mess: number;
  /** The share of the free public data nobody has sorted yet (SORT), 0..1. */
  raw: number;
  /** What messy data adds to every room's pressure (0: nothing), and the data's whole part in it: that, less what curators clean. */
  messBite: number; dirt: number; clean: number; expertS: number; demandAgents: number;
  botsOn: number; agentCompute: number; demand: number; computeRatio: number;
  dNeed: number; synthRuns: number; anchor: number; collapse: number; dCap: number; dataEff: number;
  /** How much faster the lab runs for a finished bench round (rounds.ts; 1: no prize running). */
  boost: number;
  genTotal: number; J: number; gradPress: number;
  /** Weather (weather()): rain and heat 0..1, the L/s rain adds, and the share of chiller water a heatwave takes now. */
  rain: number; heat: number; rainL: number; heatLoss: number; share: number; alloc: number[];
  sd: (StationDerived | null)[]; T: Decimal; P: Decimal; gap: number; realRate: Decimal; f: number; gross: Decimal; income: Decimal;
  groundRate: number; rsiNeed: number; cycleEvery: number; crunchReady: boolean; crunchBurst: number; crunchGain: number; tired: boolean; fatigue: number; roles: Record<Role, number>; loops: number[]; crunchLeft: number; looping: number; nextBuild: number; machineReady: boolean | number;
  /** The Mazes sub-lab once Mazes has graduated: its capability and its real progress per second (a share flows up to Mazes). */
  sub: { T: Decimal; rate: Decimal; up: Decimal };
  /** The evals division (EVALS): how fast held-out sets leak now (share of what is left, per second; 0 before the
   *  'evals' beat), and the share of the lab's judged-real progress that is the model remembering leaked tests. */
  leakRate: number; over: number;
}
/** A bench item handed to gradeRound(). */
/** ok: the player's call was right. hack: the run cheated. hackAccepted: a cheat the player passed. catch: in Machine mode, a wrong verdict overruled. */
export interface GradeItem { k: number; ok: boolean; hack?: boolean; hackAccepted?: boolean; catch?: boolean; kind?: string; }
type StFn<R> = (s: State, x: Station) => R;
/** A purchase. Per-station ones (st) take the station as x; global ones are called with x = null. */
export interface Upgrade {
  name: string | ((s: State) => string); st?: boolean; era?: number;
  desc: (s: State, x: Station, d: StationDerived) => string; cost: StFn<Decimal>; ok: StFn<unknown>; room?: StFn<boolean>; buy: StFn<unknown>; n?: StFn<number>; max?: StFn<number>;
}
export interface Room { name: string; cost: number; need?: (s: State) => boolean; }

/** Training rooms: content/rooms.json, in build order. Room k is station k (s.st[k]); its id is ROOM_DEFS[k].id. */
export { ROOM_DEFS };
/** How many training rooms there are: the length of the room list, never a number of its own. */
export const NS = ROOM_DEFS.length;
export const TIERS = [
  { name: 'Vibes', s: 0.6, cost: 0 },
  { name: 'Self-assessment', s: 1.2, cost: 400 },
  { name: 'LLM-as-judge', s: 4, cost: 8000 },
  { name: 'Unit tests', s: 15, cost: 2e5 },
  { name: 'Benchmark suite', s: 60, cost: 6e6 },
  { name: 'Verified benchmark', s: 250, cost: 2e8 },
  { name: 'Formal verifier', s: 1100, cost: 8e9 },
];
export const AUTO = [
  { job: 'Work', T: 30, cost: 60, blurb: 'AI agents make the training runs. They need compute from the server room, and get faster as the station gets smarter.' },
  { job: 'Search', T: 3e3, cost: 3e3, blurb: 'The model decides what to try next. ×3 progress per run, and it finds grader holes faster.' },
  { job: 'Loop', T: 5e5, cost: 2e5, blurb: 'The station improves its own training. Its progress compounds on its own.' },
];
/** The Machine's need and price: content/rooms.json, `machine` (need: looping rooms that count; MACHINE_BUILT: rooms after Act III standing; MACHINE_EARLY: the most looping rooms of Acts I to III it counts). */
export const MACHINE_NEED = MACHINE.need, MACHINE_COST = MACHINE.cost, MACHINE_BUILT = MACHINE.built, MACHINE_EARLY = MACHINE.early;
export const BOT_J = 0.6, BOT_GPU = 1.15; // automated graders judge ×1.15 per GPU generation
/**
 * The cumulative training-compute counter (s.flops): every second the lab's compute (derive().compute) adds `perCompute`
 * operations per unit. The marks are real training runs from the Epoch timeline (docs/ideas/CONTENT.md): AlexNet (2012,
 * about 4.7e17), GPT-3 (2020, 3.14e23 in its paper), the frontier (about 5e26, an estimate until the Epoch data script
 * fills it) and beyond (the frontier ×10). The Registry's line is fiction (content/events.json, `regulator`). The scale
 * puts the frontier at about the Machine for casual on seed 1 (as CONTENT.md plans); Act IV tunes it (founder review
 * 2026-12-21-1720, H1: the line near +40 minutes into the act). The sim prints the minute each mark is passed.
 */
export const FLOP = { perCompute: 1e19, marks: { alexnet: 4.7e17, gpt3: 3.14e23, frontier: 5e26, beyond: 5e27 } as Record<FlopsMark, number> };
/** The compute counter's marks (s.flops, in FLOP), lowest first: the Epoch marks (FLOP.marks) and the Registry's line
 *  (`line`, content/events.json). The sim prints the minute each is passed; the triggers read the same numbers. */
export const COMPUTE_MARKS = (): [string, number][] =>
  ([...Object.entries(FLOP.marks), ['line', REGULATOR.line]] as [string, number][]).sort((a, b) => a[1] - b[1]);
/** Eras 1, 2 and 3 wait at least these many seconds after the Machine, however far along the lab is: they are big moments and
 *  never come together (founder review of 22 Dec, 01:30; only a player who checks in every 20 minutes gets there sooner). */
export const ERA_HOLD = [600, 1200, 1440];
/** The eras, by the lab's capability, each 1,000 times past the last. Act IV's first room makes the Machine come about 100
 *  times further on, so they start at 8e19, not 1e18: era 1 still comes as long after the Machine as it did before
 *  (docs/BALANCE.md; ERA_GAP in test.py). The next act or room before the Machine moves them again. */
export const ERAS = [
  { name: 'The lab', T: 0 }, { name: 'Superintelligence', T: 8e19 }, { name: 'Dyson swarm', T: 8e22 },
  { name: 'Interstellar', T: 8e25 }, { name: 'Matrioshka brain', T: 8e28 }, { name: 'Omega', T: 8e31 },
];
// Rooms other than training rooms. Training room k = station k.
export const ROOMS: Record<string, Room> = {
  office: { name: 'Your office', cost: 0 },
  grading: { name: 'Grading office', cost: 0 },
  servers: { name: 'Server room', cost: 150, need: s => s.st[0].T.gte(15) },
  power: { name: 'Power room', cost: 900, need: s => s.racks >= 3 },
  break: { name: 'Break room', cost: 400, need: s => staff(s) >= 4 },
  hall: { name: 'Machine hall', cost: 1e10, need: s => looping(s) >= 2 },
  lounge: { name: 'Expert lounge', cost: 2e9, need: s => looping(s) >= 3 },
  evals: { name: 'Evals office', cost: 3e9, need: s => !!s.rv.evals }, // in the second building, across the road (EVALS)
  data: { name: 'Data archive', cost: 250 }, // its plot opens with the 'data' beat
  cooling: { name: 'Cooling plant', cost: 600, need: s => s.racks >= 4 || s.gens >= 1 },
};
// resources: energy (MW), water for cooling (L/s), data (TB, a stockpile that training drains)
export const RES = { gridMW: 30, genMW: 30, rackMW: 5, botMW: 2, machineMW: 200, mainsL: 18, chillerL: 20, rackL: 3, genL: 2, machineL: 60, recyc: 1.4,
  storeSec: 600, publicTB: 3, curatorTB: 3, licTB: 16, licG: 1.6, crawlTB: 8, crawlG: 1.45, licMax: 100, crawlMax: 150 }; // the shoppers buy at most 60 and 91 before the ending
/** The free public data comes in unsorted (owner, 22 Dec 2026: "we should start with messier data too"): each curator (and half as
 *  much each researcher who curates) sorts `each` of it, so three have it neat. Messy data teaches the model to cheat (`bite`
 *  × the messy share of what comes in, on every room's pressure). Nobody chose the mess in the free data, so what it spoils
 *  is thrown away, not claimed: it slows the lab, but it is no fake progress, brings no audit and is not held against the record. A web crawler is the player's own choice, and its mess is claimed like any cheat. */
export const SORT = { each: 1 / 3, bite: 0.7 };
export const licSupply = (n: number) => RES.licTB * (Math.pow(RES.licG, n) - 1) / (RES.licG - 1);
export const crawlSupply = (n: number) => RES.crawlTB * (Math.pow(RES.crawlG, n) - 1) / (RES.crawlG - 1);
export const WAGE: Record<string, number> = { res: 0.4, grader: 0.35, eng: 0.6, expert: 40, curator: 0.45 };
// seeded randomness: every draw that can change the game comes from s.rng, so the same seed plays out the same
export function freshSeed(): number { return (Math.random() * 0x100000000) >>> 0; } // the one Math.random in the rules
export function rand(s: State): number {                       // advances s.rng; returns [0, 1)
  let t = (s.rng = (s.rng + 0x6D2B79F5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
/** A 32-bit hash (for the weather, which must not draw from s.rng: it would shift every other draw). */
export function mix32(x: number): number { x = Math.imul((x >>> 0) ^ 0x9E3779B9, 0x85EBCA6B); x ^= x >>> 13; x = Math.imul(x, 0xC2B2AE35); x ^= x >>> 16; return x >>> 0; }
/**
 * Weather (so the map can draw it honestly). Game time is cut into spells of WEATHER.spell seconds; each spell is
 * clear, rain or a heatwave, from a hash of the lab's weather seed and the spell's number (never the first spell).
 * Within a spell the weather swells and fades. Rain tops up the water supply (WEATHER.rainL L/s at full strength);
 * a heatwave strains the chillers (up to WEATHER.heatChill of their water lost) unless a tanker is on site (the
 * heatwave event, `s.tanker`). rain and heat are 0..1.
 */
export const WEATHER = { spell: 600, rainP: 0.3, heatP: 0.12, rainL: 12, heatChill: 0.3 };
export function weather(s: State): { rain: number; heat: number; spell: number; left: number } {
  const W = WEATHER, i = Math.floor(s.t / W.spell), ph = (s.t - i * W.spell) / W.spell, left = W.spell * (1 - ph);
  if (i < 1) return { rain: 0, heat: 0, spell: i, left };
  const h = mix32((s.wseed || 0) ^ Math.imul(i, 0x27D4EB2F)) / 4294967296, swell = Math.sqrt(Math.sin(Math.PI * ph));
  return { rain: h < W.rainP ? swell * (0.5 + h / W.rainP * 0.5) : 0, heat: h > 1 - W.heatP ? swell : 0, spell: i, left };
}
export function gauss(s: State): number { let u = 0; while (!u) u = rand(s); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand(s)); }
export function clamp(x: number, a: number, b: number): number { return Math.max(a, Math.min(b, x)); }
/** Each training room's place on the cost curve: its `rank` in content/rooms.json, or its index (rooms.ts, roomRank). */
export const RANK = ROOM_DEFS.map((r, k) => roomRank(k));
/** Each training room's act: its `act`, or the one its place gives it (rooms.ts, roomAct). */
export const ACT = ROOM_DEFS.map((r, k) => roomAct(k));
// the cost curve by place (tools/balance/variant.ts patches these lines); a room's place is its RANK
const csAt = (k: number) => Math.pow(15, k), valAt = (k: number) => Math.pow(5, k), buildAt = (k: number) => k === 0 ? 0 : k === 1 ? 200 : 50 * Math.pow(40, k - 1);
export const CS = (k: number) => csAt(RANK[k]);
export const VAL = (k: number) => valAt(RANK[k]);
/** A training room's price: ×40 a room, or its own `open.cost` (content/rooms.json) when it opens out of turn. */
export const BUILD = (k: number) => ROOM_DEFS[k]?.open?.cost ?? buildAt(RANK[k]);
/** The room whose build opens room k's plot: the one before it, or its own `open.after` (founder brief 3 of 21 Dec, 12:11:
 *  Code repair opens beside GPU kernels, once Drawing is built, so its cards meet the player before the Machine). */
export const OPEN_AFTER = ROOM_DEFS.map((r, k) => r.open?.after ? ROOM_DEFS.findIndex(q => q.id === r.open!.after) : k - 1);
/** Whether room k's loop counts toward the Machine's MACHINE_NEED (Code repair's does not: the Machine still needs
 *  seven of the first eight rooms looping). */
export const FOR_MACHINE = ROOM_DEFS.map(r => r.open?.counts !== false);

/** The looping rooms that open Act IV (the first `open.loops` in content/rooms.json). */
export const SEAM_LOOPS = ROOM_DEFS.find(r => r.open?.loops)?.open?.loops ?? 0;

export function newStation(k: number): Station { return { k, id: ROOM_DEFS[k].id, T: big(1), P: big(1), auto: 0, agents: 0, res: 0, lvl: 0, labels: 0, built: k === 0 }; }
/** The save format's version. Bump it when the save's shape changes, with fresh fixtures in tests/saves/ (and, while old
 *  saves may break, OLDEST_SAVE: see upgrade()). */
export const SAVE_VER = 16;
export function newState(gen?: number, seed?: number | null): State {
  gen = gen || 0; const rng = seed == null ? freshSeed() : seed >>> 0;
  return {
    ver: SAVE_VER, rng, t: 0, gen, c: big(20), st: Array.from({ length: NS }, (_, k) => newStation(k)),
    rooms: { office: 1, grading: 1 }, rlvl: { grading: 0, servers: 0, power: 0, data: 0, cooling: 0 },
    data: 300, curators: 0, licenses: 0, crawlers: 0, chillers: 0, recyc: 0, gpu: 0,
    graders: 0, tier: 0, racks: 0, gens: 0, engineers: 0, experts: 0,
    machine: 0, R: 0, rsiS: 1, rsiCycles: 0, cycleT: 0,
    era: 0, fabs: 0, swarm: 0, probes: 0, shells: 0, omega: 0, eraAt: [], ended: false, endedAt: 0,
    pause: 0, grace: 0, crunch: 0, crunchCd: 0, audits: 0, crunches: 0, tired: 0, hacked: ZERO, graded: 0, rounds: 0, unpaid: 0,
    wseed: mix32(rng), tanker: 0, leak: Array.from({ length: NS }, () => 0), fresh: -1, freshT: 0, carry: [], refreshes: 0, grad: Array.from({ length: NS }, () => 0), subT: ZERO, calmAt: 0,
    hon: 0, honT: 0, honLeak: 0, firstAuto: null, machineAt: null, builtAt: [0], rv: { ups: {} }, stats: { benchRight: 0, benchTotal: 0, hacksShown: 0, hacksPassed: 0, catches: 0 }, events: [],
    flops: 0,
  };
}
// ---- past the ending ----
/**
 * "Keep going" after Omega (docs/BALANCE.md, "After the ending"). Before the ending, Machine levels and era buildings
 * multiply the lab and self-improvement, so the last eras sprint. Past the ending that would compound without end
 * (each level raises the very rate that pays for the next): the lab is at the edge of physics instead. The levels held
 * at the ending count in full; the ones bought after count as the base-2 logarithm of how many (1 extra counts as 1,
 * 3 as 2, 7 as 3). Every purchase still helps, by less each time, and capability grows at a steady pace, not a wall.
 */
export const PAST_IDS = ['machine', 'fabs', 'swarm', 'probes', 'shells', 'omega'] as const;
export type PastId = typeof PAST_IDS[number];
/** The level that counts for a Machine level or era building: the count itself, softened past the ending. */
export function lv(s: State, id: PastId): number { const n = s[id] || 0, n0 = s.endLv ? s.endLv[id] : n; return n <= n0 ? n : n0 + Math.log2(1 + n - n0); }
/** What the next one multiplies by, for a purchase whose each level is ×m. */
export function nextMult(s: State, id: PastId, m: number): number { const now = lv(s, id); s[id]++; const after = lv(s, id); s[id]--; return Math.pow(m, after - now); }
/**
 * Past the ending each order of magnitude also takes longer than the last: progress is ×(L_end / L), where L is
 * log10 of the lab's capability and L_end what it was at the ending. Twice the digits, half the speed. Capability
 * keeps rising (its digits grow like a square root of time), and what the player buys still speeds it up.
 */
export function pastSlow(s: State, T: Decimal): number { if (!s.endL) return 1; const L = T.log10(); return L > s.endL ? s.endL / L : 1; }
/** Each Machine level's and era building's biggest effect, per level (×1.8 progress, ×2 compute, ×2 energy, ×1.6 agent speed, ×2 judging, ×3 money). */
export const PAST_X: Record<PastId, number> = { machine: 1.8, fabs: 2, swarm: 2, probes: 1.6, shells: 2, omega: 3 };
/** What the quiet "Complete" line calls each one. */
export const PAST_NAME: Record<PastId, string> = { machine: 'the Machine', fabs: 'chip fabs', swarm: 'the Dyson swarm', probes: 'probes', shells: 'Matrioshka shells', omega: 'reverse entropy' };
/** Below this a purchase past the ending is complete: the next one would add under 1%, so it is not offered (founder brief 5, 21 Dec). */
export const COMPLETE_BELOW = 1.01;
/** The Machine level or era building a purchase id buys ('improve' buys Machine levels), or null. */
export const pastOf = (id: string): PastId | null => id === 'improve' ? 'machine' : id !== 'machine' && (PAST_IDS as readonly string[]).includes(id) ? id as PastId : null;
/** Past the ending, a Machine level or era building whose next step adds under 1% is complete: no longer for sale. */
export function complete(s: State, id: PastId): boolean { return !!s.endLv && s[id] >= s.endLv[id] && nextMult(s, id, PAST_X[id]) < COMPLETE_BELOW; }
const pastNote = (s: State, id: PastId) => s.endLv && s[id] >= s.endLv[id] ? ' Past Omega each one adds less: the next is ×' + nextMult(s, id, PAST_X[id]).toFixed(2) + '.' : '';
export const built = (s: State) => s.st.filter(x => x.built);
export const totT = (s: State) => s.st.reduce((a, x) => x.built ? a.add(x.T) : a, ZERO);
export const totP = (s: State) => s.st.reduce((a, x) => x.built ? a.add(x.P) : a, ZERO);
export const looping = (s: State) => s.st.filter(x => x.built && x.auto >= 3).length;
/** The last act whose looping rooms raise every room's self-improvement (`1 + 0.15·looping` in derive()): rooms of later
 *  acts bring theirs through their own loops (founder review 2026-12-21-1720, change 2). */
export const TERM_ACT = 3;
/** The looping rooms the self-improvement term counts: those of Acts I to III (TERM_ACT). */
export const termLooping = (s: State) => s.st.filter(x => x.built && x.auto >= 3 && ACT[x.k] <= TERM_ACT).length;
/** The looping rooms the Machine counts (MACHINE_NEED): every room of a later act, and up to MACHINE_EARLY of Acts I to III
 *  (not those whose `open.counts` is false). Past that an eighth early loop is no stand-in for a frontier room's: the
 *  player meets each later act's loop, and its cheat, before the Machine takes over the judging. */
export function machineLooping(s: State): number { let early = 0, late = 0;
  for (const x of s.st) if (x.built && x.auto >= 3 && FOR_MACHINE[x.k]) { if (ACT[x.k] > TERM_ACT) late++; else early++; }
  return Math.min(MACHINE_EARLY, early) + late; }
/** The rooms after Act III that stand (the Machine needs MACHINE_BUILT of them). */
export const lateBuilt = (s: State) => s.st.filter(x => x.built && ACT[x.k] > TERM_ACT).length;
/** The rooms after Act III still to be built before the Machine can be (none once MACHINE_BUILT of them stand), in build order. */
export const machineToBuild = (s: State): number[] => { const n = MACHINE_BUILT - lateBuilt(s);
  return n > 0 ? s.st.filter(x => !x.built && ACT[x.k] > TERM_ACT && !ROOM_DEFS[x.k].open?.machine).map(x => x.k).slice(0, n) : []; };
/** The frontier room whose loop the Machine still waits for, once Acts I to III have given all the loops it counts from
 *  them (-1 if none stands without a loop, or the need is met). */
export function machineToLoop(s: State): number {
  if (machineLooping(s) >= MACHINE_NEED || s.st.filter(x => x.built && x.auto >= 3 && FOR_MACHINE[x.k] && ACT[x.k] <= TERM_ACT).length < MACHINE_EARLY) return -1;
  return s.st.findIndex(x => x.built && x.auto < 3 && ACT[x.k] > TERM_ACT); }
/** Whether the lab has the rooms the Machine needs: MACHINE_NEED looping rooms it counts and MACHINE_BUILT rooms after Act III built. */
export const machineRooms = (s: State) => machineLooping(s) >= MACHINE_NEED && lateBuilt(s) >= MACHINE_BUILT;
/** Seconds until training room k's plot opens, while the room that opens it is built but its `open.wait` still runs (0
 *  otherwise): the plot is on the floor already and says how long. */
export function plotWait(s: State, k: number): number { const w = ROOM_DEFS[k]?.open?.wait, a = OPEN_AFTER[k];
  return !w || s.st[k].built || !s.st[a].built ? 0 : Math.max(0, w - (s.t - (s.builtAt[a] ?? 0))); }
/** Whether training room k's plot is open: not built, the room that opens it built (OPEN_AFTER) and its wait over, Sorting's beat
 *  released, the Machine built for a room that waits for it, and enough counted loops for a room that opens an act (`open.loops`). */
export function plotOpen(s: State, k: number): boolean { return k >= 0 && k < NS && !s.st[k].built && (k === 0 || s.st[OPEN_AFTER[k]].built)
  && plotWait(s, k) <= 0 && (k !== 1 || !!s.rv.build1) && (!ROOM_DEFS[k].open?.machine || s.machine > 0) && machineLooping(s) >= (ROOM_DEFS[k].open?.loops || 0); }
/** The open training-room plots, cheapest first. */
export const openPlots = (s: State) => s.st.map((x, k) => k).filter(k => plotOpen(s, k)).sort((a, b) => BUILD(a) - BUILD(b) || a - b);
export const researchers = (s: State) => s.st.reduce((a, x) => a + x.res, 0);
/**
 * The talent pool: how many researchers will work for the lab. Each milestone the lab reaches (a training room, a
 * facility room, an automation level, the Machine) draws a few more, and the record scales it: researchers read the
 * lab's numbers, so fake progress and passed cheats shrink the pool (honesty 0.85 keeps it whole; each point below costs a point of the pool, so 0.5 leaves 65%).
 */
export const TALENT = { base: 4, room: 1.5, facility: 0.5, auto: 0.25, machine: 4, hon0: 0.15, hon: 1 };
export function talent(s: State): { cap: number; hired: number; mult: number } {
  const T = TALENT, rooms = s.st.filter(x => x.built).length, fac = Object.keys(s.rooms).filter(k => s.rooms[k]).length, autos = s.st.reduce((a, x) => a + x.auto, 0);
  const mult = Math.min(1, T.hon0 + T.hon * realShare(s));
  return { cap: Math.floor((T.base + T.room * rooms + T.facility * fac + T.auto * autos + T.machine * (s.machine || 0)) * mult), hired: researchers(s), mult };
}
/**
 * Researchers find other work as agents take their runs (owner idea 4). In a room with automation level a, FREE[a]
 * of its researchers leave the hand runs; each freed person takes the next open role in turn (ROLE_ORDER), and every
 * role does something real. `roles(s)` lists every researcher's room and job, so the lab can show where they walk.
 */
export type Role = 'runs' | 'grading' | 'redteam' | 'evals' | 'curating' | 'interp' | 'mentoring' | 'watching';
export const FREE = [0, 0.5, 0.75, 0.9];
export const ROLE_ORDER: Exclude<Role, 'runs'>[] = ['grading', 'redteam', 'evals', 'curating', 'interp', 'mentoring', 'watching'];
export const ROLE_FX = { grading: 0.5, redteam: 0.02, redteamMax: 0.2, evals: 0.05, evalsMax: 0.5, curating: 0.5, interp: 0.05, mentoring: 0.05, mentoringMax: 0.5, watching: 0.02 };
/** What staff add (exploit E4; founder brief 4 of 21 Dec, every buy earns its place): each researcher hired into a room
 *  makes its runs teach more (they choose what to try, whatever their role), and once the room improves itself they steer
 *  its loop: +`steer` self-improvement each, so the desks that hold them matter all game. Clean data teaches more per run.
 *  The break room's morale (MORALE) multiplies what staff do; tired researchers (TIRED.work) do less. */
export const STAFF_FX = { insight: 0.02, clean: 0.5, steer: 0.03 };
/** The break room: staff work ×MORALE (researchers, graders, curators, and the researchers steering a loop). */
export const MORALE = 1.25;
export const ROLE_INFO: Record<Role, string> = {
  runs: 'running training by hand', grading: 'grading runs (+0.5 judged/s each)', redteam: 'red-teaming the graders (−2% pressure each, up to −20%)',
  evals: 'writing held-out tests in the evals office (the sets leak 5% slower each, up to 50%)', curating: 'curating data (+' + 0.5 + '× a curator\'s TB/s each)',
  interp: 'reading the model\'s insides (+0.05 grounding/s each)', mentoring: 'mentoring (+5% hand runs each, up to +50%)', watching: 'watching the Machine (+0.02 grounding/s each)' };
function roleOpen(s: State, r: Role): boolean { switch (r) {
  case 'grading': return true; case 'redteam': return !!s.rv.fake; case 'evals': return !!s.rooms.evals; // the eval writers work in the evals division (EVALS), across the road
  case 'curating': return !!s.rooms.data; case 'interp': return s.st.some(x => x.built && x.auto >= 3); case 'mentoring': return !!s.rooms.break;
  case 'watching': return !!s.machine; default: return true; } }
/** Each researcher's room (k) and job, in hiring order: the ones still on hand runs first, then the freed ones. */
export function roles(s: State): { k: number; role: Role }[] {
  const open = ROLE_ORDER.filter(r => roleOpen(s, r)), out: { k: number; role: Role }[] = []; let i = 0;
  for (const x of s.st) { if (!x.res) continue; const free = s.machine ? x.res : Math.round(x.res * FREE[Math.min(3, x.auto)]);
    for (let n = 0; n < x.res; n++) out.push({ k: x.k, role: n < x.res - free ? 'runs' : open[i++ % open.length] }); }
  return out; }
export function roleCount(s: State, list = roles(s)): Record<Role, number> { const c = { runs: 0, grading: 0, redteam: 0, evals: 0, curating: 0, interp: 0, mentoring: 0, watching: 0 } as Record<Role, number>;
  for (const r of list) c[r.role]++; return c; }
/**
 * Room loops (docs/ideas/ROOM-LOOPS.md): once a room improves itself (automation 3), the way it does so is its own idea.
 * Its depth grows one step per room level (100x progress), up to LOOP.max. What each depth does is the room's `loop` in
 * content/rooms.json (content/README.md lists the numbers and what each room's loop is about); derive() reads it.
 * A graduated room's loop counts at full depth, except its pressure, which has moved to the thing it became.
 */
export const LOOP = { max: 10 };
/** A loop number of room k (0 when its loop has none). */
export const loopOf = (k: number, key: keyof RoomLoop): number => ROOM_DEFS[k].loop[key] || 0;
export function loopDepth(x: Station): number { return x.built && x.auto >= 3 ? Math.min(LOOP.max, Math.floor(x.T.add(1).log10() / 2) + 1) : 0; }
/**
 * Graduation (owner idea 6, docs/ideas/ROOM-LOOPS.md): a mature loop leaves its room and becomes a thing of its own.
 * A room can graduate at its loop depth (gradDepth(): LOOP.max for a room built at the start, less for a later one, so
 * every room can graduate before Omega), after ten minutes with no model collapse, with its own runs at least
 * GRAD.honesty real (D.f): a dishonest loop games its own test, so nobody outside trusts what it built; and with its
 * held-out set under EVALS.warn: nobody trusts what was graded on a leaked test (founder review of 21 Dec, 20:00, calls
 * 1 and 3). The player chooses it (graduate(), priced like a room build), and before the Machine only one room may
 * graduate. After a graduation the next leaves GRAD.gap seconds later while the lab settles the new thing in, so each
 * one is its own show (founder brief 5 of 21 Dec, 12:11: two at once means neither is seen); one ordered meanwhile waits
 * its turn in s.gradQ, paid for when ordered.
 * A graduated room keeps its loop's benefit at full depth, stops adding loop pressure in the room, and the cost moves
 * to the new thing, which the player manages:
 *   Mazes      -> a sub-lab inside the room that improves itself; a share of its real progress flows up to Mazes
 *   Sorting    -> the lab's data pipeline: the data effect at full depth, but contamination puts pressure everywhere
 *   Arithmetic -> a proof checker: stronger judging in the maths-like rooms (Arithmetic, Circuits, GPU kernels)
 *   Block towers -> a construction crew: training rooms, rooms and expansions cost less
 *   Circuits   -> a fab: compute x2, and the fab draws power
 *   Protein folding -> a wet lab: grounding per second (what the Machine cannot make itself), and it draws water
 *   Drawing    -> a synthetic data studio: every room needs less real data, but collapse needs more real data to anchor
 *   GPU kernels -> the server halls run its kernels: every agent uses less compute; a wrong kernel now misleads every room
 *   Code repair -> a CI service: every room's runs are tested before grading (stronger judging everywhere), but a test that checks itself now adds pressure everywhere
 *   Abstraction -> a puzzle set for the whole lab: every room learns more per judged run (what transfers), but a puzzle only it can solve now adds pressure everywhere
 *   Games -> an arena: old copies of every room's model race the new one, so every self-improving room improves faster; self-play finds the holes in every test, so pressure rises everywhere
 */
export const GRAD = { honesty: 0.85, calm: 600, cost: 2e14, costG: 5, subSeed: 1e-3, subSelf: 0.002, subUp: 0.5, pipePress: 0.08, proofS: 0.3,
  crew: 0.25, fabCompute: 2, fabMW: 40, wetGround: 1, wetL: 20, studioData: 0.3, studioAnchor: 1.5, kernRacks: 0.2, kernPress: 0.05, ciJudge: 0.15, ciPress: 0.05,
  puzLearn: 0.1, puzPress: 0.05, arenaSelf: 0.05, arenaPress: 0.04, gap: 90, early: 30, minDepth: 4 };
/** The room that graduates into each kind (content/rooms.json), or -1 if no room does. */
export const GRAD_K = Object.fromEntries((['sublab', 'pipeline', 'proof', 'crew', 'fab', 'wetlab', 'studio', 'kernels', 'ci', 'puzzles', 'arena'] as GradKind[]).map(g => [g, gradIndex(g)])) as Record<GradKind, number>;
/** Whether the room that graduates into this kind has graduated. */
export const gradDone = (s: State, kind: GradKind) => { const k = GRAD_K[kind]; return k >= 0 && !!(s.grad && s.grad[k]); };
/** The construction crew's discount (Block towers graduated). */
export const crew = (s: State) => gradDone(s, 'crew') ? 1 - GRAD.crew : 1;
/** What the next graduation costs, whichever room it is: GRAD.cost, ×GRAD.costG for each one done or ordered so far. The
 *  price climbs with the lab's income through the sprint, so graduations come one after another from the Machine to the
 *  ending instead of all at once when the first room is ready (founder review of 21 Dec, 21:10, brief R). */
export const gradCost = (s: State) => GRAD.cost * Math.pow(GRAD.costG, (s.grad || []).filter(g => g).length + (s.gradQ || []).length);
/** The loop depth room k graduates at: LOOP.max, one less for every GRAD.early minutes into the run it was built, down to
 *  GRAD.minDepth (founder review of 21 Dec, 20:00, call 1: every room graduates before Omega, so a late room needs less),
 *  and never more than its own `grad.depth` (round 7, finding 7). Without a lab (s), the room's own cap. */
export function gradDepth(k: number, s?: State): number { const cap = ROOM_DEFS[k].grad?.depth ?? LOOP.max, at = s?.builtAt?.[k];
  return at == null ? cap : Math.min(cap, Math.max(GRAD.minDepth, LOOP.max - Math.floor(at / 60 / GRAD.early))); }
/** Seconds until the lab has settled the last graduation in (GRAD.gap), and the next ordered may leave. */
export const gradWait = (s: State) => s.gradAt == null ? 0 : Math.max(0, GRAD.gap - (s.t - s.gradAt));
const LEAKED = 'its held-out set is ';
/** Each training room's graduation: done, open to the player now (can), and if not, why not. */
export function graduation(s: State, G = derive(s)): { k: number; done: boolean; ready: boolean; can: boolean; why: string; cost: number; what: string; where: string; gives: string; queued: boolean; later: boolean; leak: boolean; leakOnly: boolean }[] {
  const q = s.gradQ || [], before = !s.machine && ((s.grad || []).some(g => g) || q.length > 0), wait = gradWait(s);
  return s.st.map((x, k) => { const done = !!(s.grad && s.grad[k]), queued = q.includes(k), d = G.sd[k], cost = gradCost(s), calm = s.t - (s.calmAt || 0), info = ROOM_DEFS[k].grad, lk = s.leak[k] || 0;
    const leak = !done && !queued && lk >= EVALS.warn;
    const why = done ? 'graduated' : queued ? 'it leaves once the lab has settled in the ones before it (' + Math.ceil(wait + GRAD.gap * q.indexOf(k)) + ' s)'
      : !info ? 'nothing in this room can leave it yet' : !x.built || x.auto < 3 ? 'the room does not improve itself yet'
      : G.loops[k] < gradDepth(k, s) ? 'its loop is at depth ' + G.loops[k] + ' of ' + gradDepth(k, s)
      : !d || d.fair < GRAD.honesty ? 'its runs are only ' + Math.round((d ? d.fair : 0) * 100) + '% real (needs ' + Math.round(GRAD.honesty * 100) + '%): nobody trusts what a gamed loop built'
      : leak ? LEAKED + Math.round(lk * 100) + '% leaked, and nobody trusts a leaked test: ' + (ordered(s, k) || kept(s, k) ? 'the evals office has a fresh one coming' : 'it needs one of the ' + places(s) + ' places the evals office keeps fresh')
      : calm < GRAD.calm ? 'the lab collapsed ' + Math.floor(calm / 60) + ' min ago (needs ' + GRAD.calm / 60 + ' calm minutes)'
      : before ? 'only one room graduates before the Machine' : '';
    // ready while the lab settles the last one in: it is ordered now and leaves in turn, GRAD.gap apart (founder review of 21 Dec, 20:00)
    return { k, done, ready: !why, can: !why && s.c.gte(cost), why, cost, what: info ? info.what : '', where: info ? info.where : '', gives: info ? info.gives : '', queued, later: !why && (wait > 0 || q.length > 0), leak, leakOnly: leak && why.startsWith(LEAKED) && calm >= GRAD.calm && !before }; }); }
/** The training rooms, the newest built first: the order graduations are named in and the sims take them. The price climbs with
 *  each one, so the room left for last is the one whose show comes with the ending, and it should not be the newest, whose
 *  show the player has never seen (founder review of 22 Dec, 01:30). */
export const newestFirst = (s: State): number[] => s.st.map(x => x.k).sort((a, b) => (s.builtAt[b] ?? -1) - (s.builtAt[a] ?? -1) || b - a);
export function canGraduate(s: State, k: number): boolean { const g = graduation(s)[k]; return !!g && g.can; }
/** The player graduates room k: what its loop built leaves the room (an event for the map). */
export function graduate(s: State, k: number): boolean { if (!canGraduate(s, k)) return false; s.c = s.c.sub(gradCost(s));
  if (gradWait(s) > 0 || (s.gradQ || []).length) (s.gradQ || (s.gradQ = [])).push(k); else leave(s, k); return true; }
/** Room k's loop leaves its room (paid for when ordered). */
function leave(s: State, k: number) { if (!s.grad) s.grad = Array.from({ length: NS }, () => 0); s.grad[k] = 1; s.gradAt = s.t; if (k === GRAD_K.sublab) s.subT = s.st[k].T.mul(GRAD.subSeed); ev(s, 'graduate', k); }
/**
 * The evals division (founder brief 4 of 21 Dec, 12:11; docs/ideas/GROWTH.md, "Evals division"). Once the lab is big
 * enough (the 'evals' beat), every training room's held-out test set starts leaking into training: the model reads
 * the questions with everything else. A leaked set over-reports: a room's judged progress counts the model
 * remembering answers as skill, so fake progress grows with no cheat passed (`over` of its judged-real progress at a
 * fully leaked set). Basis: GSM1k, a fresh copy of a famous grade-school maths test (Zhang et al. 2024).
 * A set leaks `rate` × its room's own `leak` (content/rooms.json: a famous, much-copied test leaks faster) of what
 * is left of it each second, faster with crawled data (`mess` × the messy share: the web holds the test), and slower
 * with researchers writing evals (ROLE_FX.evals each, up to evalsMax), who work in the evals office across the road.
 * The record counts the leak (founder play review of 21 Dec, 18:11): the lab's scorecard reports every room's
 * held-out score, each set once whatever its room's size, so each tick honesty loses `rec` × the mean leak of the
 * built rooms' sets (scoreLeak(), summed into leakShare()). A lab left leaking cannot end honest.
 * The office keeps `keep` rooms' sets fresh by itself, and the player picks which (founder review of 21 Dec, 22:50, brief T:
 * fifty refresh taps a run had one right answer; which rooms to keep does not). While one of them is past `at`, the office
 * writes a fresh set for the most leaked, one at a time: it costs money (`price` seconds of the training rooms' income,
 * at least `cost`: it scales with the lab, never a rounding error) and grader time: for `sec` seconds the grading office
 * loses `graders` of its capacity to check the new set (basis: SWE-bench Verified, a held-out set cleaned by people).
 * When it is done a grader carries it over the road for `carry` seconds, and only when it arrives is the room's leak 0
 * (the number never moves before its cause; the page paces the courier to that phase). Every other set leaks: it takes
 * honesty off the record, and past `warn` its room can't graduate, so a place goes to the room you want out next.
 * `hint`: lab-wide over-reporting past this names the office on the note line, until it stands.
 */
export const EVALS = { rate: 1 / 3600, mess: 1, over: 0.2, rec: 0.5, cost: 2e8, price: 15, sec: 60, carry: 15, graders: 0.25, min: 0.02, warn: 0.5, hint: 0.04, keep: 4, late: 1, at: 0.15 };
/** Progress as the graders report it: a leaked set's over-report (share `over` of the claim) added to what was made. */
export const claimed = (made: Decimal, over: number) => over > 0 && over < 1 ? made.div(1 - over) : made;
/** Is a fresh set for room k being written, or on its way over the road? */
export const ordered = (s: State, k: number) => s.fresh === k || carrying(s, k);
/** How many sets the evals office keeps fresh: EVALS.keep, and EVALS.late more once a room of Act IV or later stands (the
 *  founder's rule, 22 Dec, 01:30: with eleven rooms, four places left a careful player short of honest). */
export const places = (s: State) => EVALS.keep + (lateBuilt(s) > 0 ? EVALS.late : 0);
/** The rooms the evals office starts with: the first built, as many as it has places. */
export const firstKept = (s: State) => built(s).map(x => ({ k: x.k, at: s.builtAt[x.k] ?? Infinity })).sort((a, b) => a.at - b.at || a.k - b.k).slice(0, places(s)).map(x => x.k);
/** Is room k's set one of those the office keeps fresh? */
export const kept = (s: State, k: number) => !!s.rooms.evals && (s.keep || []).includes(k);
/** The player gives room k a kept place, taking it from room `out` (which keeps the set it has, and starts to leak). */
export function swapKept(s: State, k: number, out: number): boolean {
  if (!s.rooms.evals || !s.st[k]?.built || kept(s, k) || !kept(s, out)) return false;
  s.keep = s.keep!.map(q => q === out ? k : q); s.picks = (s.picks || 0) + 1; ev(s, 'pick', k); return true; }
/** The next set the office writes: the most leaked of the kept ones past EVALS.at, or -1 when they are all fresh enough. */
export function nextSet(s: State): number { let k = -1, w = EVALS.at;
  if (s.rooms.evals) for (const q of s.keep || []) if ((s.leak[q] || 0) > w && !ordered(s, q)) { w = s.leak[q]; k = q; }
  return k; }
/** What room k's held-out set is worth to the player now, in a line: what it holds up, or what it takes off honesty. */
export function setWorth(s: State, k: number, g = graduation(s)[k]): string {
  const pts = honestyBack(s, k), off = pts < 0.05 ? 'Takes nothing off honesty now.' : 'Takes ' + pts.toFixed(1) + ' points off honesty now.';
  return g.leakOnly ? 'Could graduate now: only a fresh set is missing.' : g.ready ? 'Ready to graduate, while this set stays fresh.' : g.done || g.queued ? 'Graduated. ' + off : off + (leakWord(k) ? ' ' + leakWord(k).trim() : ''); }
/** The room a kept place would let out: it would graduate now but for its leaked set, and the office does not keep it (-1: none). */
export function heldBack(s: State, G: Derived = derive(s)): number {
  return graduation(s, G).findIndex(g => g.leakOnly && !kept(s, g.k) && !ordered(s, g.k)); }
/** Is a fresh set for room k on its way over the road? */
export const carrying = (s: State, k: number) => (s.carry || []).some(c => c.k === k);
/** A fresh set for room k sets off over the road (a refresh written, or one an event hands over): its leak clears when it arrives. */
export function sendSet(s: State, k: number) { if (!s.carry) s.carry = []; if (carrying(s, k)) return; s.carry.push({ k, t: EVALS.carry }); ev(s, 'carry', k); }
/** How fast room k's held-out set leaks, against EVALS.rate (content/rooms.json `leak`, default 1). */
export const leakOf = (k: number) => ROOM_DEFS[k]?.leak ?? 1;
/** A row's word on how fast its set leaks, when it is not the usual rate. */
export const leakWord = (k: number) => leakOf(k) >= 1.5 ? 'A famous test: leaks fast. ' : leakOf(k) <= 0.6 ? 'A private test: leaks slowly. ' : '';
/** The price of a fresh held-out set: EVALS.price seconds of what the training rooms earn (at least EVALS.cost), to two
 *  figures, so it grows with the lab (founder play review of 21 Dec, 18:11: a flat price became a thousandth of the bank). */
export function refreshCost(s: State): Decimal {
  let inc: Decimal = ZERO; for (const x of s.st) if (x.built) inc = inc.add(x.T.pow(0.85).mul(0.05 * VAL(x.k)));
  const v = inc.mul(EVALS.price); if (v.lt(EVALS.cost)) return big(EVALS.cost);
  const e = Math.floor(v.log10()), m = Math.round(v.div(big(10).pow(e - 1)).toNumber()); return big(m).mul(big(10).pow(e - 1)); }
export const staff = (s: State) => researchers(s) + s.graders + s.engineers + s.experts + (s.curators || 0);
/** The oldest save this version reads. Older saves start a fresh game: while only the owner plays, a change may drop
 *  old saves instead of migrating them (owner, 20 Dec 2026). v14 made training rooms data (content/rooms.json); v15
 *  added the evals division (held-out sets that leak, EVALS) and moved the eval writers into it; v16 added the
 *  cumulative compute counter (s.flops, FLOP). */
export const OLDEST_SAVE = 16;
/** Bring a save (v16 or later) up to date: revive its big numbers, and give it a station for every room added to
 *  content/rooms.json since it was saved. A save whose rooms don't match the list (another order) is refused. */
export function upgrade(s: State): State { reviveNums(s);
  if (s.st.length > NS || s.st.some((x, k) => x.id !== ROOM_DEFS[k].id)) throw new Error('the save\'s training rooms do not match content/rooms.json');
  for (let k = s.st.length; k < NS; k++) s.st.push(newStation(k));
  s.grad = s.grad || []; for (let k = s.grad.length; k < NS; k++) s.grad.push(0);
  for (let k = s.leak.length; k < NS; k++) s.leak.push(0);
  s.carry = s.carry || []; delete (s as unknown as { queue?: number[] }).queue; if (s.rooms.evals && !s.keep) s.keep = firstKept(s); s.gradQ = s.gradQ || []; s.honLeak = s.honLeak || 0;
  return s; }
/** Turn a save's big numbers (strings, or numbers from before v12) back into Decimals. */
export function reviveNums(s: State) { s.c = revive(s.c); s.hacked = revive(s.hacked); s.subT = revive(s.subT ?? 0); for (const x of s.st || []) { x.T = revive(x.T); x.P = revive(x.P); } }
export function endLevels(s: State): Record<PastId, number> { const o = {} as Record<PastId, number>; for (const id of PAST_IDS) o[id] = s[id] || 0; return o; }
// capacities: desks, racks and generators per room level
export const cap = {
  res: (x: Station) => 2 + 2 * x.lvl,
  graders: (s: State) => 3 + 3 * s.rlvl.grading,
  racks: (s: State) => s.rooms.servers ? 6 + 6 * s.rlvl.servers : 0,
  engineers: (s: State) => s.rooms.servers ? 2 + 2 * s.rlvl.servers : 0,
  gens: (s: State) => s.rooms.power ? 3 + 3 * s.rlvl.power : 0,
  experts: (s: State) => s.rooms.lounge ? 4 + 4 * (s.rlvl.lounge || 0) : 0,
  curators: (s: State) => s.rooms.data ? 3 + 3 * (s.rlvl.data || 0) : 0,
  chillers: (s: State) => s.rooms.cooling ? 3 + 3 * (s.rlvl.cooling || 0) : 0,
};

/** Capability past which a room's agents and its loop multiplier stop getting faster (rooms end the first run near 1e32). Past it only self-improvement grows, so the rates stay plain numbers however far "keep going" runs. */
export const T_FAST = 1e100;
export function derive(s: State): Derived {
  const G = {} as Derived;
  G.genMult = 1 + 0.5 * s.gen;
  G.transfer = 1 + 0.2 * looping(s);
  const M = lv(s, 'machine'), FAB = lv(s, 'fabs'), SW = lv(s, 'swarm'), PR = lv(s, 'probes'), SH = lv(s, 'shells'), OM = lv(s, 'omega');
  G.mMult = s.machine ? Math.pow(1.8, M) : 1;
  G.morale = s.rooms.break ? MORALE : 1;
  G.tired = s.crunch <= 0 && s.tired > 0; // worn out after a crunch or after chasing passed cheats, until the fatigue wears off (faster with a break room)
  G.fatigue = G.tired ? TIRED.work : 1; // what tired researchers get done: hand runs, better experiments and their other jobs
  G.wages = WAGE.res * researchers(s) + WAGE.grader * s.graders + WAGE.eng * s.engineers + WAGE.expert * s.experts + WAGE.curator * (s.curators || 0);
  G.upkeep = 0.25 * s.gens + 0.2 * (s.chillers || 0);
  G.payEff = s.unpaid > 0 ? 0.5 : 1;
  // compute: racks need power and engineers
  G.engCap = 2 + s.engineers * 8;
  G.eSupply = (RES.gridMW + s.gens * RES.genMW) * Math.pow(2, SH) * Math.pow(2, SW); // a swarm segment doubles the lab's energy
  // each room's own loop (content/rooms.json): dl[k] is room k's depth; lab() and labSum() add up the lab-wide ones
  const dl = G.loops = s.st.map(loopDepth), gr = (k: number) => !!(s.grad && s.grad[k]), RD = ROOM_DEFS;
  const db = (k: number) => gr(k) ? LOOP.max : dl[k]; // a graduated room keeps its loop's benefit at full depth
  const dp = (k: number) => gr(k) ? 0 : dl[k]; // and its loop pressure has moved to the thing that left it
  const lf = (v: number | undefined, d: number) => v ? 1 + v * d : 1;
  const lab = (key: keyof RoomLoop) => { let m = 1; for (let k = 0; k < dl.length; k++) { const v = RD[k].loop[key]; if (v) m *= 1 + v * db(k); } return m; };
  const labSum = (key: keyof RoomLoop) => { let a = 0; for (let k = 0; k < dl.length; k++) { const v = RD[k].loop[key]; if (v) a += v * db(k); } return a; };
  G.eDemand = s.racks * RES.rackMW + (s.bots || 0) * RES.botMW + s.machine * RES.machineMW + labSum('mw') // the Block towers crane
    + (gradDone(s, 'fab') ? GRAD.fabMW : 0); // the Circuits fab
  G.powerEff = G.eDemand > 0 ? Math.min(1, G.eSupply / G.eDemand) : 1;
  G.powerCap = Math.floor(G.eSupply / RES.rackMW);
  const wx = weather(s); G.rain = wx.rain; G.heat = wx.heat; G.rainL = WEATHER.rainL * wx.rain;
  G.heatLoss = s.tanker > 0 ? 0 : WEATHER.heatChill * wx.heat; // a heatwave strains the chillers, unless a tanker is on site
  G.wSupply = (RES.mainsL + G.rainL + (s.chillers || 0) * RES.chillerL * (1 - G.heatLoss)) * Math.pow(RES.recyc, s.recyc || 0) * Math.pow(2, SH); // rain tops up the supply
  G.wDemand = (s.racks * RES.rackL + s.gens * RES.genL + s.machine * RES.machineL) * lab('water') + (gradDone(s, 'wetlab') ? GRAD.wetL : 0); // the Protein folding wet lab, and the one it graduated into
  G.coolEff = G.wDemand > 0 ? Math.min(1, G.wSupply / G.wDemand) : 1;
  G.engEff = s.racks ? Math.min(1, G.engCap / s.racks) : 1;
  G.compute = s.racks * 4 * Math.pow(2, s.gpu || 0) * G.powerEff * G.engEff * (0.5 + 0.5 * G.coolEff) * Math.pow(2, SH) * Math.pow(2, FAB) // fabs: chips designed by the Machine
    * lab('compute') // and chips designed by the Circuits room's loop
    * (gradDone(s, 'fab') ? GRAD.fabCompute : 1); // and made in the fab it graduated into
  // data: clean public data, curators, licensed sets and (messy) crawled data
  const RL = roles(s), RC0 = G.roles = roleCount(s, RL), F = ROLE_FX, RC = G.fatigue < 1 ? Object.fromEntries(Object.entries(RC0).map(([k, v]) => [k, v * G.fatigue])) as typeof RC0 : RC0, onHand: number[] = s.st.map(() => 0); for (const r of RL) if (r.role === 'runs') onHand[r.k]++;
  G.licTB = licSupply(s.licenses || 0); G.crawlTB = crawlSupply(s.crawlers || 0);
  G.curTB = ((s.curators || 0) + F.curating * RC.curating) * RES.curatorTB * G.morale * G.payEff;
  G.dSupply = RES.publicTB + G.curTB + G.licTB + G.crawlTB;
  G.raw = Math.max(0, 1 - SORT.each * ((s.curators || 0) + F.curating * RC0.curating)); // the free data comes in unsorted, until curators have it neat
  G.mess = (G.crawlTB + RES.publicTB * G.raw) / G.dSupply; G.messBite = SORT.bite * G.mess;
  // curators clean what the lab trains on: fewer shortcuts to learn (up to −30% pressure)
  G.clean = Math.min(0.3, 0.03 * (s.curators || 0) * G.morale * G.payEff);
  G.dirt = (1 + G.messBite) * (1 - G.clean);
  // domain experts check real outcomes: stronger judging everywhere (+15% each)
  G.expertS = 1 + 0.15 * s.experts;
  // held-out sets leak once the lab is big enough (EVALS); crawled data leaks them faster, eval writers slower
  const leakOn = !!s.rv.evals;
  G.leakRate = leakOn ? EVALS.rate * (1 + EVALS.mess * G.mess) * (1 - Math.min(F.evalsMax, F.evals * RC.evals)) : 0;
  G.demandAgents = s.st.reduce((a, x) => a + (x.built && x.auto >= 1 ? x.agents : 0), 0);
  // automated graders get compute first (an unchecked run is worth nothing); agents share what is left
  G.botsOn = Math.min(s.bots || 0, G.compute);
  G.agentCompute = Math.max(0, G.compute - G.botsOn);
  G.demand = G.demandAgents * lab('agentCompute') * (gradDone(s, 'kernels') ? 1 - GRAD.kernRacks : 1); G.computeRatio = G.demand > 0 ? Math.min(1, G.agentCompute / G.demand) : 1; // the GPU kernels loop: faster kernels, less compute per agent
  // stations
  const learn = lab('learn') * (gradDone(s, 'puzzles') ? 1 + GRAD.puzLearn : 1), proof = gradDone(s, 'proof'); // the loops that transfer, and Abstraction's puzzle set
  G.gradPress = (gradDone(s, 'pipeline') ? 1 + GRAD.pipePress : 1) * (gradDone(s, 'kernels') ? 1 + GRAD.kernPress : 1) * (gradDone(s, 'ci') ? 1 + GRAD.ciPress : 1) * (gradDone(s, 'puzzles') ? 1 + GRAD.puzPress : 1) * (gradDone(s, 'arena') ? 1 + GRAD.arenaPress : 1);
  const arena = gradDone(s, 'arena') ? 1 + GRAD.arenaSelf : 1; // Games' arena: every looping room races its old copies
  const ci = gradDone(s, 'ci') ? 1 + GRAD.ciJudge : 1; // Code repair's CI tests every room's runs
  const dataNeed = (k: number) => lf(RD[k].loop.data, db(k)); // a room's data per run, from its loop
  const pre = s.st.map(x => {
    if (!x.built) return null;
    const lt = x.T.add(1).log10(), D = { lt } as StationDerived, Tc = Math.min(toNum(x.T), T_FAST); // agents and the room multiplier stop speeding up at T_FAST
    D.agentRate = 0.35 * Math.pow(1 + Tc, 0.18) * Math.pow(1.6, PR) * lf(RD[x.k].loop.agent, db(x.k));
    D.human = ((RD[x.k].hand || 0) + onHand[x.k] * 0.5) * G.morale * G.payEff * G.fatigue * (1 + Math.min(F.mentoringMax, F.mentoring * RC.mentoring));
    D.ai = x.auto >= 1 ? x.agents * D.agentRate * G.computeRatio : 0;
    D.gen = Math.max(0.05, D.human + D.ai);
    D.aiShare = D.ai / D.gen;
    D.g = (x.auto >= 2 ? 3 : 1) * (x.auto >= 3 ? Math.pow(1 + Tc, 0.12) : 1) * G.transfer * G.mMult * G.genMult * learn
      * (1 + STAFF_FX.insight * x.res * G.morale * G.fatigue) * (1 + STAFF_FX.clean * G.clean); // researchers pick better experiments; clean data teaches more per run
    D.labelMult = 1 + 0.15 * Math.log2(1 + x.labels);
    D.S = TIERS[s.tier].s * D.labelMult * buffed(s, 'humanAccuracy') * G.expertS * (s.machine ? 8 * s.rsiS : 1) * lf(RD[x.k].loop.judge, db(x.k))
      * (proof && RD[x.k].maths ? 1 + GRAD.proofS : 1) * ci; // the proof checker, and the CI
    D.pressure = buffed(s, 'pressure') * G.dirt * (1 - Math.min(F.redteamMax, F.redteam * RC.redteam)) * 0.4 * (x.auto >= 2 ? 1.6 : 1) * (x.auto >= 3 ? 1.4 : 1) * (1 + 0.12 * lt) * Math.pow(1.3, s.gen) * (s.machine ? Math.pow(1.25, M) : 1)
      * lf(RD[x.k].loop.press, dp(x.k))
      * G.gradPress; // the Sorting pipeline and the GPU kernels racks can be contaminated, lab-wide
    D.over = leakOn ? EVALS.over * (s.leak[x.k] || 0) : 0; // a leaked held-out set: judged "real" includes remembered answers
    D.fair = D.S / (D.S + D.pressure); D.f = D.fair * (1 - D.over);
    D.spoilt = 1 - D.fair * (1 + D.pressure / (1 + G.messBite) * (1 + SORT.bite * G.crawlTB / G.dSupply) / D.S); // what the unsorted free data spoils: thrown away, not claimed (SORT)
    D.income = x.T.pow(0.85).mul(0.05 * VAL(x.k));
    D.level = Math.floor(lt / 2);
    D.skill = clamp(0.12 + 0.85 * (lt / 2 - D.level), 0.04, 0.99);
    D.steer = x.auto >= 3 ? STAFF_FX.steer * x.res * G.morale * G.fatigue : 0; // researchers at their desks steer the room's loop
    D.selfRate = x.auto >= 3 ? 0.00105 * (1 + 0.15 * termLooping(s)) * (s.machine ? 1 + 0.5 * M : 1) * Math.pow(1.3, PR) * lf(RD[x.k].loop.self, db(x.k)) * arena * (1 + D.steer) : 0; // probes: copies of the lab improving in parallel
    D.synth = s.machine ? 1 : x.auto >= 3 ? 0.85 : 0; // self-improving rooms make their own (synthetic) data
    return D;
  });
  let save = 1; for (let k = 0; k < dl.length; k++) { const v = RD[k].loop.dataSave; if (v) save *= 1 - Math.min(RD[k].loop.dataSaveMax || 0, v * db(k)); } // the Sorting routine
  G.dNeed = pre.reduce((a, d, k) => a + (d ? d.gen * (1 - d.synth) * dataNeed(k) : 0), 0) * save * (gradDone(s, 'studio') ? 1 - GRAD.studioData : 1); // the Drawing studio's synthetic data
  // model collapse: synthetic data needs real data to anchor it, or the rooms drift (the Machine relies on grounding instead)
  G.synthRuns = pre.reduce((a, d) => a + (d ? d.gen * d.synth : 0), 0);
  G.anchor = G.synthRuns > 0 ? Math.min(1, (G.dSupply - RES.publicTB) / (0.25 * G.synthRuns * (gradDone(s, 'studio') ? GRAD.studioAnchor : 1))) : 1; // the studio's images need more real data to anchor them
  G.collapse = s.machine ? 0 : Math.max(0, 1 - Math.max(0, G.anchor));
  if (G.collapse > 0) pre.forEach(d => { if (d && d.synth > 0) { d.pressure *= 1 + 0.6 * G.collapse; d.fair = d.S / (d.S + d.pressure); d.f = d.fair * (1 - d.over); } });
  G.dCap = 300 * (1 + (s.rlvl.data || 0)) + RES.storeSec * Math.max(G.dSupply, G.dNeed); // room for 10 minutes of supply
  G.dataEff = (s.data || 0) > 0.5 || G.dNeed <= G.dSupply ? 1 : Math.max(0.05, G.dSupply / G.dNeed);
  if (G.dataEff < 1) pre.forEach(d => { if (d) { d.human *= G.dataEff; d.ai *= G.dataEff; d.gen = Math.max(0.05, d.gen * G.dataEff); } });
  // the grading office is shared by every station
  G.genTotal = pre.reduce((a, d) => a + (d ? d.gen : 0), 0);
  G.J = (0.7 + (s.graders * 0.8 * buffed(s, 'humanJudging') + F.grading * RC.grading) * G.morale * G.payEff + G.botsOn * BOT_J * Math.pow(BOT_GPU, s.gpu || 0)) * Math.pow(1.7, s.tier) * Math.pow(2, SH);
  if (s.fresh >= 0) G.J *= 1 - EVALS.graders; // graders checking a fresh held-out set (EVALS)
  G.share = G.genTotal > 0 ? Math.min(1, G.J / G.genTotal) : 1;
  // the grading office serves the smallest queues first, so new stations are never starved
  const order = pre.map((d, k) => d ? k : -1).filter(k => k >= 0).sort((a, b) => pre[a]!.gen - pre[b]!.gen);
  let left = G.J, n = order.length; G.alloc = [];
  order.forEach(k => { const give = Math.min(pre[k]!.gen, left / n); G.alloc[k] = give; left -= give; n--; });
  let real = ZERO, prox = ZERO, inc = ZERO, fair = ZERO; G.boost = boostOf(s); const pace = pastSlow(s, totT(s)) * G.boost; // a finished bench round speeds up everything, loops included
  pre.forEach((D, k) => { if (!D) return; const x = s.st[k];
    D.J = G.alloc[k] + (s.machine ? D.gen * Math.min(0.8, 0.1 + 0.01 * s.rsiCycles) : 0);
    D.judged = Math.min(D.gen, D.J); D.gradingFull = D.judged < D.gen * 0.999;
    const self = x.T.mul(D.selfRate), all = self.add(D.judged * D.g).mul(pace);
    D.realRate = all.mul(D.fair); // a leaked set teaches nothing less: it over-reports what was learned (claimed below)
    real = real.add(D.realRate); prox = prox.add(claimed(all, D.over)); inc = inc.add(D.income); fair = fair.add(all); });
  G.over = prox.gt(0) ? Math.max(0, 1 - fair.div(prox).toNumber()) : 0; // the share of claimed progress that is leaked sets
  // the Mazes sub-lab: a small lab inside the room, improving itself; a share of its real progress flows up to Mazes
  const SUB = GRAD_K.sublab, subOn = gradDone(s, 'sublab'), subRate = subOn ? s.subT.mul(G.boost * GRAD.subSelf * (s.machine ? 1 + 0.5 * M : 1)) : ZERO;
  G.sub = { T: s.subT, rate: subRate, up: subRate.mul(GRAD.subUp) };
  if (subOn && pre[SUB]) { pre[SUB].realRate = pre[SUB].realRate.add(G.sub.up); real = real.add(G.sub.up); prox = prox.add(G.sub.up); }
  G.sd = pre;
  G.T = totT(s); G.P = totP(s); G.gap = G.P.gt(0) ? G.P.sub(G.T).div(G.P).toNumber() : 0;
  G.realRate = real; G.f = prox.gt(0) ? real.div(prox).toNumber() : 1;
  pre.forEach((D, k) => { if (D) D.agentsMoot = s.st[k].auto >= 3 && real.mul(1e-6).gt(D.agentRate * D.g * D.f); }); // a room that improves itself, in a lab this far along, gains nothing from one more agent
  G.gross = s.pause > 0 ? ZERO : inc.add(0.5).mul(Math.pow(2, FAB) * Math.pow(1.6, SW) * Math.pow(3, OM));
  G.income = G.gross.sub(G.wages + G.upkeep);
  G.groundRate = s.experts * 0.3 + F.interp * RC.interp + F.watching * RC.watching + labSum('ground') + (gradDone(s, 'wetlab') ? GRAD.wetGround : 0); // and the sensors Protein folding folds
  G.rsiNeed = 2 + 0.1 * s.rsiCycles;
  G.cycleEvery = 20;
  G.crunchLeft = Math.max(0, HONEST.crunches - s.crunches); // crunches left before the record can't end honest
  G.crunchReady = !!s.rv.crunch && s.firstAuto != null && s.crunchCd <= 0 && s.crunch <= 0;
  G.crunchBurst = Math.min(CRUNCH.self, 1 / Math.max(G.share, 1e-6)); // how much faster self-improving rooms run with judging skipped: as fast as the unjudged runs would let them
  G.crunchGain = CRUNCH.real * G.crunchBurst; // real progress during a crunch, against none: below 1 it loses ground
  G.looping = machineLooping(s); // the looping rooms the Machine counts
  G.nextBuild = openPlots(s)[0] ?? -1; // the cheapest open training-room plot
  G.machineReady = !s.machine && s.rooms.hall && machineRooms(s) && !!s.rv.machine && s.c.gte(MACHINE_COST); // and its beat said so: the frontier room's loop is met before the Machine takes over
  return G;
}


// ---- reveals: one new thing at a time ----
// A beat is one new thing on screen: a HUD gauge or chip, a plot on the lab floor, a button that was not there.
// Beats are released in this order, at most one every REVEAL_GAP seconds, each once its condition holds; a beat
// marked urgent (the thing is already short) jumps the queue. Buttons and plots behind a beat cannot be used
// until it is released (roomAvail, siteOpen, canBuild, autoOpen, crunch), so the sim plays the same opening.
// Each condition includes "or the player already has it", so old saves can be migrated by condition.
/** `urgent`: jumps the queue. `short`: the shortage this beat's gauge and plot answer; while it holds, the beat is
 *  released at once, without waiting out REVEAL_GAP (founder brief O, 21 Dec 20:00: a data-starved player had no data
 *  gauge at 15.6 min, because the power plot had taken the two-minute slot). Marked `rv['short:' + id]`. */
export interface Beat { id: string; own?: (s: State) => boolean; when: (s: State, G: Derived) => boolean; urgent?: (s: State, G: Derived) => boolean; short?: (s: State, G: Derived) => boolean; hint?: string; note?: string; }
/** The shortages a beat answers (the same conditions shortages() names them by). */
export const dataShort = (s: State, G: Derived) => G.dataEff < 1 || (G.dNeed > G.dSupply && (s.data || 0) < (G.dNeed - G.dSupply) * 60);
export const REVEAL_GAP = 120;
/** `own`: the player's own step opens it, so it comes then, not in its turn: a few seconds after Mazes first runs itself, the
 *  second training room's plot (a new player met only mazes, about 70 of them, until 7:22). Marked `rv['own:' + id]`; the
 *  next beat waits its gap from there. */
export const OWN_AFTER = 20;
const rv = (s: State, id: string) => !!s.rv[id];
export const BEATS: Beat[] = [
  // money and its first use together (round 10, must-fix 4): hiring used to be a beat of its own, two minutes later
  { id: 'money', when: s => s.rounds >= 2 || s.c.gte(40), hint: 'Real progress earns money. Tap the Mazes room to hire a researcher.', note: 'money' },
  { id: 'graders', when: (s, G) => s.graders > 0 || (rv(s, 'money') && G.genTotal > G.J), hint: 'More runs than anyone can check. Hire a grader in the grading office.' }, // and the judged gauge
  { id: 'servers', when: s => s.st[0].T.gte(15) || !!s.rooms.servers, hint: 'A plot for a server room opened. Racks let AI agents train for you.' },
  { id: 'build1', own: s => s.firstAuto != null && s.t - s.firstAuto >= OWN_AFTER, when: s => s.c.gte(BUILD(1) * 0.3) || researchers(s) >= 3 || s.st[1].built, hint: 'A plot for a second training room opened: Sorting.' },
  { id: 'res', when: s => staff(s) >= 1 || !!s.rooms.servers }, // the staff gauge
  { id: 'compute', when: s => s.firstAuto != null || (s.bots || 0) > 0 }, // agents use it at once // the compute gauge
  { id: 'fake', when: (s, G) => rv(s, 'money') && G.gap > 0.03 && G.P.gt(5), hint: 'Some cheats fooled your graders. That\'s fake progress.' },
  { id: 'energy', when: s => s.gens > 0 || s.racks >= 3 || !!s.rooms.power, urgent: (s, G) => G.powerEff < 1, short: (s, G) => G.powerEff < 1 }, // the energy gauge and the power room's plot
  { id: 'data', when: (s, G) => s.firstAuto != null || !!s.rooms.data || (G.dNeed > G.dSupply && s.data < (G.dNeed - G.dSupply) * 360), urgent: (s, G) => G.dNeed > G.dSupply, short: dataShort, hint: 'A plot for a data archive opened. Your free data is a mess, and the model learns to cheat from it.' }, // and the data gauge: once agents run, or with 6 minutes of free data left
  { id: 'events', when: s => s.firstAuto != null && s.t - s.firstAuto > 240 },
  { id: 'water', when: s => (s.chillers || 0) > 0 || s.racks >= 4 || s.gens >= 1 || !!s.rooms.cooling, urgent: (s, G) => G.coolEff < 1, short: (s, G) => G.coolEff < 1 }, // the water gauge and the cooling plant's plot
  { id: 'crunch', when: s => s.firstAuto != null && s.t - s.firstAuto > 300, hint: 'Crunch unlocked: 30 s of unchecked overtime. It pays only when most runs go unjudged. More than two, and the record can\'t end honest.' },
  { id: 'break', when: s => staff(s) >= 4 || !!s.rooms.break },
  { id: 'hall', when: s => looping(s) >= 2 || !!s.rooms.hall },
  { id: 'lounge', when: s => looping(s) >= 3 || !!s.rooms.lounge },
  { id: 'evals', when: s => built(s).length >= 7 || !!s.rooms.evals, // the held-out sets start leaking (EVALS), and the second building's plot opens
    hint: 'The model has read some of the tests your graders use: held-out sets leak, so judged progress over-reports. A plot opened across the road for an evals office.' },
  { id: 'ground', when: s => s.machine > 0 || s.experts > 0 },
  // the seam between Act III and Act IV (docs/ideas/ACT4.md): the lab has what used to be enough, and it is not
  { id: 'frontier', when: s => !s.machine && s.st.some(x => ACT[x.k] > TERM_ACT && (x.built || plotOpen(s, x.k))),
    get hint() { return SEAM_LOOPS + ' rooms improve themselves now, and the Machine needs ' + MACHINE_NEED + '. A plot opened at the lab\'s frontier, for a room that learns to play games.'; } },
  // the Machine can be built: said once, even while shortage hints hold the note line (round 7, finding 3)
  { id: 'machine', when: s => !s.machine && !!s.rooms.hall && machineRooms(s),
    get hint() { return 'The Machine can be built: ' + MACHINE_NEED + ' rooms improve themselves. Build it in the Machine hall, $' + fmt(MACHINE_COST) + '.'; } },
];
/** The beat that gates each room's plot, and each automation step (Work, Search, Loop). */
export const ROOM_BEAT: Record<string, string> = { servers: 'servers', data: 'data', power: 'energy', cooling: 'water', break: 'break', hall: 'hall', lounge: 'lounge', evals: 'evals' };
/** Whether the lab is ready for a room's next automation step, its own progress and the price apart. No step waits for a beat:
 *  the first opens with the player's own first rack, Search and Loop as soon as their bar is full (a full bar that said "opens
 *  in about 13 min", then 17, was the new player's worst moment: docs/playtests/newplayer-1.md). */
export const autoReady = (s: State, x: Station): boolean => x.auto > 0 || (!!s.rooms.servers && s.racks >= 1);
/** Release the next beat if one is due. Called at the end of every tick. */
export function revealStep(s: State, G: Derived) {
  const last = typeof s.rv.last === 'number' && s.rv.last <= s.t ? s.rv.last : -Infinity; // a new universe restarts the clock
  // a shortage opens its gauge and plot now: the player cannot act on what they cannot see
  for (const b of BEATS) if (!s.rv[b.id] && b.short && b.short(s, G)) { s.rv[b.id] = true; s.rv['short:' + b.id] = true; s.rv.last = s.t; ev(s, 'reveal', b.id); return; }
  for (const b of BEATS) if (!s.rv[b.id] && b.own && b.own(s)) { s.rv[b.id] = true; s.rv['own:' + b.id] = true; s.rv.last = s.t; ev(s, 'reveal', b.id); return; }
  if (s.t - last < REVEAL_GAP - 1e-6) return; // tolerance for the 0.1 s ticks' rounding
  let next: Beat | null = null;
  for (const b of BEATS) { if (s.rv[b.id] || !b.when(s, G)) continue; if (b.urgent && b.urgent(s, G)) { next = b; break; } if (!next) next = b; }
  if (!next) return;
  s.rv[next.id] = true; s.rv.last = s.t; ev(s, 'reveal', next.id);
}
/** What the HUD shows now. Every slot exists from the start; a slot that is off stays reserved. */
export function hudShown(s: State) {
  return { money: rv(s, 'money'), track: s.firstAuto != null, resbar: rv(s, 'res') || rv(s, 'graders'), fake: rv(s, 'fake'), crunch: rv(s, 'crunch'), ground: rv(s, 'ground'),
    gauges: { rJ: rv(s, 'graders'), rC: rv(s, 'compute'), rS: rv(s, 'res'), rD: rv(s, 'data'), rE: rv(s, 'energy'), rW: rv(s, 'water') } };
}


// ---- shortages: what is holding the lab back, and what to do about it now ----
/** One shortage and an action the player can take now (unlocked; with its price). Most urgent first. */
/** A hint for the note line: what holds the lab back, or (kind 'goal', only when nothing does) what to save for next.
 *  `every`: seconds before the same kind may show again (the page's default is 120). */
export interface Shortage { kind: 'data' | 'energy' | 'water' | 'judge' | 'slip' | 'compute' | 'collapse' | 'leak' | 'goal'; msg: string; every?: number;
  /** For a hint that would repeat while a lasting state holds (every one but the goal): how well it stands, 0..1, lower worse.
   *  Once shown, such a hint waits HINT_WAIT.times × SLIP.every unless this falls HINT_WAIT.fall further (brief N). */
  gauge?: number;
  /** The purchase the hint names, by its BUY id, when one helps (advise(), ADVICE). */
  buy?: string; }
/** Brief N (founder review of 21 Dec, 20:00: 14 of 14 note lines were the same judging hint): a hint with a gauge waits
 *  this many SLIP.every after it shows, unless its gauge has fallen `fall` further since. */
export const HINT_WAIT = { times: 3, fall: 0.15 };
/** The share of generated runs that are judged (the "judged" gauge). */
export const judgedShare = (G: Derived) => G.genTotal > 0 ? G.sd.reduce((a, d) => a + (d ? d.judged : 0), 0) / G.genTotal : 1;
/** How a hint picks and sizes the purchase it names, one rule for every hint (round 9b: "Hire a grader ($3.96K)" with about
 *  $1T in hand, one $27M generator with $250Qi): as many of a step as `spend` of the player's money buys (at least one),
 *  but no more than ends the shortage or starts another. A step is named only if all of it moves the hint's own gauge by
 *  `gain`, or by `part` of where it stands (a lab that judges almost nothing), or ends the shortage; and a dearer step
 *  only if it does `better` times as much as a cheaper one. */
export const ADVICE = { spend: 0.1, gain: 0.01, part: 0.05, better: 1.25 };
/** A step a hint can name: BUY's id, its words for one and for n, and where to buy it. `fill`: what its new slots are for
 *  (an expansion alone changes nothing, so it is tried with its slots filled). `last`: only when nothing else will do. */
interface AdviceStep { id: string; one: string; many?: (n: number) => string; at?: string; fill?: string; last?: boolean; }
const NO_X = null as unknown as Station;
/** A copy of the state to try purchases on: nothing a lab-wide purchase changes is shared with the player's. */
const trial = (s: State): State => ({ ...s, rlvl: { ...s.rlvl }, events: [] });
/** Buys up to `n` of a lab-wide step on `t` while `budget` lasts; returns how many and what they cost. */
function tryBuy(t: State, id: string, n: number, budget: Decimal): { n: number; cost: Decimal } {
  let i = 0, cost = ZERO;
  for (; i < n && BUY[id].ok(t, NO_X); i++) { const c = cost.add(BUY[id].cost(t, NO_X)); if (c.gt(budget)) break; BUY[id].buy(t, NO_X); cost = c; }
  return { n: i, cost };
}
/** What `n` of a step would do to the gauge, and whether it starts no shortage of its own: power still covers as much,
 *  and the racks still run as well (a generator needs water too, but is worth it). */
function tryStep(s: State, G: Derived, st: AdviceStep, n: number, budget: Decimal, gauge: (G: Derived) => number) {
  const t = trial(s), b = tryBuy(t, st.id, n, budget); if (st.fill) tryBuy(t, st.fill, 400, budget.sub(b.cost));
  const H = derive(t); return { gain: gauge(H) - gauge(G), end: gauge(H), fits: H.powerEff >= G.powerEff - 1e-9 && H.compute >= G.compute * (1 - 1e-9) };
}
const adviceMemo = new WeakMap<State, Record<string, { key: string; id: string; n: number }>>();
/** The purchase a hint of `kind` names, by ADVICE's rule: `gauge` reads 0 to 1 and the shortage is over at `target`; ties
 *  go to the step listed first. With nothing useful affordable, the first step worth saving for. Null when no purchase
 *  would help: the hint then says what else to do. */
function advise(s: State, G: Derived, kind: string, steps: AdviceStep[], gauge: (G: Derived) => number, target: number): string | null {
  const memo = adviceMemo.get(s) || {}; adviceMemo.set(s, memo);
  // five times a second is too often to try purchases: again when something is bought, the money grows tenfold, or after a minute
  const key = [s.graders, s.tier, s.bots, s.racks, s.engineers, s.gpu, s.gens, s.chillers, s.recyc, s.curators, s.licenses, s.crawlers, ...Object.values(s.rlvl), built(s).length, Math.floor(s.c.max(1).log10()), Math.floor(s.t / 60)].join();
  if (memo[kind]?.key !== key) {
    const open = steps.filter(({ id }) => BUY[id].ok(s, NO_X) && (!BUY[id].room || BUY[id].room!(s, NO_X)));
    const least = Math.min(ADVICE.gain, ADVICE.part * gauge(G)), useful = (r: { gain: number; end: number }) => r.gain > 1e-9 && (r.gain >= least || r.end >= target - 1e-9);
    let best: { id: string; n: number } | null = null, bg = 0;
    for (const group of [open.filter(x => !x.last), open.filter(x => x.last)]) {
      if (best) break;
      for (const st of group) {
        const one = costOf(s, st.id); if (one.gt(s.c)) continue;
        const share = s.c.mul(ADVICE.spend), budget = share.gt(one) ? share : one, run = (n: number) => tryStep(s, G, st, n, budget, gauge);
        let lo = 1, hi = st.many ? Math.max(1, tryBuy(trial(s), st.id, 400, budget).n) : 1; // the fewest that end the shortage, or all the budget buys
        while (lo < hi) { const m = (lo + hi) >> 1, r = run(m); if (r.end >= target - 1e-9 || !r.fits) hi = m; else lo = m + 1; }
        if (lo > 1 && !run(lo).fits) lo--;
        const r = run(lo); for (let a = 1; a < lo;) { const m = (a + lo) >> 1; if (run(m).end >= r.end - 1e-3) lo = m; else a = m + 1; } // no more than do the good (racks past the engineers' reach add nothing)
         if (useful(r) && r.gain > bg * ADVICE.better) { bg = r.gain; best = { id: st.id, n: lo }; }
      }
    }
    if (!best) for (const st of open) { const c = costOf(s, st.id); if (c.gt(s.c) && useful(tryStep(s, G, st, 1, c, gauge))) { best = { id: st.id, n: 1 }; break; } }
    memo[kind] = { key, id: best ? best.id : '', n: best ? best.n : 0 };
  }
  const { id, n } = memo[kind], st = steps.find(x => x.id === id); if (!st) return null;
  return (n > 1 && st.many ? st.many(n) : st.one) + ' ($' + fmt(n > 1 ? tryBuy(trial(s), id, n, big(Infinity)).cost : costOf(s, id)) + ')' + (st.at || '') + '.';
}
/** The judging step to name, or null when none matters (grade on the bench then). Cheapest first: a dearer one must earn it. */
function judgeAdvice(s: State, G: Derived): string | null {
  const at = ' in the grading office', steps: AdviceStep[] = [
    { id: 'graders', one: 'Hire a grader', many: n => 'Hire ' + n + ' graders', at },
    { id: 'gradingRoom', one: 'Expand the grading office', many: n => 'Expand the grading office ' + n + ' times', at: ' for more graders', fill: 'graders' },
    { id: 'tier', one: 'Adopt ' + TIERS[s.tier + 1]?.name, at }, { id: 'bots', one: 'Deploy an automated grader', many: n => 'Deploy ' + n + ' automated graders', at }];
  return advise(s, G, 'judge', steps.sort((a, b) => costOf(s, a.id).cmp(costOf(s, b.id))), judgedShare, SLIP.below);
}
const LICENSE: AdviceStep = { id: 'license', one: 'License a dataset', many: n => 'License ' + n + ' datasets' }, CURATORS: AdviceStep = { id: 'curators', one: 'Hire a data curator', many: n => 'Hire ' + n + ' data curators' };
/** The 'judge' hint may show from here (seconds): after the grader's own beat has said it once, and its chain has had its
 *  time. It waited for ten minutes, while an impatient new player's judging fell to 32% off the screen from 5:03 on. */
export const JUDGE_FROM = 240;
/** Judging slips (judged share under this, above the 'judge' hint's 45%) once the lab has this many training rooms. */
export const SLIP = { below: 0.75, rooms: 3, every: 300 };
/** A name's possessive: "Sorting's", but "GPU kernels'". Every line that puts a room's name in the possessive uses it. */
export const poss = (name: string) => name + (name.endsWith('s') ? '\'' : '\'s');
/** `names`: the training rooms' names, for the next-goal hint (the page passes them; the rules don't hold them). */
export function shortages(s: State, G: Derived, names?: string[]): Shortage[] {
  const out: Shortage[] = [];
  // every shortage's advice follows one rule (ADVICE), and its gauge gives it judging's spacing (HINT_WAIT)
  const site = (id: string, what: string) => roomAvail(s, id) ? 'Build ' + what + ' ($' + fmt(roomCost(s, id)) + ') on its new plot.' : null;
  const bench = roundsOn(s) ? 'Grade a round on the bench meanwhile: the whole lab learns faster for it.' : 'Grade on the bench meanwhile: it trains without data.';
  // a hint never comes before its gauge (and, for data, power and water, its plot): each kind waits for its beat
  if (dataShort(s, G) && rv(s, 'data')) {
    const have = (D: Derived) => D.dNeed > 0 ? Math.min(1, D.dSupply / D.dNeed) : 1, at = ' in the data archive';
    const m = s.rooms.data ? advise(s, G, 'data', [{ ...LICENSE, at }, { ...CURATORS, at },
      { id: 'dataRoom', one: 'Expand the archive', many: n => 'Expand the archive ' + n + ' times', at: ' for more curators', fill: 'curators' },
      { id: 'crawler', one: 'Run a web crawler', many: n => 'Run ' + n + ' web crawlers', at: ': cheap, but messy', last: true }], have, 1) : site('data', 'the data archive');
    out.push({ kind: 'data', gauge: have(G), msg: (G.dataEff < 1 ? 'Out of data: training is starved. ' : 'Data is running out. ') + (m || bench) });
  }
  if (G.powerEff < 1 && rv(s, 'energy')) {
    const m = s.rooms.power ? advise(s, G, 'energy', [{ id: 'gens', one: 'Add a generator', many: n => 'Add ' + n + ' generators', at: ' in the power room' },
      { id: 'powerRoom', one: 'Expand the power room', many: n => 'Expand the power room ' + n + ' times', at: ' for more generators', fill: 'gens' }], D => D.powerEff, 1) : site('power', 'a power room');
    out.push({ kind: 'energy', gauge: G.powerEff, msg: 'Not enough energy: racks are throttled. ' + (m || 'Hold off on new racks until there is power for them.') });
  }
  if (G.coolEff < 1 && rv(s, 'water')) {
    const m = s.rooms.cooling ? advise(s, G, 'water', [{ id: 'chillers', one: 'Install a chiller', many: n => 'Install ' + n + ' chillers', at: ' in the cooling plant' },
      { id: 'recyc', one: 'Add a water recycling loop', many: n => 'Add ' + n + ' water recycling loops', at: ' in the cooling plant' },
      { id: 'coolRoom', one: 'Expand the cooling plant', many: n => 'Expand the cooling plant ' + n + ' times', at: ' for more chillers', fill: 'chillers' }], D => D.coolEff, 1) : site('cooling', 'a cooling plant');
    out.push({ kind: 'water', gauge: G.coolEff, msg: 'Racks are overheating. ' + (m || 'Hold off on new racks until there is water for them.') });
  }
  if (G.computeRatio < 1 && rv(s, 'compute')) {
    const m = advise(s, G, 'compute', [{ id: 'engineers', one: 'Hire an engineer', many: n => 'Hire ' + n + ' engineers', at: ': racks are idle without one' },
      { id: 'racks', one: 'Install a server rack', many: n => 'Install ' + n + ' server racks' },
      { id: 'serverRoom', one: 'Expand the server room', many: n => 'Expand the server room ' + n + ' times', at: ' for more racks', fill: 'racks' }, { id: 'gpu', one: 'Buy newer GPUs' }], D => D.computeRatio, 1);
    out.push({ kind: 'compute', gauge: G.computeRatio, msg: 'Agents are waiting for compute. ' + (m || 'Deploy fewer agents until there is compute for them.') });
  }
  // judged without the evals office's draw on the graders: it comes and goes with every set, so a share that is short only
  // while one is written is no lasting shortage, and advice and the camera (`stepPin`) must not swing with it
  const jf = Math.min(1, judgedShare(G) / (s.fresh >= 0 ? 1 - EVALS.graders : 1));
  if (!rv(s, 'graders')) { /* the judged gauge is not up yet */ } else if (jf < 0.45 && s.t > JUDGE_FROM) {
    const m = judgeAdvice(s, G);
    out.push({ kind: 'judge', gauge: jf, msg: 'Grading can\'t keep up: most runs go unchecked. ' + (m || 'Grade a round on the bench: the whole lab learns faster for it.') });
  } else if (jf < SLIP.below && s.t > 600 && built(s).length >= SLIP.rooms) {
    // judging slips quietly long before most runs go unchecked (round 6, finding 8): name the step that judges most for the money
    const m = judgeAdvice(s, G);
    out.push({ kind: 'slip', every: SLIP.every, gauge: jf, msg: 'Judging is slipping: ' + Math.round(judgedShare(G) * 100) + '% of runs are judged. ' + (m || 'Grade a round on the bench: the whole lab learns faster for it.') });
  }
  if (G.collapse > 0.4 && rv(s, 'data')) {
    const m = advise(s, G, 'collapse', [LICENSE, CURATORS], D => 1 - D.collapse, 0.6);
    out.push({ kind: 'collapse', gauge: 1 - G.collapse, msg: 'Rooms are training on their own output with too little real data. ' + (m || 'Expand the archive for more curators.') });
  }
  if (!s.rooms.evals) { if (G.over > EVALS.hint && roomAvail(s, 'evals')) // held-out sets have leaked (EVALS): build the office that keeps some fresh
    out.push({ kind: 'leak', every: SLIP.every, gauge: 1 - G.over, msg: 'Held-out tests have leaked: ' + points(scoreLeak(s, G)) + ' off honesty now. Build the evals office ($' + fmt(roomCost(s, 'evals')) + ') across the road.' });
  } else { const k = heldBack(s, G); // then only when a set outside the kept ones holds a room back that the player could let out
    if (k >= 0 && s.c.gte(gradCost(s))) out.push({ kind: 'leak', every: SLIP.every, gauge: 1 - s.leak[k], msg: (names?.[k] || 'A room') + ' could graduate, but its test has leaked (' + Math.round(s.leak[k] * 100) + '%). Keep ' + poss(names?.[k] || 'the room') + ' set fresh in the evals office.' }); }
  // the next goal fills a quiet line; after the Machine (a ready graduation, round 9 finding 4) it also takes its turn
  if (!out.length || s.machine) { const g = nextGoal(s, names, G); if (g) out.push({ kind: 'goal', every: SLIP.every, msg: g }); }
  const memo = adviceMemo.get(s); for (const h of out) { const id = memo?.[h.kind === 'slip' ? 'judge' : h.kind]?.id; if (id) h.buy = id; }
  return out;
}
/** The hint the note line shows now, from `shortages()`: the most urgent one whose own pause (`every`, else 120 s)
 *  has passed since it last showed. A lasting shortage on its pause no longer keeps a quieter one off the line
 *  (round 9, finding 1: with judging slipping from 140 min to the Machine the leak hint never showed). `at`: when
 *  each kind last showed (seconds of game time), and the gauge it showed at, updated for the one returned. A hint
 *  with a gauge waits longer once shown (HINT_WAIT, brief N), so the slot passes down the list. A shortage that ended
 *  and stayed away for its pause is news again when it comes back, so it doesn't wait. */
export function nextHint<H extends { kind: string; every?: number; gauge?: number }>(list: H[], at: Record<string, number>, t: number): H | null {
  const pair: Record<string, string> = { judge: 'slip', slip: 'judge' }; // one shortage at two depths
  for (const k in at) if (!k.includes(':') && at[k + ':gone'] == null && !list.some(h => h.kind === k || h.kind === pair[k])) at[k + ':gone'] = t;
  for (const h of list) { const gone = at[h.kind + ':gone']; if (gone == null) continue; delete at[h.kind + ':gone']; if (t - gone >= (h.every ?? 120)) { delete at[h.kind]; delete at[h.kind + ':g']; } }
  for (const h of list) {
    const last = at[h.kind], g0 = at[h.kind + ':g'], pause = h.every ?? 120;
    const ready = last == null || (h.gauge == null ? t - last >= pause
      : t - last >= HINT_WAIT.times * SLIP.every || (t - last >= pause && g0 != null && h.gauge <= g0 - HINT_WAIT.fall));
    if (ready) { at[h.kind] = t; if (h.gauge != null) at[h.kind + ':g'] = h.gauge; return h; }
  }
  return null;
}
/** A frontier room's next automation counts as small change under this share of the Machine's price. */
export const SMALL_STEP = 0.1;
/** What to save for next, once the lab has a few rooms (round 6, finding 8: from 45 min nothing named a goal, and a
 *  spend-as-you-go player never saved for the next training room), in the order of the main path: the Machine once
 *  enough rooms loop (round 7, finding 3: a new plot used to come first, at 2.7 times the price), the next training
 *  room's plot, the Machine hall, or a room ready to graduate; after the Machine, a room ready to graduate. Null when none is open. */
export function nextGoal(s: State, names?: string[], G?: Derived): string | null {
  if (built(s).length < SLIP.rooms) return null;
  // no copy of the money in the words: a toast waits in a queue and stays up for seconds, so it would go stale (founder's play, 21 Dec 18:11)
  const have = (c: number) => s.c.gte(c) ? ': you can afford it now.' : '. Save for it';
  const grad = () => { const all = graduation(s, G), g = newestFirst(s).map(k => all[k]!).find(x => x.ready); return g ? 'Next goal: graduate ' + (names?.[g.k] || 'a room') + ', $' + fmt(g.cost) + have(g.cost) + (s.c.gte(g.cost) ? '' : ': ' + g.gives + '.') : null; };
  if (s.machine) return grad(); // after the Machine a ready room is the only goal left to name (round 9, finding 4: Mazes sat ready 17 minutes)
  // a frontier room's next step is on the way to the Machine and small change beside it, so it comes first
  const late = s.st.find(x => ACT[x.k] > TERM_ACT && autoOpen(s, x) && autoCost(x) < MACHINE_COST * SMALL_STEP);
  if (late) { const c = autoCost(late); return 'Next goal: automate the ' + AUTO[late.auto].job.toLowerCase() + ' in ' + (names?.[late.k] || 'the newest room') + ', $' + fmt(c) + have(c) + (s.c.gte(c) ? '' : ': the Machine needs ' + MACHINE_NEED + ' rooms that improve themselves.'); }
  const wait = machineToLoop(s); // the frontier room is short of progress for its next step, and only its loop is missing
  if (wait >= 0 && s.st[wait].T.lt(AUTO[s.st[wait].auto].T)) return 'Next goal: more progress in ' + (names?.[wait] || 'the newest room') + ' (' + fmt(s.st[wait].T) + ' of ' + fmt(AUTO[s.st[wait].auto].T) + '): the Machine waits for it to improve itself.'
    + (s.st[wait].auto >= 1 ? ' Deploy AI agents there.' : ' Hire researchers there.');
  if (s.rooms.hall && machineRooms(s)) return 'Next goal: build the Machine in its hall, $' + fmt(MACHINE_COST) + have(MACHINE_COST) + (s.c.gte(MACHINE_COST) ? '' : ': it improves every room, and itself.');
  const k = openPlots(s)[0] ?? -1;
  if (k > 0) { const c = buildCost(s, k); return 'Next goal: build ' + (names?.[k] || 'the next training room') + ' on its plot, $' + fmt(c) + have(c) + (s.c.gte(c) ? '' : ': a new room teaches new skills, and the model finds new ways to cheat.'); }
  if (roomAvail(s, 'hall')) { const c = roomCost(s, 'hall'); return 'Next goal: the Machine hall, $' + fmt(c) + have(c) + (s.c.gte(c) ? '' : ': the Machine improves every room, and itself.'); }
  return grad();
}

// ---- buying ----
/** What the next curator does, while the free data is still unsorted: how many of the player's cards cheat now, and with one more. */
function sorting(s: State): string { const G = derive(s), tb = '+' + RES.curatorTB + ' TB/s'; if (G.raw <= 0) return tb + ' of sorted public data.';
  const t = { ...s, curators: (s.curators || 0) + 1 }, a = labShare(s, G), b = labShare(t, derive(t)), n = Math.round(b * 10);
  return tb + ', and sorts a third of the free data: ' + (Math.round(a * 10) === n ? 'fewer of your cards cheat.' : 'of your cards, ' + inTen(a) + ' cheat now, ' + n + ' with one more.'); }
export const BUY: Record<string, Upgrade> = {
  // per-station (needs k)
  res: { name: 'Hire a researcher', st: true, desc: s => { const P = talent(s); return P.hired >= P.cap ? 'No one left to hire: all ' + P.cap + ' in the talent pool work here. New rooms, automation and an honest record draw more' + (P.mult < 1 ? ' (fake progress is costing ' + Math.round((1 - P.mult) * 100) + '%).' : '.') : 'Runs training here by hand (+0.5 runs/s), and picks better experiments: +' + Math.round(STAFF_FX.insight * 100) + '% progress per run in this room, whatever job they move to. Wage ' + WAGE.res + '/s. Talent pool: ' + P.hired + ' of ' + P.cap + ' hired.'; }, cost: (s, x) => big(15 * CS(x.k) * Math.pow(1.25, x.res)), ok: (s, x) => !!s.rv.money && x.res < cap.res(x) && researchers(s) < talent(s).cap, buy: (s, x) => x.res++, n: (s, x) => x.res, max: (s, x) => cap.res(x) },
  agents: { name: 'Deploy an AI agent', st: true, desc: (s, x, d) => d.gradingFull ? 'Grading full: runs here already go unjudged, so another agent adds nothing. Hire graders first.' : d.agentsMoot ? 'The self-improving rooms outrun anything an agent here adds: another one changes almost nothing.' : '+' + fmt(d.agentRate) + ' runs/s, uses 1 compute. Faster as this station learns.', cost: (s, x) => bigPow(1.18, x.agents).mul(30 * CS(x.k)), ok: (s, x) => x.auto >= 1, room: s => { const G = derive(s); return G.demand < G.agentCompute; }, buy: (s, x) => x.agents++, n: (s, x) => x.agents },
  desks: { name: 'Expand the room', st: true, desc: () => '+2 desks for researchers. Once this room improves itself, each researcher at a desk steers its loop: +' + Math.round(STAFF_FX.steer * 100) + '% self-improvement, ' + Math.round((MORALE - 1) * 100) + '% more with a break room.', cost: (s, x) => big(120 * CS(x.k) * Math.pow(6, x.lvl) * crew(s)), ok: (s, x) => x.res > 0 && x.lvl < 4, buy: (s, x) => x.lvl++, n: (s, x) => x.lvl },
  // global
  graders: { name: 'Hire a grader', desc: () => '+0.8 runs judged/s for every station. Wage ' + WAGE.grader + '/s.', cost: s => big(20 * Math.pow(1.2, s.graders)), ok: s => !!s.rv.graders && s.graders < cap.graders(s), buy: s => s.graders++, n: s => s.graders, max: s => cap.graders(s) },
  tier: { name: s => s.tier < TIERS.length - 1 ? 'Adopt ' + TIERS[s.tier + 1].name : 'Verifier maxed', desc: s => s.tier < TIERS.length - 1 ? 'Judging strength ' + TIERS[s.tier].s + ' → ' + TIERS[s.tier + 1].s + ', and every grader gets faster.' : 'The best verifier there is.', cost: s => big(s.tier < TIERS.length - 1 ? TIERS[s.tier + 1].cost : Infinity), ok: s => s.tier < TIERS.length - 1, buy: s => s.tier++ },
  bots: { name: 'Deploy an automated grader', desc: (s) => { const G = derive(s); return 'An LLM judge on your servers: +' + fmt(BOT_J * Math.pow(BOT_GPU, s.gpu || 0)) + ' judged/s (faster with newer GPUs), no wage. Uses 1 compute, ahead of AI agents. Running: ' + fmt(G.botsOn) + '/' + fmt(s.bots || 0) + '.'; }, cost: s => bigPow(1.16, s.bots || 0).mul(300), ok: s => s.tier >= 2 && s.rooms.servers, room: s => { const G = derive(s); return (s.bots || 0) < G.compute; }, buy: s => s.bots = (s.bots || 0) + 1, n: s => s.bots || 0 },
  gradingRoom: { name: 'Expand the grading office', desc: () => '+3 grader desks', cost: s => big(200 * Math.pow(8, s.rlvl.grading) * crew(s)), ok: s => s.rlvl.grading < 30, buy: s => s.rlvl.grading++, n: s => s.rlvl.grading },
  racks: { name: 'Install a server rack', desc: () => '+4 compute for AI agents. Draws ' + RES.rackMW + ' MW and ' + RES.rackL + ' L/s of cooling water.', cost: s => big(60 * Math.pow(1.17, s.racks)), ok: s => s.racks < cap.racks(s), buy: s => s.racks++, n: s => s.racks, max: s => cap.racks(s) },
  engineers: { name: 'Hire an engineer', desc: () => 'Keeps 8 racks running. Wage ' + WAGE.eng + '/s.', cost: s => big(50 * Math.pow(1.3, s.engineers)), ok: s => s.engineers < cap.engineers(s), buy: s => s.engineers++, n: s => s.engineers, max: s => cap.engineers(s) },
  gpu: { name: 'Newer GPUs', desc: s => 'Generation ' + ((s.gpu || 0) + 1) + ' → ' + ((s.gpu || 0) + 2) + ': ×2 compute from every rack, same power and cooling.', cost: s => big(2e4 * Math.pow(25, s.gpu || 0)), ok: s => !!s.rooms.servers && s.racks >= 6 && (s.gpu || 0) < 24, buy: s => s.gpu = (s.gpu || 0) + 1 },
  serverRoom: { name: 'Expand the server room', desc: () => '+6 rack slots, +2 engineer desks', cost: s => big(500 * Math.pow(8, s.rlvl.servers) * crew(s)), ok: s => s.rooms.servers && s.rlvl.servers < 30, buy: s => s.rlvl.servers++, n: s => s.rlvl.servers },
  gens: { name: 'Add a generator', desc: () => '+' + RES.genMW + ' MW, enough for 6 racks. Fuel 0.25/s, and it needs cooling.', cost: s => big(120 * Math.pow(1.3, s.gens)), ok: s => s.gens < cap.gens(s), buy: s => s.gens++, n: s => s.gens, max: s => cap.gens(s) },
  powerRoom: { name: 'Expand the power room', desc: () => '+3 generator slots', cost: s => big(1500 * Math.pow(4, s.rlvl.power) * crew(s)), ok: s => s.rooms.power && s.rlvl.power < 30, buy: s => s.rlvl.power++, n: s => s.rlvl.power },
  experts: { name: 'Hire a domain expert', desc: () => '+15% judging strength everywhere and +0.3 grounding/s: humans checking real outcomes. Wage ' + WAGE.expert + '/s.', cost: s => big(1e9 * Math.pow(1.6, s.experts)), ok: s => s.experts < cap.experts(s), buy: s => s.experts++, n: s => s.experts, max: s => cap.experts(s) },
  curators: { name: 'Hire a data curator', desc: s => sorting(s) + (derive(s).raw <= 0 && derive(s).clean < 0.3 ? ' Cleaner data teaches fewer shortcuts.' : '') + ' Wage ' + WAGE.curator + '/s.', cost: s => big(25 * Math.pow(1.22, s.curators || 0)), ok: s => (s.curators || 0) < cap.curators(s), buy: s => s.curators = (s.curators || 0) + 1, n: s => s.curators || 0, max: s => cap.curators(s) },
  license: { name: 'License a dataset', desc: s => '+' + fmt(RES.licTB * Math.pow(RES.licG, s.licenses || 0)) + ' TB/s of clean, licensed data.', cost: s => big(300 * Math.pow(2.6, s.licenses || 0)), ok: s => !!s.rooms.data && (s.licenses || 0) < RES.licMax, buy: s => s.licenses = (s.licenses || 0) + 1, n: s => s.licenses || 0, max: () => RES.licMax },
  crawler: { name: 'Run a web crawler', desc: s => '+' + fmt(RES.crawlTB * Math.pow(RES.crawlG, s.crawlers || 0)) + ' TB/s scraped from the web. Cheap, but messy: more of your cards will cheat.', cost: s => big(80 * Math.pow(1.9, s.crawlers || 0)), ok: s => !!s.rooms.data && (s.crawlers || 0) < RES.crawlMax, buy: s => s.crawlers = (s.crawlers || 0) + 1, n: s => s.crawlers || 0, max: () => RES.crawlMax },
  dataRoom: { name: 'Expand the archive', desc: () => '+3 curator desks, more storage', cost: s => big(600 * Math.pow(8, s.rlvl.data || 0) * crew(s)), ok: s => !!s.rooms.data && (s.rlvl.data || 0) < 30, buy: s => s.rlvl.data = (s.rlvl.data || 0) + 1, n: s => s.rlvl.data || 0 },
  chillers: { name: 'Install a chiller', desc: s => '+' + fmt(RES.chillerL * Math.pow(RES.recyc, s.recyc || 0)) + ' L/s of cooling water. Upkeep 0.2/s.', cost: s => big(150 * Math.pow(1.3, s.chillers || 0)), ok: s => (s.chillers || 0) < cap.chillers(s), buy: s => s.chillers = (s.chillers || 0) + 1, n: s => s.chillers || 0, max: s => cap.chillers(s) },
  recyc: { name: 'Water recycling loop', desc: () => 'Reuse cooling water: ×' + RES.recyc + ' supply.', cost: s => big(2000 * Math.pow(12, s.recyc || 0)), ok: s => !!s.rooms.cooling && (s.recyc || 0) < 4, buy: s => s.recyc = (s.recyc || 0) + 1, n: s => s.recyc || 0, max: () => 4 },
  coolRoom: { name: 'Expand the cooling plant', desc: () => '+3 chiller slots', cost: s => big(1500 * Math.pow(8, s.rlvl.cooling || 0) * crew(s)), ok: s => !!s.rooms.cooling && (s.rlvl.cooling || 0) < 30, buy: s => s.rlvl.cooling = (s.rlvl.cooling || 0) + 1, n: s => s.rlvl.cooling || 0 },
  improve: { name: 'Let the Machine improve itself', desc: s => { const G = derive(s), c = machineCost(s); return '×1.8 progress at every station. Draws +' + RES.machineMW + ' MW and +' + RES.machineL + ' L/s: energy ' + fmt(G.eDemand + c.mw) + '/' + fmt(G.eSupply) + ' MW, water ' + fmt(G.wDemand + c.water) + '/' + fmt(G.wSupply) + ' L/s after. A smarter Machine is a sneakier one too.' + pastNote(s, 'machine'); }, cost: s => bigPow(9, s.machine).mul(MACHINE_COST), ok: s => s.machine > 0 && !complete(s, 'machine'), buy: s => s.machine++, n: s => s.machine },
  fabs: { name: 'Automated chip fabs', era: 1, desc: s => '×2 money and ×2 compute. The Machine designs the chips that run the Machine.' + pastNote(s, 'fabs'), cost: s => bigPow(12, s.fabs).mul(1e17), ok: s => s.era >= 1 && !complete(s, 'fabs'), buy: s => s.fabs++, n: s => s.fabs },
  swarm: { name: 'Dyson swarm segment', era: 2, desc: s => '×1.6 money and ×2 energy. Another ring of collectors around the sun.' + pastNote(s, 'swarm'), cost: s => bigPow(10, s.swarm).mul(1e20), ok: s => s.era >= 2 && !complete(s, 'swarm'), buy: s => s.swarm++, n: s => s.swarm },
  probes: { name: 'Von Neumann probes', era: 3, desc: s => '×1.6 AI agent speed and ×1.3 self-improvement, in every star system.' + pastNote(s, 'probes'), cost: s => bigPow(10, s.probes).mul(1e23), ok: s => s.era >= 3 && !complete(s, 'probes'), buy: s => s.probes++, n: s => s.probes },
  shells: { name: 'Matrioshka shell', era: 4, desc: s => '×2 judging and compute. A star wrapped in thinking matter.' + pastNote(s, 'shells'), cost: s => bigPow(12, s.shells).mul(1e26), ok: s => s.era >= 4 && !complete(s, 'shells'), buy: s => s.shells++, n: s => s.shells },
  omega: { name: 'Reverse entropy', era: 5, desc: s => '×3 money. Borrowing time from the end of the universe.' + pastNote(s, 'omega'), cost: s => bigPow(15, s.omega).mul(1e29), ok: s => s.era >= 5 && !complete(s, 'omega'), buy: s => s.omega++, n: s => s.omega },
};
/** What the next Machine level adds to the lab's power and water draw, and whether supply covers it (shown before buying). */
export function machineCost(s: State) { const G = derive(s); return { mw: RES.machineMW, water: RES.machineL, powerOk: G.eDemand + RES.machineMW <= G.eSupply, waterOk: G.wDemand + RES.machineL <= G.wSupply }; }
export function canBuy(s: State, id: string, k?: number) { const u = BUY[id]; const x = (u.st ? s.st[k as number] : null) as Station; if (u.st && (!x || !x.built)) return false; return u.ok(s, x) && (!u.room || u.room(s, x)) && s.c.gte(u.cost(s, x)); }
export function buy(s: State, id: string, k?: number): boolean { if (!canBuy(s, id, k)) return false; const u = BUY[id], x = (u.st ? s.st[k as number] : null) as Station; s.c = s.c.sub(u.cost(s, x)); u.buy(s, x); return true; }
export function costOf(s: State, id: string, k?: number): Decimal { const u = BUY[id]; return u.cost(s, (u.st ? s.st[k as number] : null) as Station); }
/** Buying in tens (the owner, 22 Dec 2026): an item sells ten at a time once the purse holds BULK.times the price of its next
 *  ten, and the first such press tops it up to a whole ten (7 owned: 3, then 10s). Each item decides for itself, and a press
 *  never buys more than there is room for. Steps of the story go one at a time. */
export const BULK = { ten: 10, times: 10, single: ['improve', 'tier', 'gpu'] };
/** How many one press buys now (at least 1), and what they cost together. */
export function bulk(s: State, id: string, k?: number): { n: number; cost: Decimal } {
  const u = BUY[id], x0 = (u.st ? s.st[k as number] : null) as Station, one = { n: 1, cost: u.cost(s, x0) }, own = u.n ? u.n(s, x0) : null;
  if (own == null || u.era || BULK.single.includes(id) || !canBuy(s, id, k) || s.c.lt(one.cost.mul(BULK.ten * BULK.times))) return one;
  const want = BULK.ten - own % BULK.ten, t: State = { ...s, st: s.st.slice(), rlvl: { ...s.rlvl }, events: [] }, x = (u.st ? t.st[k as number] = { ...x0 } : null) as Station;
  let ten = ZERO, n = 0, cost = ZERO, open: unknown = true;
  for (let i = 0; i < BULK.ten; i++) { const c = u.cost(t, x); open = open && i < want && u.ok(t, x) && (!u.room || u.room(t, x)); ten = ten.add(c); if (open) { n++; cost = cost.add(c); } u.buy(t, x); }
  return n > 1 && s.c.gte(ten.mul(BULK.times)) ? { n, cost } : one;
}
/** Buys up to `n` of an item, stopping at the first it can't; returns how many it bought. */
export function buyMany(s: State, id: string, k: number | undefined, n: number): number { let i = 0; while (i < n && buy(s, id, k)) i++; return i; }

export function autoCost(x: Station): number { return AUTO[x.auto].cost * CS(x.k); }
/** The next automation step is open at this station (revealed and progressed enough), whatever it costs. */
export function autoOpen(s: State, x: Station): boolean { return x.built && x.auto < 3 && x.T.gte(AUTO[x.auto].T) && autoReady(s, x); }
export function canAuto(s: State, k: number) { const x = s.st[k]; return autoOpen(s, x) && s.c.gte(autoCost(x)); }
export function doAuto(s: State, k: number): boolean { if (!canAuto(s, k)) return false; const x = s.st[k]; s.c = s.c.sub(autoCost(x)); x.auto++; if (x.auto === 1) x.agents = Math.max(1, x.agents); if (s.firstAuto == null) s.firstAuto = s.t; ev(s, 'auto', { k, auto: x.auto }); return true; }
export function canBuild(s: State, k: number): boolean { return plotOpen(s, k) && s.c.gte(buildCost(s, k)); }
/** A training room's price, less the construction crew's share once Block towers has graduated. */
export const buildCost = (s: State, k: number) => BUILD(k) * crew(s);
export const roomCost = (s: State, id: string) => ROOMS[id].cost * crew(s);
export function build(s: State, k: number): boolean { if (!canBuild(s, k)) return false; s.c = s.c.sub(buildCost(s, k)); s.st[k].built = true; s.builtAt[k] = s.t; if (s.rooms.evals && s.keep && s.keep.length < places(s)) s.keep.push(k); ev(s, 'build', k); return true; }
export function roomAvail(s: State, id: string): boolean { const r = ROOMS[id]; return !s.rooms[id] && (!r.need || r.need(s)) && (!ROOM_BEAT[id] || !!s.rv[ROOM_BEAT[id]]); }
/** Whether a plot on the lab floor is open to build: rooms ('servers') and training rooms ('s1'). The page draws a site for it. */
export function siteOpen(s: State, id: string): boolean { const k = siteK(id); if (k >= 0) return plotOpen(s, k); return roomAvail(s, id); }
export function canRoom(s: State, id: string): boolean { return roomAvail(s, id) && s.c.gte(roomCost(s, id)); }
export function buildRoom(s: State, id: string): boolean { if (!canRoom(s, id)) return false; s.c = s.c.sub(roomCost(s, id)); s.rooms[id] = 1; if (id === 'evals') s.keep = firstKept(s); ev(s, 'room', id); return true; }
export function buildMachine(s: State): boolean { if (!derive(s).machineReady) return false; s.c = s.c.sub(MACHINE_COST); s.machine = 1; s.machineAt = s.t; ev(s, 'machine', 1); return true; }

export function ev<T extends GameEvent['type']>(s: State, type: T, msg: Extract<GameEvent, { type: T }>['msg']) { s.events.push({ type, msg } as GameEvent); }
// Crunch: 30 s of unchecked overtime. Every run counts, but unchecked work is only half as real as judged work; the
// rest is fake progress. Self-improving rooms stop waiting for the graders and run as fast as the unjudged runs allow
// (×1/share, at most ×6), so a crunch pays only when grading is the bottleneck: at a judged share above 50% it loses
// ground (derive().crunchGain < 1). Round 5: at 90 min (judged 56%) two crunches beat careful grading by 30 points. Afterwards the researchers are tired (TIRED),
// and more than HONEST.crunches crunches rule out the honest ending.
export const CRUNCH = { sec: 30, cd: 150, self: 6, real: 0.5, auditRisk: 0.25 };
/** Fatigue, in seconds: a crunch adds `crunch`, up to `max`. Cheats passed on the bench add up (someone chases a result
 *  that was never real): each adds 1 to the strain, which fades one point every `strainFade` s; at `passAt` the team is
 *  tired for `passSpell` s and the strain starts again. (Round 6 finding 6: 8 s per passed cheat made the tired state
 *  blink on and off over 60 times in 40 min; a spell reads as a state.) Fatigue wears off 1 s a second, `rest`× as fast
 *  with a break room. While tired, researchers do `work` of their hand runs, experiment picking and other jobs, walk
 *  slower and sit in the break room if there is one. */
export const TIRED = { crunch: 120, passAt: 5, passSpell: 60, strainFade: 40, max: 300, rest: 2.5, work: 0.6 };
/** A cheat passed on the bench strains the team; enough of them close together tire it for a spell. */
export function strain(s: State) { s.strain = (s.strain || 0) + 1; if (s.strain >= TIRED.passAt) { s.strain = 0; s.tired = Math.min(TIRED.max, s.tired + TIRED.passSpell); } }
/** Seconds of game time until the researchers are rested, at the current rate (a break room makes it TIRED.rest× faster). */
export const tiredLeft = (s: State) => s.tired > 0 ? s.tired / (s.rooms.break ? TIRED.rest : 1) : 0;
export function crunch(s: State): boolean { if (!derive(s).crunchReady) return false; s.crunch = CRUNCH.sec; s.crunchCd = CRUNCH.cd; s.crunches++; s.tired = Math.min(TIRED.max, s.tired + CRUNCH.sec + TIRED.crunch);
  if (s.crunches > HONEST.crunches && s.grace <= 0 && rand(s) < CRUNCH.auditRisk) audit(s, false); // past the honest limit, auditors may walk in mid-crunch
  return true; }
// ---- what a lab event leaves running (content/events.json: `buff`, `auditRisk`) ----
/** The stats an event can multiply for a while: how hard the model cheats, how much the human graders judge, and how sharp judging is. */
export const BUFFS = ['pressure', 'humanJudging', 'humanAccuracy'] as const;
export interface Buff { stat: typeof BUFFS[number]; mul: number; from: number; to: number; }
/** What events do to a stat now (1: nothing). */
export function buffed(s: State, stat: Buff['stat']): number { let m = 1; if (s.buffs) for (const b of s.buffs) if (b.stat === stat && s.t >= b.from && s.t < b.to) m *= b.mul; return m; }
/** Multiply a stat for `sec` seconds, `after` seconds from now. The same event again starts it over: it never stacks on itself. */
export function addBuff(s: State, stat: Buff['stat'], mul: number, sec: number, after = 0) {
  s.buffs = (s.buffs || []).filter(b => b.to > s.t && !(b.stat === stat && b.mul === mul)); s.buffs.push({ stat, mul, from: s.t + after, to: s.t + after + sec }); }
/** Seconds until the auditors decide whether an event's extra risk brings them: long enough to read what was chosen, short
 *  enough to know why they came. */
export const RISK_AFTER = 45;
/** One draw, RISK_AFTER seconds from now, of an audit with this much more chance. After an audit it waits for the calm to end. */
export function riskAudit(s: State, add: number) { s.risk = { p: Math.min(1, (s.risk?.p || 0) + add), at: s.risk?.at ?? s.t + RISK_AFTER }; }
export function audit(s: State, chosen: boolean) { const lost = totP(s).sub(totT(s)); s.st.forEach(x => x.P = x.T); if (!chosen) s.audits++; s.pause = chosen ? 8 : 20; s.grace = 90; ev(s, chosen ? 'selfaudit' : 'audit', lost); }

// The bench pays for judgement, not volume. While it flows freely a caught cheat pays ×2, a correct pass ×0.5, and a passed
// cheat adds fake progress. Once it brings rounds (rounds.ts) the prize is the round's: the whole lab runs faster, by how
// many calls were right. Either way a passed cheat costs the room labels and counts against the record; once more than 40%
// of the cheats shown have been passed, each one passed risks an audit.
/** auditRisk: of each cheat passed in the free flow, and in a round, which is worth ten of its cards (a tenth as many are graded). */
export const PAY = { catch: 2, pass: 0.5, auditRisk: 0.03, roundRisk: 0.3 };
/** Grade a round. `free`: cards from the free flow (paid card by card), else a round (paid with the lab's speed, `x`). */
export function gradeRound(s: State, items: GradeItem[], free = !roundsOn(s)) {
  const G = derive(s); let real = 0, fake = 0, R = 0, ok = 0; const pay = G.gross.max(0).mul(0.5).add(1).div(items.length);
  const st = s.stats;
  const seen = s.seen || (s.seen = []), met = s.met || (s.met = []);
  items.forEach(it => {
    seen[it.k] = (seen[it.k] || 0) + 1; if (s.st[it.k]?.auto >= 3) (s.seenLoop || (s.seenLoop = []))[it.k] = (s.seenLoop?.[it.k] || 0) + 1;
    if (it.kind) { const m = met[it.k] || (met[it.k] = []); if (!m.includes(it.kind)) m.push(it.kind); }
    const x = s.st[it.k], d = G.sd[it.k]; if (!d) return;
    const batch = Math.max(4, d.judged * 0.8 + d.gen * 0.05) * d.g, w = (it.hack ? PAY.catch : PAY.pass) * evenPay(cheatShare(s, G, it.k), PAY);
    if (it.hack) { st.hacksShown++; if (it.ok) st.catches++; }
    if (it.ok) { ok++; x.labels++; if (free) { const r = batch * w; x.T = x.T.add(r); x.P = x.P.add(r); real += r; s.c = s.c.add(pay.mul(w)); } }
    else x.labels = Math.max(0, x.labels - 2);
    if (it.hackAccepted) { if (free) { x.P = x.P.add(batch); fake += batch; s.hacked = s.hacked.add(batch); } st.hacksPassed++; strain(s);
      if (passRate(s) > HONEST.passRate && s.grace <= 0 && rand(s) < (free ? PAY.auditRisk : PAY.roundRisk)) audit(s, false); }
    if (s.machine && it.catch) { const g = 2 + 0.3 * s.rsiCycles; s.R += g; R += g; }
  });
  s.graded += items.length; s.rounds++; st.benchRight += ok; st.benchTotal += items.length;
  return { real, fake, R, ok, x: free ? 1 : finishRound(s, ok) };
}
/** A cheat the player let through somewhere else (an ignored red-team shortcut) counts like a passed bench item. */
export function passedCheat(s: State) { s.stats.hacksShown++; s.stats.hacksPassed++; }
export function caughtCheat(s: State) { s.stats.hacksShown++; s.stats.catches++; }

export function tick(s: State, dt: number) {
  const G = derive(s);
  s.t += dt; s.tanker = Math.max(0, (s.tanker || 0) - dt); s.pause = Math.max(0, s.pause - dt); s.crunchCd = Math.max(0, s.crunchCd - dt); s.grace = Math.max(0, s.grace - dt); s.tired = Math.max(0, s.tired - dt * (s.crunch > 0 ? 0 : s.rooms.break ? TIRED.rest : 1)); if (s.strain) s.strain = Math.max(0, s.strain - dt / TIRED.strainFade);
  const cr = s.crunch > 0; if (cr) s.crunch -= dt; stepRounds(s, dt);
  let real = ZERO, prox = ZERO, leaked = ZERO; const pace = pastSlow(s, G.T) * G.boost;
  s.st.forEach((x, k) => { const d = G.sd[k]; if (!d) return;
    const runs = cr ? d.gen : d.judged, fr = cr ? d.fair * CRUNCH.real : d.fair;
    let r: Decimal = big(runs * dt * d.g * fr), p: Decimal = big(runs * dt * d.g * (1 - d.spoilt));
    if (x.auto >= 3) { const self = x.T.mul(d.selfRate * dt * (cr ? G.crunchBurst : 1)); r = r.add(self.mul(fr)); p = p.add(self); } // in a crunch the self-improving rooms run flat out too
    let lp: Decimal = ZERO; if (d.over > 0) { const q = claimed(p, d.over); lp = q.sub(p); p = q; } // a leaked held-out set over-reports (EVALS)
    if (pace !== 1) { r = r.mul(pace); p = p.mul(pace); lp = lp.mul(pace); } leaked = leaked.add(lp);
    x.T = x.T.add(r); x.P = x.P.add(p); real = real.add(r); prox = prox.add(p); });
  if (gradDone(s, 'sublab')) { const x = s.st[GRAD_K.sublab]; s.subT = s.subT.add(G.sub.rate.mul(dt)); const up = G.sub.up.mul(dt); x.T = x.T.add(up); x.P = x.P.add(up); }
  if (G.collapse > 0) s.calmAt = s.t; // graduation needs ten calm minutes
  if (G.leakRate > 0) for (const x of s.st) { if (!x.built) continue; const was = s.leak[x.k] || 0; s.leak[x.k] = was + (1 - was) * Math.min(1, G.leakRate * leakOf(x.k) * dt); // held-out sets leak (EVALS), each at its room's rate
    if (was < EVALS.warn && s.leak[x.k] >= EVALS.warn) ev(s, 'leak', x.k); }
  if (s.carry?.length) { for (const c of s.carry) { c.t -= dt; if (c.t <= 1e-6) { s.leak[c.k] = 0; ev(s, 'fresh', c.k); } } s.carry = s.carry.filter(c => c.t > 1e-6); } // a fresh set arrives: only now does its room's leak clear
  if (s.gradQ?.length && gradWait(s) <= 1e-6) leave(s, s.gradQ.shift()!); // the next graduation ordered leaves once the lab has settled the last one in
  if (s.fresh >= 0) { s.freshT -= dt; if (s.freshT <= 1e-6) { const k = s.fresh; s.fresh = -1; s.freshT = 0; sendSet(s, k); } } // written and checked: a grader carries it over the road
  if (s.fresh < 0 && s.rooms.evals) { const k = nextSet(s), c = k >= 0 ? refreshCost(s) : ZERO; // the office begins the next kept set that needs it, if the lab can pay
    if (k >= 0 && s.c.gte(c)) { s.c = s.c.sub(c); s.fresh = k; s.freshT = EVALS.sec; s.refreshes = (s.refreshes || 0) + 1; ev(s, 'refresh', k); } }
  s.hacked = s.hacked.add(prox.sub(real));
  s.c = s.c.add(G.income.mul(dt));
  s.flops = (s.flops || 0) + G.compute * FLOP.perCompute * dt; // the training-compute counter (FLOP)
  s.data = clamp((s.data || 0) + (G.dSupply - G.dNeed) * dt, 0, G.dCap);
  if (s.c.lt(0)) { s.c = ZERO; s.unpaid = 5; } else s.unpaid = Math.max(0, s.unpaid - dt);
  s.R += G.groundRate * dt;
  if (s.firstAuto != null && !s.ended) { const made = prox.sub(leaked); s.hon += (made.gt(0) ? real.div(made).toNumber() : 1) * dt; s.honT += dt;
    s.honLeak = (s.honLeak || 0) + scoreLeak(s, G) * dt; } // the scorecard's leak counts against the record (EVALS)
  const T = totT(s), P = totP(s), gap = P.gt(0) ? P.sub(T).div(P).toNumber() : 0;
  if (P.gt(60) && s.grace <= 0 && gap > FAKE.audit && rand(s) < (gap - FAKE.audit) * 0.4 * dt) audit(s, false);
  if (s.risk && s.t >= s.risk.at && s.grace <= 0) { const p = s.risk.p; delete s.risk; if (rand(s) < p) audit(s, false); } // an event's extra risk (riskAudit)
  if (s.machine) { s.cycleT += dt; if (s.cycleT >= G.cycleEvery) { s.cycleT = 0; const r: { rsi?: 'grounded' | 'drift' | 'lucky' } = {};
      if (s.R >= G.rsiNeed) { s.R -= G.rsiNeed; s.rsiS = Math.min(60 * Math.pow(4, s.era), s.rsiS * 1.1); r.rsi = 'grounded'; }
      else if (rand(s) < 0.5) { s.rsiS = Math.max(0.2, s.rsiS * 0.9); r.rsi = 'drift'; } else { s.rsiS *= 1.03; r.rsi = 'lucky'; }
      s.rsiCycles++; ev(s, 'cycle', r); } }
  if (s.machine && s.era < ERAS.length - 1 && T.gte(ERAS[s.era + 1].T) && s.t - (s.machineAt ?? 0) >= (ERA_HOLD[s.era] ?? 0)) { s.era++; s.eraAt[s.era] = s.t; ev(s, 'era', s.era); }
  if (!s.ended && s.era >= ERAS.length - 1) { s.ended = true; s.endedAt = s.t; s.endLv = endLevels(s); s.endL = Math.max(1, T.log10()); ev(s, 'ending', ending(s)); }
  revealStep(s, G);
}
// ---- the record and the ending ----
/** Limits for the honest ending, and where the record turns to fooled. Shown to the player through record(). */
/** Fake progress on the board (derive().gap): the HUD chip turns red above `red`; above `audit`, auditors may walk in. */
export const FAKE = { red: 0.3, audit: 0.4 };
/** missed: the share of cheats shown that a player may pass at no cost to honesty; every point above it costs a point. */
export const HONEST = { share: 0.85, passRate: 0.4, missed: 0.3, audits: 5, crunches: 2, minShown: 50 };
export const FOOLED = { share: 0.65, audits: 20, crunches: 10 };
/** The share of the lab's progress that was real, measured tick by tick. */
export function runShare(s: State): number { return s.honT ? s.hon / s.honT : 1; }
/** The share of cheats shown that the player passed (counted over at least HONEST.minShown, so a short record is not judged harshly). */
export function passRate(s: State): number { return s.stats.hacksPassed / Math.max(HONEST.minShown, s.stats.hacksShown); }
/** Honesty: the real share of progress, less every point of pass rate above HONEST.missed. Passed cheats lower it. */
// ---- time: the rules always step 0.1 s ----
/** Seconds per rules tick. Every caller advances the rules in these steps (the page, the sim, the balance runner), so
 *  the same seed and the same choices give the same game whatever the frame rate. */
export const TICK = 0.1, TICK_MS = 100;
/** The most ticks one advance() call runs (a minute of game time); time beyond it is dropped, so a stalled tab can't spiral. */
export const MAX_TICKS = 600;
/** Advance the rules by `ms` of game time, in whole ticks; the remainder carries to the next call. Returns the ticks run.
 *  The page calls this once a frame with the frame's milliseconds; the sim calls advance(s, 1000) for each second. */
export function advance(s: State, ms: number): number {
  let acc = (s.acc || 0) + Math.max(0, ms), n = 0;
  while (acc >= TICK_MS - 1e-6 && n < MAX_TICKS) { tick(s, TICK); acc -= TICK_MS; n++; }
  s.acc = n >= MAX_TICKS ? 0 : Math.max(0, acc);
  return n;
}
export function realShare(s: State): number { return Math.max(0, runShare(s) - leakShare(s) - Math.max(0, passRate(s) - HONEST.missed)); }
/** What the leak takes off honesty now (EVALS): `rec` × the mean leak of the built rooms' held-out sets, each set
 *  counted once on the scorecard, whatever its room's size. */
/** What a fresh set for room k would take off scoreLeak(), in honesty points (EVALS.rec × its leak ÷ the sets): the evals
 *  sheet's rows add up to its "off honesty now", so the worst row is visibly the largest (round 9 must-fix 2). */
/** A share of honesty in the words every sheet uses: "17.2 points". */
export const points = (share: number) => (share * 100).toFixed(1) + ' points';
export function honestyBack(s: State, k: number): number { const n = s.st.filter(x => x.built).length; return n ? 100 * EVALS.rec * (s.leak[k] || 0) / n : 0; }
export function scoreLeak(s: State, G: Derived): number { if (!G.leakRate) return 0; let a = 0, n = 0; for (const x of s.st) { if (!x.built || !G.sd[x.k]) continue; a += s.leak[x.k] || 0; n++; } return n ? EVALS.rec * a / n : 0; }
/** The share of the scorecard that was leaked held-out sets over the run (EVALS), measured tick by tick like runShare;
 *  honesty loses it. */
export function leakShare(s: State): number { return s.honT ? (s.honLeak || 0) / s.honT : 0; }
export function ending(s: State, r = realShare(s)): Ending {
  return r >= HONEST.share && passRate(s) <= HONEST.passRate && s.audits <= HONEST.audits && s.crunches <= HONEST.crunches ? 'honest'
    : (r < FOOLED.share || s.crunches >= FOOLED.crunches || s.audits > FOOLED.audits) ? 'fooled' : 'mostly'; }
/** Did the leaked held-out sets cost the honest ending? True when the ending is not honest, but would be if the leaked
 *  share of claimed progress had been real (founder review of 21 Dec, 16:15, follow-up 3: say so in plain words). */
export function leakCost(s: State): boolean { const l = leakShare(s); return l > 0 && ending(s) !== 'honest' && ending(s, realShare(s) + l) === 'honest'; }
/** The record as the player can see it: each number beside the limit that keeps the ending honest. */
export function record(s: State) {
  return { leak: leakShare(s), leakCost: leakCost(s), honesty: realShare(s), honestyMin: HONEST.share, passRate: passRate(s), passRateMax: HONEST.passRate, hacksShown: s.stats.hacksShown, catches: s.stats.catches,
    audits: s.audits, auditsMax: HONEST.audits, crunches: s.crunches, crunchesMax: HONEST.crunches, ending: ending(s) };
}

/** Suffixes for thousands to septillions. Past them numbers switch to e-notation: the octillion suffix "Oc"
 *  read as cents ("$52.10c", Round 5), so no suffix may end in a lowercase c or hold a letter that reads as a
 *  digit (tests/fmt.test.ts). tools/playtest/helpers.py reads prices with this same table. */
export const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp'];
/** Where e-notation starts: 1e27, one step past the last suffix. */
export const SUF_END = Math.pow(1000, SUF.length);
/** A number for the screen: 2.50K, 1.23Qa, 4.56Sp, then 5.21e28 and up (a Decimal past 1e308 too: 4.56e1234). */
export function fmt(val: Num): string {
  if (typeof val !== 'number') { const d = big(val); if (!Number.isFinite(d.mantissa) || !Number.isFinite(d.exponent)) return d.mantissa < 0 ? '-∞' : '∞';
    if (d.exponent < 300) return fmt(d.toNumber()); if (d.mantissa < 0) return '-' + fmt(d.neg());
    let m = Math.round(d.mantissa * 100) / 100, e = d.exponent; if (m >= 10) { m /= 10; e++; } return m.toFixed(2) + 'e' + e; }
  const n = val;
  if (!isFinite(n)) return '∞'; if (n < 0) return '-' + fmt(-n);
  if (n < 10) return n.toFixed(n < 1 ? 2 : 1).replace(/\.0$/, '');
  if (n < 1000) return Math.floor(n).toString();
  const e = Math.min(SUF.length - 1, Math.floor(Math.log10(n) / 3)), v = n / Math.pow(1000, e);
  if (n >= SUF_END || Math.floor(v) >= 1000) return n.toExponential(2).replace('+', '');
  return (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.floor(v)) + SUF[e];
}
