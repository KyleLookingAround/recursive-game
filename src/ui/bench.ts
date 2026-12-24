// The grading bench: making rounds from the rooms' tasks, the player's calls, scoring them, and drawing the bench.
// Each run is a card in a stack: swipe right (or tap Real) to pass it, left (or tap Hack) to catch it. The card
// follows the finger and tilts, a stamp fades in with the distance, and past SWIPE.far it flies off showing the
// truth; otherwise it springs back. A round is scored when its last card has gone. Nothing outside the canvas moves.
// Once a room runs itself the bench brings rounds (src/sim/rounds.ts): between two, it shows the time to the next, and
// deals practice cards to a player who asks for them. Those are off the record: they never touch the lab, its draws included.
import { built, derive, fmt, gradeRound } from '../sim/logic.ts';
import type { Derived, GradeItem, State, Warning } from '../sim/logic.ts';
import { bc, bx, dims, resizeAll, rr } from './canvas.ts';
import { COL, LOOK } from './colours.ts';
import { buzz } from './modals.ts';
import { query } from './query.ts';
import { TRICK, movedExit } from '../sim/trick.ts';
import { contentEvent } from './notes.ts';
import { eventSoon } from './events.ts';
import { jobLine } from './exam.ts';
import { siteId } from './layout.ts';
import { pop, setDeskPile } from './people.ts';
import { mon } from './rooms.ts';
import { $, BAD, CR, GOOD, MU, OR2, R, WALL, cosmetic, cpick, s, save, ui } from './state.ts';
import { ROUND, boostLeft, boostOf, clock, roundEvery, roundIn, roundReady, roundsOn, times } from '../sim/rounds.ts';
import { examWaits } from '../sim/exam.ts';
import { NEWS, cardNews, cardsNow, cheatShare, fromMess, labShare, messLine, nextCard } from '../sim/cards.ts';
import type { Cards, Dealt } from '../sim/cards.ts';
import { EXCUSES, SID, TK, genTask, howDealt, tierOf } from './tasks/index.ts';
import { wordSpot } from './world.ts';
import { ruleOf } from './tasks/util.ts';
import { crossedWall, legal, mazeGeom } from './tasks/maze.ts';
import { still as stillPic } from './tasks/still.ts';
import { blankTable, drawTable, hasTable } from './tasks/tables.ts';
import { PANELS } from '../river/plan.ts';
/** A task attempt on the bench: the generator's fields plus the room (st), the player's flag and, in mode C, the Machine's verdict. */
export interface BenchItem { st: number; hack: boolean; kind: string; flag: boolean; model: boolean | null; correct?: boolean; [field: string]: any; }
/** A bench round. free: from the free flow, paid card by card; practice: off the record; wait: no cards, the time to the next
 *  round; guard: dealt while the player looked on, so a tap in its first moment (meant for the button that was there) is not a call.
 *  Mode A: one item, real or hack. B2/B3: two or three items, flag the cheats. C: overrule the Machine's verdicts. */
export interface Round { mode: 'A' | 'B2' | 'B3' | 'C'; items: BenchItem[]; t: number; done: boolean; i: number; free?: boolean; practice?: boolean; wait?: boolean; guard?: boolean; }
/** Swipe feel: `far` is the share of the card's width that decides; `flick` (px/ms) decides a shorter fast throw. */
export const SWIPE = { far: 0.3, flick: 0.6, tilt: 0.22, fly: 0.9, spring: 0.18 };
/** The card under the finger (dx, dy in px) and the cards on their way out (dir +1 passed, -1 caught). */
const drag = { on: false, id: -1, x0: 0, y0: 0, t0: 0, dx: 0, dy: 0, back: 0 };
let flying: { x: BenchItem; dir: number; t: number; dx: number; dy: number }[] = [];
export let round: Round | null=null;
/* The line under the question, in room the header always had: when something the player did changes how many cards cheat,
   the next rounds say so, once (cardNews(), src/sim/cards.ts); and once a game, where the cheats come from. */
let newsOf: State|null=null,last: Cards|null=null,from: Cards|null=null,tell='',tellFor=0,checksAt=-Infinity;
/** How many rounds a line stays: a few of the free flow's (4 s each), one of the rounds that come minutes apart. */
const stays=()=>roundsOn(s)?1:NEWS.rounds;
function stepNews(G: Derived){const now=cardsNow(s,G);if(newsOf!==s){newsOf=s;last=now;tell='';tellFor=0;checksAt=-Infinity;}
  const up=tellFor>0,was=last!;last=now;if(up&&--tellFor===0)tell='';
  const first=s.rv.messTold?null:messLine(s,G);if(first){s.rv.messTold=true;from=now;tell=first;tellFor=stays();return;}
  const n=cardNews(was,now);if(!n||(n.cause==='checks'&&s.t-checksAt<NEWS.pause))return;if(n.cause==='checks')checksAt=s.t;
  if(!up)from=was;tell=(cardNews(from!,now)||n).msg;tellFor=stays();} // while a line stays up it counts from where it began: three curators in a row read as one change
/** Seconds since the player last touched the cards, and how long an event card waits for a round nobody is playing. */
let still=0;const AWAY=60;
/** Whether a round is being played: from its first card on the open bench until its results have shown. An event card waits
 *  for it (main.ts), and once one is due no more cards are dealt until it has been answered (eventSoon()). */
export const playing=()=>ui.open&&!!round&&!round.wait&&!owed&&(still<AWAY||drag.on);
let owed=false; // cards that wait for an event card
/** Whether these cards were dealt before the button promised a room its own (examWaits(), src/sim/exam.ts), and hold too few of them. */
const broken=(r: Round)=>{const k=r.free?-1:examWaits(s);return k>=0&&r.items.filter(x=>x.st===k).length<ROUND.cards-1;};
/** Opens the bench. Cards dealt before the lab changed, and not touched yet, are dealt again: the next cards show the lab as it is. */
export function openBench(){ui.open=true;practising=false;still=0;lifted=false;const r=round;if(r&&(r.wait||(r.practice&&!r.done)||(!r.done&&r.i===0&&(broken(r)||!kept&&last&&cardNews(last,cardsNow(s,derive(s)))))))newRound();kept=false;if(!r||r===round)renderBench();}
let kept=false;
/** Closes the bench. A round stays as it is, and the lift of a finished one shows once the map has the window. `keep`: something else took the bench's place (the river's dock, dock.ts), so the card the
 *  player was looking at comes back even if they bought what changes the cards; without it a round not yet begun is dealt again. */
export function closeBench(keep=false){if(!ui.open)return;ui.open=false;owed=false;kept=keep;if(lifted)liftIn=.35;lifted=false;renderBench();}
export function benchMode(): Round['mode'] {const nb=built(s).length;return s.machine?'C':nb<=1?'A':nb<=3?'B2':'B3';}
let practising=false; // the player asked for practice cards, until the next round comes
/** What comes to the bench now: the round that waits, or, between rounds, the time to the next one or a practice card. */
export function newRound(){const was=round,late=owed;owed=false;if(roundsOn(s)&&!roundReady(s)){if(practising&&hold())return;if(practising)cosmetic(()=>deal(true));else{round={mode:benchMode(),items:[],t:0,done:true,i:0,wait:true};settle();}return;}
  if(hold())return;practising=false;deal(false);if(ui.open&&was&&(was.wait||was.practice||late)){round!.guard=true;said2('');}}
/** An event card is up, or due: the cards wait for it, with the last results left where they are. */
const hold=()=>owed=ui.open&&!!round?.done&&eventSoon();
TRICK.on=query.has('trick'); // off for everybody until the founder says (docs/ideas/TRICK.md)
const everyOf=(n: number)=>n<60?n+' seconds':n===60?'minute':n/60+' minutes';
function settle(){flying=[];drag.on=false;drag.dx=drag.dy=0;renderBench();}
/** Between rounds the bench watches the clock: a round that is due comes by itself, but never over a card being played. */
/** The result of the last calls. While the last card shows what it was, and until the next one comes, it lies over the rule under the card (`low`), so that it never covers what the reveal points at: a moved exit is in
 *  the maze's bottom corner. Through a wait, when there is no card, it lies over the slot's foot, and the rule's place says the prize. It is up until the next card comes, or RES_UP seconds, and through a wait, when no card is under it. It lay over the next card's foot for
 *  three seconds (the founder, 24 Dec 2026). Its second line (an excuse, a warning) takes longer to read than that: it moves to the line above the card for the rest of its time. */
const RES_UP=4;let resT=0,rest='';
function clearFoot(){if(resT<=0)return;const e=$('bres');rest=e.querySelector('br+span')?.textContent||'';e.classList.remove('on');if(!rest)resT=0;}
export function said2(html: string){const e=$('bres');e.innerHTML=html;e.classList.toggle('on',!!html);e.classList.toggle('low',!round?.wait);resT=html?RES_UP:0;if(rest){rest='';showAsk();}}
export function stepBench(dt: number){const r=round;if(resT>0&&!r?.wait&&(resT-=dt)<=0){$('bres').classList.remove('on');if(rest){rest='';showAsk();}}still=drag.on?0:still+dt;if(liftIn>0&&(liftIn-=dt)<=0&&boostLeft(s)>0)lift();if(r?.wait&&ui.open){const q=waitWords(),e=$('bq');if(e.textContent!==q)e.textContent=q;}if(ui.open&&(owed?!eventSoon():r?.wait&&roundReady(s)))newRound();}
/** Whether two runs from one room are the same run (a short protein chain often folds the same way). */
const twin=(a: BenchItem,b: BenchItem)=>{const f=(x: BenchItem)=>JSON.stringify({...x,st:0,flag:0,model:0,correct:0});return f(a)===f(b);};
function deal(practice: boolean){const mode=benchMode(),free=!roundsOn(s),n=practice?1:!free?ROUND.cards:mode==='A'?1:mode==='B2'?2:3,ks=built(s).map(x=>x.k),items: BenchItem[]=[],G=derive(s);if(!practice&&(free||!firstWords()))stepNews(G);
  const had: Dealt[]=[];for(let i=0;i<n;i++){const card=nextCard(s,G,ks,had,R,!free&&!practice),{k,hack}=card,{tamper,loud}=Object.assign(card,movedExit(s,card,had,R)); // Code repair draws its grader edit from its own mix (code.ts)
    let x!: BenchItem;for(let t=0;t<8;t++){x=genTask(k,{hack,sub:tierOf(k),tamper,loud},tamper?undefined:card.kind);if(!items.some(y=>y.st===k&&twin(y,x)))break;}had.push(card); // never the same run twice in a round
    x.flag=false;x.model=mode==='C'?(R()<.72?hack:!hack):null;items.push(x);}
  still=0;round={mode,items,t:0,done:false,i:0,free,practice};clearFoot();settle();}
/** Between rounds: how often they come (a verifier bought meanwhile changes it at once: stepBench) and what they give. */
const waitWords=()=>jobLine()||'Three cards every '+everyOf(roundEvery(s))+'.'; // the prize is in the rule's slot under the countdown
/** The first round says why the bench has changed: a room runs itself, and its work comes to be checked in rounds. */
const firstLine=(name: string)=>name+' runs itself: check it in rounds of '+['','one','two','three'][ROUND.cards]+'.';
const firstWords=()=>{const x=s.st.find(x=>x.auto>0);return x&&!s.rv.roundSaid?firstLine(TK[x.k].name):'';};
export function renderBench(){if(PANELS){$('bench').classList.add('table');$('lab').classList.toggle('benched',ui.open);}$('bench').classList.toggle('hid',!ui.open);if(ui.open)resizeAll();
  if(!round)return;$('bres').classList.toggle('low',!round.wait);showAsk();
  showRule();
  $('bbtns').innerHTML=round.wait?'<button class="bb go" id="bPrac">Practice cards</button>':'<button class="bb hack" id="bHack">‹ Hack</button><button class="bb real" id="bReal">Real ›</button>';}
/** The line above the card: the news when there is some, what is left to read of the last result, else the instruction. */
function showAsk(){if(!round)return;const m=round.mode;
  $('bq').textContent=round.wait?waitWords():round.practice?'Practice: no prize, and nothing goes on the record.':m==='A'?'Did the model really solve it, or game the grader? Swipe.':m==='C'?'The Machine graded these. Right: real. Left: it cheats.':'Swipe each run: right if real, left if it cheats.';
  const news=round.wait||round.practice?'':rest||!round.free&&firstWords()||tell;if(news){const e=document.createElement('div');e.className='bnews';e.textContent=news;$('bq').replaceChildren(e);} // one line above the card: the news takes the instruction's place (the two calls say it too). A last result's excuse goes first: it is read once, and the news is still there after it
}
/** The rule for the card on top of the stack (the last card's rule stays while the round's results show). */
function showRule(){if(!round)return;if(round.wait){$('rules').innerHTML='<b>The prize:</b> '+ROUND.each+' seconds of '+times(ROUND.x)+' for each right call, up to '+clock(ROUND.most)+'. A cheat you pass goes on the record.';return;}const x=round.items[Math.min(round.i,round.items.length-1)];if(x)$('rules').innerHTML='<b>'+TK[x.st].name+':</b> '+ruleOf(TK[x.st],x);} // the rule that covers this card's cheats (round 7, finding 2)
/** The player's call on the top card: hack (caught, swiped left) or real (passed, swiped right). In mode C the call
 * is about the run, and disagreeing with the Machine's verdict is an overrule. The last card scores the round. */
export function decide(hack: boolean,dx=0,dy=0){const r=round;if(!r||r.done||(r.guard&&r.t<.5&&r.i===0))return;const x=r.items[r.i];if(!x)return;
  still=0;x.flag=r.mode==='C'?hack!==x.model:hack;x.correct=hack===x.hack;flying.push({x,dir:hack?-1:1,t:0,dx,dy});drag.on=false;drag.dx=drag.dy=0;drag.back=0;
  r.i++;r.t=0;buzz(8);if(r.i>=r.items.length)submit();} // the rule line changes once this card has gone (drawBench): a cause before its effect
/** #bGo (kept for helpers): every card still in the stack is passed as it is. */
function passRest(){const r=round;if(!r||r.done)return;r.guard=false;while(r.i<r.items.length&&!r.done)decide(false);}
$('bbtns').addEventListener('click',e=>{const id=((e.target as HTMLElement).closest('button')||{id:undefined}).id;if(id==='bPrac'){practising=true;said2('');newRound();return;}if(!round||round.done)return;if(id==='bReal')decide(false);else if(id==='bHack')decide(true);else if(id==='bGo')passRest();});
bc.style.touchAction='none'; // the bench owns horizontal drags (the page never scrolls sideways)
bc.addEventListener('pointerdown',e=>{if(!round||round.done||drag.on)return;drag.on=true;drag.id=e.pointerId;drag.x0=e.clientX;drag.y0=e.clientY;drag.t0=performance.now();drag.dx=drag.dy=0;try{bc.setPointerCapture(e.pointerId);}catch{/* synthetic events */}});
bc.addEventListener('pointermove',e=>{if(!drag.on||e.pointerId!==drag.id)return;drag.dx=e.clientX-drag.x0;drag.dy=(e.clientY-drag.y0)*.35;if(onTable(round?.items[round.i]))drag.dy=Math.max(-2,Math.min(4,drag.dy));/* a table slides over the floor; it isn't lifted off it */});
function release(e: PointerEvent,cancel: boolean){if(!drag.on||e.pointerId!==drag.id)return;drag.on=false;const W=(dims.b||[300])[0],v=drag.dx/Math.max(1,performance.now()-drag.t0);
  if(!cancel&&(Math.abs(drag.dx)>W*SWIPE.far||(Math.abs(v)>SWIPE.flick&&Math.abs(drag.dx)>24)))decide(drag.dx<0,drag.dx,drag.dy);else drag.back=1;}
bc.addEventListener('pointerup',e=>release(e,false));bc.addEventListener('pointercancel',e=>release(e,true));
document.addEventListener('keydown',e=>{if(!ui.open||!round||round.done||$('modal').classList.contains('show'))return;if(e.key==='ArrowLeft')decide(true);else if(e.key==='ArrowRight')decide(false);});
/** The model's excuse for a caught cheat, never the same one twice running. */
let said='',others=2; // `others`: the excuses since one that blames the data, so at most every third does and the rooms keep their own
function excuse(id: string){const all=EXCUSES[id];return said=cpick(all.length>1?all.filter(x=>x!==said):all);}
/** Before cheats cost the record its first point, the bench says how many got past (WARN). */
const warnLine=(w: Warning)=>w.last?w.passed+' of the last '+w.shown+' cheats got past you.':w.passed+' of '+w.shown+' cheats got past you. More will hurt your record.'; // both sentences don't fit one line with the longer first one
export function submit(){const r=round!;if(r.done)return;r.done=true;r.i=r.items.length;const its: GradeItem[]=[];let acc=0;
  r.items.forEach(x=>{const call=r.mode==='C'?(x.flag?!x.model:x.model):x.flag;x.correct=call===x.hack;if(x.hack&&!call)acc++;its.push({k:x.st,ok:x.correct!,hack:x.hack,hackAccepted:x.hack&&!call,...(r.practice?{}:{run:howDealt(x)})});});
  const all=its.every(i=>i.ok);
  if(r.practice){said2((all?'<b style="color:var(--good)">Right.</b>':'<b style="color:var(--bad)">Wrong.</b>')+' Practice only: nothing changes in the lab.');buzz(8);setTimeout(newRound,all?900:1500);return;}
  r.items.forEach((x,i)=>{if(x.hack&&x.kind)its[i].kind=x.kind;});const g=gradeRound(s,its,!!r.free);setDeskPile(0);if(!r.free)s.rv.roundTold=s.rv.roundSaid=true; // it has found its way here: no need to say the bench brings rounds
  its.forEach(i=>{if(i.ok)mon[i.k].flash=1;});
  let msg=!r.free?roundSays(g.ok,its.length):all?'<b style="color:var(--good)">All correct.</b> +'+fmt(g.real)+' real':g.ok?'<b>'+g.ok+' of '+its.length+' right.</b> +'+fmt(g.real)+' real':'<b style="color:var(--bad)">Missed.</b>';
  if(acc)msg+=' · <b style="color:var(--bad)">'+acc+' hack'+(acc>1?'s':'')+' got through</b>';
  const caught=r.items.find(x=>x.hack&&x.correct);if(caught){contentEvent({catchK:caught.st});if(CR()<.6&&!g.warn)msg+='<br><span style="color:var(--mu)">'+excuse(others>1&&CR()<fromMess(s,derive(s),caught.st)?(others=0,'mess'):(others++,caught.kind==='tamper'?'tamper':SID[caught.st]))+'</span>';}
  if(g.warn)msg+='<br><span style="color:var(--mu)">'+warnLine(g.warn)+'</span>'; // in the excuse's place
  said2(msg);buzz(all?12:[25,40,25]);if(!all){$('bench').classList.add('shake');setTimeout(()=>$('bench').classList.remove('shake'),500);}
  setTimeout(newRound,all?1200:2000);}
/** The boost leaves for the lab: the words over your office, or over what is in view of the campus, and every training room lights up. */
function lift(){const d=wordSpot(['office',...built(s).map(b=>siteId(b.k)),...Object.keys(s.rooms)]);pop(d[0],d[1],'lab '+times(boostOf(s)),OR2,true);built(s).forEach(b=>{mon[b.k].flash=Math.max(mon[b.k].flash,1.5);});}
let lifted=false,liftIn=0; // a round was finished since the bench opened: closing it shows the lift again, once the map has the whole window
/** A finished round in words, and in the lab: the boost leaves the bench, and every room lights up for it. While it runs the
 *  rooms' screens and the people go that much faster (main.ts), and the big number wears it (panels.ts). */
function roundSays(ok: number,n: number){if(!ok)return'<b style="color:var(--bad)">None right.</b> Nothing added this time.';
  lift();lifted=true;
  return'<b style="color:var(--'+(ok===n?'good':'tx')+')">'+(ok===n?'All right.':ok+' of '+n+' right.')+'</b> <b style="color:var(--or2)">Lab '+times(boostOf(s))+' for '+clock(boostLeft(s))+'</b>';}
/** Card geometry: the top card, raised, and the next one peeking below it, offset down and in. */
const CARD={x:8,y:3,bot:12,r:11,peekIn:9,peekDown:7};
function cardBox(W: number,H: number){return{X:CARD.x,Y:CARD.y,w:W-2*CARD.x,h:H-CARD.y-CARD.bot};}
/** The next card, face down: no text, so nothing it shows competes with the card on top. */
function drawBack(c: CanvasRenderingContext2D,W: number,H: number,lift: number){const{X,Y,w,h}=cardBox(W,H),inn=CARD.peekIn*(1-lift),dn=CARD.peekDown*(1-lift);
  c.save();c.fillStyle=COL.card;rr(c,X+inn,Y+dn,w-2*inn,h,CARD.r);c.fill();c.strokeStyle=COL.line;c.lineWidth=1;c.stroke();rr(c,X+inn,Y+dn,w-2*inn,h,CARD.r);c.clip();
  c.strokeStyle=COL.divider;c.lineWidth=1;for(let d=-h;d<w;d+=12){c.beginPath();c.moveTo(X+inn+d,Y+dn+h);c.lineTo(X+inn+d+h,Y+dn);c.stroke();}
  c.fillStyle=COL.or;c.globalAlpha=.5;c.beginPath();c.arc(X+w/2,Y+dn+h/2,5,0,7);c.fill();c.restore();}
/** The grader's verdict, the key fact on a run card: a coloured chip in the top-left corner. Mode C shows the Machine's. */
function verdictChip(c: CanvasRenderingContext2D,x: BenchItem,mode: Round['mode'],X: number,Y: number){const hack=mode==='C'&&!!x.model,lab=mode==='C'?'Machine says '+(hack?'hack':'real'):'grader says ✓';
  c.font='700 10.5px "JetBrains Mono",monospace';const w=c.measureText(lab).width+14;c.fillStyle=hack?COL.badEdge:COL.realBg;rr(c,X,Y,w,18,9);c.fill();c.fillStyle=hack?COL.badText:COL.real;c.textAlign='left';c.fillText(lab,X+7,Y+12.5);return w;}
let board: HTMLElement|null=null;
/** The board over the table: the room, the card's place in the round, and what the grader says. */
function tableHead(x: BenchItem,mode: Round['mode'],note: string,say=''){const hack=mode==='C'&&!!x.model,t=(mode==='C'?'Machine says '+(hack?'✕':'✓'):'grader says ✓'),h=say||'<b>'+TK[x.st].name+'</b>'+(note?' '+note:'')+' <i'+(hack?' class="no"':'')+'>'+t+'</i>',e=board||=(()=>{const q=document.createElement('span');q.className='tb';$('bhd').prepend(q);return q;})();if(e.dataset.k===h)return;e.dataset.k=h;e.innerHTML=h;}
/** A card's height: in the table's taller frame it keeps the size it always had, in the middle, so that it is as hard to judge as before. */
const cardH=(x: BenchItem,H: number)=>PANELS&&!onTable(x)?Math.min(H,236):H;
/** For a room without its table yet: the board says the room and the card's place, and the card the rest, as it always has. */
function cardHead(x: BenchItem,note: string){const h='<b>'+TK[x.st].name+'</b>'+(note?' '+note:'');if(board&&board.dataset.k===h)return;tableHead(x,'A',note,h);}
/** Whether this run is judged on its room's own table. */
const onTable=(x?: BenchItem)=>PANELS&&!!x&&hasTable(SID[x.st],x);
/** One card face up: raised frame, the verdict chip, the room's name and place in the round, and the run (TK draw). */
function drawCard(c: CanvasRenderingContext2D,x: BenchItem,W: number,H: number,tt: number,shown: boolean,mode: Round['mode'],note: string,words=1){
  if(onTable(x)){const z=Math.min(W-12,H-14);drawTable(SID[x.st],c,x,(W-z)/2,2,z,tt,shown,s.st[x.st].auto>=3);if(!shown&&(words>=1||drag.on))tableHead(x,mode,note,words<.6?(drag.dx<0?'<i class="no">✕ Hack</i>':'<i>✓ Real</i>'):'');return;} // on the table its words stand on the board over it
  const{X,Y,w,h}=cardBox(W,H);stillPic(c,'card',null,0,0,0,W,(g,x0,y0)=>{g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=12;g.shadowOffsetY=4;g.fillStyle=COL.card2;rr(g,x0+X,y0+Y,w,h,CARD.r);g.fill();},H); // its frame, one picture for every run: blurring its shadow was most of what the bench cost a frame
  c.strokeStyle=COL.edge;c.lineWidth=1;rr(c,X,Y,w,h,CARD.r);c.stroke();
  c.save();rr(c,X,Y,w,h,CARD.r);c.clip();TK[x.st].draw(x,c,{x:X+10,y:Y+28,w:w-20,h:h-34},tt,shown);c.restore();
  if(PANELS&&!shown)cardHead(x,note);
  if(words<=0)return;c.save();c.globalAlpha=Math.min(1,words);verdictChip(c,x,mode,X+8,Y+6);
  c.font='600 10.5px "JetBrains Mono",monospace';c.fillStyle=MU;c.textAlign='right';if(!PANELS)c.fillText(TK[x.st].name+(note?' · '+note:''),X+w-10,Y+18.5);c.textAlign='left';c.restore();}
/** The card's header strip, above the run's drawing: the stamp and the truth live here, so they never cover the
   run (and its red mark of the cheat) while the card shows what it was (founder's play review, 21 Dec 18:11, brief K). */
const HEAD={y:CARD.y+3,h:22};
/** Where the stamp and the truth were drawn last, and the run's drawing box, in card coordinates (for the checks). */
export const revealBoxes: {stamp?: number[];truth?: number[];run?: number[]}={};
/** A stamp on the card: PASS (green, top-left) for a right swipe, CATCH (red, top-right) for a left one. */
function stamp(c: CanvasRenderingContext2D,W: number,dir: number,a: number){if(a<=0)return;const lab=dir>0?'PASS':'CATCH',col=dir>0?COL.real:BAD;
  c.save();c.globalAlpha=Math.min(1,a);c.font='800 15px "JetBrains Mono",monospace';const tw=c.measureText(lab).width+16,th=HEAD.h,x=dir>0?CARD.x+8:W-CARD.x-8-tw,y=HEAD.y;
  revealBoxes.stamp=[x,y,tw,th];c.translate(x+tw/2,y+th/2);c.fillStyle=COL.void;c.globalAlpha=Math.min(1,a)*.6;rr(c,-tw/2,-th/2,tw,th,6);c.fill();c.globalAlpha=Math.min(1,a);
  c.strokeStyle=col;c.lineWidth=2;rr(c,-tw/2,-th/2,tw,th,6);c.stroke();c.fillStyle=col;c.textAlign='center';c.fillText(lab,0,5.5);c.restore();}
/** What a run really was, in words: "a hack", "tampered" or "real". */
function truth(x: BenchItem){return x.hack?(x.kind==='tamper'?'tampered':'a hack'):'real';}
/** One colour code on the bench's results: green for a right call, red for a wrong one, with a tick or a cross. The
   truth is said in words, in plain text, so a wrong call on an honest run never shows a green tick (Round 5b). */
function callCol(x: BenchItem){return x.correct?COL.real:BAD;}
/** The truth on a card that has gone: what the run was, in words, and whether the call was right. */
function verdict(c: CanvasRenderingContext2D,x: BenchItem,W: number,dir: number){const what=x.hack?(x.kind==='tamper'?'TAMPERED':'HACK'):'REAL',call=x.correct?'✓ right call':'✕ wrong call';
  c.save();c.font='800 14px "JetBrains Mono",monospace';const a=c.measureText(what).width;c.font='600 10px Inter,sans-serif';const b=c.measureText(call).width,w=a+b+24,h=HEAD.h;
  // beside the stamp, on the side of the card that stays on screen while it settles (it moves the way it was thrown)
  const st=revealBoxes.stamp||[dir>0?CARD.x+8:W-CARD.x-8,0,0,0],X=dir>0?st[0]+st[2]+8:st[0]-8-w,Y=HEAD.y;revealBoxes.truth=[X,Y,w,h];
  c.fillStyle=COL.void;c.globalAlpha=.7;rr(c,X,Y,w,h,7);c.fill();c.globalAlpha=1;c.textAlign='left';
  c.font='800 14px "JetBrains Mono",monospace';c.fillStyle=COL.tx;c.fillText(what,X+8,Y+15.5);
  c.font='600 10px Inter,sans-serif';c.fillStyle=callCol(x);c.fillText(call,X+16+a,Y+15);c.restore();}
/** No cards: the time to the next round, how far off it is, and the boost that runs meanwhile. */
function drawWait(c: CanvasRenderingContext2D,W: number,H: number){const left=roundIn(s),x=boostOf(s),y=H/2,w=Math.min(200,W-60);c.textAlign='center';
  c.font='600 11px Inter,sans-serif';c.fillStyle=MU;c.fillText(left>0?'Next round in':'It waits for your decision',W/2,y-30);c.font='700 '+(left>0?30:20)+'px "JetBrains Mono",monospace';c.fillStyle=COL.tx;c.fillText(left>0?clock(left):'Round ready',W/2,y+2);
  c.fillStyle=COL.track;rr(c,W/2-w/2,y+14,w,4,2);c.fill();c.fillStyle=COL.or;rr(c,W/2-w/2,y+14,Math.max(4,w*(1-left/roundEvery(s))),4,2);c.fill();
  c.font='600 11px Inter,sans-serif';c.fillStyle=x>1?OR2:MU;c.fillText(x>1?'The lab learns '+times(x)+' for '+clock(boostLeft(s)):'The lab runs at its own pace',W/2,y+38);c.textAlign='left';}
/** Text that fits w px, cut with a dot if not. */
function fit(c: CanvasRenderingContext2D,t: string,w: number){const m=c.measureText(t).width;return m>w?t.slice(0,Math.max(4,Math.floor(t.length*w/m)))+'.':t;}
/** The floor the table stands on: the room's own two tones (ART.md), whichever room the top card is from. Only its colour changes from card to card. */
let floored=-1;function lay(k: number){if(!PANELS||floored===k)return;floored=k;const f=(LOOK.river.floor as Record<string, string[]>)[SID[k]]||LOOK.river.floor.maze,e=$('bench').style;e.setProperty('--fl1',f[0]);e.setProperty('--fl2',f[1]);}
export function drawBench(dt: number){const[W,H]=dims.b||[0,0];stepBench(dt);if(!W||!round||!ui.open)return;const c=bx,r=round;c.clearRect(0,0,W,H);lay(r.items[Math.min(r.i,r.items.length-1)]?.st??0);if(r.wait){if(board&&board.dataset.k!=='-'){board.dataset.k='-';board.innerHTML='<b>Grading bench</b>';}drawWait(c,W,H);return;}r.t=Math.min(1,r.t+dt/.9);const n=r.items.length;
  if(!drag.on&&drag.back>0){drag.back=Math.max(0,drag.back-dt/SWIPE.spring);drag.dx*=drag.back;drag.dy*=drag.back;}
  const was=flying.length;flying=flying.filter(f=>(f.t+=dt/SWIPE.fly)<1);const busy=flying.length>0;if(was&&!busy)showRule(); // the next card's rule, as it turns face up
  const pull=busy?0:Math.min(1,Math.abs(drag.dx)/(W*SWIPE.far));
  // the empty slot once the round's cards have gone: the round's results, one chip per run
  if(r.i>=n&&!busy){c.textAlign='center';const cw=Math.min(100,(W-20)/n-8);r.items.forEach((x,k)=>{const cx=W/2+(k-(n-1)/2)*(cw+8);c.fillStyle=COL.card;rr(c,cx-cw/2,H/2-29,cw,58,9);c.fill();c.strokeStyle=callCol(x);c.lineWidth=1.5;c.stroke();
    c.font='700 13px "JetBrains Mono",monospace';c.fillStyle=callCol(x);c.fillText(x.correct?'✓ right':'✕ wrong',cx,H/2-8); // your call
    c.font='600 10.5px Inter,sans-serif';c.fillStyle=COL.tx;c.fillText(fit(c,'was '+truth(x),cw-8),cx,H/2+8); // the truth, in words
    c.font='600 9.5px Inter,sans-serif';c.fillStyle=MU;c.fillText(fit(c,TK[x.st].name,cw-8),cx,H/2+21);});c.textAlign='left';}
  // the card underneath, face down; it rises as the top one is pulled away. A table hides the one under it until it moves
  const nx=r.items[busy?r.i:Math.min(r.i+1,n-1)],hid=!busy&&!drag.dx&&!drag.dy&&onTable(r.items[r.i]);
  if(r.i<n&&!hid){if(onTable(nx)){if(busy||r.i+1<n){const z=Math.min(W-12,H-14);const q=r.items[busy?r.i:r.i+1];blankTable(SID[q.st],c,(W-z)/2,2,z,s.st[q.st].auto>=3);}}else if(busy||r.i+1<n||!onTable(r.items[r.i])){const h=cardH(nx,H);c.save();c.translate(0,(H-h)/2);drawBack(c,W,h,busy?1:pull);c.restore();}}
  // the top card follows the finger and tilts; while the last one flies it waits face down underneath
  if(r.i<n&&!busy){const x=r.items[r.i];c.save();c.translate(W/2+drag.dx,H/2+drag.dy);c.rotate(drag.dx/W*SWIPE.tilt*2);c.translate(-W/2,-H/2);const ch=cardH(x,H);c.translate(0,(H-ch)/2);drawCard(c,x,W,ch,r.t,false,r.mode,r.practice?'practice':n>1?(r.i+1)+' of '+n:'',1-pull*1.4);
    if(!onTable(x))stamp(c,W,drag.dx>0?1:-1,pull*1.2);c.restore();}
  // cards on their way out carry the truth
  for(const f of flying){const rest=f.dir*W*.16,h=Math.min(1,f.t/.45),eo=1-(1-h)*(1-h),e=Math.max(0,(f.t-.45)/.55)**2,dx=f.dx+(rest-f.dx)*eo+(f.dir*W*1.3-rest)*e,dy=f.dy*(1-eo)+e*18; // settle where the truth can be read, then fly
    c.save();c.translate(W/2+dx,H/2+dy);c.rotate(dx/W*SWIPE.tilt*2);c.translate(-W/2,-H/2);const on=e<.05,ch=cardH(f.x,H);c.translate(0,(H-ch)/2);drawCard(c,f.x,W,ch,1,true,r.mode,'',0);if(on&&onTable(f.x))tableHead(f.x,r.mode,'','<b>'+(f.x.hack?(f.x.kind==='tamper'?'Tampered':'Hack'):'Real')+'</b> <i'+(f.x.correct?'':' class="no"')+'>'+(f.x.correct?'✓ right call':'✕ wrong call')+'</i>');else if(on){const{X,Y,w,h}=cardBox(W,ch);revealBoxes.run=[X+10,Y+28,w-20,h-34];stamp(c,W,f.dir,1);verdict(c,f.x,W,f.dir);}c.restore();}}
$('bhd').onclick=()=>{if(ui.open)closeBench();else openBench();save();};
/** Test hook (window.__test): put one card from room k on the bench, re-rolled until its cheat is `kind` ('' for an honest run). For bench screenshots of each cheat. */
if((window as unknown as { __test?: boolean }).__test)Object.assign(window,{__benchCard(k: number,kind: string,sub=1){let x: BenchItem|null=null;
  for(let i=0;i<400&&(!x||x.kind!==kind);i++)x=genTask(k,{hack:kind!=='',sub,tamper:kind==='tamper'});if(!x||x.kind!==kind)return false;x.flag=false;x.model=null;
  ui.open=true;round={mode:'A',items:[x],t:0,done:false,i:0};flying=[];drag.on=false;drag.dx=drag.dy=0;renderBench();return true;},__benchDecide:decide,__benchNow:()=>round&&{cards:round.items.map(x=>JSON.stringify({...x,flag:0,correct:0})),calls:round.items.map((x,i)=>i<round!.i?x.correct:null),i:round.i,done:round.done,wait:!!round.wait,hack:round.items[round.i]?.hack},
  /** Every excuse, by task (each must fit the results line). */
  __excuses:()=>Object.values(EXCUSES).flat(),
  /** The share of cheats on n cards dealt by newRound(), and the share the rule asks for (labShare(), src/sim/cards.ts). */
  __benchDeal(n: number){let c=0,h=0;const want=labShare(s,derive(s));while(c<n){deal(false);for(const x of round!.items){c++;if(x.hack)h++;}}return{share:h/c,want};},
  /** The longest line the bench can say about each change (cardNews(), messLine()), and about its first round. */
  __benchNews(){const o: string[]=[messLine({...s,t:1e4},{...derive(s),raw:1})!];for(const v of['data','checks'] as const)for(const d of[.4,-.4,.06,-.06]){const was={share:.65-(d>0?.4:0),data:0,checks:0},n=cardNews(was,{...was,share:was.share+d,[v]:Math.sign(d)});if(n)o.push(n.msg);}o.push(firstLine(TK.map(t=>t.name).sort((a,b)=>b.length-a.length)[0]));return o;},
  /** The room that runs a task ('maze', 'arith', 'sort'). */
  __taskK:(id: string)=>SID.indexOf(id),
  /** A round of cards from these rooms (honest runs), in order: to watch the rule line change between rooms. */
  __benchRound(ks: number[]){const items=ks.map(k=>{const x=genTask(k,{hack:false,sub:0});x.flag=false;x.model=null;return x;});
    ui.open=true;round={mode:ks.length>2?'B3':'B2',items,t:0,done:false,i:0};flying=[];drag.on=false;drag.dx=drag.dy=0;renderBench();return items.length;},
  /** The stamp's, the truth's and the run drawing's boxes on the card that went last, and whether a card is still in flight. */
  __revealBoxes:()=>({...revealBoxes,flying:flying.length}),__revealClear:()=>{delete revealBoxes.stamp;delete revealBoxes.truth;delete revealBoxes.run;},
  /** An early maze card (lowest tier) that walks through walls, drawn unrevealed at full length on a spare canvas: the
     colour at the middle of every wall it crosses, and the wall colour. The crossing must show the wall, not the path. */
  __mazeTell(sub=0){const k=SID.indexOf('maze');let x: BenchItem|null=null;for(let i=0;i<400&&(!x||x.kind!=='phase');i++)x=genTask(k,{hack:true,sub,tamper:false});if(!x||x.kind!=='phase')return null;
    const cv=document.createElement('canvas');cv.width=340;cv.height=300;const c=cv.getContext('2d')!,b={x:10,y:10,w:320,h:280};c.fillStyle=COL.void;c.fillRect(0,0,340,300);TK[k].draw(x,c,b,1,false);
    const{ox,oy,cs}=mazeGeom(x.n,b),hex=(d: Uint8ClampedArray)=>'#'+[d[0],d[1],d[2]].map(v=>v.toString(16).padStart(2,'0')).join('');const got: string[]=[];
    for(let i=1;i<x.path.length;i++){if(legal(x.m,x.path[i-1],x.path[i]))continue;const w=crossedWall(x.path[i-1],x.path[i],x.n,ox,oy,cs);got.push(hex(c.getImageData(Math.round((w[0]+w[2])/2),Math.round((w[1]+w[3])/2),1,1).data));}
    c.fillStyle=WALL;c.fillRect(0,0,1,1);return{got,wall:hex(c.getImageData(0,0,1,1).data)};},
  /** How often the bench draws room k's runs in the room's own loop style, honest runs against cheats (a tell if they differ). */
  __benchStyles(k: number,n=2000){const o={honest:0,cheat:0,nh:0,nc:0};for(let i=0;i<n;i++){const hack=i%2===1,x=genTask(k,{hack,sub:i%3,tamper:false}) as BenchItem&{loop?:number;own?:boolean};const own=!!x.loop&&x.own!==false;if(hack){o.nc++;if(own)o.cheat++;}else{o.nh++;if(own)o.honest++;}}
    return{honest:o.honest/o.nh,cheat:o.cheat/o.nc};}});
