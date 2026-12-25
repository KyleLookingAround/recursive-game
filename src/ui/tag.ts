// The one orange tag (docs/design/PANELS.md, "The tag"), on the river only: the buy the lab needs most, and why, in four words at
// most. What it names is the "next:" line's rule, or a shortage's own advice; this file says it another way and draws nothing.
// The tag is placed with the boards and slips (src/river/boards.ts), and a tap on it opens the dock (dock.ts).
import { AUTO, fmt } from '../sim/logic.ts';
import type { Derived } from '../sim/logic.ts';
import { ROOMUPS, STATION_UPS } from '../sim/offers.ts';
import type { Decimal } from '../sim/num.ts';
import { roomName, siteK } from './layout.ts';
import type { Step } from './panels.ts';
import { s } from './state.ts';

/** What each buy is for: a reason, not its name (the name is in the dock). Four words at most, and true of every size of the buy. `{room}`: a training room's name. */
export const WHY: Record<string, string> = {
  res: '{room} learns faster', agents: 'More runs, by itself', desks: 'Room for two more',
  graders: 'More runs get checked', tier: 'Graders judge faster', bots: 'Checks without a wage', gradingRoom: 'Desks for more graders',
  racks: 'More agents can run', engineers: 'Keeps more racks running', gpu: 'Racks twice as strong', serverRoom: 'Space for more racks',
  gens: 'Power for more racks', powerRoom: 'Space for more generators',
  curators: 'Raw data gets sorted', license: 'Clean data keeps coming', crawler: 'More data, but messy', dataRoom: 'Desks for more curators',
  chillers: 'Keeps the racks cool', recyc: 'Cooling water, used again', coolRoom: 'Space for more chillers' };
/** The three steps of a training room, by the step it is at. */
export const WHY_AUTO = ['{room} runs itself', 'Every run counts triple', '{room} improves itself'];
if (WHY_AUTO.length !== AUTO.length) throw new Error('tag: a reason for each automation step');

/** The tag now: the room it belongs to, its words (the reason, then the price on a line of its own), whether there is money for it, how much of it there is (0 to 1), and the button that buys it. */
export interface Tag { id: string; text: string; ok: boolean; share: number; btn: string }
/** Rooms the tag never stands at: the Machine's (the design), and your office, whose call is the button under the thumb. */
const NEVER = ['hall', 'office'];
/** "in 23 s", "in 4 min"; nothing for more than an hour, or if the money isn't coming. */
export const inTime = (sec: number) => sec < 60 ? ' in ' + Math.max(1, Math.ceil(sec)) + ' s' : sec < 3600 ? ' in ' + Math.ceil(sec / 60) + ' min' : '';
const why = (st: Step) => (st.btn === 'aBtn' ? WHY_AUTO[s.st[siteK(st.at)]!.auto] : WHY[st.btn!.slice(2).split('@')[0]!])?.replace('{room}', roomName(st.at));
/** A step as a tag, or none: a step that is no buy, a plot (its own blue tag says it) and the Machine's rows have none. */
export function tagOf(st: Step | null, cost: Decimal | null, G: Derived): Tag | null {
  if (!st?.btn || st.need != null || st.btn === 'siteBtn' || !cost || NEVER.includes(st.at)) return null; const w = why(st); if (!w) return null;
  const ok = s.c.gte(cost), left = ok || G.income.lte(0) ? Infinity : cost.sub(s.c).div(G.income).toNumber();
  return { id: st.at, text: w + '\n$' + fmt(cost) + (ok ? '' : inTime(left)), ok, share: ok ? 1 : Math.max(0, Math.min(1, s.c.div(cost).toNumber())), btn: st.btn }; }
/** The next step as a sign for the screen's edge, when it lies out of view: what it is, in the adviser's own words (a plot: its name), and its price; a room's buy has its room on a line of its own ("Block towers", "deploy an AI agent $166K"), which is narrow enough for a small phone. Only what can be paid for now: what is saved for stands beside the road's marks (panels.ts). */
export interface Sign { id: string; name: string; more: string; plot: boolean; btn: string }
/** What a room's buy says under the room's name: its room is not named twice ("expand the grading office 5 times"). */
export const under = (does: string) => does.replace(/^expand the .*?( \d+ times)?$/, 'expand it$1');
export function signOf(st: Step | null, cost: Decimal | null): Sign | null {
  if (!st?.btn || st.need != null || !cost || s.c.lt(cost) || NEVER.includes(st.at) || st.long.startsWith('save for')) return null; const plot = st.btn === 'siteBtn', [w, does] = st.long.split(', $')[0]!.split(': ') as [string, string?], price = '$' + fmt(cost);
  return { id: st.at, name: plot ? roomName(st.at) : w[0]!.toUpperCase() + w.slice(1), more: does && !plot ? under(does) + ' ' + price : price, plot, btn: st.btn }; }
/** Every reason that can stand at room `id`, for the check that each finds its place on the map. */
export const wordsAt = (id: string): string[] => (siteK(id) >= 0 ? [...WHY_AUTO, ...STATION_UPS.map(u => WHY[u]!)] : NEVER.includes(id) ? [] : (ROOMUPS[id] || []).map(u => WHY[u]!)).map(w => w.replace('{room}', roomName(id)));
