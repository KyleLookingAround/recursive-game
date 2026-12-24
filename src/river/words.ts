// What the lab says where the river's place differs from today's (docs/ideas/WAYS.md, "Words"): the shed stands by the water and
// there is no pond. One table, read where a line is about to be shown; with the switch off every line is as it was.
import { RIVER } from './plan.ts';
const SAID: [RegExp, string][] = [[/by the railway/g, 'by the river'], [/how deep the pond is/g, 'how deep the river is'], [/a jetty on the pond/g, 'a jetty on the river'], [/The pond has somewhere/g, 'The river has somewhere']];
/** A line as it is said here. */
export const said = (t: string): string => RIVER ? SAID.reduce((q, [a, b]) => q.replace(a, b), t) : t;
