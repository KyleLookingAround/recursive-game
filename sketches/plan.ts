/* Priority 5: the Machine hall wall screen and the w.plan frame.
   The hall gets a wall screen along its bottom wall that cycles thumbnails of the rooms' tasks, four
   at a time, one step every FRAME_MS. For one frame (when the whisper scheduler says w.plan is due,
   once per save) the whole screen instead shows a floor plan of a small lab seen from above, drawn
   with the same functions that draw the player's own lab, under a scale. The next frame it is gone.
   To make room, the Machine's spokes are pulled up a little: centre at 4 tiles down, vertical reach
   56 px instead of 70 (drawHallMachine below is ui.html's hall code with those two numbers changed). */
import { COL, alpha } from './palette.js';
import { TS, LAY, SHELL, rr } from './geom.js';
import { drawShell, drawWall, desk, trainingSpot } from './base.js';

export const FRAME_MS = 1600;
export const NS = 8;

export interface HallState {
  machine: boolean;        // s.machine
  looping: number;         // rooms on Loop (spoke lit when its room is)
  loopMask: number;        // bit k set: room k is on Loop
  need: number;            // MACHINE_NEED
}

export interface PlanState {
  built: Record<string, boolean>; // which plots are built (the plan shows the player's own layout)
  staff: number;                  // dots at desks
}

/* The hall's screen rect in world px. */
export function hallScreenRect(out: { x: number; y: number; w: number; h: number }) {
  const r = LAY.hall, X = r.x * TS, Y = r.y * TS, W = r.w * TS, H = r.h * TS;
  out.x = X + 8; out.y = Y + H - 44; out.w = W - 16; out.h = 30; return out;
}

const HC = { cx: 0, cy: 0 };
function hallCentre(): void { const r = LAY.hall; HC.cx = (r.x + r.w / 2) * TS; HC.cy = r.y * TS + 4 * TS; }

/* ui.html's hall drawing with the spokes pulled up (see header). */
export function drawHallMachine(c: CanvasRenderingContext2D, st: HallState, t: number): void {
  hallCentre(); const cx = HC.cx, cy = HC.cy;
  for (let k = 0; k < NS; k++) {
    const a = -Math.PI / 2 + k * Math.PI * 2 / NS, ex = cx + Math.cos(a) * 48, ey = cy + Math.sin(a) * 56, on = ((st.loopMask >> k) & 1) === 1;
    c.strokeStyle = on ? (st.machine ? COL.or : alpha('or', 0.6)) : COL.track; c.lineWidth = on ? 1.6 : 1; c.setLineDash(on ? NODASH : DASH34);
    c.beginPath(); c.moveTo(cx, cy); c.lineTo(ex, ey); c.stroke(); c.setLineDash(NODASH);
    if (on && st.machine) { const f = (t / 1600 + k / NS) % 1; c.fillStyle = COL.or2; c.beginPath(); c.arc(ex + (cx - ex) * f, ey + (cy - ey) * f, 2, 0, 7); c.fill(); }
    c.fillStyle = on ? COL.or : COL.machineOff; c.fillRect(ex - 4, ey - 4, 8, 8);
  }
  const r2 = st.machine ? 18 + Math.sin(t / 500) * 1.5 : 14;
  if (st.machine) { c.strokeStyle = COL.or; c.lineWidth = 2.5; c.beginPath(); c.arc(cx, cy, r2, 0, 7); c.stroke(); c.fillStyle = COL.or2; c.beginPath(); c.arc(cx, cy, r2 * 0.6, 0, 7); c.fill(); }
  else { c.setLineDash(DASH33); c.strokeStyle = COL.or2; c.lineWidth = 1.3; c.beginPath(); c.arc(cx, cy, r2, 0, 7); c.stroke(); c.setLineDash(NODASH); }
}
const DASH34 = [3, 4], DASH33 = [3, 3], NODASH: number[] = [];

const SR = { x: 0, y: 0, w: 0, h: 0 };

/* The hall's wall screen. frame: Math.floor(time / FRAME_MS); plan: show the w.plan frame now. */
export function drawHallScreen(c: CanvasRenderingContext2D, frame: number, plan: boolean, ps: PlanState, t: number): void {
  const b = hallScreenRect(SR);
  c.fillStyle = COL.screen; rr(c, b.x, b.y, b.w, b.h, 3); c.fill();
  c.strokeStyle = COL.rule; c.lineWidth = 1.2; rr(c, b.x, b.y, b.w, b.h, 3); c.stroke();
  c.save(); c.beginPath(); c.rect(b.x + 1, b.y + 1, b.w - 2, b.h - 2); c.clip();
  if (plan) drawFloorPlan(c, b.x + 1, b.y + 1, b.w - 2, b.h - 2, ps, t);
  else {
    const tw = (b.w - 10) / 4;
    for (let i = 0; i < 4; i++) {
      const k = (frame + i) % NS, x = b.x + 3 + i * (tw + 1.33), y = b.y + 3, h = b.h - 6;
      c.fillStyle = COL.card; c.fillRect(x, y, tw, h);
      drawThumb(c, k, x + 2, y + 2, tw - 4, h - 4, frame + i);
    }
  }
  c.restore();
}

/* Tiny glyphs of each room's task, in the screens' own colours. */
export function drawThumb(c: CanvasRenderingContext2D, k: number, x: number, y: number, w: number, h: number, seed: number): void {
  const s = (seed * 7) % 5;
  if (k === 0) { // maze
    c.strokeStyle = COL.or2; c.lineWidth = 1; c.strokeRect(x + 3, y + 1, w - 6, h - 2);
    c.beginPath(); for (let i = 1; i < 4; i++) { const yy = y + 1 + i * (h - 2) / 4; c.moveTo(i % 2 ? x + 3 : x + 8, yy); c.lineTo(i % 2 ? x + w - 8 : x + w - 3, yy); } c.stroke();
    c.fillStyle = COL.white; c.fillRect(x + w - 6, y + h - 4, 2, 2);
  } else if (k === 1) { // sorting bars
    const n = 8, bw = w / n; for (let i = 0; i < n; i++) { const v = (i + 1 + (i === s ? 3 : 0)) / (n + 3); c.fillStyle = COL.or; c.fillRect(x + i * bw + 0.5, y + h - v * h, bw - 1, v * h); }
  } else if (k === 2) { // arithmetic
    c.fillStyle = COL.paper2; for (let j = 0; j < 3; j++) { c.fillRect(x + 1, y + 2 + j * 6, w * 0.45, 2); c.fillStyle = COL.or; c.fillRect(x + w * 0.62, y + 2 + j * 6, w * 0.3, 2); c.fillStyle = COL.paper2; }
  } else if (k === 3) { // block tower
    for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? COL.orDeep : COL.or2; c.fillRect(x + w / 2 - 5 + ((i * 3) % 4) - 1.5, y + h - (i + 1) * 3.4, 10, 2.8); }
  } else if (k === 4) { // circuit chain
    c.fillStyle = COL.gate; for (let i = 0; i < 3; i++) c.fillRect(x + 2 + i * 6, y + h / 2 - 3, 4.5, 6);
    c.fillStyle = COL.or; c.fillRect(x + 2, y + h / 2 - 0.5, w - 8, 1); c.fillStyle = COL.lamp; c.beginPath(); c.arc(x + w - 4, y + h / 2, 3, 0, 7); c.fill();
  } else if (k === 5) { // protein beads
    c.fillStyle = COL.or; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(x + 3 + (i % 3) * 5 + (i % 2), y + 3 + ((i / 3) | 0) * 5, 1.8, 0, 7); c.fill(); }
  } else if (k === 6) { // drawing: a star
    c.strokeStyle = COL.metalLight; c.lineWidth = 0.8; c.beginPath();
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 4 * Math.PI / 5, px = x + w / 2 + Math.cos(a) * h * 0.45, py = y + h / 2 + Math.sin(a) * h * 0.45; if (i) c.lineTo(px, py); else c.moveTo(px, py); }
    c.closePath(); c.stroke();
  } else { // gpu kernel heat map
    const n = 5, cs = Math.min(w, h) / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { c.fillStyle = alpha('or', 0.25 + 0.7 * (0.5 + 0.5 * Math.sin(i * 0.9 + j * 0.6 + s))); c.fillRect(x + (w - n * cs) / 2 + i * cs, y + j * cs, cs - 0.5, cs - 0.5); }
  }
}

/* A floor plan of the lab drawn with the lab's own functions under a scale. x, y, w, h: target rect. */
export function drawFloorPlan(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ps: PlanState, t: number): void {
  c.fillStyle = COL.void; c.fillRect(x, y, w, h);
  const k = Math.min(w / (SHELL.w + 8), h / (SHELL.h + 8));
  c.save();
  c.translate(x + w / 2 - (SHELL.x + SHELL.w / 2) * k, y + h / 2 - (SHELL.y + SHELL.h / 2) * k); c.scale(k, k);
  drawShell(c, ps.built);
  let d = 0;
  for (const id in LAY) {
    if (!ps.built[id]) continue;
    drawWall(c, id, false, false);
    const r = LAY[id], X = r.x * TS, Y = r.y * TS, W = r.w * TS;
    if (id[0] === 's' && id.length === 2) {
      c.fillStyle = COL.screen; c.fillRect(X + 8, Y + 6, W - 16, TS * 1.95); c.strokeStyle = COL.rule; c.lineWidth = 1.2; c.strokeRect(X + 8, Y + 6, W - 16, TS * 1.95);
      c.fillStyle = alpha('or', 0.55); c.fillRect(X + 30, Y + 14, W - 60, TS * 1.95 - 16);
      for (let i = 0; i < 2; i++) { const p = trainingSpot(id, i); desk(c, p[0] * TS, p[1] * TS, d++ < ps.staff, false); }
    } else if (id === 'servers') { c.fillStyle = COL.rack; for (let i = 0; i < 24; i++) c.fillRect(X + 8 + (i % 8) * 15, Y + 8 + ((i / 8) | 0) * 20, 11, 16); }
    else if (id === 'hall') { c.strokeStyle = COL.or; c.lineWidth = 2.5; c.beginPath(); c.arc(X + W / 2, Y + 4 * TS, 18, 0, 7); c.stroke(); c.fillStyle = COL.or2; c.beginPath(); c.arc(X + W / 2, Y + 4 * TS, 11, 0, 7); c.fill();
      c.fillStyle = COL.screen; c.fillRect(X + 8, Y + r.h * TS - 44, W - 16, 30); }
  }
  // someone at the bench in the office: the ring the player wears
  const o = LAY.office; c.strokeStyle = COL.or; c.lineWidth = 1.2; c.beginPath(); c.arc((o.x + 1.6) * TS, (o.y + 2.2) * TS - 1, 8.5, 0, 7); c.stroke();
  c.fillStyle = COL.white; c.beginPath(); c.arc((o.x + 1.6) * TS, (o.y + 2.2) * TS - 1, 3.2, 0, 7); c.fill();
  void t;
  c.restore();
}
