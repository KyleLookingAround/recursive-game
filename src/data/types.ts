// Types for the game content in content/*.json, as content/README.md describes it. The game doesn't load the
// content yet; src/data/check.ts checks every file against these types (tests/content.test.ts runs it).
// When content/README.md changes a field, change it here and in check.ts too: tsc fails if check.ts misses a field.

/** The release that adds an item: R0 for content from the shipped game, R1 and on as in docs/ideas/GROWTH.md. */
export type Release = `R${number}`;

/** Fields every content item may carry. */
export interface Item {
  id: string; // permanent: never renamed, reused or deleted
  since: Release;
  retired?: Release; // the release that retired it; the game hides it but saves that point at it still load
  comment?: string;
}

// ---- rooms and other names used in triggers and effects ----

export const TRAINING_ROOMS = ['maze', 'sort', 'arith', 'tower', 'circuit', 'fold', 'draw', 'kernel',
  'code', 'arc', 'games', 'hand', 'translate', 'labsci', 'proof', 'forecast'] as const;
export const OTHER_ROOMS = ['servers', 'power', 'break', 'data', 'cooling', 'hall', 'lounge', 'evals', 'redteam', 'interp'] as const;
export type TrainingRoom = typeof TRAINING_ROOMS[number];
export type OtherRoom = typeof OTHER_ROOMS[number];
export type RoomId = TrainingRoom | OtherRoom;
export type Staff = 'res' | 'graders' | 'engineers' | 'curators';
export type FlopsMark = 'alexnet' | 'gpt3' | 'frontier' | 'beyond';
export type EndingKind = 'honest' | 'mostly' | 'fooled';

// ---- triggers ----

/** One condition, named by `on`. Each name is a getter the game implements once. A trigger with no comparison
 *  (`gte`, `gt`) is true once the thing has happened, so comparisons are optional. */
export type TriggerLeaf =
  | { on: 'start' }
  | { on: 'roundsGraded'; gte?: number }
  | { on: 'benchRounds'; gte?: number }
  | { on: 'handGraded'; gte?: number }
  | { on: 'benchCatch'; gte?: number; room?: TrainingRoom; roundsGte?: number }
  | { on: 'money'; gte?: number }
  | { on: 'hired'; staff: Staff; gte?: number }
  | { on: 'roomBuilt'; room: OtherRoom }
  | { on: 'trainingRoomBuilt'; room: TrainingRoom }
  | { on: 'trainingRooms'; gte?: number }
  | { on: 'roomsAtTier'; tier: 1 | 2 | 3; gte?: number }
  | { on: 'roomLevel'; room: RoomId; gte?: number }
  | { on: 'roomLoop'; room: TrainingRoom; gte?: number }
  | { on: 'roomGraduated'; room?: TrainingRoom }
  | { on: 'examRoom' }
  | { on: 'workshop' }
  | { on: 'robotHello' }
  | { on: 'woken' }
  | { on: 'trick' } // Mazes has stopped what it was caught at (src/sim/trick.ts)
  | { on: 'minute'; gte?: number } // minutes this lab has run
  | { on: 'silent'; gte?: number } // minutes since the log's last line
  | { on: 'daytime' } // morning or afternoon where the player is
  | { on: 'orderBuilt'; order: string }
  | { on: 'machineLearns' }
  | { on: 'act'; gte?: number }
  | { on: 'audits'; gte?: number }
  | { on: 'fakeShare'; gt?: number }
  | { on: 'tired' } // researchers are worn out right now (passed cheats)
  | { on: 'honesty'; gte?: number } // use inside `not` for "below"
  | { on: 'passRate'; gt?: number }
  | { on: 'shortage'; res: 'power' | 'water' | 'data' }
  | { on: 'crawlers'; gte?: number }
  | { on: 'generators'; gte?: number }
  | { on: 'chillers'; gte?: number }
  | { on: 'fullComputeNoChiller'; gte?: number }
  | { on: 'interpStudies'; gte?: number }
  | { on: 'flops'; passes: FlopsMark }
  | { on: 'regulatorLine' }
  | { on: 'eventChosen'; event: string; choice: number }
  | { on: 'machine' }
  | { on: 'era'; gte?: number }
  | { on: 'ending'; kind?: EndingKind } // no kind: any ending
  | { on: 'benchMode'; mode: 'pairwise' }
  | { on: 'season'; is: string }
  | { on: 'weather'; is: 'rain' | 'heat'; gt?: number }
  | { on: 'sinceNote'; note: string; gte?: number }
  | { on: 'cheatLogComplete'; rooms: 'core' }
  | { on: 'universe'; gte?: number }
  | { on: 'lessonsUnlocked'; branch: string; gte?: number }
  | { on: 'evalPassed'; eval?: string; gte?: number }
  | { on: 'depth'; gte?: number | 'last' }
  | { on: 'creditsOpened' }
  | { on: 'tapped'; slot: string };

export type TriggerName = TriggerLeaf['on'];

/** A trigger: one condition, or a combination. Content never contains code. */
export type Trigger = TriggerLeaf | { all: Trigger[] } | { any: Trigger[] } | { not: Trigger };

// ---- notes.json ----

export interface Source {
  url: string;
  title: string;
  by?: string;
  year: number;
  checked: string; // the date someone confirmed the line says only what the source says (YYYY-MM-DD)
  also?: string;
  supports?: string; // the part of the source the line relies on
  resolved?: string; // a fact check
  check?: string; // anything not confirmed first-hand
  licence?: string;
}

export type NoteKind = 'story' | 'field' | 'lab' | 'record';

export interface Note extends Item {
  kind: NoteKind;
  when?: Trigger; // absent only for `record`
  text: string;
  source?: Source; // required for `field`
  was?: string; // the shipped text, when a fact check changed it
  fiction?: string; // set when the line is invented but could read as fact
}

export interface NotesFile {
  file: string;
  version: number;
  maxLength: number;
  notes: Note[];
}

// ---- whispers.json ----

export type WhisperLayer = 'act1' | 'act2' | 'act3' | 'act4' | 'act5' | 'machine'
  | 'era1' | 'era2' | 'era3' | 'era4' | 'omega' | 'universe' | 'depth' | 'any';
export type WhisperSlot = 'excuse' | 'task' | 'slowestRoom' | 'pairwise' | 'author' | 'machineHall' | 'lessonNode';

export interface WhisperRules {
  minGapDefault: number; // game minutes between whispers
  firstRunMin: number;
  firstRunMax: number;
  perUniverseMax: number;
  places: string[];
  never: string[];
  onceEach: boolean;
  keptAcrossResets: boolean;
  restraint: string[];
}

export interface Whisper extends Item {
  layer: WhisperLayer;
  thread: string; // a key of `threads`
  place: string; // one of rules.places
  also?: string; // a second place
  slot?: WhisperSlot;
  when: Trigger;
  until?: Trigger; // once this holds the line's moment has passed: if not shown yet, it stays silent in this lab
  after?: string; // a whisper that must have been shown first
  minGap?: number;
  text?: string;
  draw?: string; // a drawer id, for pictures
  lines?: [string, string][]; // credits rows
  byUniverse?: Record<string, string>; // universe number to text
  name?: string; // a lesson node's name
  desc?: string; // a lesson node's description
  fill?: Record<string, string>; // placeholder to what fills it
  fallback?: string;
  detail?: string;
  plain: string; // how it reads to a player who never notices
  countsTowardRate?: boolean;
  replaces?: string; // a note id
}

export interface ReservedWhisper {
  id: string;
  earliest: Release | 'later'; // 'later': no release planned yet
  thread: string | null;
  place: string | null;
  draft: string;
  held?: string;
  basis?: string;
  comment?: string;
}

export interface WhispersFile {
  file: string;
  version: number;
  rules: WhisperRules;
  threads: Record<string, string>;
  whispers: Whisper[];
  reserve: ReservedWhisper[];
}

// ---- milestones.json ----

export interface Milestone extends Item {
  name: string; // Stats label
  layer: string; // the act or era it belongs to
  when: Trigger;
  toast: string;
  note: string; // a note id: the story note shown at that moment
}

export interface Achievement extends Item {
  name: string;
  hidden: boolean; // shows as ??? until earned
  when: Trigger;
  toast: string | null;
  note: string; // a `record` note id
}

export interface MilestonesFile {
  file: string;
  version: number;
  toastMaxLength: number;
  milestones: Milestone[];
  achievements: Achievement[];
}

// ---- events.json ----

/** `event`: the room the event picked; otherwise a named room. */
export type EffectRoom = 'event' | RoomId;
export type BuffStat = 'compute' | 'pressure' | 'judging' | 'humanJudging' | 'humanAccuracy' | 'mainsWater' | 'cooling';

export type Effect =
  | { do: 'spend'; incomeSec: number }
  | { do: 'gain'; incomeSec: number }
  | { do: 'audit'; voluntary?: boolean }
  | { do: 'auditRisk'; add: number }
  | { do: 'pause'; sec: number }
  | { do: 'inspection'; honestPays: { incomeSec: number }; fakeCost: 'audit' }
  | { do: 'graders'; perRoom: number }
  | { do: 'labels'; perRoom?: number; room?: EffectRoom; add?: number; min?: number }
  | { do: 'fake'; room: EffectRoom; shareOfProgress: number }
  | { do: 'progress'; room: EffectRoom; mul: number }
  | { do: 'data'; supplySec: number }
  | { do: 'tanker'; sec: number }
  | { do: 'buff'; stat: BuffStat; mul: number; sec: number; after?: number } // sec 0: rest of the run
  | { do: 'gridBoost'; mw: number; afterSec?: number }
  | { do: 'discount'; buy: string; mul: number; count: number }
  | { do: 'schedule'; event: string; afterSec: number };

export type EffectName = Effect['do'];

export interface Choice {
  label: string;
  effects: Effect[]; // applied in order
  toast?: string;
  note?: string; // a note id to add
}

export interface LabEventDef extends Item {
  label: string; // the small lowercase kicker on the card
  title: string;
  body: string;
  when: Trigger;
  room?: 'random';
  act?: number;
  era?: number;
  fill?: Record<string, string>;
  choices: Choice[]; // two: a card that asks nothing is not an event
  default: number; // the choice taken when the timer runs out
  basis?: string;
  source?: string;
  fiction?: string;
}

export interface EventTiming {
  firstAfter: number;
  retryAfter: number;
  gapMin: number;
  gapRand: number;
  decideWithin: number;
  comment?: string;
}

/** The fictional Compute Registry. */
export interface Regulator {
  fiction: true;
  name: string;
  short: string;
  line: number;
  lineText: string;
  strictLine: number;
  strictLineText: string;
  inspector: string;
  about: string;
  rules: string[];
}

export interface EventsFile {
  file: string;
  version: number;
  timing: EventTiming;
  regulator: Regulator;
  events: LabEventDef[];
}

// ---- arc.json ----

/** Rows of colour indices 0 to 9; 0 is the background. */
export type Grid = number[][];
export interface ArcPair { input: Grid; output: Grid }
export type ArcKind = 'same' | 'grow' | 'shrink';

export interface ArcTask {
  id: string; // ARC's own id
  tier: 1 | 2;
  kind: ArcKind; // how the output's size relates to the input's
  train: ArcPair[];
  test: ArcPair;
}

export interface ArcFile {
  source: string;
  licence: string;
  licenceCheck: string;
  notice: string; // shown on the credits screen
  /** maxSide: the largest grid side kept. card: the Abstraction card's grid area (px) on a 390×844 phone, and minCell the
   *  smallest cell (px) a grid may be drawn at there (src/data/arcfit.ts, tools/data/arc.py). */
  rules: { maxSide: number; maxTrain: number; seed: number; colours: string; card: { w: number; h: number }; minCell: number };
  counts: Record<ArcKind, number>;
  tasks: ArcTask[];
}

// ---- rooms.json ----

/** A plot on the lab floor, in tiles (22 px each). Rooms open at the bottom unless door is 'top'; the door is in the middle of that wall unless `dx` says how far along it. */
export interface Plot { x: number; y: number; w: number; h: number; door?: 'top'; dx?: number }

/** A training room's own loop (automation 3): each number is per depth, and a missing one is 0. "Own" numbers act in the
 *  room itself; the rest act lab-wide. A negative number lowers the thing. */
export interface RoomLoop {
  self?: number; // own self-improvement, +share per depth
  press?: number; // own pressure, +share per depth (it moves to the graduated thing)
  judge?: number; // own judging strength, +share per depth
  data?: number; // own data per run, +share per depth
  agent?: number; // own agents' speed, +share per depth
  learn?: number; // progress per run in every room, +share per depth
  dataSave?: number; // data every room needs, −share per depth, up to dataSaveMax
  dataSaveMax?: number;
  compute?: number; // the lab's compute, +share per depth
  agentCompute?: number; // compute each agent uses, +share per depth
  mw?: number; // power draw, MW per depth
  water?: number; // the lab's water demand, +share per depth
}
/** What a mature loop becomes when its room passes its exam (src/sim/exam.ts); the rules give each kind its effect, the map its drawing. */
export type GradKind = 'grades' | 'pipeline' | 'proof' | 'crew' | 'fab' | 'wetlab' | 'studio' | 'kernels' | 'ci' | 'puzzles' | 'arena';
export interface RoomGrad {
  kind: GradKind;
  what: string; // what leaves the room
  where: string; // where it stands on the map
  gives: string; // what it does
  say: string; // the toast when it arrives
  depth?: number; // the most loop depth its exam waits for (default LOOP.max); gradDepth() also lowers it for a room built late
}
/** The kinds of cheat the room's bench cards show (their `kind`, src/ui/tasks/): by tier, and the one that only exists once it improves itself. */
export interface RoomCheats { tiers: string[][]; loop: string }
/** When a training room's plot opens and what it costs, if not the default (the room before it built, BUILD(k)). */
export interface RoomOpen {
  after?: string; // the room whose build opens this plot (default: the one before it in the list)
  wait?: number; // seconds after that build before it opens: until then the plot shows, and says how long
  cost?: number; // its price (default BUILD(k), ×40 a room): a room opened early is priced for when it opens
  machine?: boolean; // the plot also waits for the Machine
  loops?: number; // the plot also waits until this many of the rooms the Machine counts improve themselves (an act's seam)
  counts?: boolean; // false: its loop doesn't count toward the rooms the Machine needs (MACHINE_NEED)
}
/** A training room. Its place in the list is its place in the build order (and its costs grow with it), unless `open` says otherwise. */
export interface TrainingRoomDef extends Item {
  task: string; // the bench task it teaches (src/ui/tasks/)
  screen: string; // the wall-screen drawer (src/ui/screens.ts)
  plot: Plot;
  hand?: number; // runs a second by hand before anyone is hired (the first room's own researcher)
  maths?: boolean; // maths-like: Arithmetic checks its proofs once it has passed
  loop: RoomLoop;
  cheats?: RoomCheats; // none: the bench never brings its cheats forward
  grad?: RoomGrad; // none: the room has no exam
  open?: RoomOpen; // none: opens once the room before it is built, at BUILD(k)
  rank?: number; // its place on the cost curve (BUILD, CS, VAL) in place of its index; none: its index
  act?: number; // the act it belongs to, 1 to 5; none: derived from its place (rooms.ts, derivedAct)
}
/** What the Machine needs: `need` looping rooms that count, at most `early` of them from Acts I to III (so a later act's
 *  rooms have to loop too), `built` rooms of an act after Act III standing, and `cost`. */
export interface MachineDef { need: number; cost: number; built: number; early: number }
/** A plot for a room that isn't a training room (the office, the grading office, the server room and the like). */
export interface FacilityPlot { id: string; plot: Plot }
export interface RoomsFile {
  file: string;
  version: number;
  comment?: string;
  machine: MachineDef;
  rooms: TrainingRoomDef[];
  facilities: FacilityPlot[];
}

/** Every content file, by name. */
export interface Content {
  rooms: RoomsFile;
  notes: NotesFile;
  whispers: WhispersFile;
  milestones: MilestonesFile;
  events: EventsFile;
  arc: ArcFile;
}
