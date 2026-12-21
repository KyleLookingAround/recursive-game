// Which rooms a shortage holds back, and which room is its cause, read from the rules' own rates (derive()): nothing
// here changes a rule. A shortage is lab-wide (compute and data are shared evenly), but what it costs is not: a room
// loses little if it mostly improves itself, or if the grading office could not check the lost runs anyway.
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
  const id = G.powerEff < 1 && G.powerEff <= G.coolEff && s.rooms.power ? 'power' : G.coolEff < 1 && s.rooms.cooling ? 'cooling' : s.rooms.servers ? 'servers' : '';
  return { id, v: comp };
}
/** A shortage smaller than this isn't shown (0..1). */
export const SHOWN = .08;

/** What the lab shows, eased over about a second so a supply that flutters round its need doesn't flash. */
export const held: number[] = [];
export const cause: Record<string, number> = {};
export function stepSupply(s: State, G: Derived, dt: number) {
  const f = Math.min(1, dt * 2), to = (a: number, b: number) => Math.abs(b - a) < .005 ? b : a + (b - a) * f, c = shortage(s, G);
  for (let k = 0; k < s.st.length; k++) { const v = heldBack(s, G, k); held[k] = to(held[k] || 0, v < SHOWN ? 0 : v); }
  if (c.id && cause[c.id] == null) cause[c.id] = 0;
  for (const id in cause) cause[id] = to(cause[id], id === c.id ? 1 : 0);
}
