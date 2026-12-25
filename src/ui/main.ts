// The frame loop (rules tick, events, people, drawing, HUD) and start-up. Imported last, through src/main.ts.
import { stepHabits } from './habits.ts';
import { stepNamed } from './named.ts';
import { stepWaking, wakeBusy } from './waking.ts';
import { SUF, advance, built, derive, ending, fmt, powerShort } from '../sim/logic.ts';
import type { Derived } from '../sim/logic.ts';
import { SHORTAGE_HOLD, SPEEDS, accrue, bankText, spend } from './bank.ts';
import { drawBench, newRound, openBench, playing, renderBench, round, said2 } from './bench.ts';
import { resizeAll } from './canvas.ts';
import { endEvent, evCur, maybeEvent, updEvent } from './events.ts';
import { gradBusy, gradWait } from './graduation.ts';
import { siteId, visibleRooms } from './layout.ts';
import { rackSt } from './racks.ts';
import { ERAINFO, buzz, endingUp, importSave, modal, showEnding, showIntro, toast } from './modals.ts';
import { drawLog, note } from './notes.ts';
import { closeSheet, hint, openRoom, openSite, sheet, updUI, gaugeRoom } from './panels.ts';
import { dispatch, spawnAuditors, stepPeople, syncPeople } from './people.ts';
import { outdoorRates, outdoorState, stepOutdoors } from './outdoors.ts';
import { ring, rising, stepWorkshop, updWorks, visiting } from './workshop.ts';
import { examBusy, stepExam } from './exam.ts';
import { NORTH, courier } from './examroom.ts';
import { RIVER, SWITCH, WORDS_AT } from '../river/plan.ts';
import { buildFx, mon, stepMon } from './rooms.ts';
import { reportErr } from './report.ts';
import { $, BEFORE, CR, fresh, moved, s, save, ui } from './state.ts';
import { TK } from './tasks/index.ts';
import { JOB_K } from '../sim/exam.ts';
import { boostOf } from '../sim/rounds.ts';
import { cam, drawLab, hwCheck, looking, roomAt, setBenchCover, stepVacuum, tapAt, toastLow, lookRoom } from './world.ts';
import { drawStudy, studying } from '../study/study.ts'; // last: the study must not change the order the game's own files start in
import '../river/boards.ts';
import '../river/inside.ts'; // buying from inside a room (?river&panels)
import { docked } from './dock.ts';
import '../river/ground.ts'; // after it: the river's ground (?river), painted with the look's own pictures
import '../river/boat.ts'; // the boat and its jetty
import '../river/moving.ts'; // the train
import '../river/gallery.ts'; // Drawing's finished pictures, by the second green
import '../river/dish.ts'; // the crawlers' dishes, by the archive
import '../river/pump.ts'; // the pump a heatwave brings
import '../river/green2stand.ts'; // what stands on the second green
export let last=performance.now(),uiA=1,saveA=0,syncA=0;
/* ============ banked time (decision 8): time away fills ui.bank; fast-forward spends it ============ */
/** The chosen speed (one of SPEEDS). It only applies while the bank lasts and nothing holds it at ×1. */
export let speed=1;export function setSpeed(v: number){speed=v;}let hold=0,wasShort=false,lastG: Derived | null=null;
/** What the lab is running at right now: ×1 during a hold (a shortage just started, an audit), while a story sheet, a lab event or the scene in Mazes is up, or with an empty bank. */
export function liveSpeed(){return bankLocked()||hold>0||examBusy()||evCur||(sheet===null&&$('modal').classList.contains('show'))||ui.bank.bank<.5?1:speed;}
/** Fast-forward unlocks at the first automation: before it, the lab only moves when the player does, so a fast hour buys almost nothing. */
function bankLocked(){return !s.st.some(x=>x.auto>0);}
/** Banked time worth a tap, in seconds. A glance away (another tab, the phone locked) banks the few seconds since the
   last save; that is kept, but not shown. */
const BANK_SHOW=60;
/** The chip shows once there is banked time worth a tap, and while it is being spent: never empty ("bank · empty" sat
   on the rooms, Round 5b) and never a leftover ("bank 0s · ×1" stayed all session after a glance away, Round 6). It
   sits in a reserved slot, so nothing moves. */
function bankShown(){return ui.bank.bank>=.5&&(ui.bank.bank>=BANK_SHOW||(speed>1&&!bankLocked()));}
/** What a bank is worth: "about 9m at ×20". */
function bankWorth(sec: number){const top=SPEEDS[SPEEDS.length-1];return 'about '+bankText(sec/(top-1))+' at ×'+top;}
let bankEl: HTMLButtonElement | null=null;
/** The bank in the HUD: its button lives in #bankSlot, at the end of the road's row (never on the lab's picture, brief J). */
function updBank(){
  if(!bankEl){bankEl=document.createElement('button');bankEl.id='bankBtn';bankEl.setAttribute('aria-label','Banked time: tap to change the fast-forward speed');
    $('bankSlot').appendChild(bankEl);
    bankEl.onclick=()=>{if(bankLocked()){toast('Banked time unlocks when a room runs itself: '+bankWorth(ui.bank.bank)+'.');return;}if(ui.bank.bank<.5){toast('The bank fills while the lab is closed.');return;}speed=SPEEDS[(SPEEDS.indexOf(speed as typeof SPEEDS[number])+1)%SPEEDS.length];updBank();};}
  const shown=bankShown();bankEl.style.visibility=shown?'visible':'hidden';if(!shown)return;
  if(ui.bank.bank<.5||bankLocked())speed=1;const live=liveSpeed();
  bankEl.textContent=bankLocked()?'bank '+bankText(ui.bank.bank):ui.bank.bank<.5?'bank empty':'×'+speed+(live!==speed?' (×1)':' · '+bankText(ui.bank.bank));bankEl.classList.toggle('lock',bankLocked());bankEl.style.color=live>1?'var(--or)':'var(--mu)';}
/** Bank the time since the game was last seen, and say so from the first return (before the first automation too, with what the bank will buy). */
function welcomeBack(){const add=accrue(ui.bank,Date.now());if(add>=60)toast('Welcome back. '+bankText(add)+' banked: '+(bankLocked()?bankWorth(ui.bank.bank)+' once a room runs itself.':'tap the bank to fast-forward.'),false,5000,true);return add;} // held: hints wait behind it
/** A computer that slept with the game on its screen says nothing of it: no page is hidden, and the first save after waking marked the whole night as seen (24 Dec 2026). So more than a minute between two frames is time away,
 *  and banked as if the page had been hidden. Nothing is banked twice: accrue() counts from the last moment seen. By the wall clock: the page's own may stand still in a sleep. */
const ASLEEP=60_000;let awake=Date.now();
function slept(){const now=Date.now(),gap=now-awake;awake=now;if(gap>ASLEEP&&welcomeBack()>=60)updBank();}
BEFORE.save=slept; // whatever saves first after a sleep (a tap, a page closed after hours in the background) banks it before it marks it as seen

/** The Machine's sheet and the eras', one after the other, and then the ending. Nobody is interrupted in a round (the founder, 24 Dec 2026): they wait while cards are being played, as an event card
 *  does (playing(): a round nobody has touched for a minute is not), and no more cards are dealt meanwhile (eventSoon()). Nor is a robot being woken interrupted (wakeBusy()). What waits is saved. */
let lit=-1; /* seconds until the river's Machine is alight and has its say, once it has begun; -1: it hasn't */
function showNext(dt: number){if(!ui.next?.length){lit=-1;return;}if(playing()||wakeBusy())return;const k=ui.next[0]!,over=$('modal').classList.contains('show');if(over&&sheet===null)return; // over a sheet of the player's own, as ever; after another of these
  if(k==='machine'&&RIVER){if(lit<0){closeSheet();lookRoom('hall',WORDS_AT+1);gradWait(WORDS_AT+1);lit=WORDS_AT;return;}if((lit-=dt)>0)return;lit=-1;} // on the river the view goes to it, as to a room just built, and it is seen to light first, with two seconds of nothing but the light. It leaves the queue only as its words open, so a page closed in those seconds lights it again and says them
  ui.next.shift();
  if(k==='machine'){modal('the machine','It does everything',['The training rooms are one mind now. It does every task, improves every room, and improves itself.','It also judges itself. What keeps it honest is whoever still checks: your graders, and you on the bench.'],'Continue');newRound();}
  else{const I=ERAINFO[+k.slice(3)];if(I)modal(I[0],I[1],[I[2]],'Continue');}}
/** One frame. dt is clamped to [0, 0.25] s: the first rAF timestamp can be earlier than `last` (set at module load), and a negative dt made the tower screen read bl[-1] (Round 5). */
export function frame(now: number){slept();const dt=Math.max(0,Math.min(.25,(now-last)/1000));last=now;
  {const G0=lastG,short=!!G0&&(G0.dataEff<1||powerShort(G0)||G0.coolEff<1);if(short&&!wasShort&&speed>1)hold=SHORTAGE_HOLD;wasShort=short;hold=Math.max(0,hold-dt);}
  const ran=spend(ui.bank,dt,liveSpeed());advance(s,ran*1000);
  for(const e of s.events){
    if(e.type==='audit'){hold=SHORTAGE_HOLD;spawnAuditors();toast('Audit! '+fmt(e.msg)+' fake points wiped. Income paused.',true);note('audit');$('app').classList.add('shake');setTimeout(()=>$('app').classList.remove('shake'),500);buzz([40,60,40]);}
    else if(e.type==='selfaudit')toast('Audit done: the scores match reality again.');
    else if(e.type==='build'){note('build'+e.msg);mon[e.msg].flash=1.5;buildFx[siteId(e.msg)]=1;} // the round on the bench plays out; the next one has the new room's cards
    else if(e.type==='graduate')ring(); // the bell tower's bell (workshop.ts)
    else if(e.type==='room'){note(e.msg);buildFx[e.msg]=1;if(e.msg==='servers')hint('Server room built. Install a rack there: AI agents run on it.');}
    else if(e.type==='auto'){note('auto'+e.msg.auto);if(e.msg.auto===3&&e.msg.k!==JOB_K)hint(TK[e.msg.k].name+' now improves itself.');}
    else if(e.type==='machine'){note('machine');(ui.next||=[]).push('machine');}
    else if(e.type==='era'){note('era'+e.msg);(ui.next||=[]).push('era'+e.msg);}
    else if(e.type==='ending')ui.due=e.msg;}
  s.events.length=0;
  // the ending waits for the Omega sheet's Continue (the last era and the ending land in the same tick), so the arrival
  // is read before the verdict; it is kept in the save, so closing the page on the Omega sheet doesn't lose it
  SWITCH.wait=RIVER&&lit<0&&!!ui.next?.includes('machine');showNext(dt); /* dark for a frame at least, so that it lights from the start after a load too */
  if(ui.due&&!playing()&&!wakeBusy()&&!$('modal').classList.contains('show')){const k=ui.due;ui.due=undefined;showEnding(k);}
  if(evCur){evCur.t-=dt;const tb=$('evT');if(tb)tb.style.width=(evCur.t/30*100)+'%';if(evCur.t<=0)endEvent(evCur.e.def);}else if(!gradBusy()&&!examBusy()&&!endingUp()&&!toastLow())maybeEvent(dt,playing()||visiting()||docked()||wakeBusy()||$('modal').classList.contains('show')||rising()||looking()||Object.keys(buildFx).length>0); // an event card waits for the scene in Mazes, for an exam's envelope, for the first robot's visit, and for the round on the bench. It also stays due while a sheet is open, while a room or the shed goes up, and until the view has come home from it: it opened behind the sheet, and its 30 seconds ran out unseen or it stood over what was just bought
  syncA+=dt;if(syncA>.5){syncA=0;syncPeople();hwCheck();}
  try{stepExam(dt);}catch(err){reportErr(err);} // the scene in Mazes (exam.ts)
  try{const q=dt*boostOf(s);built(s).forEach(x=>stepMon(x.k,q));{const G=derive(s);dispatch(dt,G);outdoorRates(G);stepOutdoors(dt,G);}stepPeople(q);stepVacuum(dt);stepWorkshop(dt,ran);stepWaking(dt);stepHabits(dt);stepNamed(dt,lastG||derive(s),liveSpeed());}catch(err){reportErr(err);}
  {const bn=$('bench');setBenchCover(ui.open&&!bn.classList.contains('hid')?Math.max(0,$('lab').getBoundingClientRect().bottom-bn.getBoundingClientRect().top-2):0);} // the zoom pill rides 8 px above the bench (its 44 px tap area stops at the bench's edge), so the window keeps the height the bank's row took (brief J)
  const G=derive(s);lastG=G;try{drawLog(dt);if(studying)drawStudy(now,dt);else drawLab(now,dt,G);drawBench(dt);} /* the note line first: the camera fits the lab under it */catch(err){reportErr(err);}
  uiA+=dt;if(uiA>.2){uiA=0;updUI(G);updWorks();updBank();updEvent();}saveA+=dt;if(saveA>5){saveA=0;save();}}
/** The next frame is asked for before this one is drawn, so that one mistake costs a frame and never the game (24 Dec 2026: a new lab on the river stood still for good at nine in the morning). It is logged, and every browser check fails on it. What had happened in that frame is not told again. */
function loop(now: number){requestAnimationFrame(loop);try{frame(now);}catch(err){reportErr(err);s.events.length=0;}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)save();else{welcomeBack();updBank();}});
addEventListener('pagehide',()=>save());
$('revBtn').onclick=()=>{said2('');openBench();};
resizeAll();syncPeople();newRound();renderBench();
welcomeBack();if(moved)note('moved');if(fresh){note('start');showIntro();}updBank();
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(resizeAll);
requestAnimationFrame(loop);

// Tests and playtests set window.__test before load: they read the state through __g() and call these by name.
const W = window as unknown as Record<string, unknown>;
if (W.__test) Object.assign(W, { __g: () => ({ s, ui, derive, cam, round, speed, live: liveSpeed(), racks: rackSt }), __courier: courier, __outdoors: outdoorState, __north: NORTH, openRoom, openSite, closeSheet, setSpeed, importSave, visibleRooms, roomAt, tapAt, derive, fmt, SUF, built, ending, showEnding, __names: () => TK.map(t => t.name) });
// a gauge opens the room that mends it (panels.ts), and the camera goes there: it may stand across the campus
$('resbar').addEventListener('click', e => { const id = (e.target as HTMLElement).dataset.g; if (id && !$(id).classList.contains('off')) lookRoom(gaugeRoom(id)); });
