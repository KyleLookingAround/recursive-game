// Content triggers (content/README.md, "Triggers"): one getter per name, read from the rules' state. Pure, no DOM.
// A getter the game doesn't have yet is false, so content for later releases stays dormant instead of firing.
import { FLOP, built, derive, ending, loopDepth, looping, passRate, realShare, researchers } from './logic.ts';
import { JOB_K, examRoomLit } from './exam.ts';
import { machineLearns } from './workshop.ts';
import { turned } from './trick.ts';
import type { Derived, State } from './logic.ts';
import { toNum } from './num.ts';
import type { Trigger, TriggerLeaf } from '../data/types.ts';
import { roomIndex } from '../data/rooms.ts';
import { REGULATOR } from '../data/content.ts';
export { COMPUTE_MARKS } from './logic.ts';

/** What just happened, for edge triggers: a cheat caught on the bench in training room k, an event choice, an order whose last robot has got there. */
export interface TriggerCtx { catchK?: number; event?: string; choice?: number; built?: string; /** For the log's own lines: seconds since its last one, and the hour where the player is. */ silent?: number; hour?: number; }
const cmp = (v: number, t: { gte?: number; gt?: number }) => (t.gte == null || v >= t.gte) && (t.gt == null || v > t.gt) && (t.gte != null || t.gt != null || v > 0);
const roomK = roomIndex; // -1 for a room the lab doesn't have yet

/** The trigger names the game implements; every other name is false until its feature exists. */
export const IMPLEMENTED = new Set(['start', 'roundsGraded', 'handGraded', 'benchCatch', 'money', 'hired', 'roomBuilt', 'trainingRoomBuilt', 'trainingRooms',
  'roomsAtTier', 'roomLevel', 'roomLoop', 'roomGraduated', 'weather', 'audits', 'fakeShare', 'tired', 'honesty', 'passRate', 'shortage', 'crawlers', 'generators', 'chillers', 'eventChosen', 'machine', 'era', 'ending', 'universe',
  'examRoom', 'workshop', 'robotHello', 'woken', 'orderBuilt', 'machineLearns', 'trick', 'minute', 'silent', 'daytime', 'flops', 'regulatorLine']);

export function triggered(t: Trigger, s: State, G: Derived, ctx: TriggerCtx = {}): boolean {
  if ('all' in t) return t.all.every(x => triggered(x, s, G, ctx));
  if ('any' in t) return t.any.some(x => triggered(x, s, G, ctx));
  if ('not' in t) return !triggered(t.not, s, G, ctx);
  return leaf(t, s, G, ctx);
}
function leaf(t: TriggerLeaf, s: State, G: Derived, ctx: TriggerCtx): boolean {
  switch (t.on) {
    case 'start': return true;
    case 'roundsGraded': return cmp(s.rounds, t);
    case 'handGraded': return cmp(s.graded, t);
    case 'benchCatch': return ctx.catchK != null && (!t.room || roomK(t.room) === ctx.catchK) && s.rounds >= (t.roundsGte ?? 0) && cmp(s.stats.catches, t);
    case 'money': return cmp(toNum(s.c), t); // a plain number is enough to compare with a threshold (Infinity past 1e308)
    case 'hired': return cmp(t.staff === 'res' ? researchers(s) : (s[t.staff] || 0), t);
    case 'roomBuilt': return !!s.rooms[t.room];
    case 'trainingRoomBuilt': { const k = roomK(t.room); return k >= 0 && k < s.st.length && s.st[k].built; }
    case 'trainingRooms': return cmp(built(s).length, t);
    case 'roomsAtTier': return cmp(t.tier === 3 ? looping(s) : s.st.filter(x => x.built && x.auto >= t.tier).length, t);
    case 'roomLevel': { const k = roomK(t.room); if (k >= 0) return k < s.st.length && !!G.sd[k] && cmp(G.sd[k]!.level + 1, t);
      const lv = (s.rlvl as Record<string, number | undefined>)[t.room]; return lv != null && !!s.rooms[t.room] && cmp(lv, t); }
    case 'roomGraduated': { const g = s.grad || []; if (!t.room) return g.some((v, k) => v && k !== JOB_K); /* a room other than Mazes: what those give, every room gets */ const k = roomK(t.room); return k >= 0 && !!g[k]; }
    case 'roomLoop': { const k = roomK(t.room); return k >= 0 && k < s.st.length && cmp(loopDepth(s.st[k]), { gte: t.gte ?? 1 }); }
    case 'audits': return cmp(s.audits, t);
    case 'fakeShare': return cmp(G.gap, t);
    case 'tired': return G.tired;
    case 'honesty': return s.firstAuto != null && cmp(realShare(s), t); // counted once rooms run themselves, as the record does
    case 'passRate': return s.stats.hacksShown >= 10 && cmp(passRate(s), t);
    case 'shortage': return t.res === 'power' ? G.powerEff < 1 : t.res === 'water' ? G.coolEff < 1 : (s.data || 0) < 0.5 && G.dNeed > G.dSupply;
    case 'crawlers': return cmp(s.crawlers || 0, t);
    case 'weather': return (t.is === 'rain' ? G.rain : G.heat) > (t.gt ?? 0);
    case 'generators': return cmp(s.gens, t);
    case 'chillers': return cmp(s.chillers || 0, t);
    case 'eventChosen': return ctx.event === t.event && ctx.choice === t.choice;
    case 'machine': return s.machine > 0;
    case 'era': return cmp(s.era, t);
    case 'ending': return s.ended && (!t.kind || ending(s) === t.kind);
    case 'universe': return cmp(s.gen + 1, t);
    case 'examRoom': return examRoomLit(s); // the building over the road lights up: a room improves itself (exam.ts)
    case 'workshop': return s.shed?.at != null; // the shed by the railway stands (workshop.ts)
    case 'woken': return !!s.woken?.length; // somebody has been given two lessons
    case 'robotHello': return s.shed?.hello === 2; // the first robot has stood in the player's office
    case 'trick': return turned(s);
    case 'minute': return cmp(s.t / 60, t);
    case 'silent': return ctx.silent != null && cmp(ctx.silent / 60, t);
    case 'daytime': return ctx.hour != null && ctx.hour >= 6 && ctx.hour < 17; // till then a line about the morning waits for the next one
    case 'machineLearns': return machineLearns(s);
    case 'orderBuilt': return ctx.built === t.order; // its last robot has reached it on the map (ui/workshop.ts), not only set out
    case 'flops': return (s.flops || 0) >= FLOP.marks[t.passes]; // the compute counter passes a mark from the Epoch timeline
    case 'regulatorLine': return (s.flops || 0) >= REGULATOR.line; // and the Registry's line (fiction; the Strict regulator trait waits for traits)
    default: return false; // not in the game yet
  }
}
/** Shorthand for callers without a Derived at hand. */
export const holds = (t: Trigger, s: State, ctx?: TriggerCtx) => triggered(t, s, derive(s), ctx);
