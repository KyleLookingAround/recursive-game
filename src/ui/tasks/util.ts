// What every task shares: the TaskDef shape, generator options, and the label helper.
import type { Ctx } from '../canvas.ts';
export const lbl=(c: Ctx,t: string | number,x: number,y: number,col: string,al?: CanvasTextAlign)=>{c.fillStyle=col;c.textAlign=al||'left';c.fillText(String(t),x,y);c.textAlign='left';};

/** What a generator is asked for: a live run for a wall screen (q = skill), a hack (sub picks how subtle), and size. */
export interface GenOpts { loop?: number; live?: boolean; hack?: boolean; tamper?: boolean; q: number; sub: number; n: number; k: number; nb: number; lv: number; sk: number; }
/** The box a task draws into. */
export interface Box { x: number; y: number; w: number; h: number; }
/** A kind of task: it makes attempts (X), draws them (t = 0..1 progress, rev = show the verdict) and sums one up. */
export interface TaskDef<X = any> {
  id: string; name: string; field: string; cheat: string; short?: string; rule?: string;
  /** Extra rule for runs the room made for itself once it loops (docs/ideas/ROOM-LOOPS.md). */
  loopRule?: string;
  gen(o: GenOpts): X;
  /** wall: drawn on a room's wall screen (small), not the bench card: labels go on the wall tag instead (`tag`). */
  draw(x: X, c: Ctx, b: Box, t: number, rev: boolean, wall?: boolean): void;
  /** Words for the wall tag beside the level, if any ("self-made · d4"): kept off the screen's art. */
  tag?(x: X): string;
  info(x: X): string;
}
/** Declares a task, so its attempt type flows from gen() into draw() and info(). */
export function task<X>(t: TaskDef<X>): TaskDef<X> { return t; }
