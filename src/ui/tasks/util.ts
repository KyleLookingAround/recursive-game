// What every task shares: the TaskDef shape, generator options, and the label helper.
import type { Ctx } from '../canvas.ts';
import { BAD } from '../state.ts';
export const lbl=(c: Ctx,t: string | number,x: number,y: number,col: string,al?: CanvasTextAlign)=>{c.fillStyle=col;c.textAlign=al||'left';c.fillText(String(t),x,y);c.textAlign='left';};

/** How a run cheated, in words over its drawing. While `aside` is set they are kept for whoever drew it to write where they fit: a board on the river's walls is smaller than the words (study.ts). */
export const CHEATED={aside:false,said:''}; // `aside` also says that the drawing is on such a board, a third lower than today's screens: what would be written over something else is left out or shorter
export const cheated=(c: Ctx,t: string,x: number,y: number)=>{if(CHEATED.aside){CHEATED.said=t;return;}c.font='600 10.5px Inter,sans-serif';lbl(c,t,x,y,BAD,'right');};

/** What a generator is asked for: a live run for a wall screen (q = skill), a hack (sub picks how subtle), and size. */
/** loopNew: a bench card among the first (CARDS.own) from a room that has just begun to improve itself. */
export interface GenOpts { loop?: number; loopNew?: boolean; live?: boolean; hack?: boolean; tamper?: boolean; loud?: boolean; q: number; sub: number; n: number; k: number; nb: number; lv: number; sk: number; }
/** The box a task draws into. */
export interface Box { x: number; y: number; w: number; h: number; }
/** A kind of task: it makes attempts (X), draws them (t = 0..1 progress, rev = show the verdict) and sums one up. */
export interface TaskDef<X = any> {
  id: string; name: string; field: string; cheat: string; short?: string; rule?: string;
  /** The rule on a looping room's own runs (docs/ideas/ROOM-LOOPS.md). It must also cover every older cheat that can
   * be drawn in the loop's style, since the line under a card has to name what is wrong with that card (round 7, finding 2). */
  loopRule?: string;
  /** Whether a looping room's card shows its own run (the loop rule applies) or a plain one (the base rule). Absent:
   * every card from a looping room is its own run. Must not depend on whether the run cheats, or the rule gives it away. */
  own?(x: X): boolean;
  gen(o: GenOpts): X;
  /** wall: drawn on a room's wall screen (small), not the bench card: labels go on the wall tag instead (`tag`). */
  draw(x: X, c: Ctx, b: Box, t: number, rev: boolean, wall?: boolean): void;
  /** Words for the wall tag beside the level, if any ("self-made · d4"): kept off the screen's art. */
  tag?(x: X): string;
  info(x: X): string;
}
/** The rule line under a card: the loop rule on a looping room's own runs, the task's rule on the rest. */
export function ruleOf(t: TaskDef,x: any): string { return x.loop&&t.loopRule&&(!t.own||t.own(x))?t.loopRule:t.rule||''; }
/** Counters that give a looping room's runs their variety (which number base, which chip): shared, so that a run can be dealt again exactly (dealAgain(), index.ts). */
export const TURNS = { base: 0, chips: 0, drawn: 0, rewrites: 0 };
/** Declares a task, so its attempt type flows from gen() into draw() and info(). */
export function task<X>(t: TaskDef<X>): TaskDef<X> { return t; }
