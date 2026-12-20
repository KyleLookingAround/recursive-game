/* Priority 4c: the interpretability lab (Act IV). A 6×4 room.
   - Wall screen: a small network, four layers of units with faint links. Activity pulses through it
     from left to right. Studied rooms light a traced path in orange (a circuit).
   - The whisper w.inside, deniable: one unit in the third layer only lights while a run is being
     graded (`grading`). It gets a thin ring when it does, nothing else. A player who never looks
     sees a network flicker.
   - A microscope bench: a slide under a lens with a lamp, and desks for researchers. */
import { COL, alpha, FONT } from '../palette.js';
import { rr, hash } from '../geom.js';
import { desk } from '../base.js';

export interface InterpState {
  studied: number;   // rooms studied (0..8): how much of the circuit is traced
  grading: boolean;  // a run is being graded right now (the grading office is busy)
  staff: number;     // people at the desks (up to 3)
}

const LAYERS = [4, 6, 6, 3];
const WATCHER_L = 2, WATCHER_I = 4; // the unit that only fires while being graded
const TRACED: string[] = []; for (let k = 0; k <= 8; k++) TRACED.push(k + '/8 traced');
let ox = 0, oy = 0, ow = 0, oh = 0; // the screen being drawn (avoids per-frame closures)
function lx(l: number): number { return ox + 12 + l * ((ow - 24) / (LAYERS.length - 1)); }
function ly(l: number, i: number): number { return oy + 5 + (i + 0.5) * ((oh - 10) / LAYERS[l]); }

export function drawInterpRoom(c: CanvasRenderingContext2D, X: number, Y: number, W: number, H: number, st: InterpState, t: number): void {
  const sx = X + 8, sy = Y + 6, sw = W - 16, sh = 38;
  c.fillStyle = COL.screen; rr(c, sx, sy, sw, sh, 3); c.fill(); c.strokeStyle = COL.rule; c.lineWidth = 1.2; rr(c, sx, sy, sw, sh, 3); c.stroke();
  ox = sx; oy = sy; ow = sw; oh = sh;
  // links: faint, one path
  c.strokeStyle = alpha('ring', 0.18); c.lineWidth = 0.5; c.beginPath();
  for (let l = 0; l < LAYERS.length - 1; l++) for (let i = 0; i < LAYERS[l]; i++) for (let j = 0; j < LAYERS[l + 1]; j++) {
    if (hash(l * 100 + i * 10 + j) < 0.55) continue; c.moveTo(lx(l), ly(l, i)); c.lineTo(lx(l + 1), ly(l + 1, j));
  }
  c.stroke();
  // the traced circuit: one link per layer per studied room, in orange
  if (st.studied > 0) {
    c.strokeStyle = alpha('or', 0.7); c.lineWidth = 1; c.beginPath();
    for (let k = 0; k < Math.min(8, st.studied); k++) {
      let i = (hash(k * 7 + 1) * LAYERS[0]) | 0;
      for (let l = 0; l < LAYERS.length - 1; l++) { const j = (hash(k * 7 + l + 2) * LAYERS[l + 1]) | 0; c.moveTo(lx(l), ly(l, i)); c.lineTo(lx(l + 1), ly(l + 1, j)); i = j; }
    }
    c.stroke();
  }
  // units: activity sweeps left to right
  const sweep = (t / 1400) % 1.4;
  for (let l = 0; l < LAYERS.length; l++) for (let i = 0; i < LAYERS[l]; i++) {
    const watcher = l === WATCHER_L && i === WATCHER_I;
    const d = Math.abs(sweep * (LAYERS.length - 1) - l), act = watcher ? (st.grading ? 1 : 0) : Math.max(0, 1 - d) * hash(l * 31 + i + ((t / 1400) | 0) * 13);
    const x = lx(l), y = ly(l, i);
    c.fillStyle = act > 0.15 ? alpha('or2', 0.35 + 0.65 * act) : COL.track; c.beginPath(); c.arc(x, y, 1.9, 0, 6.283); c.fill();
    if (watcher && st.grading) { c.strokeStyle = COL.or2; c.lineWidth = 0.6; c.beginPath(); c.arc(x, y, 3.6, 0, 6.283); c.stroke(); }
  }
  c.font = FONT.tiny; c.fillStyle = COL.mu; c.fillText(TRACED[Math.max(0, Math.min(8, st.studied | 0))], sx + 4, sy + sh - 3);

  // microscope bench: slide, lens, lamp glow
  const mx = X + W - 30, my = Y + 52;
  c.fillStyle = COL.counter; c.fillRect(mx - 12, my - 4, 26, 12);
  c.fillStyle = COL.paper2; c.fillRect(mx - 7, my + 1, 10, 3);
  c.fillStyle = COL.metal; c.beginPath(); c.arc(mx - 2, my + 2.5, 3, 0, 6.283); c.fill();
  c.fillStyle = COL.ink; c.beginPath(); c.arc(mx - 2, my + 2.5, 1.6, 0, 6.283); c.fill();
  c.fillStyle = alpha('lamp', 0.25 + 0.08 * Math.sin(t / 700)); c.beginPath(); c.arc(mx + 8, my, 3, 0, 6.283); c.fill();
  for (let i = 0; i < 3; i++) desk(c, X + 18 + i * 24, Y + H - 14, i < st.staff, false);
}
