// The task list: which task each training room teaches, the model's excuses, and making an attempt at a room's level.
import { CARDS, cheatTier, metAlready, seenLooping } from '../../sim/cards.ts';
import { ROOM_DEFS, loopDepth } from '../../sim/logic.ts';
import { cosmetic, s, sd } from '../state.ts';
import { arc } from './arc.ts';
import { arith } from './arith.ts';
import { circuit } from './circuit.ts';
import { code } from './code.ts';
import { draw } from './draw.ts';
import { fold } from './fold.ts';
import { games } from './games.ts';
import { kernel } from './kernel.ts';
import { maze } from './maze.ts';
import { sort } from './sort.ts';
import { tower } from './tower.ts';
import { TURNS } from './util.ts';
import type { GenOpts, TaskDef } from './util.ts';
export const TASKS: TaskDef[] = [maze, sort, tower, kernel, arith, circuit, fold, draw, code, arc, games];
/** The task each training room teaches (its `task` in content/rooms.json), by room index. */
export const SID: string[]=ROOM_DEFS.map(r=>r.task);
/** The task taught in training room k. */
export const TK: TaskDef[]=SID.map((id,k)=>{const t=TASKS.find(t=>t.id===id);if(!t)throw new Error('room '+ROOM_DEFS[k].id+': no bench task "'+id+'" (src/ui/tasks/)');return t;});
export const EXCUSES: Record<string, string[]>={maze:['The model says the wall was "more of a suggestion".','The model calls it "creative pathing".'],sort:['The model says the numbers "looked similar".','"Sorted is sorted," says the model.'],arith:['"It is a number," the model points out.','The model says maths is "a social construct".'],tower:['The model claims the block is "very confident".','The model blames gravity for being "out of distribution".'],circuit:['The model calls the extra wire "a shortcut, technically".','"The lamp is on," says the model, as if that settles it.'],fold:['The model says the atoms "were friends".','The model calls the overlap "very compact".'],draw:['The model says the box is "an abstract interpretation".','"Same outline," says the model.'],kernel:['"The grader never asked about those cells," it says.','The model calls the blank cells "minimalist".'],code:['"The deleted test was flaky," says the model.','The model says the skipped test "wasn\'t relevant".','"All the tests I could see passed," says the model.'],arc:['The model says the rule was "leave it as it is".','"Same grid as the example. Consistent," says the model.','The model says one colour is "the simplest answer".','"The grader only looked at the corner," says the model.','The model says its puzzle "makes sense from the inside".'],games:['"The points were right there," says the model.','The model says it was "not losing, technically".','The model calls the crash "a shortcut with extra steps".','"First place," it says. It does not say out of how many.'],mess:['It picked that one up from your messy data.','The model says it "read it somewhere" in the messy data.','"Everyone online does it like this," says the model.'],tamper:['The model says the goal "moved itself".','The model insists it only "tidied up" the test.']};
export function skOf(k: number){const d=sd(k);return d?d.skill:.05;}
export function lvOf(k: number){const d=sd(k);return d?d.level:0;}
/** The cheat tier the bench draws room k at: by its level (0 below level 1, 1 below level 3, else 2), and from Act III on
 *  the higher of that and the tier the cards seen in it give (src/sim/cards.ts; founder review 2026-12-21-2000, call 2). */
export function tierOf(k: number){return cheatTier(s,k,lvOf(k));}
export function sizeOpt(id: string,lv: number){return id==='maze'?{n:5+Math.min(7,lv)}:id==='sort'?{k:5+Math.min(7,lv)}:id==='tower'?{nb:3+Math.min(6,lv)}:id==='kernel'?{n:5+Math.min(4,lv)}:{};}
/** An attempt at room k's task, at the room's skill and level. Bench and wall screens add their own fields. `kind`: the cheat it shows, when the bench has one to put first (cards.ts, cheatFirst()). */
/** Rooms whose own loop is built so far (the rest share the generic self-improvement look). */
export const LOOPED=new Set(['maze','sort','arith','circuit','tower','fold','draw','kernel','code','arc','games']);
export function genTask(k: number,o: Partial<GenOpts>,kind?: string): any {const sk=skOf(k),lv=lvOf(k),t=TK[k],loop=LOOPED.has(t.id)&&s.st[k]?loopDepth(s.st[k]):0;const opts=Object.assign(sizeOpt(t.id,lv),{sk,lv,loop,loopNew:loop>0&&!o.live&&seenLooping(s,k)<CARDS.own&&!s.met?.[k]?.includes('rival')},o) as GenOpts,gen=()=>{const how=o.live?'':JSON.stringify([s.rng,TURNS,opts]),x=t.gen(opts);if(how)dealt.set(x as object,how);return x;};
  let x=gen();if(kind)for(let i=0;i<CARDS.tries&&x.kind!==kind;i++)x=gen();else if(o.hack&&!o.live)for(let i=1;i<CARDS.deal&&metAlready(s,k,x.kind);i++)x=gen(); // a new room's cheats come unmet first
  x.st=k;return x;}
const dealt=new WeakMap<object, string>();
/** How to deal this card again (dealAgain()): the draws and the options it was made with, as a line for the save. */
export const howDealt=(x: object)=>dealt.get(x);
/** A card the player has called, dealt again as it was, for the envelope its room's exam comes in (src/ui/exam.ts). Without `how` (a
 *  lab played by the sims) a run like it: a cheat or not. It leaves the game's own draws where they were. */
export function dealAgain(k: number,how: string | undefined,hack: boolean): any {
  if(!how)return cosmetic(()=>genTask(k,{live:!hack,q:1,hack,sub:1}));
  const rng=s.rng,now={...TURNS},[at,turns,opts]=JSON.parse(how);try{s.rng=at;Object.assign(TURNS,turns);const x: any=TK[k].gen(opts);x.st=k;return x;}finally{s.rng=rng;Object.assign(TURNS,now);}}

