// The frame loop (rules tick, events, people, drawing, HUD) and start-up. Imported last, through src/main.ts.
import { built, derive, ending, fmt, tick } from '../sim/logic.ts';
import { away, showAway } from './away.ts';
import { drawBench, newRound, renderBench, round } from './bench.ts';
import { resizeAll } from './canvas.ts';
import { endEvent, evCur, maybeEvent } from './events.ts';
import { visibleRooms } from './layout.ts';
import { ERAINFO, buzz, modal, showEnding, showIntro, toast } from './modals.ts';
import { drawLog, note } from './notes.ts';
import { closeSheet, hint, openRoom, openSite, updUI } from './panels.ts';
import { dispatch, spawnAuditors, stepPeople, syncPeople } from './people.ts';
import { buildFx, mon, stepMon } from './rooms.ts';
import { $, CR, fresh, s, save, ui } from './state.ts';
import { TK } from './tasks/index.ts';
import { cam, drawLab, hwCheck, roomAt, setBenchCover, stepVacuum, tapAt } from './world.ts';
export let last=performance.now(),uiA=1,saveA=0,syncA=0;export const errSeen: Record<string, number>={};export function reportErr(err: unknown){const m=String(err&&(err as Error).message||err);if(errSeen[m])return;errSeen[m]=1;console.error(err);}
export function frame(now: number){const dt=Math.min(.25,(now-last)/1000);last=now;
  tick(s,dt);
  for(const e of s.events){
    if(e.type==='audit'){spawnAuditors();toast('Audit! '+fmt(e.msg)+' fake points wiped. Income paused.',true);note('audit');$('app').classList.add('shake');setTimeout(()=>$('app').classList.remove('shake'),500);buzz([40,60,40]);}
    else if(e.type==='selfaudit')toast('Audit done: the scores match reality again.');
    else if(e.type==='build'){note('build'+e.msg);mon[e.msg].flash=1.5;buildFx['s'+e.msg]=1;newRound();}
    else if(e.type==='room'){note(e.msg);buildFx[e.msg]=1;if(e.msg==='servers')hint('Server room built. Rooms can now automate their work.');}
    else if(e.type==='auto'){note('auto'+e.msg.auto);if(e.msg.auto===3)hint(TK[e.msg.k].name+' now improves itself.');}
    else if(e.type==='machine'){note('machine');modal('the machine','It does everything',['The training rooms are one mind now. It does every task, improves every room, and improves itself.','It also judges itself. From here, the grounding you earn on the bench and from experts is what keeps it honest.'],'Continue');newRound();}
    else if(e.type==='era'){note('era'+e.msg);const I=ERAINFO[e.msg];if(I)modal(I[0],I[1],[I[2]],'Continue');}
    else if(e.type==='ending')setTimeout(()=>showEnding(e.msg),400);
    else if(e.type==='cycle'&&e.msg.rsi==='drift'&&CR()<.3)toast('The Machine\'s self-judging drifted. More grounding needed.',true);}
  s.events.length=0;
  if(evCur){evCur.t-=dt;const tb=$('evT');if(tb)tb.style.width=(evCur.t/30*100)+'%';if(evCur.t<=0)endEvent(evCur.e.def);}else maybeEvent(dt);
  syncA+=dt;if(syncA>.5){syncA=0;syncPeople();hwCheck();}
  try{built(s).forEach(x=>stepMon(x.k,dt));dispatch(dt,derive(s));stepPeople(dt);stepVacuum(dt);}catch(err){reportErr(err);}
  {const bn=$('bench');setBenchCover(ui.open&&!bn.classList.contains('hid')?Math.max(0,$('lab').getBoundingClientRect().bottom-bn.getBoundingClientRect().top+6):0);}
  const G=derive(s);try{drawLab(now,dt,G);drawBench(dt);drawLog(dt);}catch(err){reportErr(err);}
  uiA+=dt;if(uiA>.2){uiA=0;updUI(G);}saveA+=dt;if(saveA>5){saveA=0;save();}
  requestAnimationFrame(frame);}
document.addEventListener('visibilitychange',()=>{if(document.hidden)save();});
$('revBtn').onclick=()=>{ui.open=true;$('bres').innerHTML='';renderBench();};
resizeAll();syncPeople();newRound();renderBench();
if(fresh){note('start');showIntro();}else if(away)showAway(away);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(resizeAll);
requestAnimationFrame(frame);

// Tests and playtests set window.__test before load: they read the state through __g() and call these by name.
const W = window as unknown as Record<string, unknown>;
if (W.__test) Object.assign(W, { __g: () => ({ s, ui, derive, cam, round }), openRoom, openSite, closeSheet, visibleRooms, roomAt, tapAt, derive, fmt, built, ending, showEnding });
