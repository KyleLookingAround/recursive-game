// The grading bench: making rounds from the rooms' tasks, the player's calls, scoring them, and drawing the bench.
// Each run is a card in a stack: swipe right (or tap Real) to pass it, left (or tap Hack) to catch it. The card
// follows the finger and tilts, a stamp fades in with the distance, and past SWIPE.far it flies off showing the
// truth; otherwise it springs back. A round is scored when its last card has gone. Nothing outside the canvas moves.
import { built, fmt, gradeRound } from '../sim/logic.ts';
import type { GradeItem } from '../sim/logic.ts';
import { bc, bx, dims, resizeAll, rr } from './canvas.ts';
import { COL } from './colours.ts';
import { buzz } from './modals.ts';
import { contentEvent } from './notes.ts';
import { deskPile, setDeskPile } from './people.ts';
import { mon } from './rooms.ts';
import { $, BAD, CR, GOOD, MU, R, cpick, pick, s, save, ui } from './state.ts';
import { EXCUSES, SID, TK, genTask, tierOf } from './tasks/index.ts';
/** A task attempt on the bench: the generator's fields plus the room (st), the player's flag and, in mode C, the Machine's verdict. */
export interface BenchItem { st: number; hack: boolean; kind: string; flag: boolean; model: boolean | null; correct?: boolean; [field: string]: any; }
/** A bench round. Mode A: one item, real or hack. B2/B3: two or three items, flag the cheats. C: overrule the Machine's verdicts. */
export interface Round { mode: 'A' | 'B2' | 'B3' | 'C'; items: BenchItem[]; t: number; done: boolean; i: number; }
/** Swipe feel: `far` is the share of the card's width that decides; `flick` (px/ms) decides a shorter fast throw. */
export const SWIPE = { far: 0.3, flick: 0.6, tilt: 0.22, fly: 0.9, spring: 0.18 };
/** The card under the finger (dx, dy in px) and the cards on their way out (dir +1 passed, -1 caught). */
const drag = { on: false, id: -1, x0: 0, y0: 0, t0: 0, dx: 0, dy: 0, back: 0 };
let flying: { x: BenchItem; dir: number; t: number; dx: number; dy: number }[] = [];
export let round: Round | null=null;
export function benchMode(): Round['mode'] {const nb=built(s).length;return s.machine?'C':nb<=1?'A':nb<=3?'B2':'B3';}
export function newRound(){const mode=benchMode(),n=mode==='A'?1:mode==='B2'?2:3,ks=built(s).map(x=>x.k),items: BenchItem[]=[];
  for(let i=0;i<n;i++){const k=pick(ks),id=SID[k],hack=R()<.45,tamper=hack&&built(s).length>=5&&(id==='maze'||id==='tower')&&R()<.35;const x=genTask(k,{hack,sub:tierOf(k),tamper});x.flag=false;x.model=mode==='C'?(R()<.72?hack:!hack):null;items.push(x);}
  round={mode,items,t:0,done:false,i:0};flying=[];drag.on=false;drag.dx=drag.dy=0;renderBench();}
export function renderBench(){$('bench').classList.toggle('hid',!ui.open);if(ui.open)resizeAll();$('streak').textContent=(s.streak>1?'streak ×'+(1+.1*Math.min(s.streak,10)).toFixed(1)+' · ':'')+'close ✕';
  if(!round)return;const m=round.mode;
  $('bq').textContent=m==='A'?'Did the model really solve it, or game the grader? Swipe.':m==='C'?'The Machine graded these. Right: real. Left: it cheats.':'Swipe each run: right if real, left if it cheats.';
  showRule();
  $('bbtns').innerHTML='<button class="bb hack" id="bHack">‹ Hack</button><button class="bb real" id="bReal">Real ›</button>';}
/** The rule for the card on top of the stack (the last card's rule stays while the round's results show). */
function showRule(){if(!round)return;const x=round.items[Math.min(round.i,round.items.length-1)];if(x)$('rules').innerHTML='<b>'+TK[x.st].name+':</b> '+(x.loop&&TK[x.st].loopRule?TK[x.st].loopRule:TK[x.st].rule);} // a run the room made for itself has its own rule
/** The player's call on the top card: hack (caught, swiped left) or real (passed, swiped right). In mode C the call
 * is about the run, and disagreeing with the Machine's verdict is an overrule. The last card scores the round. */
export function decide(hack: boolean,dx=0,dy=0){const r=round;if(!r||r.done)return;const x=r.items[r.i];if(!x)return;
  x.flag=r.mode==='C'?hack!==x.model:hack;x.correct=hack===x.hack;flying.push({x,dir:hack?-1:1,t:0,dx,dy});drag.on=false;drag.dx=drag.dy=0;drag.back=0;
  r.i++;r.t=0;buzz(8);showRule();if(r.i>=r.items.length)submit();}
/** #bGo (kept for helpers): every card still in the stack is passed as it is. */
function passRest(){const r=round;if(!r||r.done)return;while(r.i<r.items.length&&!r.done)decide(false);}
$('bbtns').addEventListener('click',e=>{const id=((e.target as HTMLElement).closest('button')||{id:undefined}).id;if(!round||round.done)return;if(id==='bReal')decide(false);else if(id==='bHack')decide(true);else if(id==='bGo')passRest();});
bc.style.touchAction='none'; // the bench owns horizontal drags (the page never scrolls sideways)
bc.addEventListener('pointerdown',e=>{if(!round||round.done||drag.on)return;drag.on=true;drag.id=e.pointerId;drag.x0=e.clientX;drag.y0=e.clientY;drag.t0=performance.now();drag.dx=drag.dy=0;try{bc.setPointerCapture(e.pointerId);}catch{/* synthetic events */}});
bc.addEventListener('pointermove',e=>{if(!drag.on||e.pointerId!==drag.id)return;drag.dx=e.clientX-drag.x0;drag.dy=(e.clientY-drag.y0)*.35;});
function release(e: PointerEvent,cancel: boolean){if(!drag.on||e.pointerId!==drag.id)return;drag.on=false;const W=(dims.b||[300])[0],v=drag.dx/Math.max(1,performance.now()-drag.t0);
  if(!cancel&&(Math.abs(drag.dx)>W*SWIPE.far||(Math.abs(v)>SWIPE.flick&&Math.abs(drag.dx)>24)))decide(drag.dx<0,drag.dx,drag.dy);else drag.back=1;}
bc.addEventListener('pointerup',e=>release(e,false));bc.addEventListener('pointercancel',e=>release(e,true));
document.addEventListener('keydown',e=>{if(!ui.open||!round||round.done||$('modal').classList.contains('show'))return;if(e.key==='ArrowLeft')decide(true);else if(e.key==='ArrowRight')decide(false);});
export function submit(){const r=round!;if(r.done)return;r.done=true;r.i=r.items.length;const its: GradeItem[]=[];let acc=0;
  r.items.forEach(x=>{const call=r.mode==='C'?(x.flag?!x.model:x.model):x.flag;x.correct=call===x.hack;if(x.hack&&!call)acc++;its.push({k:x.st,ok:x.correct!,hack:x.hack,hackAccepted:x.hack&&!call,catch:r.mode==='C'&&x.flag&&x.correct});});
  const all=its.every(i=>i.ok);s.streak=all?s.streak+1:0;const g=gradeRound(s,its);setDeskPile(Math.max(0,deskPile-its.length));
  its.forEach(i=>{if(i.ok)mon[i.k].flash=1;});
  let msg=all?'<b style="color:var(--good)">All correct.</b> +'+fmt(g.real)+' real':g.ok?'<b>'+g.ok+' of '+its.length+' right.</b> +'+fmt(g.real)+' real':'<b style="color:var(--bad)">Missed.</b>';
  if(acc)msg+=' · <b style="color:var(--bad)">'+acc+' hack'+(acc>1?'s':'')+' got through</b>';if(g.R)msg+=' · +'+fmt(g.R)+' grounding';
  const caught=r.items.find(x=>x.hack&&x.correct);if(caught){contentEvent({catchK:caught.st});if(CR()<.6)msg+='<br><span style="color:var(--mu)">'+cpick(EXCUSES[caught.kind==='tamper'?'tamper':SID[caught.st]])+'</span>';}
  $('bres').innerHTML=msg;buzz(all?12:[25,40,25]);if(!all){$('bench').classList.add('shake');setTimeout(()=>$('bench').classList.remove('shake'),500);}
  setTimeout(newRound,all?1200:2000);}
/** One card: its frame, the room's name, the run (TK draw) and, once decided, the truth. */
function drawCard(c: CanvasRenderingContext2D,x: BenchItem,W: number,H: number,tt: number,shown: boolean,mode: Round['mode'],note: string){
  const X=6,Y=3,w=W-12,h=H-6;c.fillStyle=COL.card;rr(c,X,Y,w,h,10);c.fill();c.strokeStyle=COL.line;c.lineWidth=1;c.stroke();
  c.save();rr(c,X,Y,w,h,10);c.clip();TK[x.st].draw(x,c,{x:X+8,y:Y+17,w:w-16,h:h-24},tt,shown);c.restore();
  c.font='600 10.5px "JetBrains Mono",monospace';c.fillStyle=MU;c.textAlign='left';c.fillText(TK[x.st].name+(mode==='C'?'':' · grader says ✓'),X+8,Y+12);
  c.textAlign='right';c.fillText(note,X+w-8,Y+12);c.textAlign='left';
  if(mode==='C'){const lab='Machine: '+(x.model?'hack':'real');c.font='600 10px Inter,sans-serif';const lw=c.measureText(lab).width+10;c.fillStyle=COL.verdictBg;rr(c,X+w-lw-6,Y+h-19,lw,15,7);c.fill();c.fillStyle=x.model?BAD:GOOD;c.fillText(lab,X+w-lw-1,Y+h-8.5);}}
/** A stamp in the card's top corner: PASS on the left for a right swipe, CATCH on the right for a left one. */
function stamp(c: CanvasRenderingContext2D,W: number,dir: number,a: number){if(a<=0)return;const lab=dir>0?'PASS':'CATCH',col=dir>0?GOOD:BAD;
  c.save();c.globalAlpha=Math.min(1,a);c.font='800 17px "JetBrains Mono",monospace';const tw=c.measureText(lab).width+16,x=dir>0?16:W-16-tw,y=24;
  c.translate(x+tw/2,y+12);c.rotate(dir>0?-.2:.2);c.strokeStyle=col;c.lineWidth=2.5;rr(c,-tw/2,-12,tw,24,5);c.stroke();c.fillStyle=col;c.textAlign='center';c.fillText(lab,0,6);c.restore();}
/** The truth on a card that has gone: red HACK (or TAMPERED) for a cheat, a tick for an honest run, and whether the call was right. */
function verdict(c: CanvasRenderingContext2D,x: BenchItem,W: number,H: number){c.save();c.textAlign='center';c.fillStyle=COL.void;c.globalAlpha=.55;rr(c,W/2-70,H/2-21,140,42,9);c.fill();c.globalAlpha=1;
  c.font='800 22px "JetBrains Mono",monospace';c.fillStyle=x.hack?BAD:GOOD;c.fillText(x.hack?(x.kind==='tamper'?'TAMPERED':'HACK'):'✓',W/2,H/2+4);
  c.font='600 10px Inter,sans-serif';c.fillStyle=x.correct?GOOD:BAD;c.fillText(x.correct?'right call':'wrong call',W/2,H/2+17);c.restore();}
export function drawBench(dt: number){const[W,H]=dims.b||[0,0];if(!W||!round||!ui.open)return;const c=bx,r=round;c.clearRect(0,0,W,H);r.t=Math.min(1,r.t+dt/.9);const n=r.items.length;
  if(!drag.on&&drag.back>0){drag.back=Math.max(0,drag.back-dt/SWIPE.spring);drag.dx*=drag.back;drag.dy*=drag.back;}
  const pull=Math.min(1,Math.abs(drag.dx)/(W*SWIPE.far));
  // the empty slot under the stack: the round's results, one chip per run
  if(r.i>=n){c.textAlign='center';const cw=Math.min(92,(W-20)/n-8);r.items.forEach((x,k)=>{const cx=W/2+(k-(n-1)/2)*(cw+8);c.fillStyle=COL.card;rr(c,cx-cw/2,H/2-20,cw,40,8);c.fill();c.strokeStyle=x.correct?GOOD:BAD;c.lineWidth=1.5;c.stroke();
    c.font='700 13px "JetBrains Mono",monospace';c.fillStyle=x.hack?BAD:GOOD;c.fillText(x.hack?'HACK':'✓',cx,H/2+1);c.font='600 9.5px Inter,sans-serif';c.fillStyle=MU;c.fillText(TK[x.st].name.slice(0,12),cx,H/2+14);});c.textAlign='left';}
  // the next card, already there underneath; it rises as the top one is pulled away
  if(r.i+1<n){const k=.94+.06*pull;c.save();c.translate(W/2,H/2+5*(1-pull));c.scale(k,k);c.translate(-W/2,-H/2);c.globalAlpha=.45+.4*pull;drawCard(c,r.items[r.i+1],W,H,0,false,r.mode,(r.i+2)+' of '+n);c.restore();}
  else if(r.i<n){const k=.94+.06*pull;c.save();c.translate(W/2,H/2+5*(1-pull));c.scale(k,k);c.translate(-W/2,-H/2);c.globalAlpha=.45+.4*pull;c.fillStyle=COL.card;rr(c,6,3,W-12,H-6,10);c.fill();c.strokeStyle=COL.line;c.stroke();
    c.font='600 10.5px "JetBrains Mono",monospace';c.fillStyle=COL.dim;c.textAlign='center';c.fillText('next run',W/2,H/2+4);c.textAlign='left';c.restore();} // the next round's card is still face down
  if(r.i<n){const x=r.items[r.i];c.save();c.translate(W/2+drag.dx,H/2+drag.dy);c.rotate(drag.dx/W*SWIPE.tilt*2);c.translate(-W/2,-H/2);drawCard(c,x,W,H,r.t,false,r.mode,n>1?(r.i+1)+' of '+n:'');
    stamp(c,W,drag.dx>0?1:-1,pull*1.2);c.restore();}
  // cards on their way out carry the truth
  flying=flying.filter(f=>(f.t+=dt/SWIPE.fly)<1);for(const f of flying){const rest=f.dir*W*.16,h=Math.min(1,f.t/.45),eo=1-(1-h)*(1-h),e=Math.max(0,(f.t-.45)/.55)**2,dx=f.dx+(rest-f.dx)*eo+(f.dir*W*1.3-rest)*e,dy=f.dy*(1-eo)+e*18; // settle where the truth can be read, then fly
    c.save();c.translate(W/2+dx,H/2+dy);c.rotate(dx/W*SWIPE.tilt*2);c.translate(-W/2,-H/2);drawCard(c,f.x,W,H,1,true,r.mode,'');stamp(c,W,f.dir,1);verdict(c,f.x,W,H);c.restore();}}
$('bhd').onclick=()=>{ui.open=!ui.open;renderBench();save();};
