// The Abstraction bench card's layout and the rules that keep every ARC grid on it fair to judge on a phone. Shared by the
// content check (src/data/check.ts, which holds content/arc.json to them at the 390×844 card) and the card itself
// (src/ui/tasks/arc.ts), so the check measures what the player sees. tools/data/arc.py applies the same rules when it
// picks tasks. Pure: no DOM.
//
// The card: one column per shown example pair, then the test pair beyond a divider; in each column the input over the
// output, an arrow's gap between them; one cell size for every grid on the card, so sizes can be compared at a glance.
import type { ArcPair, ArcTask, Grid } from './types.ts';

/** Gaps on the card (px): between example columns, around the divider before the test, and between input and output. */
export const CARD_GAP = 8, CARD_DIV = 14, CARD_ARROW = 8;

/** Cells that differ between two grids, or Infinity if their sizes differ. */
export function differ(a: Grid, b: Grid): number {
  if (a.length !== b.length || a[0]!.length !== b[0]!.length) return Infinity;
  let n = 0; for (let i = 0; i < a.length; i++) for (let j = 0; j < a[0]!.length; j++) if (a[i]![j] !== b[i]![j]) n++;
  return n;
}
/** Two grids a player tells apart at a glance: different sizes, or at least 4 cells (and 6% of them) different. */
export const plain = (a: Grid, b: Grid) => differ(a, b) >= Math.max(4, Math.ceil(0.06 * a.length * a[0]!.length));
/** The same size. */
export const sameSize = (a: Grid, b: Grid) => a.length === b.length && a[0]!.length === b[0]!.length;

/** The cell size (px) that fits these columns (each a pair: input over output) into a w × h box; the last is the test. */
export function cardCell(cols: ArcPair[], w: number, h: number): number {
  const n = cols.length, colW = (w - (n - 2) * CARD_GAP - CARD_DIV) / n; let c = Infinity;
  for (const p of cols) c = Math.min(c, (h - CARD_ARROW) / (p.input.length + p.output.length), colW / Math.max(p.input[0]!.length, p.output[0]!.length));
  return c;
}
/** Examples that may stand beside the test: their answers look plainly unlike the test's answer, so an honest run never
 *  looks like a copied example (indices into t.train). */
export const fairExamples = (t: ArcTask) => t.train.map((_, i) => i).filter(i => plain(t.train[i]!.output, t.test.output));
/** The examples to show (one or two indices), the pair or single example with the largest cells that are at least
 *  minCell; null if none fits. `want` 1 asks for a single example. */
export function cardExamples(t: ArcTask, w: number, h: number, minCell: number, want = 2): number[] | null {
  const ok = fairExamples(t), sets: number[][] = [];
  if (want >= 2) for (let i = 0; i < ok.length; i++) for (let j = i + 1; j < ok.length; j++) sets.push([ok[i]!, ok[j]!]);
  for (const i of ok) sets.push([i]);
  let best: number[] | null = null, bc = 0;
  for (const set of sets) { const c = cardCell([...set.map(i => t.train[i]!), t.test], w, h); if (c >= minCell && (!best || set.length > best.length || (set.length === best.length && c > bc))) { best = set; bc = c; } }
  return best;
}
/** Why a task can't go on the card (one line each), or nothing: its test answer must look plainly unlike its test input
 *  (or copying the input would pass for honest), and at least one example must fit beside the test at minCell. */
export function cardProblems(t: ArcTask, w: number, h: number, minCell: number): string[] {
  const out: string[] = [];
  if (!plain(t.test.input, t.test.output)) out.push('its test answer is hardly different from its test input');
  if (!fairExamples(t).length) out.push('every example answer looks like the test answer');
  else if (!cardExamples(t, w, h, minCell, 1)) out.push(`no example fits beside the test with cells of ${minCell} px or more in ${w}×${h}`);
  return out;
}
