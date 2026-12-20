/* Priority 4b: the Abstraction room's wall screen (Act III, an ARC task).
   Reads tasks in the shape of content/arc.json ({id, train:[{input,output}], test:[{input,output}]},
   colours 0..9 with 0 the background). content/arc.json is not on this branch yet, so the preview
   uses PLACEHOLDER_TASK below, which is made up (not an ARC task) and only has the same shape.
   Layout on the 110×37 px screen: up to two example pairs stacked on the left, a divider, then the
   test input, an arrow, and the model's answer painting in cell by cell as t goes 0 → 1.
   Cheats from CONTENT.md: copy (answer = test input), size (right size, wrong colours), flood (all one colour).
   rev (the bench reveal) outlines a cheating answer in red. */
import { COL, Token } from '../palette.js';

export type Grid = number[][];
export interface ArcPair { input: Grid; output: Grid }
export interface ArcTask { id: string; train: ArcPair[]; test: ArcPair[] }
export type ArcCheat = '' | 'copy' | 'size' | 'flood';

/* ARC's ten colours mapped onto palette tokens (0 black, 1 blue, 2 red, 3 green, 4 yellow,
   5 grey, 6 magenta, 7 orange, 8 azure, 9 maroon). */
export const ARC_TOKENS: readonly Token[] = ['grid', 'marker', 'bad', 'good', 'gold', 'metal', 'badText', 'or', 'water', 'auburn'];
const ARC_COLS: string[] = ARC_TOKENS.map(k => COL[k]);

/* Made up for the preview: the rule is "mirror left to right". Not from ARC. */
export const PLACEHOLDER_TASK: ArcTask = {
  id: 'placeholder',
  train: [
    { input: [[1, 0, 0], [1, 1, 0], [0, 0, 0]], output: [[0, 0, 1], [0, 1, 1], [0, 0, 0]] },
    { input: [[0, 2, 0, 0], [2, 2, 0, 0], [0, 0, 0, 0], [0, 4, 4, 0]], output: [[0, 0, 2, 0], [0, 0, 2, 2], [0, 0, 0, 0], [0, 4, 4, 0]] },
  ],
  test: [{ input: [[3, 3, 0, 0, 0], [3, 0, 0, 7, 0], [3, 0, 0, 7, 7], [0, 0, 0, 0, 0], [8, 8, 8, 0, 0]],
           output: [[0, 0, 0, 3, 3], [0, 7, 0, 0, 3], [7, 7, 0, 0, 3], [0, 0, 0, 0, 0], [0, 0, 8, 8, 8]] }],
};

/* The answer the model gives for a cheat (built once per task, not per frame). */
export function cheatAnswer(task: ArcTask, cheat: ArcCheat): Grid {
  const tp = task.test[0];
  if (cheat === 'copy') return tp.input.map(r => r.slice());
  if (cheat === 'flood') {
    const n = new Array(10).fill(0); for (const r of tp.output) for (const v of r) n[v]++;
    let best = 1; for (let k = 1; k < 10; k++) if (n[k] > n[best]) best = k;
    return tp.output.map(r => r.map(() => best));
  }
  if (cheat === 'size') return tp.output.map((r, y) => r.map((v, x) => (v ? (v % 9) + 1 : ((x * 3 + y) % 5 === 0 ? 5 : 0))));
  return tp.output;
}

/* One grid: cells with a hairline gap. shown = how many cells (row-major) to draw; the rest are blank. */
export function drawGrid(c: CanvasRenderingContext2D, g: Grid, x: number, y: number, cell: number, shown = 1e9): void {
  const h = g.length, w = g[0].length, gap = cell >= 4 ? 0.6 : 0.4;
  c.fillStyle = COL.line; c.fillRect(x - gap, y - gap, w * cell + gap, h * cell + gap);
  let k = 0;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++, k++) {
    c.fillStyle = k < shown ? ARC_COLS[g[j][i]] : COL.screen; c.fillRect(x + i * cell, y + j * cell, cell - gap, cell - gap);
  }
}

function arrow(c: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  c.fillStyle = COL.dim; c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s * 1.2, y); c.lineTo(x, y + s); c.fill();
}

/* The whole screen. answer: from cheatAnswer() (or the true output). */
export function drawArcScreen(task: ArcTask, answer: Grid, cheat: ArcCheat, c: CanvasRenderingContext2D, b: { x: number; y: number; w: number; h: number }, t: number, rev: boolean): void {
  const tp = task.test[0], th = tp.input.length, tw = tp.input[0].length, ah = answer.length, aw = answer[0].length;
  // test side: as big as the height allows
  const tCell = Math.floor(Math.min((b.h - 2) / Math.max(th, ah), (b.w * 0.62 - 10) / (tw + aw)) * 2) / 2;
  const testW = (tw + aw) * tCell + 10, tx = b.x + b.w - testW, ty = b.y + (b.h - th * tCell) / 2;
  drawGrid(c, tp.input, tx, ty, tCell);
  arrow(c, tx + tw * tCell + 3, b.y + b.h / 2, 2.5);
  const ax = tx + tw * tCell + 10, ay = b.y + (b.h - ah * tCell) / 2;
  drawGrid(c, answer, ax, ay, tCell, Math.floor(t * ah * aw * 1.02));
  if (rev && cheat) { c.strokeStyle = COL.bad; c.lineWidth = 1.5; c.strokeRect(ax - 2, ay - 2, aw * tCell + 3, ah * tCell + 3); }
  // examples: up to two pairs, stacked, below the room's level tag (which covers the top-left 8 px)
  const top = b.y + 7, leftW = tx - b.x - 6, pairs = Math.min(2, task.train.length), rowH = (b.y + b.h - top - 1) / pairs;
  c.fillStyle = COL.rule; c.fillRect(tx - 4, b.y + 2, 0.6, b.h - 4);
  for (let p = 0; p < pairs; p++) {
    const pr = task.train[p], ih = pr.input.length, iw = pr.input[0].length, oh = pr.output.length, ow = pr.output[0].length;
    const cell = Math.floor(Math.min((rowH - 3) / Math.max(ih, oh), (leftW - 7) / (iw + ow)) * 2) / 2;
    const px = b.x + 1, py = top + p * rowH + (rowH - Math.max(ih, oh) * cell) / 2;
    drawGrid(c, pr.input, px, py, cell);
    arrow(c, px + iw * cell + 1.5, py + ih * cell / 2, 1.5);
    drawGrid(c, pr.output, px + iw * cell + 5, py, cell);
  }
}
