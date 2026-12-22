// The game's content, loaded from content/*.json and checked against src/data/types.ts (src/data/check.ts) when it
// loads, so a bad content drop fails loudly in the tests instead of quietly in the game. arc.json is not loaded here
// (src/data/arc.ts loads it for the Abstraction room). Of the whispers only the log's lines are used so far (src/sim/whispers.ts).
import notesJson from '../../content/notes.json' with { type: 'json' };
import eventsJson from '../../content/events.json' with { type: 'json' };
import milestonesJson from '../../content/milestones.json' with { type: 'json' };
import whispersJson from '../../content/whispers.json' with { type: 'json' };
import { FILES } from './check.ts';
import type { EventsFile, Item, LabEventDef, MilestonesFile, Milestone, Note, NotesFile, Release, Whisper, WhispersFile } from './types.ts';

/** The release the game is at. Content with a later `since` is drafted ahead and ignored. */
export const RELEASE: Release = 'R1';
const rel = (r: Release) => +r.slice(1);
/** Shipped by release r and not retired (tests force a later release with it). */
export const liveAt = (x: Item, r: Release) => rel(x.since) <= rel(r) && !x.retired;
/** Shipped and not retired. */
export const live = (x: Item) => liveAt(x, RELEASE);

function load<T>(name: 'notes' | 'events' | 'milestones' | 'whispers', v: unknown): T {
  const out: string[] = []; FILES[name](v, name, out);
  if (out.length) throw new Error('content/' + name + '.json does not match its type:\n' + out.slice(0, 5).join('\n'));
  return v as T;
}
export const notesFile = load<NotesFile>('notes', notesJson);
export const eventsFile = load<EventsFile>('events', eventsJson);
export const milestonesFile = load<MilestonesFile>('milestones', milestonesJson);
export const whispersFile = load<WhispersFile>('whispers', whispersJson);

/** Lab notes the log can show (story, field and lab notes; record notes belong to achievements). */
export const NOTE_LIST: Note[] = notesFile.notes.filter(n => live(n) && n.kind !== 'record');
/** Every note's text by id, record notes included (the Stats tab shows those). */
export const NOTE_TEXT: Record<string, string> = Object.fromEntries(notesFile.notes.filter(live).map(n => [n.id, n.text]));
export const MILESTONES: Milestone[] = milestonesFile.milestones.filter(live);
export const EVENT_DEFS: LabEventDef[] = eventsFile.events.filter(live);
/** Whispers this release ships (src/sim/whispers.ts files the notes log's lines; the other places wait for their slots). */
export const WHISPERS: Whisper[] = whispersFile.whispers.filter(live);
export const EVENT_TIMING = eventsFile.timing;
export const REGULATOR = eventsFile.regulator;
/** The intro's credit line. Only sources we can stand behind. */
export const INTRO_CREDIT = 'Inspired by bycloud\'s video on the bottleneck of recursive self-improvement.';
