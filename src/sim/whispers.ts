// The notes log's quiet lines (content/whispers.json, docs/ideas/WHISPER.md): which one is due, if any. Only the lines
// placed in the log and shipped by this release; the others wait for their slots. Pure, no DOM, and it draws nothing from
// the save's seed, so the lines never change how a run plays out.
// Covers: src/ui/notes.ts (the page files them), tests/whispers.test.ts, tools/balance/quiet.ts
import { WHISPERS, whispersFile } from '../data/content.ts';
import type { Whisper } from '../data/types.ts';
import { derive } from './logic.ts';
import type { Derived, State } from './logic.ts';
import { triggered } from './triggers.ts';

/** The lines among `list` that belong in the notes log. */
export const inLog = (list: Whisper[]) => list.filter(w => w.place === 'log' && w.text != null);
/** The ones this release files. */
export const QUIET: Whisper[] = inLog(WHISPERS);
const ID = new Set(whispersFile.whispers.map(w => w.id));

/** The line to file now, or null. `seen` is the notes log so far (the save's ui.notes, oldest first). Each line comes
 *  once per save, after the line it follows, at least its gap (60 game minutes) after the last one, and never once its moment
 *  has passed (`until`). */
export function dueQuiet(seen: readonly { k: string; t: number }[], s: State, G?: Derived, lines: Whisper[] = QUIET): Whisper | null {
  const has = (id: string) => seen.some(n => n.k === id), left = lines.filter(w => !has(w.id) && (!w.after || has(w.after)));
  if (!left.length) return null;
  let last: number | null = null;
  for (const n of seen) if (ID.has(n.k)) last = n.t;
  // a new universe starts the clock again: then only its own minutes are sure to have passed
  const since = last == null ? Infinity : s.t >= last ? s.t - last : s.t;
  const ready = left.filter(w => since >= (w.minGap ?? whispersFile.rules.minGapDefault) * 60);
  if (!ready.length) return null;
  const g = G ?? derive(s);
  return ready.find(w => triggered(w.when, s, g) && !(w.until && triggered(w.until, s, g))) ?? null;
}
