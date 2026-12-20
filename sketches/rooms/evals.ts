/* Priority 4a: the evals division (Act III, GROWTH.md). A 6×4 room.
   - Wall screen: for each training room, two bars: the score on its well-known test set (orange)
     and on a fresh held-out copy (grey). The gap between them is contamination, and it is the
     thing the player is asked to keep small. (GSM1k: up to 8 to 13 points lower on a fresh copy.)
   - A row of test-set cabinets, one per training room. Each cabinet's seal is a green light while
     fresh; as its set leaks the light turns orange then red and pages drift out of a gap in its door.
   - Refreshing a set: a dashed orange outline sweeps round the cabinet while new tests are written.
   - Desks for the people who write fresh tests. */
import { COL, alpha, FONT } from '../palette.js';
import { rr } from '../geom.js';
import { desk } from '../base.js';

export interface EvalsState {
  sets: number;            // cabinets shown (one per training room, up to 8)
  leak: Float32Array;      // 0..1 per set: share of the held-out set that has leaked into training
  score: Float32Array;     // 0..1 per set: the room's score on its famous test
  refreshing: number;      // index of the set being refreshed, or -1
  refresh: number;         // 0..1 progress of that refresh
  writers: number;         // people at the desks (up to 4)
}

export function drawEvalsRoom(c: CanvasRenderingContext2D, X: number, Y: number, W: number, H: number, st: EvalsState, t: number): void {
  // wall screen: famous vs fresh
  const sx = X + 8, sy = Y + 6, sw = W - 16, sh = 30;
  c.fillStyle = COL.screen; rr(c, sx, sy, sw, sh, 3); c.fill(); c.strokeStyle = COL.rule; c.lineWidth = 1.2; rr(c, sx, sy, sw, sh, 3); c.stroke();
  const n = Math.max(1, Math.min(8, st.sets)), gw = (sw - 10) / n, base = sy + sh - 5, top = sy + 6;
  for (let i = 0; i < n; i++) {
    const famous = st.score[i], fresh = famous * (1 - 0.55 * st.leak[i]), gx = sx + 5 + i * gw;
    c.fillStyle = COL.or; c.fillRect(gx + gw * 0.18, base - famous * (base - top), gw * 0.28, famous * (base - top));
    c.fillStyle = COL.ring; c.fillRect(gx + gw * 0.5, base - fresh * (base - top), gw * 0.28, fresh * (base - top));
    if (famous - fresh > 0.2) { c.fillStyle = COL.bad; c.fillRect(gx + gw * 0.5, base - famous * (base - top), gw * 0.28, 1); }
  }
  c.fillStyle = COL.rule; c.fillRect(sx + 4, base, sw - 8, 0.8);
  c.font = FONT.tiny; c.fillStyle = COL.or2; c.fillText('famous', sx + 4, sy + 7);
  c.fillStyle = COL.mu; c.fillText('fresh', sx + 32, sy + 7);

  // cabinets
  const cy = Y + 41, cw = Math.min(13, (W - 20) / n - 2.5), pitch = (W - 20) / n;
  for (let i = 0; i < n; i++) {
    const cx = X + 10 + i * pitch, lk = st.leak[i];
    c.fillStyle = COL.shelf; c.fillRect(cx, cy, cw, 15);
    c.fillStyle = COL.panel; c.fillRect(cx + 1, cy + 1, cw - 2, 6); c.fillRect(cx + 1, cy + 8, cw - 2, 6);
    c.fillStyle = COL.edge; c.fillRect(cx + cw / 2 - 1.5, cy + 3.5, 3, 0.8); c.fillRect(cx + cw / 2 - 1.5, cy + 10.5, 3, 0.8);
    c.fillStyle = lk < 0.25 ? COL.good : lk < 0.6 ? COL.or2 : COL.bad; c.fillRect(cx + cw - 3, cy - 2.5, 2, 2); // the seal
    if (lk > 0.25) { // pages drift out of the gap and fade towards the door
      const k = Math.min(3, 1 + ((lk - 0.25) * 4) | 0);
      for (let p = 0; p < k; p++) {
        const f = (t / 2600 + p / k + i * 0.13) % 1, px = cx + cw - 1 + f * 5 + Math.sin(f * 9 + p) * 1.5, py = cy + 7 + f * 12;
        c.fillStyle = alpha('paper', 0.95 * (1 - f * f)); c.fillRect(px, py, 2.6, 3.2);
      }
    }
    if (i === st.refreshing) {
      c.setLineDash(DASH); c.lineDashOffset = -t / 60; c.strokeStyle = COL.or; c.lineWidth = 1; c.strokeRect(cx - 2, cy - 2, cw + 4, 19);
      c.setLineDash(NODASH); c.lineDashOffset = 0;
      c.fillStyle = COL.track; c.fillRect(cx - 2, cy + 19, cw + 4, 1.5); c.fillStyle = COL.or; c.fillRect(cx - 2, cy + 19, (cw + 4) * st.refresh, 1.5);
    }
  }

  // desks for test writers (bottom row), like grader desks
  for (let i = 0; i < 4; i++) desk(c, X + 22 + i * 25, Y + DESK_Y, i < st.writers, false);
}
const DASH = [2, 2], NODASH: number[] = [];
export const DESK_Y = 73; // test writers stand here (world px below the room's top)
