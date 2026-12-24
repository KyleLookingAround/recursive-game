// The parts of a table that do not move while its run plays, kept as pictures: a soft shadow blurred anew every frame cost more than
// the rest of the bench together (docs/PLAYTESTS.md, "What a table costs a frame").
import type { Ctx } from '../canvas.ts';

interface Kept { of: unknown; key: string; el: HTMLCanvasElement }
const kept: Record<string, Kept> = {}, EDGE = 26;
/** Draws `paint` at (X, Y) from a picture of it, made once for each `of` (a run; null: the same for all), size and look. `layer`: its name; one picture is kept for each.
 *  The picture lies on whole pixels, so that it is as sharp as `paint` itself. */
export function still(c: Ctx, layer: string, of: unknown, look: unknown, X: number, Y: number, size: number, paint: (g: Ctx, X: number, Y: number) => void): void {
  const k = c.canvas.clientWidth ? c.canvas.width / c.canvas.clientWidth : c.getTransform().a, /* a picture inside a picture is on no screen, and has the scale it is drawn at */ x0 = Math.floor((X - EDGE) * k) / k, y0 = Math.floor((Y - EDGE) * k) / k, px = Math.ceil((size + 2 * EDGE + 1) * k), key = [size, k, X - x0, Y - y0, look].join();
  let had = kept[layer]; if (!had || had.of !== of || had.key !== key) { const el = had?.el || document.createElement('canvas'); el.width = el.height = px; const g = el.getContext('2d')!; g.setTransform(k, 0, 0, k, 0, 0); paint(g, X - x0, Y - y0); had = kept[layer] = { of, key, el }; }
  c.drawImage(had.el, x0, y0, px / k, px / k); }
