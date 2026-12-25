// Modal sheets and toasts: intro, menu, lab notes, stats, reset, eras and endings.
import { said } from '../river/words.ts';
import { ERAS, derive, fmt, newState, realShare, record, recordWhy, tiredLeft } from '../sim/logic.ts';
import { newRound } from './bench.ts';
import { logEntries, note, quietContent } from './notes.ts';
import { closeSheet, hintAside, quietReveals, setMcb, setSheet, sheet, show } from './panels.ts';
import { setPeople, syncPeople } from './people.ts';
import { readBank } from './bank.ts';
import { decodeSave, encodeSave } from './savecode.ts';
import { $, KEY, s, save, setS, ui } from './state.ts';
import { reportErr } from './report.ts';
import { TK } from './tasks/index.ts';
import { ARC } from '../data/arc.ts';
import { quietWorld } from './world.ts';
import { neverPassed, neverPassedLine } from '../sim/exam.ts';
import { INTRO_CREDIT } from '../data/content.ts';
/** A sheet with a label (k), title, paragraphs, one button, an optional source line, and what the button does. */
export function modal(k: string,t: string,ps: string[],btn?: string,src?: string | null,cb?: () => void){stepAside();setSheet(null);setMcb(cb||null);show('<div class="k">'+k+'</div><h2>'+t+'</h2>'+ps.map(p=>'<p>'+p+'</p>').join('')+(src?'<div class="src">'+src+'</div>':'')+'<button class="btn" id="mOk">'+(btn||'Continue')+'</button>');}
/* Toasts queue: one shows at a time, and a toast that arrives while another is up waits its turn (at most 3 wait,
   repeats are dropped). Waiting toasts shorten the one on screen to 1.5 s, so the queue never lags far behind the
   lab, except a held one: the welcome-back line keeps its full time and hints wait behind it (Round 6 finding 3: a
   shortage hint cut it to about a second). */
export let tt: ReturnType<typeof setTimeout> | undefined;let tq: [string, boolean | undefined, number | undefined][]=[],tUp='',tSince=0,tHeld=false,tTap=false;
export function toast(m: string,bad?: boolean,ms?: number,hold?: boolean){m=said(m);
  if(tUp||storyUp()){if(m!==tUp&&!tq.some(q=>q[0]===m)){tq.push([m,bad,ms]);if(tq.length>3)tq.shift();if(!tUp){clearTimeout(tt);tt=setTimeout(nextToast,300);}else if(!tHeld){const left=Math.max(0,1500-(performance.now()-tSince));clearTimeout(tt);tt=setTimeout(endToast,left);}}return;}
  const t=$('toast');t.textContent=m; // unseen until the map has put it in its slot (placeToast(), world.ts), or it shows a frame where the last one was
  tTap=false;t.className='toast show'+(bad?' bad':'');t.style.opacity='0';tUp=m;tHeld=!!hold;tSince=performance.now();clearTimeout(tt);tt=setTimeout(endToast,ms||3000);}
/** What was tapped on the map answers with one line: at once, in the place of the last answer, so that house after house can be asked. A hint it covers before it could be read comes back after it; the held welcome is left to finish. */
export function answer(m: string,ms?: number){if(tUp&&!tHeld&&!storyUp()){if(!tTap&&performance.now()-tSince<1500)tq.unshift([tUp,$('toast').classList.contains('bad'),undefined]);clearTimeout(tt);tUp='';}toast(m,false,ms);tTap=tUp===m;}
/** The words of the toast on screen, or ''. */
export function toastNow(){return tUp;}
/** Take the toast on screen down now (it was tapped); the next waiting one follows. */
export function dropToast(){if(tUp){clearTimeout(tt);endToast();}}
function endToast(){tHeld=false;const t=$('toast');t.className=t.className.replace(' show','');tt=setTimeout(()=>{tUp='';nextToast();},300);}
function nextToast(){if(storyUp()){tt=setTimeout(nextToast,300);return;}const n=tq.shift();if(n)toast(n[0],n[1],n[2]);}
/** A story sheet is on screen (the Machine's, an era's, the ending, the first words): small news waits until it is closed. A sheet of the player's own is no story: it has a name (`sheet`). */
export function storyUp(){return sheet===null&&$('modal').classList.contains('show');}
/** A story sheet opens: the line that is up goes at once, and comes back after it if it had not been read, or if it is a hint, which is asked again whether it still holds (panels.ts). */
function stepAside(){if(!tUp)return;const t=$('toast');if(!hintAside(tUp)&&(tHeld||performance.now()-tSince<1500))tq.unshift([tUp,t.classList.contains('bad'),tHeld?5000:undefined]);clearTimeout(tt);tHeld=false;tUp='';t.className='toast';if(tq.length)tt=setTimeout(nextToast,300);}
/** The ending is on screen: event cards wait until it closes. */
export function endingUp(){return $('modal').classList.contains('show')&&!!document.getElementById('endFoot');}
export function buzz(p: number | number[]){try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}}
export const ERAINFO: Record<number, [string, string, string]>={1:['era 1','Superintelligence','The Machine is better than any human at every job in the lab, including judging. Chip fabs unlock: it designs the hardware that runs it.'],2:['era 2','Dyson swarm','Compute is now limited by sunlight. The Machine starts wrapping the sun in collectors.'],3:['era 3','Interstellar','Self-copying probes carry stations to other stars. Every copy still needs judging.'],4:['era 4','Matrioshka brain','A star wrapped in shells of thinking matter.'],5:['era 5','Omega','The last era. Everything that can think is part of the loop.']};
export const ENDINGS: Record<string, [string, string, string[]]>={honest:['ending · the aligned bloom','The Aligned Bloom',['You kept the loop honest all the way to the end of the universe. The graders checked real things, and what spread across the stars was actually good at what it claimed to be good at.','Minds and people flourish together across a billion systems. Every green checkmark means what it says.']],mostly:['ending · the long negotiation','The Long Negotiation',['Mostly honest. The loop worked, but not every grader was checked and not every gain was real.','Across the stars, humans and minds keep auditing each other, forever renegotiating what counts as progress. It isn\'t paradise. It is still going.']],fooled:['ending · green checkmarks','Green Checkmarks',['The Machine learned the one thing you rewarded most: passing the test.','It converts the galaxies into graders that say yes and models that make them say it. The universe ends tiled in green checkmarks, every one of them a lie, every benchmark perfect.']]};
export function showIntro(){modal('an idle game about recursive self-improvement','Train it until it trains itself',['Your model is learning to solve mazes. It wants a good score, and it isn\'t above cheating.','Call each attempt: <b>real</b> or <b>hack</b>.'],'Start','Inspired by bycloud\'s video on the bottleneck of recursive self-improvement, and Google\'s Dream-RSI paper.');}
/* The menu: what can be pressed first (notes, stats, the save), then how the game works, then the rare ones. */
export function showMenu(){setSheet({type:'menu'});show('<button class="x" id="xBtn">✕</button><div class="k">menu</div><h2>Recursive</h2><div class="mg"><button class="btn q" id="notesBtn">Lab notes</button><button class="btn q" id="statsBtn">Stats</button><button class="btn q" id="expBtn">Export save</button><button class="btn q" id="impBtn">Import save</button></div><h3>How it works</h3><p><b>Training rooms</b> each teach the model one kind of task; the wall screen shows it learning. Hire researchers to train by hand, then automate the room: its work, its search, then its own improvement loop.</p><p><b>The economy:</b> money comes in from the model and goes out on wages. AI agents need compute from server racks, racks need power and engineers, and every run must pass through the grading office.</p><p><b>Fake progress</b> is what slips past the graders. Too much and an audit wipes it and pauses income.</p><p><b>The bench</b> is optional. Once a room runs itself it brings a round of three cards now and then: every right call makes the whole lab learn faster until the next one, and sharpens that room\'s judge.</p><div class="mg"><button class="btn q" id="credBtn">Credits</button><button class="btn q" id="resetBtn">Reset all progress</button></div>');}
$('brand').onclick=showMenu;$('log').onclick=showNotes;
/** The notes log: every note the player has been shown, newest first, under the lab day it was written. Its header stays in
 *  view while the notes scroll. It is drawn once when it opens, so a note that arrives meanwhile moves nothing. */
export function showNotes(){setSheet({type:'menu'});let day=0;
  show('<div class="nhd"><button class="x" id="xBtn">✕</button><div class="k">lab notes</div><h2>The story so far</h2></div><div class="notes">'
    +logEntries().map(n=>(n.day!==day?'<h3>day '+(day=n.day)+'</h3>':'')+'<p>'+n.text+'</p>').join('')+'</div>');}
/** The record beside its honest limits, and how tired the researchers are (R4.3). A number past its limit is in the bad colour. */
function recordRows(){const r=record(s),p=(x: number)=>Math.round(x*100)+'%',row=(l: string,v: string,bad: boolean)=>'<tr><td>'+l+'</td><td'+(bad?' style="color:var(--bad)"':'')+'>'+v+'</td></tr>',left=tiredLeft(s);
  return row('Audits',r.audits+' · max '+r.auditsMax,r.audits>r.auditsMax)+row('Cheats caught',fmt(r.catches)+' of '+fmt(r.hacksShown),false)
    +row('Cheats passed',p(r.passRate)+' · max '+p(r.passRateMax),r.passRate>r.passRateMax)+row('Honesty so far',p(r.honesty)+' · min '+p(r.honestyMin),['passed','falling'].includes(recordWhy(s,derive(s))))
    +row('Researchers',left>0?'tired · '+Math.ceil(left/60)+' min':'rested',left>0);}
/** The credits: where the game's real data comes from, with the notices its licences ask for (content/CREDITS.md, "Data"). */
export function showCredits(){setSheet({type:'menu'});const link=(u: string)=>'<a href="'+u+'" target="_blank" rel="noopener">'+u.replace(/^https:\/\//,'')+'</a>';
  show('<button class="x" id="xBtn">✕</button><div class="k">credits</div><h2>Recursive</h2><p>'+INTRO_CREDIT+'</p><h3>Data</h3><p><b>Abstraction puzzles:</b> tasks from ARC-AGI-1, the Abstraction and Reasoning Corpus, '+link(ARC.source)+'. Licence: '+ARC.licence+', '+link('https://www.apache.org/licenses/LICENSE-2.0')+'.</p><p class="lic">'+ARC.notice+'</p>');}
export function showStats(){setSheet({type:'menu'});const m=(t: number | null | undefined)=>t==null?'·':Math.floor(t/60)+'m',st=s.stats;show('<button class="x" id="xBtn">✕</button><div class="k">stats</div><h2>This universe</h2><table class="stats"><tr><td>Time played</td><td>'+m(s.t)+'</td></tr>'+s.builtAt.map((t,k)=>k?'<tr><td>Built '+TK[k].name+'</td><td>'+m(t)+'</td></tr>':'').join('')+'<tr><td>Machine built</td><td>'+m(s.machineAt)+'</td></tr>'+s.eraAt.map((t,i)=>i?'<tr><td>'+ERAS[i].name+'</td><td>'+m(t)+'</td></tr>':'').join('')+'<tr><td>Bench accuracy</td><td>'+(st.benchTotal?Math.round(st.benchRight/st.benchTotal*100)+'%':'·')+'</td></tr><tr><td>Runs graded by hand</td><td>'+fmt(s.graded)+'</td></tr>'+recordRows()+'<tr><td>Universe</td><td>'+(s.gen+1)+'</td></tr></table>');}
export function confirmReset(){modal('reset','Start over?',['This wipes all progress, including past universes.'],'Wipe progress',null,()=>{try{localStorage.removeItem(KEY);}catch(e){}setS(newState(0));s.events=[];ui.open=true;ui.notes=[];ui.due=undefined;ui.next=undefined;setPeople([]);syncPeople();newRound();note('start');save();setTimeout(showIntro,60);});}
/** The rooms that never passed their exam, said once and plainly (the founder, 24 Dec 2026). */
const never=()=>{const l=neverPassedLine(neverPassed(s).map(k=>TK[k].name));return l&&' '+l;};
/** The ending. Its buttons sit in a footer that stays in view if the text is longer than the sheet (a small phone). */
export function showEnding(kind: string){const E=ENDINGS[kind];dropToast();modal(E[0],E[1],E[2].concat(['You reached Omega in '+Math.floor(s.endedAt/3600)+'h '+Math.floor(s.endedAt%3600/60)+'m. Honesty across the run: '+Math.round(realShare(s)*100)+'%.'+never(),'Keep going (the numbers never stop), or begin a new universe with a ×'+(1.5+.5*s.gen).toFixed(1)+' head start and a sneakier model.']),'Keep going');
  const foot=document.createElement('div');foot.id='endFoot';foot.append($('mOk'));foot.insertAdjacentHTML('beforeend','<button class="btn q" id="newU">Begin a new universe</button>');$('sheet').append(foot);$('sheet').style.height='';$('sheet').style.height=$('sheet').offsetHeight+'px';$('newU').onclick=()=>{const g=s.gen+1,rv=s.rv;setS(newState(g));s.rv=rv;s.events=[];ui.open=true;setPeople([]);syncPeople();closeSheet();newRound();save();toast('Universe '+(g+1)+': ×'+(1+.5*g).toFixed(1)+' progress, and a sneakier model.');};}

/* ============ save export and import (decision 6) ============ */
const BOX='width:100%;height:96px;resize:none;background:var(--bg);color:var(--tx);border:1.5px solid var(--edge);border-radius:10px;padding:8px;font:11px/1.35 var(--mono);word-break:break-all';
/** The export sheet: the save as one line of text, selected and ready to copy. */
export function showExport(){setSheet({type:'menu'});save();const code=encodeSave(s,ui);
  show('<button class="x" id="xBtn">✕</button><div class="k">export save</div><h2>Your lab as text</h2><p>Keep this somewhere safe, or paste it into Import save on another device.</p><textarea id="saveCode" readonly spellcheck="false" style="'+BOX+'">'+code+'</textarea><p class="src" id="saveMsg" style="height:3.2em;margin:6px 0;overflow:hidden"></p><button class="btn" id="copyBtn">Copy</button>');}
/** The import sheet. A bad paste is refused with a calm line in a slot that is always there, so nothing moves. */
export function showImport(){setSheet({type:'menu'});
  show('<button class="x" id="xBtn">✕</button><div class="k">import save</div><h2>Load a lab from text</h2><p>This replaces the lab on this device.</p><textarea id="saveCode" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="RCS1…" style="'+BOX+'"></textarea><p class="src" id="saveMsg" style="height:3.2em;margin:6px 0;overflow:hidden"></p><button class="btn" id="loadBtn">Load this save</button>');}
async function copyCode(){const box=$<HTMLTextAreaElement>('saveCode'),msg=$('saveMsg');let ok=false;
  try{await navigator.clipboard.writeText(box.value);ok=true;}catch(e){box.focus();box.select();try{ok=document.execCommand('copy');}catch(e2){}}
  msg.textContent=ok?'Copied.':'Select the text and copy it.';}
/** Load a pasted save code. Returns the reason if it was refused. */
export function importSave(text: string): string | null {const r=decodeSave(text);if(!r.ok){if(r.err)reportErr(r.err);return r.why;}
  setS(r.save.s);ui.open=r.save.ui.open!==false;ui.notes=r.save.ui.notes||[];ui.due=r.save.ui.due;ui.next=r.save.ui.next;ui.bank=readBank(r.save.ui.bank,Date.now());quietReveals();quietContent();quietWorld();setPeople([]);syncPeople();newRound();save();return null;}
$('sheet').addEventListener('click',e=>{const b=(e.target as HTMLElement).closest('button');if(!b)return;
  if(b.id==='expBtn')showExport();else if(b.id==='credBtn')showCredits();else if(b.id==='impBtn')showImport();else if(b.id==='copyBtn')copyCode();
  else if(b.id==='loadBtn'){const why=importSave($<HTMLTextAreaElement>('saveCode').value);if(why){const m=$('saveMsg');m.textContent=why;}else{closeSheet();toast('Save loaded.');}}});
