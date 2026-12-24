// Which rooms a shortage holds back, and which room is its cause, read from the rules' own rates (derive()): nothing
// here changes a rule. A shortage is lab-wide (compute and data are shared evenly), but what it costs is not: a room
// loses little if it mostly improves itself, or if the grading office could not check the lost runs anyway.
import { powerShort } from '../sim/logic.ts';
import type { Derived, State } from '../sim/logic.ts';

/** The share of room k's progress lost now to missing compute or data, 0..1. */
export function heldBack(s: State, G: Derived, k: number): number {
  const x = s.st[k], d = G.sd[k]; if (!x.built || !d) return 0;
  const full = d.human / G.dataEff + (x.auto >= 1 ? x.agents * d.agentRate : 0); // its runs with nothing short
  if (full <= 0 || d.gradingFull) return 0; // more runs would only go unjudged: grading holds it back, not supply
  const own = Math.min(1e12, x.T.mul(d.selfRate).toNumber() / (full * d.g)); // its own loop, in units of those runs
  return Math.max(0, 1 - d.gen / Math.max(full, d.gen)) / (1 + own);
}
/** The room a shortage comes from, and how short it is, 0..1: the archive for data; for compute, whatever keeps the
    racks from giving it (the power room, the cooling plant), else the server room. '' when nothing is short. */
export function shortage(s: State, G: Derived): { id: string; v: number } {
  const data = 1 - G.dataEff, comp = 1 - G.computeRatio;
  if (Math.max(data, comp) < SHOWN) return { id: '', v: 0 };
  if (data >= comp) return { id: s.rooms.data ? 'data' : '', v: data };
  const id = powerShort(G) && G.powerEff <= G.coolEff && s.rooms.power ? 'power' : G.coolEff < 1 && s.rooms.cooling ? 'cooling' : s.rooms.servers ? 'servers' : '';
  return { id, v: comp };
}
/** A shortage smaller than this isn't shown (0..1). */
export const SHOWN = .08;

/** Seconds between two changes of a mark, and the quiet a shortage needs before its mark goes: a supply that flutters
    round its need keeps one steady mark instead of blinking. */
export const HOLD = 5;
/** One mark: `on`, how strongly it is drawn now (`v`, eased over about a second), the size it follows, and its clocks. */
export interface Mark { on: boolean; v: number; size: number; since: number; quiet: number }
const mark = (): Mark => ({ on: false, v: 0, size: 0, since: HOLD, quiet: 0 });
/** Steps a mark by dt towards a shortage of this size (0: none now). */
export function stepMark(m: Mark, size: number, dt: number) {
  m.since += dt;
  if (size > 0) { m.quiet = 0; m.size = size; if (!m.on && m.since >= HOLD) { m.on = true; m.since = 0; } }
  else { m.quiet += dt; if (m.on && m.quiet >= HOLD && m.since >= HOLD) { m.on = false; m.since = 0; } }
  const to = m.on ? m.size : 0; m.v = Math.abs(to - m.v) < .005 ? to : m.v + (to - m.v) * Math.min(1, dt * 2);
}
/** The marks the lab shows: each training room a shortage holds back, and the room it comes from. */
export const held: Mark[] = [];
export const cause: Record<string, Mark> = {};
export function stepSupply(s: State, G: Derived, dt: number) {
  const c = shortage(s, G); if (c.id) cause[c.id] ||= mark();
  for (let k = 0; k < s.st.length; k++) { const v = heldBack(s, G, k); stepMark(held[k] ||= mark(), v < SHOWN ? 0 : v, dt); }
  for (const id in cause) stepMark(cause[id], id === c.id ? c.v : 0, dt);
}
