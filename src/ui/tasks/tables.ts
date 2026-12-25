// The runs that are judged on their room's own table instead of a card (?river&panels; docs/design/PANELS.md, 11), by task. bench.ts asks
// here whether a run has one, and for its picture. A task that is not here keeps its card, in the same frame.
import type { Ctx } from '../canvas.ts';
import { drawBlankTable, paintMazeTable } from './mazetable.ts';
import { paintSortBench, paintSortTable } from './sorttable.ts';
import { still } from './still.ts';

/** `fits`: whether this run can lie on the table (Sorting's own routine at work cannot: it keeps its card). `paint`: the run on it, `t` of the way through, `rev` with the truth shown, `own` on the robots' table. `blank`: the next table, empty. */
interface Table { fits?: (x: any) => boolean; paint: (c: Ctx, x: any, X: number, Y: number, size: number, t: number, rev: boolean, own: boolean) => void; blank: (c: Ctx, X: number, Y: number, size: number, own: boolean) => void }
const TABLES: Record<string, Table> = { maze: { paint: paintMazeTable, blank: drawBlankTable }, sort: { fits: x => !(x.loop && x.own), paint: paintSortTable, blank: (c, X, Y, size, own) => paintSortBench(c, X, Y, size, own, false) } };
export const hasTable = (id: string, x: unknown): boolean => !!TABLES[id] && (TABLES[id].fits?.(x) ?? true);
export const blankTable = (id: string, c: Ctx, X: number, Y: number, size: number, own: boolean) => still(c, 'blank', id, own, X, Y, size, (g, x0, y0) => TABLES[id].blank(g, x0, y0, size, own));
/** The table as it stands. While the run plays its still parts are pictures (still.ts) and the rest is drawn anew each frame; once it has played it is one picture. */
export function drawTable(id: string, c: Ctx, x: unknown, X: number, Y: number, size: number, t: number, rev: boolean, own: boolean): void { const T = TABLES[id];
  if (t < 1) T.paint(c, x, X, Y, size, t, rev, own); else still(c, 'done', x, [id, rev, own], X, Y, size, (g, x0, y0) => T.paint(g, x, x0, y0, size, 1, rev, own)); }
