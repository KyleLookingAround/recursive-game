// Lab events, from content/events.json: when each can happen, its card, its choices and what each choice does.
// An event whose effects the game doesn't support yet is not offered (content for later releases stays dormant).
import { addBuff, audit, built, caughtCheat, clamp, derive, fmt, kept, ordered, passedCheat, refreshCost, riskAudit, sendSet } from '../sim/logic.ts';
import type { Buff } from '../sim/logic.ts';
import { playable } from '../sim/effects.ts';
import { triggered } from '../sim/triggers.ts';
import { Decimal } from '../sim/num.ts';
import { EVENT_DEFS, EVENT_TIMING, REGULATOR } from '../data/content.ts';
import type { Effect, LabEventDef } from '../data/types.ts';
import { buzz, toast } from './modals.ts';
import { contentEvent, note } from './notes.ts';
import { reportErr } from './report.ts';
import { $, R, pick, s } from './state.ts';
import { TK } from './tasks/index.ts';
import { roomIndex } from '../data/rooms.ts';
/** Events the game can run: every effect of every choice is supported (effects.ts). */
export const EVENTS: LabEventDef[]=EVENT_DEFS.filter(playable);
export let evNext=EVENT_TIMING.firstAfter,evCur: { e: LabEventDef & { def: number }; t: number; pay: (Decimal | null)[] } | null=null; // pay: what each choice costs, fixed when the card opens, so it takes the price it shows
/** The room the current event is about. */
export let evK: number | null=null;
const fill=(t: string)=>t.replace('{room}',evK!=null?TK[evK].name.toLowerCase():'').replace('{cheat}',evK!=null?TK[evK].cheat:'').replace('{line}',REGULATOR.lineText);
/** Whether the lab is about to ask for a decision, or is asking: the bench deals no round meanwhile (bench.ts). */
export const eventSoon=()=>!!evCur||(!!s.rv.events&&evNext<=0);
/** Count down to the next card, and open it when its turn comes; while `wait` (a round is being played) it stays due. */
export function maybeEvent(dt: number,wait=false){if(evCur||document.hidden||!s.rv.events)return;evNext-=dt;if(evNext>0||wait)return;const G=derive(s),o=EVENTS.filter(e=>triggered(e.when,s,G)&&(!e.room||roomsFor(e).length>0));if(!o.length){evNext=EVENT_TIMING.retryAfter;return;}
  const e=pick(o);evK=e.room?pick(roomsFor(e)).k:null;evCur={e:Object.assign({def:e.default},e),t:EVENT_TIMING.decideWithin,pay:e.choices.map(cost)};
  const btn=(i: number)=>e.choices[i]?'<button class="bb'+(i?'':' go')+'" id="'+EV_BTN[i]+'">'+e.choices[i].label+(evCur!.pay[i]?'<small></small>':'')+'</button>':'';
  $('evc').innerHTML='<div class="k">'+e.label+'</div><h4>'+fill(e.title)+'</h4><p>'+fill(e.body)+'</p><div class="bbtns">'+btn(0)+btn(1)+'</div><div class="tb"><i id="evT"></i></div>';
  updEvent();$('evc').classList.add('show');buzz(15);EV_BTN.forEach((id,i)=>{if(e.choices[i])$(id).onclick=()=>endEvent(i);});}
/** The rooms an event can be about: any training room, or (`unkept`) one whose set the evals office doesn't keep or have on order. */
const roomsFor=(e: LabEventDef)=>built(s).filter(x=>e.room!=='unkept'||(!kept(s,x.k)&&!ordered(s,x.k)));
const EV_BTN=['evA','evB'];
/** Whether the lab can pay for a choice of the card on screen (a free one always). */
const canPay=(i: number)=>{const c=evCur!.pay[i];return !c||s.c.gte(c);};
/** The card's prices, a few times a second: a choice short of money says "needs $…" and can't be pressed, and lights up
 *  if the money comes while the card is up (principle 4; round 10, must-fix 3: pressing it lost the card and its cost). */
export function updEvent(){if(!evCur)return;evCur.pay.forEach((c,i)=>{const b=$<HTMLButtonElement>(EV_BTN[i]);if(!c||!b)return;const ok=canPay(i),m=(ok?'$':'needs $')+fmt(c),sm=b.querySelector('small')!;
  if(sm.textContent!==m)sm.textContent=m;b.disabled=!ok;});}
/** What a choice costs in money now (its `spend` effects), or null if it is free. */
function cost(ch: LabEventDef['choices'][number]): Decimal | null {const G=derive(s);let c: Decimal | null=null;
  for(const f of ch.effects)if(f.do==='spend'){const v=f.price?refreshCost(s):Decimal.max(5,G.gross).mul(f.incomeSec);c=c?c.add(v):v;}return c;}
/** Apply a choice's effects in order, once `pay` (what the card said it costs) is taken. Returns the {amount} for its toast. */
function apply(e: LabEventDef,effects: Effect[],pay: Decimal | null): string {let amount='';if(pay)s.c=s.c.sub(pay);const G=derive(s),inc=(sec: number)=>Decimal.max(5,G.gross).mul(sec);
  const room=(r: string)=>r==='event'?(evK!=null?s.st[evK]:null):s.st[roomIndex(r)]||null;
  for(const f of effects){switch(f.do){
    case 'spend':break; // paid above, at the price the card showed
    case 'gain':{const v=inc(f.incomeSec);s.c=s.c.add(v);amount=fmt(v);break;}
    case 'audit':audit(s,!!f.voluntary);break;
    case 'auditRisk':riskAudit(s,f.add);break; // drawn a little later, by the rules
    case 'buff':addBuff(s,f.stat as Buff['stat'],f.mul,f.sec,f.after);break; // the rules multiply the stat while it runs
    case 'pause':s.pause=Math.max(s.pause,f.sec);break;
    case 'graders':s.bots=(s.bots||0)+f.perRoom*built(s).length;break; // automated graders, per training room
    case 'labels':if(f.perRoom!=null)built(s).forEach(x=>{x.labels=Math.max(f.min??0,x.labels+f.perRoom!);});else{const x=f.room?room(f.room):null;if(x)x.labels=Math.max(f.min??0,x.labels+(f.add||0));}break;
    case 'fake':{const x=room(f.room);if(x){const v=x.T.mul(f.shareOfProgress);x.P=x.P.add(v);s.hacked=s.hacked.add(v);}passedCheat(s);break;} // a cheat let through
    case 'progress':{const x=room(f.room);if(x){const lost=x.T.mul(1-f.mul);x.T=x.T.sub(lost);x.P=Decimal.max(x.T,x.P.sub(lost));}break;}
    case 'grounding':{const v=f.add+(f.perExpert||0)*s.experts;s.R+=v;amount=fmt(v);break;}
    case 'data':s.data=clamp((s.data||0)+G.dSupply*f.supplySec,0,G.dCap);break;
    case 'tanker':s.tanker=Math.max(s.tanker||0,f.sec);break; // water trucked in: the heatwave can't strain the chillers
    case 'heldOut':{const x=room(f.room);if(x){if(f.refresh){sendSet(s,x.k);s.refreshes=(s.refreshes||0)+1;}if(f.leak!=null)s.leak[x.k]=Math.max(s.leak[x.k]||0,f.leak);}break;} // a room's held-out set (EVALS): written fresh (a courier carries it over the road), or left read
    default:reportErr(new Error('event '+e.id+': no effect '+f.do));}} // effects.ts names one this doesn't do
  if(e.id==='shortcut'&&effects.some(f=>f.do==='spend'))caughtCheat(s); // patching the shortcut caught it
  return amount;}
/** The player's choice, or the default once the time is up. A choice the lab can't pay for is refused and the card stays, so
 *  its cost can't be dodged; when the time is up the lab takes the default only if it can pay for it, else the first it can. */
export function endEvent(i: number){if(!evCur)return;const e=evCur.e;
  if(evCur.t<=0&&!(e.choices[i]&&canPay(i))){const j=e.choices.findIndex((_,j)=>canPay(j));if(j>=0)i=j;}
  if(!e.choices[i]||!canPay(i))return;
  const ch=e.choices[i],pay=evCur.pay[i];evCur=null;$('evc').classList.remove('show');
  const amount=apply(e,ch.effects,pay);if(ch.toast)toast(ch.toast.replace('{amount}',amount));if(ch.note)note(ch.note);contentEvent({event:e.id,choice:i});
  evNext=EVENT_TIMING.gapMin+R()*EVENT_TIMING.gapRand;}
/** The top edge of the event card on screen, in CSS px (Infinity with none up): toasts keep above it. */
export function eventTop(){return evCur?$('evc').getBoundingClientRect().top:Infinity;}
/** Test hooks (window.__test): open event `id`'s card now, as maybeEvent would when its turn came (checks of what a choice
 *  does), or with `any` whether or not its trigger holds; and the events the game can run. */
{const W=window as unknown as Record<string, unknown>;if(W.__test){W.__events=()=>EVENTS.map(e=>e.id);W.__event=(id: string,any=false)=>{if(evCur)return false;const all=EVENTS.splice(0);EVENTS.push(...all.filter(e=>e.id===id).map(e=>any?{...e,when:{on:'start'} as LabEventDef['when']}:e));const n=evNext;evNext=0;
  try{maybeEvent(0);}finally{EVENTS.splice(0,EVENTS.length,...all);if(!evCur)evNext=n;}return !!evCur;};}}
