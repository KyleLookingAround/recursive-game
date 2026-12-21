// The ARC-AGI-1 tasks for the Abstraction room (content/arc.json, Apache 2.0: content/CREDITS.md), checked against their
// type and the card rule (src/data/arcfit.ts) when they load, so a bad refresh fails loudly. Pure: no DOM.
import arcJson from '../../content/arc.json' with { type: 'json' };
import { FILES } from './check.ts';
import { cardProblems } from './arcfit.ts';
import type { ArcFile } from './types.ts';

function load(v: unknown): ArcFile {
  const out: string[] = []; FILES.arc(v, 'arc', out);
  if (!out.length) { const f = v as ArcFile, { card, minCell } = f.rules; for (const t of f.tasks) for (const why of cardProblems(t, card.w, card.h, minCell)) out.push('arc ' + t.id + ': ' + why); }
  if (out.length) throw new Error('content/arc.json does not match its type or the card rule:\n' + out.slice(0, 5).join('\n'));
  return v as ArcFile;
}
/** The tasks, their rules (card size, smallest cell) and the Apache notice the credits show. */
export const ARC: ArcFile = load(arcJson);
