// Who may be on the move on the river's map: the boat, the van, the train and the bus ask here before they set out
// (docs/ideas/WAYS.md, "How much moves at once"). One of each at a time; past the most, the next waits out of view until
// one has gone. Looks only: what was bought works when the rules say so, whether its vehicle has come or not. No DOM, no drawing.

/** The most vehicles at once: where the home view shows them, and on the whole map. */
export const MOST = { home: 2, all: 3 };
/** The street has one lane for what drives: the bus and the van are never on it together. */
const STREET = ['bus', 'van'];
const out = new Map<string, boolean>(); // each vehicle under way, and whether the home view shows it
/** Vehicle `id` wants to set out; `home`: its way can be seen from home. True: it is under way until `gone(id)`. False: ask again later. */
export function setOut(id: string, home: boolean): boolean {
  if (STREET.includes(id) && STREET.some(q => out.has(q))) return false;
  if (out.has(id) || out.size >= MOST.all || home && [...out.values()].filter(Boolean).length >= MOST.home) return false;
  out.set(id, home); return true;
}
/** It has gone from the map: another may come. */
export function gone(id: string): void { out.delete(id); }
/** For checks, and for a lab loaded afresh: who is under way, and nobody. */
export const under = (): string[] => [...out.keys()];
export function nobody(): void { out.clear(); }
/** What on the map answers a tap with one line: given the place (tiles), the line, or null. Asked before the rooms, so claim only what you cover. */
export const TAPS: ((x: number, y: number) => string | null)[] = [];
