// Checks content/*.json against the types in types.ts, plus the rules in content/README.md that types can't say
// (unique ids, id style, text lengths, references between files). Pure: no DOM, no file access.
// Each object checker lists every field of its type, so tsc fails if a field is added to types.ts and not here.
import type {
  Achievement, ArcFile, ArcPair, ArcTask, Choice, Content, Effect, EventTiming, EventsFile, Grid, LabEventDef,
  Milestone, MilestonesFile, Note, NotesFile, Regulator, ReservedWhisper, Source, Trigger, TriggerLeaf, Whisper,
  WhisperRules, WhispersFile, FacilityPlot, Plot, MachineDef, RoomGrad, RoomCheats, RoomLoop, RoomOpen, RoomsFile, TrainingRoomDef,
} from './types.ts';
import { OTHER_ROOMS, TRAINING_ROOMS } from './types.ts';
import { cardProblems } from './arcfit.ts';

/** Checks a value and appends a line per problem. T is the type it accepts (compile-time only). */
export interface Check<T> { (v: unknown, at: string, out: string[]): void; readonly _t?: T }
interface Field<T, R extends boolean> { c: Check<T>; req: R }
type Spec<T> = { [K in keyof T]-?: undefined extends T[K] ? Field<Exclude<T[K], undefined>, false> : Field<T[K], true> };

const req = <T>(c: Check<T>): Field<T, true> => ({ c, req: true });
const opt = <T>(c: Check<T>): Field<T, false> => ({ c, req: false });
const show = (v: unknown) => JSON.stringify(v)?.slice(0, 60);
const check = <T>(ok: (v: unknown) => boolean, what: string): Check<T> =>
  (v, at, out) => { if (!ok(v)) out.push(`${at}: expected ${what}, got ${show(v)}`); };

const str: Check<string> = check(v => typeof v === 'string', 'a string');
const num: Check<number> = check(v => typeof v === 'number' && Number.isFinite(v), 'a number');
const int: Check<number> = check(v => Number.isInteger(v), 'an integer');
const bool: Check<boolean> = check(v => typeof v === 'boolean', 'true or false');
const nul: Check<null> = check(v => v === null, 'null');
const date: Check<string> = check(v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v), 'a date YYYY-MM-DD');
const release: Check<`R${number}`> = check(v => typeof v === 'string' && /^R\d+$/.test(v), 'a release like R2');
const lit = <const L extends readonly (string | number | boolean)[]>(...vals: L): Check<L[number]> =>
  check(v => vals.includes(v as L[number]), 'one of ' + vals.join(', '));
const either = <A, B>(a: Check<A>, b: Check<B>): Check<A | B> => (v, at, out) => {
  const ea: string[] = [], eb: string[] = [];
  a(v, at, ea); if (!ea.length) return;
  b(v, at, eb); if (!eb.length) return;
  out.push(...(ea.length <= eb.length ? ea : eb));
};
const arr = <T>(c: Check<T>): Check<T[]> => (v, at, out) => {
  if (!Array.isArray(v)) { out.push(`${at}: expected a list, got ${show(v)}`); return; }
  v.forEach((x, i) => c(x, `${at}[${i}]`, out));
};
const rec = <T>(c: Check<T>): Check<Record<string, T>> => (v, at, out) => {
  if (!isObj(v)) { out.push(`${at}: expected an object, got ${show(v)}`); return; }
  for (const [k, x] of Object.entries(v)) c(x, `${at}.${k}`, out);
};
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
function fields(spec: Record<string, Field<unknown, boolean>>, v: unknown, at: string, out: string[]) {
  if (!isObj(v)) { out.push(`${at}: expected an object, got ${show(v)}`); return; }
  for (const [k, f] of Object.entries(spec)) {
    if (v[k] === undefined) { if (f.req) out.push(`${at}: missing ${k}`); }
    else f.c(v[k], `${at}.${k}`, out);
  }
  for (const k of Object.keys(v)) if (!(k in spec)) out.push(`${at}: unknown field ${k}`);
}
const obj = <T>(spec: Spec<T>): Check<T> => (v, at, out) => fields(spec, v, at, out);
/** A union of objects told apart by one field (`on`, `do`): one spec per variant, without that field. */
type Variants<U, D extends keyof U> = { [N in U[D] & string]: Spec<Omit<Extract<U, Record<D, N>>, D>> };
const tagged = <U, D extends keyof U & string>(d: D, specs: Variants<U, D>): Check<U> => (v, at, out) => {
  if (!isObj(v)) { out.push(`${at}: expected an object, got ${show(v)}`); return; }
  const tag = v[d], spec = (specs as Record<string, Record<string, Field<unknown, boolean>>>)[tag as string];
  if (!spec) { out.push(`${at}.${d}: unknown ${d} ${show(tag)}`); return; }
  fields({ ...spec, [d]: req(str) }, v, at, out);
};
const lazy = <T>(f: () => Check<T>): Check<T> => (v, at, out) => f()(v, at, out);

// ---- triggers ----

const training = lit(...TRAINING_ROOMS), other = lit(...OTHER_ROOMS), room = either(training, other);
const gte = opt(num); // a trigger with no comparison is true once the thing has happened
const leaf: Check<TriggerLeaf> = tagged<TriggerLeaf, 'on'>('on', {
  start: {}, roundsGraded: { gte }, benchRounds: { gte }, handGraded: { gte },
  benchCatch: { gte, room: opt(training), roundsGte: opt(int) }, money: { gte },
  hired: { staff: req(lit('res', 'graders', 'engineers', 'curators')), gte },
  roomBuilt: { room: req(other) }, trainingRoomBuilt: { room: req(training) }, trainingRooms: { gte },
  roomsAtTier: { tier: req(lit(1, 2, 3)), gte }, roomLevel: { room: req(room), gte }, roomLoop: { room: req(training), gte }, roomGraduated: { room: opt(training) },
  examRoom: {}, workshop: {}, robotHello: {}, woken: {}, trick: {}, minute: { gte }, silent: { gte }, daytime: {}, machineLearns: {}, orderBuilt: { order: req(lit('jetty', 'canopy', 'maze', 'glasshouse', 'tower', 'station', 'clinic', 'school', 'greathall')) }, act: { gte }, audits: { gte }, fakeShare: { gt: opt(num) }, tired: {}, honesty: { gte: opt(num) }, passRate: { gt: opt(num) },
  shortage: { res: req(lit('power', 'water', 'data')) }, crawlers: { gte },
  generators: { gte }, chillers: { gte }, fullComputeNoChiller: { gte },
  interpStudies: { gte },
  flops: { passes: req(lit('alexnet', 'gpt3', 'frontier', 'beyond')) }, regulatorLine: {},
  eventChosen: { event: req(str), choice: req(int) }, machine: {}, era: { gte },
  ending: { kind: opt(lit('honest', 'mostly', 'fooled')) }, benchMode: { mode: req(lit('pairwise')) },
  season: { is: req(str) }, weather: { is: req(lit('rain', 'heat')), gt: opt(num) }, sinceNote: { note: req(str), gte }, cheatLogComplete: { rooms: req(lit('core')) },
  universe: { gte }, lessonsUnlocked: { branch: req(str), gte }, evalPassed: { eval: opt(str), gte },
  depth: { gte: opt(either(num, lit('last'))) }, creditsOpened: {}, tapped: { slot: req(str) },
});
const sub = lazy(() => trigger);
const all = obj<{ all: Trigger[] }>({ all: req(arr(sub)) });
const any = obj<{ any: Trigger[] }>({ any: req(arr(sub)) });
const not = obj<{ not: Trigger }>({ not: req(sub) });
export const trigger: Check<Trigger> = (v, at, out) =>
  (!isObj(v) ? leaf : 'all' in v ? all : 'any' in v ? any : 'not' in v ? not : leaf)(v, at, out);

// ---- the files ----

const source = obj<Source>({
  url: req(str), title: req(str), by: opt(str), year: req(int), checked: req(date), also: opt(str),
  supports: opt(str), resolved: opt(str), check: opt(str), licence: opt(str),
});
const item = { id: req(str), since: req(release), retired: opt(release), comment: opt(str) };
const note = obj<Note>({
  ...item, kind: req(lit('story', 'field', 'lab', 'record')), when: opt(trigger), text: req(str),
  source: opt(source), was: opt(str), fiction: opt(str),
});
const notesFile = obj<NotesFile>({ file: req(str), version: req(int), maxLength: req(int), notes: req(arr(note)) });

const whisperRules = obj<WhisperRules>({
  minGapDefault: req(num), firstRunMin: req(int), firstRunMax: req(int), perUniverseMax: req(int),
  places: req(arr(str)), never: req(arr(str)), onceEach: req(bool), keptAcrossResets: req(bool), restraint: req(arr(str)),
});
const pair: Check<[string, string]> = (v, at, out) => {
  if (!Array.isArray(v) || v.length !== 2) out.push(`${at}: expected a pair of strings`);
  else arr(str)(v, at, out);
};
const whisper = obj<Whisper>({
  ...item,
  layer: req(lit('act1', 'act2', 'act3', 'act4', 'act5', 'machine', 'era1', 'era2', 'era3', 'era4', 'omega', 'universe', 'depth', 'any')),
  thread: req(str), place: req(str), also: opt(str),
  slot: opt(lit('excuse', 'task', 'slowestRoom', 'pairwise', 'author', 'machineHall', 'lessonNode')),
  when: req(trigger), until: opt(trigger), after: opt(str), minGap: opt(num), text: opt(str), draw: opt(str), lines: opt(arr(pair)),
  byUniverse: opt(rec(str)), name: opt(str), desc: opt(str), fill: opt(rec(str)), fallback: opt(str),
  detail: opt(str), plain: req(str), countsTowardRate: opt(bool), replaces: opt(str),
});
const reserved = obj<ReservedWhisper>({
  id: req(str), earliest: req(either(release, lit('later'))), thread: req(either(str, nul)), place: req(either(str, nul)),
  draft: req(str), held: opt(str), basis: opt(str), comment: opt(str),
});
const whispersFile = obj<WhispersFile>({
  file: req(str), version: req(int), rules: req(whisperRules), threads: req(rec(str)),
  whispers: req(arr(whisper)), reserve: req(arr(reserved)),
});

const milestone = obj<Milestone>({ ...item, name: req(str), layer: req(str), when: req(trigger), toast: req(str), note: req(str) });
const achievement = obj<Achievement>({
  ...item, name: req(str), hidden: req(bool), when: req(trigger), toast: req(either(str, nul)), note: req(str),
});
const milestonesFile = obj<MilestonesFile>({
  file: req(str), version: req(int), toastMaxLength: req(int), milestones: req(arr(milestone)), achievements: req(arr(achievement)),
});

const effRoom = req(either(lit('event'), room));
const effect: Check<Effect> = tagged<Effect, 'do'>('do', {
  spend: { incomeSec: req(num) }, gain: { incomeSec: req(num) }, audit: { voluntary: opt(bool) },
  auditRisk: { add: req(num) }, pause: { sec: req(num) },
  inspection: { honestPays: req(obj<{ incomeSec: number }>({ incomeSec: req(num) })), fakeCost: req(lit('audit')) },
  graders: { perRoom: req(num) },
  labels: { perRoom: opt(num), room: opt(either(lit('event'), room)), add: opt(num), min: opt(num) },
  fake: { room: effRoom, shareOfProgress: req(num) }, progress: { room: effRoom, mul: req(num) },
  data: { supplySec: req(num) }, tanker: { sec: req(num) },
  buff: {
    stat: req(lit('compute', 'pressure', 'judging', 'humanJudging', 'humanAccuracy', 'mainsWater', 'cooling')),
    mul: req(num), sec: req(num), after: opt(num),
  },
  gridBoost: { mw: req(num), afterSec: opt(num) }, discount: { buy: req(str), mul: req(num), count: req(int) },
  schedule: { event: req(str), afterSec: req(num) },
});
const choice = obj<Choice>({ label: req(str), effects: req(arr(effect)), toast: opt(str), note: opt(str) });
const labEvent = obj<LabEventDef>({
  ...item, label: req(str), title: req(str), body: req(str), when: req(trigger), room: opt(lit('random')),
  act: opt(int), era: opt(int), fill: opt(rec(str)), choices: req(arr(choice)), default: req(int),
  basis: opt(str), source: opt(str), fiction: opt(str),
});
const timing = obj<EventTiming>({
  firstAfter: req(num), retryAfter: req(num), gapMin: req(num), gapRand: req(num), decideWithin: req(num), comment: opt(str),
});
const regulator = obj<Regulator>({
  fiction: req(lit(true)), name: req(str), short: req(str), line: req(num), lineText: req(str),
  strictLine: req(num), strictLineText: req(str), inspector: req(str), about: req(str), rules: req(arr(str)),
});
const eventsFile = obj<EventsFile>({
  file: req(str), version: req(int), timing: req(timing), regulator: req(regulator), events: req(arr(labEvent)),
});

const grid: Check<Grid> = arr(arr(lit(0, 1, 2, 3, 4, 5, 6, 7, 8, 9)));
const arcPair = obj<ArcPair>({ input: req(grid), output: req(grid) });
const arcTask = obj<ArcTask>({
  id: req(str), tier: req(lit(1, 2)), kind: req(lit('same', 'grow', 'shrink')), train: req(arr(arcPair)), test: req(arcPair),
});
const arcFile = obj<ArcFile>({
  source: req(str), licence: req(str), licenceCheck: req(str), notice: req(str),
  rules: req(obj<ArcFile['rules']>({ maxSide: req(int), maxTrain: req(int), seed: req(int), colours: req(str),
    card: req(obj<ArcFile['rules']['card']>({ w: req(num), h: req(num) })), minCell: req(num) })),
  counts: req(obj<ArcFile['counts']>({ same: req(int), grow: req(int), shrink: req(int) })), tasks: req(arr(arcTask)),
});

const plot = obj<Plot>({ x: req(num), y: req(num), w: req(num), h: req(num), door: opt(lit('top')), dx: opt(num) });
const loopN = opt(num);
const roomLoop = obj<RoomLoop>({
  self: loopN, press: loopN, judge: loopN, data: loopN, agent: loopN, learn: loopN, dataSave: loopN, dataSaveMax: loopN,
  compute: loopN, agentCompute: loopN, mw: loopN, water: loopN,
});
const roomGrad = obj<RoomGrad>({
  kind: req(lit('grades', 'pipeline', 'proof', 'crew', 'fab', 'wetlab', 'studio', 'kernels', 'ci', 'puzzles', 'arena')),
  what: req(str), where: req(str), gives: req(str), say: req(str), depth: opt(num),
});
const roomOpen = obj<RoomOpen>({ after: opt(str), wait: opt(num), cost: opt(num), machine: opt(bool), loops: opt(int), counts: opt(bool) });
const roomCheats = obj<RoomCheats>({ tiers: req(arr(arr(str))), loop: req(str) });
export const trainingRoom = obj<TrainingRoomDef>({
  id: req(str), since: req(release), retired: opt(release), comment: opt(str),
  task: req(str), screen: req(str), plot: req(plot), hand: opt(num), maths: opt(bool), loop: req(roomLoop), cheats: opt(roomCheats), grad: opt(roomGrad), open: opt(roomOpen),
  rank: opt(num), act: opt(int),
});
const machineDef = obj<MachineDef>({ need: req(int), cost: req(num), built: req(int), early: req(int) });
const facility = obj<FacilityPlot>({ id: req(str), plot: req(plot) });
const roomsFile = obj<RoomsFile>({ file: req(str), version: req(int), comment: opt(str), machine: req(machineDef), rooms: req(arr(trainingRoom)), facilities: req(arr(facility)) });

/** The type checker for each content file, by name. */
export const FILES: { [K in keyof Content]: Check<Content[K]> } = {
  rooms: roomsFile, notes: notesFile, whispers: whispersFile, milestones: milestonesFile, events: eventsFile, arc: arcFile,
};

// ---- rules across items and files (run only once every file has its types right) ----

function leaves(t: Trigger, f: (l: TriggerLeaf) => void) {
  if ('all' in t) t.all.forEach(x => leaves(x, f));
  else if ('any' in t) t.any.forEach(x => leaves(x, f));
  else if ('not' in t) leaves(t.not, f);
  else f(t);
}

/** The README's rules that need more than one item: ids, lengths, references. Returns one line per problem. */
export function crossCheck(c: Content): string[] {
  const out: string[] = [];
  const ids = (name: string, list: { id: string }[], style: RegExp) => {
    const seen = new Set<string>();
    for (const x of list) {
      if (seen.has(x.id)) out.push(`${name}: id ${x.id} is used twice`);
      seen.add(x.id);
      if (!style.test(x.id)) out.push(`${name}: id ${x.id} doesn't match ${style}`);
    }
    return seen;
  };
  const camel = /^[a-z][A-Za-z0-9]*$/;
  const notes = ids('notes', c.notes.notes, camel);
  const whispers = ids('whispers', [...c.whispers.whispers, ...c.whispers.reserve], /^w\.[a-z][A-Za-z0-9]*$/);
  ids('milestones', c.milestones.milestones, /^m\.[a-z][A-Za-z0-9]*$/);
  ids('achievements', c.milestones.achievements, /^a\.[a-z][A-Za-z0-9]*$/);
  const events = ids('events', c.events.events, camel);
  ids('arc', c.arc.tasks, /^[0-9a-f]{8}$/);
  out.push(...roomRules(c.rooms.rooms, true, c.rooms.facilities), ...machineRules(c.rooms.machine, c.rooms.rooms));
  const triggerRefs = (at: string, t: Trigger) => leaves(t, l => {
    if (l.on === 'sinceNote' && !notes.has(l.note)) out.push(`${at}: sinceNote names unknown note ${l.note}`);
    if (l.on === 'eventChosen') {
      const e = c.events.events.find(x => x.id === l.event);
      if (!e) out.push(`${at}: eventChosen names unknown event ${l.event}`);
      else if (l.choice >= e.choices.length) out.push(`${at}: event ${l.event} has no choice ${l.choice}`);
    }
  });
  const noteRef = (at: string, id: string | undefined) => { if (id !== undefined && !notes.has(id)) out.push(`${at}: unknown note ${id}`); };

  for (const n of c.notes.notes) {
    const at = 'notes ' + n.id;
    if (n.text.length > c.notes.maxLength) out.push(`${at}: text is ${n.text.length} characters, over ${c.notes.maxLength}`);
    if (n.kind === 'field' && !n.source) out.push(`${at}: a field note needs a source`);
    if (n.kind === 'record' ? n.when : !n.when) out.push(`${at}: ${n.kind === 'record' ? 'a record note has no when' : 'needs a when'}`);
    if (n.when) triggerRefs(at, n.when);
  }

  const { rules, threads } = c.whispers;
  for (const w of c.whispers.whispers) {
    const at = 'whispers ' + w.id;
    if (!(w.thread in threads)) out.push(`${at}: unknown thread ${w.thread}`);
    for (const p of [w.place, w.also]) if (p !== undefined && !rules.places.includes(p)) out.push(`${at}: unknown place ${p}`);
    if (w.after !== undefined && !whispers.has(w.after)) out.push(`${at}: after names unknown whisper ${w.after}`);
    if ([w.text, w.draw, w.lines, w.byUniverse, w.name, w.detail].every(x => x === undefined)) out.push(`${at}: needs text, draw, lines, byUniverse, name or detail`);
    noteRef(at + ' replaces', w.replaces);
    triggerRefs(at, w.when);
    if (w.until) triggerRefs(at + ' until', w.until);
  }
  for (const r of c.whispers.reserve) {
    if (r.thread !== null && !(r.thread in threads)) out.push(`whispers reserve ${r.id}: unknown thread ${r.thread}`);
  }

  const { toastMaxLength } = c.milestones;
  for (const m of [...c.milestones.milestones, ...c.milestones.achievements]) {
    const at = 'milestones ' + m.id;
    if (m.toast !== null && m.toast.length > toastMaxLength) out.push(`${at}: toast is ${m.toast.length} characters, over ${toastMaxLength}`);
    noteRef(at, m.note);
    triggerRefs(at, m.when);
  }
  for (const a of c.milestones.achievements) {
    const n = c.notes.notes.find(x => x.id === a.note);
    if (n && n.kind !== 'record') out.push(`milestones ${a.id}: an achievement's note should be a record note, not ${n.kind}`);
  }

  for (const e of c.events.events) {
    const at = 'events ' + e.id;
    if (e.choices.length !== 2) out.push(`${at}: needs two choices (a card that asks nothing is not an event)`);
    if (e.default < 0 || e.default >= e.choices.length) out.push(`${at}: default ${e.default} is not a choice`);
    triggerRefs(at, e.when);
    e.choices.forEach((ch, i) => {
      noteRef(`${at} choice ${i}`, ch.note);
      for (const f of ch.effects) if (f.do === 'schedule' && !events.has(f.event)) out.push(`${at}: schedules unknown event ${f.event}`);
    });
  }

  const { maxSide, maxTrain } = c.arc.rules, counts = { same: 0, grow: 0, shrink: 0 };
  const gridOk = (at: string, g: Grid) => {
    if (!g.length || g.length > maxSide || g.some(r => r.length !== g[0]!.length) || g[0]!.length > maxSide)
      out.push(`${at}: grid must be a rectangle, 1 to ${maxSide} on each side`);
  };
  for (const t of c.arc.tasks) {
    const at = 'arc ' + t.id;
    counts[t.kind]++;
    if (t.train.length < 2 || t.train.length > maxTrain) out.push(`${at}: needs 2 to ${maxTrain} train pairs`);
    [...t.train, t.test].forEach((p, i) => { gridOk(`${at} pair ${i} input`, p.input); gridOk(`${at} pair ${i} output`, p.output); });
    // fair on a phone: no grid on the card under minCell px, and no honest answer that looks like a copy (arcfit.ts)
    for (const why of cardProblems(t, c.arc.rules.card.w, c.arc.rules.card.h, c.arc.rules.minCell)) out.push(`${at}: ${why}`);
  }
  for (const k of ['same', 'grow', 'shrink'] as const)
    if (counts[k] !== c.arc.counts[k]) out.push(`arc: counts.${k} is ${c.arc.counts[k]}, but ${counts[k]} tasks are ${k}`);
  return out;
}

/** Rules for a list of training rooms: unique ids, one room per graduation kind, plots that don't overlap. `named`:
 *  every id must be one of TRAINING_ROOMS (the names triggers use); a test fixture's extra room may skip that. */
export function roomRules(rooms: TrainingRoomDef[], named: boolean, facilities: FacilityPlot[]): string[] {
  const out: string[] = [], seen = new Set<string>(facilities.map(f => f.id)), kinds = new Set<string>();
  rooms.forEach((r, i) => {
    const at = 'rooms ' + r.id;
    if (seen.has(r.id)) out.push(`rooms: id ${r.id} is used twice (rooms and facilities share ids)`);
    seen.add(r.id);
    if (!/^[a-z]+$/.test(r.id)) out.push(`${at}: id must be short lowercase`);
    if (named && !(TRAINING_ROOMS as readonly string[]).includes(r.id)) out.push(`${at}: not one of TRAINING_ROOMS in src/data/types.ts`);
    if (r.grad) { if (kinds.has(r.grad.kind)) out.push(`${at}: graduation kind ${r.grad.kind} is used twice`); kinds.add(r.grad.kind); }
    if (r.open?.after !== undefined) { // it may name a later room in the list, but the chain must end at the first room
      let q: TrainingRoomDef | undefined = r, n = 0;
      while (q && q !== rooms[0] && n++ <= rooms.length) { const j: number = rooms.indexOf(q); q = q.open?.after !== undefined ? rooms.find(x => x.id === q!.open!.after) : rooms[j - 1]; }
      if (q !== rooms[0]) out.push(`${at}: open.after must name another room, and lead back to the first one`); }
    if (r.open?.wait !== undefined && !(r.open.wait > 0)) out.push(`${at}: open.wait must be above 0`);
    if (r.open?.cost !== undefined && !(r.open.cost > 0)) out.push(`${at}: open.cost must be above 0`);
    if (r.open?.loops !== undefined) { const can = rooms.slice(0, i).filter(q => q.open?.counts !== false && !q.open?.machine).length;
      if (!(r.open.loops >= 1 && r.open.loops <= can)) out.push(`${at}: open.loops must be 1 to ${can} (the rooms before it that count and can loop before the Machine)`); }
    if (r.loop.dataSave !== undefined && r.loop.dataSaveMax === undefined) out.push(`${at}: dataSave needs dataSaveMax`);
    if (r.rank !== undefined && !(r.rank >= 0 && Number.isFinite(r.rank))) out.push(`${at}: rank must be a number, 0 or more`);
    if (r.act !== undefined && !(r.act >= 1 && r.act <= ACTS)) out.push(`${at}: act must be 1 to ${ACTS}`);
    if (named && r.act === undefined && i >= DERIVED_ROOMS) out.push(`${at}: a room after the first ${DERIVED_ROOMS} needs its act`);
    const p = r.plot;
    if (p.w <= 0 || p.h <= 0) out.push(`${at}: plot needs a size`);
    [...facilities, ...rooms.slice(0, i)].forEach(q => { const o = q.plot;
      if (p.x < o.x + o.w && o.x < p.x + p.w && p.y < o.y + o.h && o.y < p.y + p.h) out.push(`${at}: plot overlaps ${q.id}'s`); });
  });
  return out;
}

/** How many acts the game has (docs/ideas/GROWTH.md). */
export const ACTS = 5;
/** The shipped rooms whose act may be left out (derivedAct); every room after them says its act. */
export const DERIVED_ROOMS = 10;
/** A room's act when it doesn't say: the first three rooms are Act I's, the next three Act II's, the rest Act III's
 *  (docs/ideas/GROWTH.md, "Acts"). Only rooms of Acts I to III count in the self-improvement term (logic.ts, TERM_ACT). */
export const derivedAct = (k: number) => k < 3 ? 1 : k < 6 ? 2 : 3;
/** The rules for the Machine's need (rooms.json, `machine`): `need` no more than the rooms that count and can loop before
 *  it, `built` no more than the rooms after Act III, and a price above 0. */
export function machineRules(m: MachineDef, rooms: TrainingRoomDef[]): string[] {
  const out: string[] = [], act = (r: TrainingRoomDef, k: number) => r.act ?? derivedAct(k);
  const counts = (r: TrainingRoomDef) => r.open?.counts !== false && !r.open?.machine, old = rooms.filter((r, k) => counts(r) && act(r, k) <= 3).length;
  const can = Math.min(m.early, old) + rooms.filter((r, k) => counts(r) && act(r, k) > 3).length, late = rooms.filter((r, k) => act(r, k) > 3).length;
  if (!(m.early >= 1 && m.early <= old)) out.push(`rooms machine: early must be 1 to ${old} (the rooms of Acts I to III that count)`);
  if (!(m.need >= 1 && m.need <= can)) out.push(`rooms machine: need must be 1 to ${can} (the rooms that count and can loop before the Machine)`);
  if (!(m.built >= 0 && m.built <= late)) out.push(`rooms machine: built must be 0 to ${late} (the rooms after Act III)`);
  if (!(m.cost > 0 && Number.isFinite(m.cost))) out.push('rooms machine: cost must be above 0');
  return out;
}
