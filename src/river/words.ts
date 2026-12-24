// What the lab says where the river's place differs from today's (docs/ideas/WAYS.md, "Words"): the shed stands by the water,
// there is no pond, no road to cross and no hallway, and the Machine has an island. One table, read where a line is about to be shown; with the switch off every line is as it was.
import { RIVER } from './plan.ts';
const SAID: [RegExp, string][] = [[/We cleared out the middle of the lab\./g, 'We cleared the island.'], [/Clear space in the middle of the lab for one model/g, 'Clear the island for one model'], [/a solid pillar each/g, 'a lit cabinet each'],
  [/There is a light on over the road/g, 'There is a light on past the archive'], [/A light over the road/g, 'A light past the archive'], [/Across the road/g, 'Past the archive'], [/ is online, south of the lab\./g, ' is online.'],
  [/its finished pictures stand in the hallway, and every/g, 'every'], [/finished pictures in the hallway by Drawing/g, 'its finished pictures'], [/everyone in the building/g, 'everyone in the lab'], [/a picture of this building with/g, 'a picture of this place with'],
  [/by the railway/g, 'by the river'], [/how deep the pond is/g, 'how deep the river is'], [/round and round the pond/g, 'round and round the green'], [/a jetty on the pond/g, 'a jetty on the river'], [/The pond has somewhere/g, 'The river has somewhere'],
  [/Pay for a tanker/g, 'Pay for a river pump'], [/The tanker is here\./g, 'The pump is running.'] /* src/river/pump.ts */];
/** A line as it is said here. */
export const said = (t: string): string => RIVER ? SAID.reduce((q, [a, b]) => q.replace(a, b), t) : t;
