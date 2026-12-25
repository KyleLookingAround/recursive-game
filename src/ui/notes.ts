// Lab notes and milestones, from content/notes.json and content/milestones.json: the typed-out log line under the HUD,
// the triggers that add notes, and the milestone queue (the page shows each as a short toast).
import { derive } from '../sim/logic.ts';
import { triggered } from '../sim/triggers.ts';
import type { TriggerCtx } from '../sim/triggers.ts';
import { QUIET, dueQuiet } from '../sim/whispers.ts';
import { MILESTONES, NOTE_LIST, NOTE_TEXT } from '../data/content.ts';
import { $, s, ui } from './state.ts';
import { hourNow } from './world.ts';
import { RIVER } from '../river/plan.ts';
import { said } from '../river/words.ts';
/** Every note's text by id. */
export const NOTES: Record<string, string>=RIVER?Object.fromEntries(Object.entries(NOTE_TEXT).map(([k,t])=>[k,said(t)])):NOTE_TEXT;
/** Lines somebody else holds back for now (named.ts), by id. */
export const HOLDS: { of: ((id: string) => boolean) | null } = { of: null };
/** Everything the notes log can hold: the notes, and the quiet lines, which are filed there and shown nowhere else. */
const LOG: Record<string, string>={...NOTES,...Object.fromEntries(QUIET.map(w=>[w.id,said(w.text!)]))};
/** A lab day, in game seconds: the notes log files each note under its day (the first is day 1). */
export const LAB_DAY=600;
/** The notes log, newest first: each note's text and the lab day it was written. A note this version doesn't know is left out. */
export function logEntries(): { day: number; text: string }[] {return ui.notes.filter(n=>LOG[n.k]).reverse().map(n=>({day:Math.floor(n.t/LAB_DAY)+1,text:LOG[n.k]}));}
/** The newest note the line under the HUD can show. */
function latest(){for(let i=ui.notes.length-1;i>=0;i--)if(NOTES[ui.notes[i].k])return ui.notes[i];return null;}
export let typeT=0,typeTxt='';
export function note(key: string){if(!NOTES[key]||ui.notes.some(n=>n.k===key))return;ui.notes.push({k:key,t:s.t});typeTxt=NOTES[key];typeT=0;}
/** How long a new note stays bright and whole, in seconds, before it settles to the one dim line. */
const NOTE_NEW=14;let newT=0;
export function drawLog(dt: number){stepContent(dt);const el=$('logT');
  if(!typeTxt){if(newT>0){newT-=dt;if(newT<=0)$('log').classList.remove('new');}const l=latest();if(l&&el.textContent!==NOTES[l.k])el.textContent=NOTES[l.k];return;}
  if($('log').classList.contains('under'))return; // a toast lies over the line: it is typed once that has gone
  if(!newT){$('log').classList.add('new');}newT=NOTE_NEW;typeT+=dt*45;const n=Math.min(typeTxt.length,Math.floor(typeT));el.textContent=typeTxt.slice(0,n)+(n<typeTxt.length?'▍':'');if(n>=typeTxt.length)typeTxt='';}

/** A milestone reached: its toast (≤ 48 characters) and its story note. The page takes them one at a time. */
export interface MilestoneToast { id: string; toast: string; note: string; }
export const milestoneQueue: MilestoneToast[]=[];
export function takeMilestone(): MilestoneToast | undefined {return milestoneQueue.shift();}
const msDone=(id: string)=>!!s.rv[id];
/** Game seconds since the log's last line. */
export const silence=()=>{const l=latest();return typeTxt?0:l?s.t-l.t:s.t;};
let contentA=0,quiet=true;
/** Check note and milestone triggers (twice a second, and at once for edge triggers such as a bench catch).
 *  The first check after loading is quiet: whatever already holds is marked seen without typing or toasting. */
/** A save was loaded in place: the next check is quiet again, as after a reload, and no milestone of the old lab waits. */
export function quietContent(){quiet=true;milestoneQueue.length=0;}
export function stepContent(dt: number, ctx?: TriggerCtx){contentA+=dt;if(!ctx&&contentA<.5)return;contentA=0;const G=derive(s);
  const last=latest(),own: TriggerCtx={...ctx,hour:hourNow(),...(last&&!quiet&&!typeTxt?{silent:s.t-last.t}:{})}; // a lab just loaded has said nothing yet: a line that waits for silence is not marked seen by that first check
  for(const n of NOTE_LIST){if(!n.when||ui.notes.some(x=>x.k===n.id))continue;if(!triggered(n.when,s,G,own)||HOLDS.of?.(n.id))continue;if(quiet)ui.notes.push({k:n.id,t:s.t});else{note(n.id);delete own.silent;}}
  for(const m of MILESTONES){if(msDone(m.id)||!triggered(m.when,s,G,ctx))continue;s.rv[m.id]=true;if(!quiet){milestoneQueue.push({id:m.id,toast:m.toast,note:m.note});note(m.note);}}
  if(!ctx){const w=dueQuiet(ui.notes,s,G);if(w)ui.notes.push({k:w.id,t:s.t});quiet=false;}}
/** An edge trigger just happened (a cheat caught on the bench, an event choice): check the content that waits for it. */
export function contentEvent(ctx: TriggerCtx){stepContent(0,ctx);}
