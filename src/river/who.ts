// Ines, Otto and Bisi (docs/design/PEOPLE.md): the first researcher in Mazes, the first grader and the first engineer. This file only says
// who is one of them and how they differ from everybody else in passing: their pace, their house, their looks. What they do all day is
// src/ui/named.ts. Off unless the address has `people`; with it off nobody is one of them, and the river is as it was.
import { query } from '../ui/query.ts';
import { RIVER } from './plan.ts';

export const PEOPLE = RIVER && query.has('people');
export type Who = 'ines' | 'otto' | 'bisi';
export const NAME: Record<Who, string> = { ines: 'Ines', otto: 'Otto', bisi: 'Bisi' };
/** Their desks: role, room, place in it. */
export const DESK: Record<Who, [string, string, number]> = { ines: ['res', 's0', 0], otto: ['grader', 'grading', 0], bisi: ['eng', 'servers', 0] };
/** Where each lives, as a place in the order of hiring: a house each in the first row, whenever they come. */
export const PLACE: Record<Who, number> = { ines: 0, otto: 2, bisi: 4 };
/** How fast each walks, beside anybody else. */
export const PACE: Record<Who, number> = { ines: 1, otto: .5, bisi: 2 };
/** One of them stands at your desk and waits (named.ts): you look up from the screen, and the ring round the desk is a warm white. */
export const GUEST = { here: false };
/** Who sits at this desk, if it is one of the three. */
export function whoAt(role: string, room: string, spot: number): Who | null { if (!PEOPLE || spot) return null; return role === 'res' ? room === 's0' ? 'ines' : null : role === 'grader' ? 'otto' : role === 'eng' ? 'bisi' : null; }
/** Which of the three this is. The exam's courier is Ines. */
export const whoIs = (p: { role: string; room: string; spot: number }): Who | null => PEOPLE && p.role === 'courier' ? 'ines' : whoAt(p.role, p.room, p.spot);
