// The effects content/events.json names that the rules don't have yet, for measuring a choice before it is built (the
// memo test, docs/ideas/MEMO-TEST.md). Importing this patches src/sim/logic.ts as Node loads it, so import it first and
// everything else dynamically. A state without `fx` plays exactly as the real rules do. Nothing under src/ changes.
import { registerHooks } from 'node:module';
/** One effect: multiply `stat` by `v` (or add `v` MW for 'grid') from game second `from` to `to`, in room `k` or everywhere. `gens`: only while the lab has fewer generators than this. */
export interface Fx { stat: 'pressure' | 'judging' | 'humanJudging' | 'humanAccuracy' | 'cooling' | 'grid' | 'genPrice' | 'speed'; v: number; from: number; to: number; k?: number; gens?: number }
const EDITS: [string, string][] = [
  ['      * G.gradPress;', "      * G.gradPress * fx(s, 'pressure');"],
  ['G.J = (0.7 + (s.graders * 0.8', "G.J = fx(s, 'judging') * (0.7 + (fx(s, 'humanJudging') * s.graders * 0.8"], // judging: runs checked a second
  ['D.S = TIERS[s.tier].s', "D.S = fx(s, 'humanAccuracy', x.k) * TIERS[s.tier].s"], // accuracy: judging strength
  ['G.eSupply = (RES.gridMW', "G.eSupply = (fx(s, 'grid', -1, 0) + RES.gridMW"],
  ['G.wSupply = (', "G.wSupply = fx(s, 'cooling') * ("],
  ['big(120 * Math.pow(1.3, s.gens))', "big(120 * Math.pow(1.3, s.gens) * fx(s, 'genPrice'))"],
  ['D.g = (x.auto >= 2 ? 3 : 1)', "D.g = fx(s, 'speed', x.k) * (x.auto >= 2 ? 3 : 1)"],
  ['D.selfRate = x.auto >= 3 ? 0.00105', "D.selfRate = x.auto >= 3 ? fx(s, 'speed', x.k) * 0.00105"] ];
const FN = `
function fx(s: any, stat: string, k = -1, base = 1): number { if (!s.fx) return base; let m = base;
  for (const f of s.fx) if (f.stat === stat && s.t >= f.from && s.t < f.to && (f.k == null || f.k === k) && (f.gens == null || s.gens < f.gens)) m = base ? m * f.v : m + f.v;
  return m; }
`;
registerHooks({ load(url, ctx, next) {
  const r = next(url, ctx); if (!url.endsWith('/src/sim/logic.ts')) return r;
  let src = String(r.source instanceof Uint8Array ? new TextDecoder().decode(r.source) : r.source);
  for (const [a, b] of EDITS) { if (src.split(a).length !== 2) throw new Error('fx.ts: the rules changed, no single match for: ' + a); src = src.replace(a, () => b); }
  return { ...r, source: src + FN };
} });
