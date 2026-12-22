/* Priority 3a: small robot desks for a room's agents, replacing the orange diamonds in drawTraining.
   Up to eight desks in a 4×2 block in the room's lower right (where the diamonds were, a little
   larger). A robot with compute types at a lit screen and its eye glows; one without compute sits
   with its screen and eye off, so a compute shortage is visible in the room. */
import { COL } from './colours.ts';
import { FONT, alpha } from './paint.ts';
import { LAY, TS } from './layout.ts';

export interface AgentState {
  agents: number;  // x.agents
  working: number; // how many of them have compute right now (0..agents)
  more: string;    // label for agents past eight, e.g. "×1.2K" (the port formats it when the count changes; '' for none)
}

export const ROBOT_SHOWN = 8;
const PX = 7.5, PY = 8.4; // desk pitch

/* Desk origin (bottom-centre of the robot) for desk i in room id, world px. */
export function robotSpotX(id: string, i: number): number { const r = LAY[id]; return (r.x + r.w) * TS - 7 - (i % 4) * PX; }
export function robotSpotY(id: string, i: number): number { const r = LAY[id]; return (r.y + r.h - .7) * TS + ((i / 4) | 0) * PY; }

/* One robot desk. x, y: the robot's feet; on: it has compute; i: phase. */
export function drawRobotDesk(c: CanvasRenderingContext2D, x: number, y: number, on: boolean, i: number, t: number): void {
  // desk and screen (like a person's desk, smaller)
  c.fillStyle = COL.panel; c.fillRect(x - 3.5, y - 7.5, 7, 2.6);
  c.fillStyle = on ? alpha('or', 0.85) : COL.card2; c.fillRect(x - 2.2, y - 9, 4.4, 2);
  // robot: shadow, square head on a body, a blinking eye bar
  c.fillStyle = alpha('black', .35); c.fillRect(x - 2.2, y + 0.4, 4.4, 1);
  c.fillStyle = on ? COL.metal : COL.gate; c.fillRect(x - 2, y - 3.6, 4, 4);
  c.fillStyle = COL.ink; c.fillRect(x - 1.5, y - 2.9, 3, 1.1);
  const blink = on && ((t / 900 + i * 0.37) % 1) > 0.08;
  c.fillStyle = blink ? COL.or2 : COL.rule; c.fillRect(x - 1.1, y - 2.7, 2.2, 0.7);
  // arm typing: a short stroke that hops between two keys
  if (on) { const k = ((t / 160 + i * 1.7) | 0) % 2; c.fillStyle = COL.metalLight; c.fillRect(x - 1.5 + k * 2, y - 5, 1, 1.4); }
}

let own = true; /** Look study: the study draws the robots itself, from the atlas, so each is drawn once. */
export function setOwnRobots(v: boolean): void { own = v; }
/* All of a training room's robots (per frame). */
export function drawRobots(c: CanvasRenderingContext2D, id: string, st: AgentState, t: number): void {
  if (!own) return;
  const n = Math.min(ROBOT_SHOWN, st.agents);
  const lit = st.agents ? Math.round(n * st.working / st.agents) : 0; // the desks shown stand for all of them: half without compute or data, half dark
  for (let i = 0; i < n; i++) drawRobotDesk(c, robotSpotX(id, i), robotSpotY(id, i), i < lit, i, t);
  if (st.more) {
    c.font = FONT.tiny; c.fillStyle = COL.dim; c.textAlign = 'right';
    // beside the top row, above the room name's tag (rooms.ts drawNames), which grows when the lab is three columns wide
    c.fillText(st.more, robotSpotX(id, 3) - 5, robotSpotY(id, 0) - 4); c.textAlign = 'left';
  }
}

/* One AgentState per training room, refreshed in place; `more` is rebuilt only when the count changes. */
const agentSt: AgentState[] = [];
export function agentState(k: number, agents: number, ratio: number, label: (n: number) => string): AgentState {
  let a = agentSt[k]; if (!a) { a = agentSt[k] = { agents: -1, working: 0, more: '' }; }
  if (a.agents !== agents) { a.agents = agents; a.more = agents > ROBOT_SHOWN ? '×' + label(agents) : ''; }
  a.working = Math.round(agents * ratio);
  return a;
}
