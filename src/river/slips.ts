// The river's slips (docs/design/PANELS.md, "The slip"): trouble at a room, in a few words, before it runs short and never
// after. This file is the whole rule and draws nothing; boards.ts puts the words on the map. Pure, no DOM.
import { hudShown, judgedShare, powerShort } from '../sim/logic.ts';
import type { Derived, State } from '../sim/logic.ts';

/** A slip: the plot it hangs at, and its words. */
export interface Slip { id: string; text: string }
/** `below`: grading's bar, the share of runs judged. `worse`: how much further it must fall to be told again; `well`: or how high it
 *  must have been again first. `after`: seconds it stays. `every`: seconds between two looks at the share; `fell`: a fall that counts. `left`: a
 *  supply is told this many seconds before it runs out; `near`: power and water, this much of what there is. */
export const SLIP = { below: .75, worse: .1, well: .85, after: 90, every: 10, fell: .004, left: 120, near: .95 };
/** What grading's slip remembers. */
export interface Judged { was: number; at: number; until: number; told: number; of: State | null }
export const newJudged = (): Judged => ({ was: 1, at: -1, until: -1, told: 0, of: null });
/** Whether grading's slip shows now. One function, and nothing else decides it: told when the share judged is under the bar and falling, for
 *  a minute and a half; then not again until things are clearly worse than when it was told, or have been well again. `t`: the lab's clock. */
export function judgedSlip(m: Judged, share: number, t: number, of: State | null = m.of): boolean {
  if (m.of !== of || m.at < 0 || t < m.at) { m.of = of; m.was = share; m.at = t; m.until = -1; m.told = 0; return false; }
  if (share >= SLIP.well) m.told = 0; if (share >= SLIP.below) m.until = -1;
  if (t - m.at >= SLIP.every) { const falling = share < m.was - SLIP.fell; m.was = share; m.at = t;
    if (share < SLIP.below && falling && (!m.told || share < m.told - SLIP.worse)) { m.told = share; m.until = t + SLIP.after; } }
  return t < m.until;
}
/** The slips to show now, the most urgent first. `name`: what a training room is called. */
export function slips(s: State, G: Derived, m: Judged, name: (k: number) => string): Slip[] {
  const out: Slip[] = [], left = G.dNeed > G.dSupply ? s.data / (G.dNeed - G.dSupply) : Infinity, share = judgedShare(G), H = hudShown(s), seen = (g: keyof typeof H.gauges) => !!H.resbar && !!H.gauges[g] /* no slip before the gauge it speaks of has been shown */, slipping = seen('rJ') && judgedSlip(m, share, s.t, s);
  if (seen('rD') && s.rooms.data && G.dataEff >= 1 && left <= SLIP.left) out.push({ id: 'data', text: left < 60 ? 'Data: nearly out' : 'Data: ' + (left < 120 ? '1 minute' : '2 minutes') + ' left' } /* nothing in the lab counts down by the second */);
  const spare = (need: number, have: number, short: boolean) => have > 0 && need / have >= SLIP.near && !short ? Math.max(0, Math.round((1 - need / have) * 100)) : -1, p = spare(G.eDemand, G.eSupply, powerShort(G)) /* until the shortage itself is told, so nothing goes unsaid between */, w = spare(G.wDemand, G.wSupply, G.wDemand > G.wSupply);
  if (seen('rE') && s.rooms.power && p >= 0) out.push({ id: 'power', text: 'Power: ' + p + '% spare' }); if (seen('rW') && s.rooms.cooling && w >= 0) out.push({ id: 'cooling', text: 'Water: ' + w + '% spare' });
  if (seen('rC') && s.rooms.servers && G.computeRatio < .98 && !powerShort(G) && G.coolEff >= 1) { let k = -1; for (const x of s.st) if (x.built && x.auto >= 1 && (k < 0 || x.agents > s.st[k].agents)) k = x.k; if (k >= 0) out.push({ id: 'servers', text: name(k) + ' waits for a rack' }); }
  if (slipping) out.push({ id: 'grading', text: Math.max(1, Math.round((1 - share) * 100)) + '% go unjudged' });
  return out;
}
