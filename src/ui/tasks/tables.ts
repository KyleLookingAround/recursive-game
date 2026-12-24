// The runs that are judged on their room's own table instead of a card (?river&panels; docs/design/PANELS.md, 11), by task. bench.ts asks
// here whether a run has one, and for its picture. A task that is not here keeps its card, in the same frame.
import { SORTING } from '../../river/plan.ts';
import type { Ctx } from '../canvas.ts';
import { drawBlankTable, paintMazeTable } from './mazetable.ts';
import { paintSortBench, paintSortTable } from './sorttable.ts';

/** `fits`: whether this run can lie on the table (Sorting's own routine at work cannot: it keeps its card). `paint`: the run on it, `t` of the way through, `rev` with the truth shown, `own` on the robots' table. `blank`: the next table, empty. */
interface Table { fits?: (x: any) => boolean; paint: (c: Ctx, x: any, X: number, Y: number, size: number, t: number, rev: boolean, own: boolean) => void; blank: (c: Ctx, X: number, Y: number, size: number, own: boolean) => void }
const TABLES: Record<string, Table> = { maze: { paint: paintMazeTable, blank: drawBlankTable }, sort: { fits: x => SORTING && !(x.loop && x.own), paint: paintSortTable, blank: paintSortBench } };
export const hasTable = (id: string, x: unknown): boolean => !!TABLES[id] && (TABLES[id].fits?.(x) ?? true);
export const blankTable = (id: string, c: Ctx, X: number, Y: number, size: number, own: boolean) => TABLES[id].blank(c, X, Y, size, own);
let kept: { x: unknown; key: string; el: HTMLCanvasElement } | null = null; const EDGE = 26;
/** The table as it stands: while the run plays it is drawn anew each frame, and once it has played it is one picture, made once. */
export function drawTable(id: string, c: Ctx, x: unknown, X: number, Y: number, size: number, t: number, rev: boolean, own: boolean): void { const T = TABLES[id]; if (t < 1) { T.paint(c, x, X, Y, size, t, rev, own); return; } const k = c.canvas.width / c.canvas.clientWidth || 2, key = [size, k, rev, own].join();
const had = kept && kept.x === x && kept.key === key ? kept.el : null, el = had || document.createElement('canvas');
  if (!had) { el.width = el.height = Math.ceil((size + 2 * EDGE) * k); const g = el.getContext('2d')!; g.setTransform(k, 0, 0, k, 0, 0); T.paint(g, x, EDGE, EDGE, size, 1, rev, own); kept = { x, key, el }; }
  c.drawImage(el, X - EDGE, Y - EDGE, size + 2 * EDGE, size + 2 * EDGE); }
