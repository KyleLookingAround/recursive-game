// Which effects of content/events.json the game can carry out (src/ui/events.ts, apply()), and so which events it offers. Pure, no DOM.
import { BUFFS } from './logic.ts';
import type { Effect, LabEventDef } from '../data/types.ts';
const DONE = new Set<Effect['do']>(['spend', 'gain', 'audit', 'auditRisk', 'pause', 'graders', 'labels', 'fake', 'progress', 'grounding', 'data', 'tanker', 'heldOut', 'buff']);
export const supported = (f: Effect): boolean => DONE.has(f.do) && (f.do !== 'buff' || ((BUFFS as readonly string[]).includes(f.stat) && f.sec > 0));
/** Every effect of every choice is supported: the game offers the event when its trigger holds. */
export const playable = (e: LabEventDef): boolean => e.choices.every(c => c.effects.every(supported));
