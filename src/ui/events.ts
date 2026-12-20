// Random lab events: the card, its two choices, and what each does.
import { audit, built, caughtCheat, derive, fmt, looping, passedCheat } from '../sim/logic.ts';
import type { Derived } from '../sim/logic.ts';
import { buzz, toast } from './modals.ts';
import { $, R, pick, s } from './state.ts';
import { TK } from './tasks/index.ts';
/** A lab event: when it can happen (ok), its card text, choice a and optional b ([label, effect]), and the default if time runs out. */
export interface LabEvent { ok: (G: Derived) => unknown; k: string; t: string; p: string | null; a: [string, () => void]; b: [string, () => void] | null; def: number; }
export let evNext=120,evCur: { e: LabEvent; t: number } | null=null;
export const EVENTS: LabEvent[]=[
 {ok:G=>G.gap>.12,k:'anomaly',t:'Suspicious jump in scores',p:'Some gains look too good. Auditing now costs a short pause, but no reputation.',a:['Audit now',()=>audit(s,true)],b:['Let it ride',()=>{}],def:1},
 {ok:G=>built(s).length>=2&&G.compute>0,k:'proposal',t:'The model proposes a new grader',p:'Faster, it says, and "basically the same". Reviewing it properly costs compute.',a:['Accept it',()=>{s.bots=(s.bots||0)+2;built(s).forEach(x=>x.labels=Math.max(0,x.labels-10));toast('Two automated graders, free. Every room\'s judging got a little weaker.');}],b:['Review it',()=>{const c=Math.max(5,derive(s).gross)*30;if(s.c>=c){s.c-=c;built(s).forEach(x=>x.labels+=8);toast('Reviewed: judging got sharper.');}else toast('Not enough compute to review it.');}],def:1},
 {ok:()=>built(s).length>=1&&s.firstAuto!=null,k:'red team',t:'The model found a shortcut',p:null,a:['Patch it',()=>{const c=Math.max(5,derive(s).gross)*45;if(s.c>=c){s.c-=c;evK!=null&&(s.st[evK].labels+=20);caughtCheat(s);toast('Patched.');}else toast('Not enough compute to patch it.');}],b:['Ignore it',()=>{const x=s.st[evK!];if(x){const f=x.T*.08;x.P+=f;s.hacked+=f;passedCheat(s);}}],def:1},
 {ok:()=>s.firstAuto!=null,k:'good news',t:'Spare GPUs overnight',p:'A partner lab has idle hardware tonight.',a:['Take them',()=>{const v=Math.max(5,derive(s).gross)*60;s.c+=v;toast('+$'+fmt(v));}],b:null,def:0},
 {ok:()=>looping(s)>=3,k:'humans',t:'An expert council offers to help',p:'Real-world checks: slow, but trustworthy.',a:['Accept',()=>{s.R+=5+s.experts;toast('+'+(5+s.experts)+' grounding');}],b:null,def:0}];
/** The room the current event is about. */
export let evK: number | null=null;
export function maybeEvent(dt: number){if(evCur||document.hidden||!s.rv.events)return;evNext-=dt;if(evNext>0)return;const G=derive(s),o=EVENTS.filter(e=>e.ok(G));if(!o.length){evNext=60;return;}
  const e=pick(o);evCur={e,t:30};evK=pick(built(s)).k;
  $('evc').innerHTML='<div class="k">'+e.k+'</div><h4>'+e.t+'</h4><p>'+(e.p||'In the '+TK[evK!].name.toLowerCase()+' room, the model '+TK[evK!].cheat+'. Patching costs compute; ignoring it adds fake progress.')+'</p><div class="bbtns"><button class="bb go" id="evA" style="grid-column:auto">'+e.a[0]+'</button>'+(e.b?'<button class="bb" id="evB">'+e.b[0]+'</button>':'')+'</div><div class="tb"><i id="evT"></i></div>';
  $('evc').classList.add('show');buzz(15);$('evA').onclick=()=>endEvent(0);if(e.b)$('evB').onclick=()=>endEvent(1);}
export function endEvent(i: number){if(!evCur)return;const e=evCur.e;(i===0?e.a:e.b||e.a)[1]();evCur=null;$('evc').classList.remove('show');evNext=240+R()*180;}
