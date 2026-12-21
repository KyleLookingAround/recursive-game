// Lab events, from content/events.json: when each can happen, its card, its choices and what each choice does.
// An event whose effects the game doesn't support yet is not offered (content for later releases stays dormant).
import { audit, built, caughtCheat, clamp, derive, fmt, passedCheat, sendSet } from '../sim/logic.ts';
import { triggered } from '../sim/triggers.ts';
import { Decimal } from '../sim/num.ts';
import { EVENT_DEFS, EVENT_TIMING, REGULATOR } from '../data/content.ts';
import type { Effect, LabEventDef } from '../data/types.ts';
import { buzz, toast } from './modals.ts';
import { contentEvent, note } from './notes.ts';
import { $, R, pick, s } from './state.ts';
import { TK } from './tasks/index.ts';
import { roomIndex } from '../data/rooms.ts';
const SUPPORTED=new Set<Effect['do']>(['spend','gain','audit','pause','graders','labels','fake','progress','grounding','data','tanker','heldOut']);
/** Events the game can run: every effect of every choice is supported. */
export const EVENTS: LabEventDef[]=EVENT_DEFS.filter(e=>e.choices.every(c=>c.effects.every(f=>SUPPORTED.has(f.do))));
export let evNext=EVENT_TIMING.firstAfter,evCur: { e: LabEventDef & { def: number }; t: number } | null=null;
/** The room the current event is about. */
export let evK: number | null=null;
const fill=(t: string)=>t.replace('{room}',evK!=null?TK[evK].name.toLowerCase():'').replace('{cheat}',evK!=null?TK[evK].cheat:'').replace('{line}',REGULATOR.lineText);
export function maybeEvent(dt: number){if(evCur||document.hidden||!s.rv.events)return;evNext-=dt;if(evNext>0)return;const G=derive(s),o=EVENTS.filter(e=>triggered(e.when,s,G));if(!o.length){evNext=EVENT_TIMING.retryAfter;return;}
  const e=pick(o);evCur={e:Object.assign({def:e.default},e),t:EVENT_TIMING.decideWithin};evK=e.room==='random'?pick(built(s)).k:null;
  const lab=(i: number)=>{const c=cost(e.choices[i]);return e.choices[i].label+(c?' · $'+fmt(c):'');}; // a choice that costs money says how much
  $('evc').innerHTML='<div class="k">'+e.label+'</div><h4>'+fill(e.title)+'</h4><p>'+fill(e.body)+'</p><div class="bbtns"><button class="bb go" id="evA" style="grid-column:auto">'+lab(0)+'</button>'+(e.choices[1]?'<button class="bb" id="evB">'+lab(1)+'</button>':'')+'</div><div class="tb"><i id="evT"></i></div>';
  $('evc').classList.add('show');buzz(15);$('evA').onclick=()=>endEvent(0);if(e.choices[1])$('evB').onclick=()=>endEvent(1);}
/** What a choice costs in money now (its `spend` effects), or null if it is free. */
function cost(ch: LabEventDef['choices'][number]): Decimal | null {const G=derive(s);let c: Decimal | null=null;
  for(const f of ch.effects)if(f.do==='spend'){const v=Decimal.max(5,G.gross).mul(f.incomeSec);c=c?c.add(v):v;}return c;}
/** Apply a choice's effects in order. Returns the {amount} for its toast, or null if a spend failed (its orToast shown). */
function apply(e: LabEventDef,effects: Effect[]): string | null {let amount='';const G=derive(s),inc=(sec: number)=>Decimal.max(5,G.gross).mul(sec);
  const room=(r: string)=>r==='event'?(evK!=null?s.st[evK]:null):s.st[roomIndex(r)]||null;
  for(const f of effects){switch(f.do){
    case 'spend':{const c=inc(f.incomeSec);if(s.c.lt(c)){if(f.orToast)toast(f.orToast);return null;}s.c=s.c.sub(c);break;}
    case 'gain':{const v=inc(f.incomeSec);s.c=s.c.add(v);amount=fmt(v);break;}
    case 'audit':audit(s,!!f.voluntary);break;
    case 'pause':s.pause=Math.max(s.pause,f.sec);break;
    case 'graders':s.bots=(s.bots||0)+f.perRoom*built(s).length;break; // automated graders, per training room
    case 'labels':if(f.perRoom!=null)built(s).forEach(x=>{x.labels=Math.max(f.min??0,x.labels+f.perRoom!);});else{const x=f.room?room(f.room):null;if(x)x.labels=Math.max(f.min??0,x.labels+(f.add||0));}break;
    case 'fake':{const x=room(f.room);if(x){const v=x.T.mul(f.shareOfProgress);x.P=x.P.add(v);s.hacked=s.hacked.add(v);}passedCheat(s);break;} // a cheat let through
    case 'progress':{const x=room(f.room);if(x){const lost=x.T.mul(1-f.mul);x.T=x.T.sub(lost);x.P=Decimal.max(x.T,x.P.sub(lost));}break;}
    case 'grounding':{const v=f.add+(f.perExpert||0)*s.experts;s.R+=v;amount=fmt(v);break;}
    case 'data':s.data=clamp((s.data||0)+G.dSupply*f.supplySec,0,G.dCap);break;
    case 'tanker':s.tanker=Math.max(s.tanker||0,f.sec);break; // water trucked in: the heatwave can't strain the chillers
    case 'heldOut':{const x=room(f.room);if(x){if(f.refresh){sendSet(s,x.k);s.refreshes=(s.refreshes||0)+1;}if(f.leak!=null)s.leak[x.k]=Math.max(s.leak[x.k]||0,f.leak);}break;} // a room's held-out set (EVALS): written fresh (a courier carries it over the road), or left read
    default:break;}}
  if(e.id==='shortcut'&&effects.some(f=>f.do==='spend'))caughtCheat(s); // patching the shortcut caught it
  return amount;}
export function endEvent(i: number){if(!evCur)return;const e=evCur.e;
  // left unanswered, the lab takes the default only if it can pay for it; otherwise the first choice it can afford (round 6, finding 4)
  if(evCur.t<=0){const ok=(j: number)=>{const c=e.choices[j]&&cost(e.choices[j]);return !!e.choices[j]&&(!c||s.c.gte(c));};if(!ok(i)){const j=e.choices.findIndex((_,j)=>ok(j));if(j>=0)i=j;}}
  const ch=e.choices[i]||e.choices[0],k=e.choices[i]?i:0;evCur=null;$('evc').classList.remove('show');
  const amount=apply(e,ch.effects);if(amount!=null&&ch.toast)toast(ch.toast.replace('{amount}',amount));if(amount!=null&&ch.note)note(ch.note);contentEvent({event:e.id,choice:k});
  evNext=EVENT_TIMING.gapMin+R()*EVENT_TIMING.gapRand;}
/** Test hook (window.__test): open event `id`'s card now, as maybeEvent would when its turn came (checks of what a choice does). */
{const W=window as unknown as Record<string, unknown>;if(W.__test)W.__event=(id: string)=>{if(evCur)return false;const all=EVENTS.splice(0);EVENTS.push(...all.filter(e=>e.id===id));const n=evNext;evNext=0;
  try{maybeEvent(0);}finally{EVENTS.splice(0,EVENTS.length,...all);if(!evCur)evNext=n;}return !!evCur;};}
