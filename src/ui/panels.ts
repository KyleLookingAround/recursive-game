// Sheets (room, training room, construction site), the upgrade rows, reveals and hints, and the HUD (gauges, track, chips).
import { AUTO, judgedShare, OPEN_AFTER, BUY, nextHint, ERAS, ACT, TERM_ACT, MACHINE_COST, MACHINE_NEED, MACHINE_EARLY, machineRooms, machineToBuild, machineToLoop, ROLE_ORDER, RSI, rsiMax, ROOMS, TIERS, autoCost, autoOpen, build, buildMachine, complete, pastOf, PAST_NAME, buildRoom, built, buyMany, bulk, canBuild, canRoom, cap, clamp, derive, doAuto, FAKE, fmt, fmtBeside, MORALE, ROOM_DEFS, TIRED, realNow, record, recordWhy, roles, runShare, siteOpen, staff, talent } from '../sim/logic.ts';
import { RIVER } from '../river/plan.ts';
import { tagOf } from './tag.ts';
import type { Derived, Press, Role, Station, StationDerived } from '../sim/logic.ts';
import { D, toNum } from '../sim/num.ts';
import type { Decimal } from '../sim/num.ts';
import { ROOMUPS, STATION_UPS, keyOf, look, offers, brings, shownUps as rowsShown } from '../sim/offers.ts';
import * as logic from '../sim/logic.ts';
import { JOB_K, askOf, examWaits, exams, roundLit } from '../sim/exam.ts';
/* Hooks the rules stream is adding (docs/streams/balance.md, R1 to R3). Read defensively, so the page works
   before and after they land: without them it keeps its own reveals, hints and gauges. */
type Beat = { id: string; hint?: string; note?: string };
type Hud = { money: boolean; track: boolean; resbar: boolean; fake: boolean; gauges: Record<string, boolean> };
const RULES=logic as unknown as { takeToast?: (s: unknown) => string | null; BEATS?: Beat[]; hudShown?: (s: unknown) => Hud; shortages?: (s: unknown, G: Derived, names?: string[]) => { kind: string; msg: string; every?: number }[] };
const hinted: Record<string, boolean>={};
import { openBench, renderBench, round } from './bench.ts';
import { examBusy, examList, examRow, hasExam, updExam, updExamList } from './exam.ts';
import { isBuilt, roomName, siteCost, siteId, siteK, opensIn, siteWait } from './layout.ts';
import { buzz, confirmReset, showMenu, storyUp, showNotes, showStats, toast, toastNow, dropToast } from './modals.ts';
import { note } from './notes.ts';
import { faintDot, solidDot } from './dots.ts';
import { said } from '../river/words.ts';
import { syncPeople } from './people.ts';
import { buildFx, mon } from './rooms.ts';
import { $, s, ui, pylonAngle } from './state.ts';
import { ROUND, boostLeft, clock, roundIn, roundReady, roundsOn, times } from '../sim/rounds.ts';
import { TK } from './tasks/index.ts';
import type { TaskDef } from './tasks/util.ts';
/* ============ sheets ============ */
/** The open sheet: a room, a training room (st, k), a construction site, or a menu. */
export interface Sheet { type: 'room' | 'st' | 'site' | 'menu' | 'works'; id?: string; k?: number; }
export let sheet: Sheet | null=null,mcb: (() => void) | null=null;
export function setSheet(v: Sheet | null){sheet=v;}
/** With ?river&panels a room is bought in from inside (src/river/inside.ts): `open` takes a room over from its sheet and says so, `on` marks what it shows as the dock, `shut` hears that a sheet is closed and `other` that another is shown over it, `upd` that the figures are new. */
export const INSIDE: {open?: (id: string)=>boolean;shut?: ()=>void;other?: ()=>void;upd?: (G: Derived)=>void;on?: boolean}={};
export function setMcb(v: (() => void) | null){mcb=v;}

// A sheet keeps the height it opened with while it stays open (new rows scroll inside it), so its header never moves.
// Another sheet taking its place is a new one, with its own height (round 9b: the ending opened as tall as the short
// Omega sheet it replaced, its buttons below the fold), and opens at its top, not at the last sheet's scroll. Only a room, training room or plot is ever drawn again in place.
export let shownAt=0,shownKey='';export function show(h: string){h=said(h);const sh=$('sheet'),key=sheet&&sheet.type!=='menu'?sheet.type+':'+(sheet.id??sheet.k):'',again=$('modal').classList.contains('show')&&key!==''&&key===shownKey;shownKey=key;{const dock=!!INSIDE.on;INSIDE.on=false;$('modal').classList.toggle('dock',dock);if(!dock)INSIDE.other?.();}
  if(!again){sh.style.height='';shownAt=performance.now();}sh.innerHTML=h;$('modal').classList.add('show');if(!again){sh.style.height=sh.offsetHeight+'px';sh.scrollTop=0;}}
export function closeSheet(){INSIDE.shut?.();$('modal').classList.remove('show');$('sheet').style.height='';sheet=null;}
export let bdDown=false;$('modal').addEventListener('pointerdown',e=>{bdDown=(e.target as HTMLElement).id==='modal';});$('modal').addEventListener('click',e=>{if((e.target as HTMLElement).id==='xBtn'||((e.target as HTMLElement).id==='modal'&&bdDown&&performance.now()-shownAt>250))closeSheet();bdDown=false;});
/* A row's words: the first sentence is what the buy does for you; the rest (how it compounds, the fine print) shows
   when the sheet's "details" is on, which stays as the player left it from sheet to sheet. */
let details=false;const DT='<button class="dt hid" id="dtBtn">details</button>';
function setDesc(el: HTMLElement,t: string){if(el.dataset.t===t)return;el.dataset.t=t;const m=/^(.*?[.!?])\s+(\S.*)$/.exec(t);const esc=(x: string)=>x.replace(/&/g,'&amp;').replace(/</g,'&lt;');
  if(m)el.innerHTML=esc(m[1])+'<span class="more"> '+esc(m[2])+'</span>';else el.textContent=t;}
function updDetails(){const b=document.getElementById('dtBtn');$('sheet').classList.toggle('full',details);if(!b)return;b.textContent=details?'less':'details';b.classList.toggle('hid',!$('sheet').querySelector('.up .more,.mst'));}
$('sheet').addEventListener('click',e=>{if((e.target as HTMLElement).closest('.dt')){details=!details;updDetails();}});
export function upRow(key: string){return '<button class="up" data-u="'+key+'" id="u_'+key+'"><div class="l"><div class="t" id="ut_'+key+'"></div><div class="ds" id="ud_'+key+'"></div></div><div class="c" id="uc_'+key+'"></div></button>';}
export const shownUps=(ids: string[],k?: number)=>rowsShown(s,ids,k);
export function moreLine(ids: string[],k?: number){return ids.some(id=>{const u=BUY[id],x=(u.st?s.st[k!]:null) as Station;return !s.rv.ups[keyOf(id,k)]&&u.ok(s,x)&&!(u.era&&s.era<u.era);})?'<p class="done">More options appear as you get close to affording them.</p>':'';}
const LOUNGE='Armchairs and books, for anyone on a break. Good places to work draw researchers.'; // the sheet's reading carries the number
/** The rooms after Act III, by name: the Machine needs them built, and MACHINE_NEED − MACHINE_EARLY of them looping. */
const LATEK=ROOM_DEFS.map((r,k)=>k).filter(k=>ACT[k]>TERM_ACT),LATE=LATEK.map(k=>TK[k].name).join(' and ');
/* A room's reading as a small picture of its own thing, 28 px high in every room, drawn from the same share the words
   give and still until that share's count changes. Shape carries it (upright or fallen, lit or dark, the level); colour only helps. */
const N_PIC=20,PIC=(b: string)=>'<svg viewBox="0 0 320 28" width="100%" height="28" preserveAspectRatio="xMinYMid meet" aria-hidden="true">'+b+'</svg>';
/** Grading: papers on the desk for runs judged; the rest slip off its end, tilted, outlined and red. */
function papers(f: number){const j=Math.round(f*N_PIC);let b='<path d="M0 23.5H'+(j*16-1)+'" stroke="var(--rule)" stroke-width="1.5"/>';
  for(let i=0;i<N_PIC;i++){const x=2+i*16;b+=i<j?'<path d="M'+x+' 6h7l3 3v13h-10z" fill="var(--tx)"/>':'<path d="M'+x+' 11h7l3 3v13h-10z" fill="none" stroke="var(--bad)" stroke-width="1.2" transform="rotate('+(18+(i%3)*9)+' '+(x+5)+' 20)"/>';}return b;}
/** Servers: a row of rack units, lit with two lamps for compute in use, dark and hollow for what is spare. */
function rack(f: number){const j=Math.round(f*N_PIC);let b='';for(let i=0;i<N_PIC;i++){const x=1+i*16;b+=i<j?'<rect x="'+x+'" y="3" width="12" height="22" rx="2" fill="var(--card2)" stroke="var(--tx)" stroke-width="1.2"/><path d="M'+(x+3)+' 9h6M'+(x+3)+' 14h6" stroke="var(--tx)" stroke-width="2"/>':'<rect x="'+x+'" y="3" width="12" height="22" rx="2" fill="none" stroke="var(--rule)" stroke-width="1.2"/>';}return b;}
/** Cooling: a thermometer lying down. The bulb, then the column running across for water in use; its last stretch is too hot. */
function thermo(f: number){const w=18+f*298;let b='<path d="M288 5v18M298 5v18M308 5v18" stroke="var(--bad)" stroke-width="1.5"/>';
  b+='<rect x="14" y="8" width="'+(w-14).toFixed(1)+'" height="12" rx="5" fill="var(--water)"/><circle cx="12" cy="14" r="10" fill="var(--water)"/>';
  return b+'<path d="M19 5H312a7 9 0 0 1 0 18H19" fill="none" stroke="var(--mu)" stroke-width="1.5"/><circle cx="12" cy="14" r="11.2" fill="none" stroke="var(--mu)" stroke-width="1.5"/>';}
/** Power: a meter's scale with its red end, and a needle where the lab's draw stands. */
function meter(f: number){let b='<path d="M2 24H318" stroke="var(--mu)" stroke-width="1.5"/><path d="M286 24H318" stroke="var(--bad)" stroke-width="5"/>';for(let i=0;i<=N_PIC;i++){const x=2+i*15.8;b+='<path d="M'+x+' 24v-'+(i%5?5:9)+'" stroke="var(--mu)" stroke-width="1.2"/>';}
  const x=2+f*316;return b+'<path d="M'+(x-5)+' 2h10l-5 15z" fill="var(--tx)"/>';}
/** The archive: a shelf of crates, square and whole for clean data, knocked askew and hollow for the messy rest. */
function crates(f: number){const j=Math.round(f*N_PIC);let b='<path d="M0 25.5H320" stroke="var(--rule)" stroke-width="1.5"/>';
  for(let i=0;i<N_PIC;i++){const x=2+i*16;b+=i<j?'<rect x="'+x+'" y="9" width="12" height="15" rx="1" fill="var(--data)"/><path d="M'+x+' 14h12" stroke="var(--card)" stroke-width="1.2"/>':'<path d="M'+x+' 11l11 -2l1 14l-12 1z" fill="none" stroke="var(--mu)" stroke-width="1.2" transform="rotate('+((i%2?7:-6))+' '+(x+6)+' 24)"/>';}return b;}
/** The Machine: its hall as the map shows it, in the sheet's lines. The many-sided floor, a pillar for each training room
 *  (solid for those that improve themselves, hollow for the rest), a conduit from each to the core, and the core lit orange. */
/** On the river: the round hall, a cabinet for each training room down its two walls, lit or not, and the core between them. */
function island(){let c='';s.st.forEach((x,i)=>{const on=x.built&&x.auto>=3,west=i%2===0,j=i>>1,y=west?12+j*7.2:15.6+j*7.2,q=Math.sqrt(27*27-(y-30)**2)-5.5,X=west?30-q:30+q;c+='<path d="M'+X.toFixed(1)+' '+y.toFixed(1)+'L'+(west?21.5:38.5)+' '+(30+(y-30)*.35).toFixed(1)+'" stroke="var(--'+(on?'tx':'rule')+')" stroke-width="1.1"/><rect x="'+(X-2.8).toFixed(1)+'" y="'+(y-2.4).toFixed(1)+'" width="5.6" height="4.8" fill="var(--'+(on?'tx':'card')+')" stroke="var(--mu)" stroke-width=".9"/>';});
  return '<svg viewBox="0 0 60 60" width="60" height="60" aria-hidden="true"><circle cx="30" cy="30" r="28.3" fill="none" stroke="var(--mu)" stroke-width="1.3"/>'+c+'<circle cx="30" cy="30" r="8.5" fill="var(--'+(s.machine?'or':'card2')+')" stroke="var(--'+(s.machine?'or':'mu')+')" stroke-width="1.2"/><circle cx="30" cy="30" r="4" fill="none" stroke="var(--'+(s.machine?'card2':'mu')+')" stroke-width="1"/></svg>';}
function ring(){if(RIVER)return island();const n=s.st.length,P=(r: number,a: number)=>(30+Math.cos(a)*r).toFixed(1)+' '+(30-Math.sin(a)*r).toFixed(1);
  let b='<path d="M'+Array.from({length:8},(_,i)=>P(28.5,(i+.5)/8*Math.PI*2)).join('L')+'Z" fill="none" stroke="var(--mu)" stroke-width="1.3"/>',c='',p='';
  s.st.forEach((x,i)=>{const a=pylonAngle(i,n),on=x.built&&x.auto>=3,[px,py]=P(20,a).split(' ').map(Number);c+='<path d="M'+P(17,a)+'L'+P(9,a)+'" stroke="var(--'+(on?'tx':'rule')+')" stroke-width="1.2"/>';
    p+=on?'<rect x="'+(px-2.6).toFixed(1)+'" y="'+(py-2.6).toFixed(1)+'" width="5.2" height="5.2" fill="var(--tx)"/>':'<rect x="'+(px-2.2).toFixed(1)+'" y="'+(py-2.2).toFixed(1)+'" width="4.4" height="4.4" fill="none" stroke="var(--mu)" stroke-width="1.1"/>';});
  return '<svg viewBox="0 0 60 60" width="60" height="60" aria-hidden="true">'+b+c+p+'<circle cx="30" cy="30" r="6.5" fill="var(--'+(s.machine?'or':'card2')+')" stroke="var(--'+(s.machine?'or':'mu')+')" stroke-width="1.2"/></svg>';}
const ringKey=()=>s.st.map(x=>x.built&&x.auto>=3?1:0).join('')+(s.machine?'m':'');
export function openRoom(id: string){if(siteK(id)>=0)return openStation(siteK(id));if(INSIDE.open?.(id))return;sheet={type:'room',id};const G=derive(s);let h='<button class="x" id="xBtn">✕</button><div class="k">'+(id==='hall'&&s.machine?ERAS[s.era].name.toLowerCase():'room')+'</div><h2>'+(id==='hall'&&s.machine?'The Machine':roomName(id))+'</h2>';
  const D: Record<string, string>={data:'Every training run eats data. The free public data comes in a mess, and the model learns to cheat from it: curators sort it. Licensed sets are clean but cost money, and web crawlers are cheap but messy. Rooms that improve themselves make most of their own synthetic data.',cooling:'Racks and generators turn power into heat. Without enough cooling water they slow down and break more often.',grading:'Every run from every training room comes here to be judged. Nothing counts until it has been checked, and the smallest queues are served first.',servers:'Racks of compute for AI agents and automated graders. Each rack draws 5 MW of power and 3 L/s of cooling water, and an engineer can keep 8 running.',power:'Generators for the lab. The grid only supplies 20 MW, enough for 4 racks.',break:'Coffee, a sofa, a terrible microwave, and a mug on every desk. Researchers steering a self-improving loop work better too, and those worn out by chasing passed cheats recover '+TIRED.rest+'× as fast.',office:'Your desk. Tap it in the lab to open the grading bench and catch the model cheating by hand.',lounge:LOUNGE,evals:'A room that improves itself sits an exam: the last cards you called from it. Mazes goes first, the others once the Machine is on.',hall:s.machine?'It judges its own runs now, and every '+RSI.every+' seconds it writes itself graders '+Math.round((RSI.up-1)*100)+'% stronger. Each era lets them grow further.':'Clear space in the middle of the lab for one model that does every task, improves every room, and improves itself. It needs '+MACHINE_NEED+' training rooms that already improve themselves'+(LATEK.length>MACHINE_NEED-MACHINE_EARLY?', and '+LATE+' built.':LATE?', '+LATE+' among them.':'.')};
  // what the player can do comes first; the room's numbers and what it is for follow the rows
  let st='';
  // each room opens on its own reading, in its own words and its gauge's colour: what the player came to see before the rows
  if(['grading','servers','power','cooling','data'].includes(id))h+='<div class="rh '+id+'" id="rh"><div class="rhv" id="rhV"></div><div class="rhb'+' pic'+'"><i id="rhI"></i></div><div class="rhp" id="rhP"></div><div class="rhl" id="rhL"></div></div>';
  if(id==='break')h+='<div class="rh"><div class="rhv">staff work '+Math.round((MORALE-1)*100)+'% better</div></div>';
  if(id==='lounge')h+='<div class="rh"><div class="rhv">+1 to hire for every two buildings</div></div>';
  if(id==='hall'&&s.machine)h+='<div class="rh hero" id="rh"><div class="rhr" id="mRing"></div><div><div class="rhv" id="mRS"></div><div class="rhl" id="mRL"></div><b id="mRX" hidden></b></div></div>';
  if(id==='grading')st+='<div class="m2"><div class="mb"><div class="l">runs in per second</div><div class="v" id="gQ"></div></div><div class="mb"><div class="l">judged per second</div><div class="v" id="gJ"></div></div><div class="mb"><div class="l">unjudged per second</div><div class="v" id="gU"></div></div><div class="mb"><div class="l">counted as real</div><div class="v" id="gF"></div></div></div><p class="mx" id="gS" style="font-size:var(--f3);color:var(--mu)"></p>';
  if(id==='servers')st+='<div class="m2"><div class="mb"><div class="l">compute</div><div class="v" id="cC"></div></div><div class="mb"><div class="l">asked for</div><div class="v" id="cD"></div></div><div class="mb"><div class="l">power for racks</div><div class="v" id="cP"></div></div><div class="mb"><div class="l">engineer cover</div><div class="v" id="cE"></div></div></div>';
  if(id==='power')st+='<div class="m2"><div class="mb"><div class="l">MW used / made</div><div class="v" id="pP"></div></div><div class="mb"><div class="l">generators</div><div class="v" id="pG"></div></div></div>';
  if(id==='data')st+='<div class="m2"><div class="mb"><div class="l">stored</div><div class="v" id="dS"></div></div><div class="mb"><div class="l">in / used per second</div><div class="v" id="dIO"></div></div><div class="mb"><div class="l">messy share</div><div class="v" id="dM"></div></div><div class="mb"><div class="l">synthetic (self-made)</div><div class="v" id="dY"></div></div></div>';
  if(id==='evals')h+=examList();
  if(id==='cooling')st+='<div class="m2"><div class="mb"><div class="l">water used / supplied</div><div class="v" id="wIO"></div></div><div class="mb"><div class="l">racks running cool</div><div class="v" id="wC"></div></div></div>';
  if(id==='hall'&&!s.machine)h+='<div class="rh hero" id="rh"><div class="rhr" id="mRing"></div><div><div class="rhv" id="mN"></div><div class="rhl">rooms improve themselves: a solid pillar each. The core stays dark until the Machine is built.</div></div></div><div class="auto"><div class="pbar"><i id="mP"></i></div><div class="meta"><span id="mT"></span><span>$'+fmt(MACHINE_COST)+'</span></div><button class="hbtn" id="mBtn"></button></div>';
  if(id==='office')h+='<button class="btn" id="benchBtn">'+(ui.open?'Hide':'Open')+' the grading bench</button>';
  const ids=ROOMUPS[id]||[],done=ids.filter(i=>{const p=pastOf(i);return !!p&&complete(s,p);}),su=shownUps(ids).filter(i=>!done.includes(i));if(su.length||done.length)h+='<div class="sec">Upgrades'+DT+'</div>'+su.map(i=>upRow(keyOf(i))).join('');h+=moreLine(ids);
  // past the ending, purchases that would add under 1% fold into one quiet line instead of offering ×1 buys (founder brief 5)
  if(done.length)h+='<p class="done" id="upDone">Complete: '+done.map(i=>PAST_NAME[pastOf(i)!]).join(', ')+'. Capability keeps climbing on its own.</p>';
  if(id==='hall'&&s.machine){const lock=ids.filter(i=>BUY[i].era&&s.era<BUY[i].era).length;if(lock)h+='<p class="done">'+lock+' more unlock in later eras.</p>';}
  h+=(st?'<div class="mst">'+st+'</div>':'')+'<p class="about">'+D[id]+'</p>';
  show(h);updSheet(G);}
const CREW: Record<Role, string>={runs:'on runs',grading:'grading',redteam:'red-teaming',curating:'curating',mentoring:'mentoring'};
/** Where a training room's researchers are now (they keep the room they were hired into; agents move them to other jobs). */
export function crewLine(k: number){const c: Partial<Record<Role, number>>={};let n=0;for(const r of roles(s))if(r.k===k){c[r.role]=(c[r.role]||0)+1;n++;}
  if(!n)return 'No researchers hired here yet.';const parts: string[]=[];for(const r of ['runs',...ROLE_ORDER] as Role[])if(c[r])parts.push(c[r]+' '+CREW[r]);
  const who='<b>'+n+' researcher'+(n>1?'s':'')+'</b>';if(parts.length===1)return who+', '+(n>1?'all ':'')+parts[0].replace(/^\d+ /,'')+'.';
  return who+': '+parts.join(', ')+'.';}
export function openStation(k: number){if(INSIDE.open?.(siteId(k)))return;sheet={type:'st',k};const x=s.st[k],t=TK[k];let h='<button class="x" id="xBtn">✕</button><div class="k">'+t.field+' · training room</div><h2>'+t.name+'</h2>';const about='<p class="about">The wall screen shows the model practising '+t.name.toLowerCase()+' live. Its favourite cheat: it '+t.cheat+'.</p>';
  h+='<div class="pips">'+['Work','Search','Loop'].map((j,i)=>'<div class="pip'+(x.auto>i?' on':'')+'">'+j+(x.auto>i?' ✓':'')+'</div>').join('')+(s.machine?'<div class="pip on">Machine</div>':'')+'</div><div class="pay" id="sPay"></div>';
  const nums='<div class="m2"><div class="mb"><div class="l">skill · level</div><div class="v" id="sSk"></div></div><div class="mb"><div class="l">counted as real</div><div class="v" id="sF"></div></div><div class="mb"><div class="l">runs per second</div><div class="v" id="sG"></div></div><div class="mb"><div class="l">judged per second</div><div class="v" id="sJ"></div></div></div><div class="crew" id="sR"></div>';
  const ids=STATION_UPS;const su=shownUps(ids,k),ups=(su.length?'<div class="sec">Upgrades'+DT+'</div>'+su.map(i=>upRow(keyOf(i,k))).join(''):'')+moreLine(ids,k);
  // before the server room exists, lead with what can be done now (hire), and say plainly what automation waits for
  if(x.auto===0&&!s.rooms.servers)h+=ups+'<p class="next done">Next: automate the work. AI agents need a server room first; '+(siteOpen(s,'servers')?'its plot is open on the map ($'+fmt(ROOMS.servers.cost)+').':'its plot opens as this room learns.')+'</p>';
  else{if(x.auto<3)h+='<div class="auto"><div class="k">next: automate the '+AUTO[x.auto].job.toLowerCase()+'</div><h3>'+AUTO[x.auto].job+'</h3><p>'+AUTO[x.auto].blurb+'</p><div class="pbar"><i id="aP"></i></div><div class="meta"><span id="aT"></span><span>needs '+fmt(AUTO[x.auto].T)+' here</span></div><button class="hbtn" id="aBtn"></button></div>';
  else{const st=derive(s).sd[k];h+='<p class="loops">This room improves itself. Its progress compounds while you watch'+(st&&st.steer>0?'; the researchers at its desks steer the loop: +'+Math.round(st.steer*100)+'% self-improvement.':'.')+'</p>';}
  h+=ups;}
  if(hasExam(k))h+=examRow();
  h+=nums+about;
  show(h);updSheet(derive(s));}
/** Why a plot shows before it opens (`open.wait`): the builders are busy with the room before it. */
function waitNote(k: number){const o=ROOM_DEFS[k].open;return o?.wait?' Its plot opens '+Math.round(o.wait/60)+' minutes after '+TK[OPEN_AFTER[k]].name+' is built, when the builders are free.':'';}
/** What a plot's room is for: its sheet and the river's dock say the same. */
function siteSays(id: string): string {const st=siteK(id)>=0;const t=(st?TK[siteK(id)]:null) as TaskDef;return (st?'A new training room: teach the model '+t.field+'. New skills, and new ways to cheat: it '+t.cheat+'.'+waitNote(siteK(id)):{servers:'Racks of compute. AI agents need it before a room can automate its work.',power:'More power for more racks.',break:'Somewhere for people to rest. Staff work '+Math.round((MORALE-1)*100)+'% better, the researchers steering self-improving rooms included, and tired researchers recover '+TIRED.rest+'× as fast.',hall:'Space for the Machine: one model that does everything.',lounge:LOUNGE+' One more to hire for every two buildings.',data:'Every training run eats data. The free data comes in a mess, and the model learns to cheat from it: curators sort it here, and fewer of your cards cheat.',cooling:'Water cooling for racks and generators. Hot racks slow down and break.'}[id]||'');}
export function openSite(id: string){sheet={type:'site',id};
  show('<button class="x" id="xBtn">✕</button><div class="k">construction</div><h2>'+roomName(id)+'</h2><p>'+siteSays(id)+'</p><button class="hbtn" id="siteBtn"></button>');updSheet(derive(s));}
/** Each row's title as last written, and when (lab seconds): a title that differs from one written a moment ago has just changed. */
const seenT=new Map<string,[string, number]>();
export function updSheet(G: Derived){if(!sheet)return;fillSheet(G);INSIDE.upd?.(G);}
function fillSheet(G: Derived){if(!sheet)return;const can=new Set(sheet.type==='st'||sheet.type==='room'?[...offers(s,sheet.id??siteId(sheet.k!),look(s,G))].map(o=>o.button):[]); // what a press buys now: the map's dot asks the same (offers.ts)
  const setUp=(id: string,k?: number)=>{const key=keyOf(id,k),el=$<HTMLButtonElement>('u_'+key);if(!el)return;const u=BUY[id],x=(u.st?s.st[k!]:null) as Station,d=(k!=null?G.sd[k]:null) as StationDerived;const nm=typeof u.name==='function'?u.name(s):u.name;const n=u.n?u.n(s,x):null,mx=u.max?u.max(s,x):null;
    {const te=$('ut_'+key),tx=nm+(n!=null?' · '+n+(mx!=null?'/'+mx:''):''),was=seenT.get(key);if(was&&was[0]!==tx&&s.t-was[1]<1.5&&s.t>=was[1]){te.classList.add('chg');setTimeout(()=>te.classList.remove('chg'),700);}seenT.set(key,[tx,s.t]);if(te.textContent!==tx)te.textContent=tx;} // a count that just changed (a buy landed, and the sheet may have been laid out again) stays orange a moment, then settles
    setDesc($('ud_'+key),u.desc(s,x,d));const ok=can.has('u_'+key),full=!u.ok(s,x),noRoom=u.room&&!u.room(s,x);const gFull=id==='agents'&&!!d&&!!(d as StationDerived & { gradingFull?: boolean }).gradingFull;el.classList.toggle('gfull',gFull);if(id==='improve'){const c=logic.machineCost(s);el.classList.toggle('over',!c.powerOk||!c.waterOk);}if(id==='racks')el.classList.toggle('over',!full&&!!logic.rackWarn(s)); // its first line then says by how much
    const by: Press=gFull?{n:1,cost:u.cost(s,x)}:bulk(s,id,k,G),many=by.n>1;el.dataset.n=by.n+''; // a press buys what the row says, and a row money holds back says how many it is waiting for
    const short=!ok&&!full&&!noRoom; // the only reason left is money: say so beside the price (principle 4)
    $('uc_'+key).innerHTML=full?'full':noRoom?'<small style="color:var(--bad)">no spare compute</small>':short?'<small class="why">'+(many?'+'+by.n+' ':'')+'needs</small>$'+fmt(by.cost):gFull?'<small class="gf">grading full</small>$'+fmt(u.cost(s,x)):by.held?'<small class="gf">'+(many?'+'+by.n:'one')+': few graders</small>$'+fmt(by.cost):many?'<small class="by">+'+by.n+' at once</small>$'+fmt(by.cost):'$'+fmt(u.cost(s,x));el.disabled=!ok;el.classList.toggle('ok',!!ok);
    {const p=short?Math.floor(Math.min(1,toNum(s.c)/Math.max(1e-9,toNum(by.cost)))*100)+'%':'';el.classList.toggle('short',short);if(el.dataset.p!==p){el.dataset.p=p;el.style.setProperty('--pn',String((parseFloat(p)||0)/100));}}}; // a row only money holds back shows how near the money is, along its foot
  if(sheet.type==='st'){const k=sheet.k!,x=s.st[k],d=G.sd[k];if(!d)return;$('sSk').textContent=Math.round(d.skill*100)+'% · lv'+(d.level+1);$('sF').textContent=Math.round(d.f*100)+'%';$('sG').textContent=fmt(d.gen);$('sJ').textContent=fmt(d.judged);$('sR').innerHTML=crewLine(k);{const tp=talent(s),h='researchers <b>'+tp.hired+'/'+tp.cap+'</b> · the lab pays <b>$'+fmt(G.wages+G.upkeep)+'/s</b>';if($('sPay').innerHTML!==h)$('sPay').innerHTML=h;}
    if($('aBtn')&&x.auto<3){const A=AUTO[x.auto];$('aP').style.width=Math.min(100,toNum(x.T)/A.T*100)+'%';$('aT').textContent=fmt(x.T)+' / '+fmt(A.T);$<HTMLButtonElement>('aBtn').disabled=!can.has('aBtn');$('aBtn').textContent=autoLabel(k);}
    ['res','agents','desks'].forEach(id=>setUp(id,k));updDetails();updExam(k);}
  if(sheet.type==='room'){const id=sheet.id!;(ROOMUPS[id]||[]).forEach(i=>setUp(i));updDetails();
    const head=(v: string,share: number,l: string,bad: boolean,pic?: (f: number)=>string)=>{const f=Math.max(0,Math.min(1,share));$('rhV').textContent=v;$('rhI').style.width=Math.round(f*100)+'%';$('rhL').textContent=l;$('rh').classList.toggle('bad',bad);
      if(pic){const n=f<=0?0:f>=1?N_PIC:Math.max(1,Math.min(N_PIC-1,Math.round(f*N_PIC))),e=$('rhP'),k=String(n);if(e.dataset.k!==k){e.dataset.k=k;e.innerHTML=PIC(pic(n/N_PIC));}}}; // the picture is redrawn only when its count changes; any use shows one, and only all of it shows all
    if($('gJ')){const j=judgedShare(G)*G.genTotal,u=Math.max(0,G.genTotal-j);head(fmt(j)+' of '+fmt(G.genTotal)+' runs judged',judgedShare(G),u>=.5?fmt(u)+' a second go unjudged and count for nothing':'every run is judged',u>=.5,papers);}
    if($('cC')){const a=asking(G),short=a>G.compute;head(fmt(a)+' of '+fmt(G.compute)+' compute in use',G.compute>0?a/G.compute:0,short?'asked for more than the racks give: agents and graders wait':fmt(G.compute-a)+' spare for agents and automated graders',short,rack);}
    if($('pP')){const short=G.eDemand>G.eSupply;head(fmt(G.eDemand)+' of '+fmt(G.eSupply)+' MW in use',G.eSupply>0?G.eDemand/G.eSupply:0,short?'short of power: racks slow down':fmt(G.eSupply-G.eDemand)+' MW spare',short,meter);}
    if($('wIO')){const short=G.wDemand>G.wSupply;head(fmt(G.wDemand)+' of '+fmt(G.wSupply)+' L/s in use',G.wSupply>0?G.wDemand/G.wSupply:0,short?'short of water: racks run hot and break':fmt(G.wSupply-G.wDemand)+' L/s spare',short,thermo);}
    if($('dS')){const dry=G.dNeed>G.dSupply&&s.data<=0;head(pct(1-G.mess)+' of the data is clean',1-G.mess,dry?'out of data: training waits':fmt(s.data)+' TB stored · the messy rest teaches cheating',dry,crates);}
    if($('gJ')){$('gQ').textContent=fmt(G.genTotal);const j=judgedShare(G)*G.genTotal;$('gJ').textContent=fmt(j);const u=Math.max(0,G.genTotal-j);$('gU').textContent=fmt(u);$('gU').style.color=u>0?'var(--bad)':'';$('gF').textContent=Math.round(G.f*100)+'%';
      $('gS').textContent='Verifier: '+TIERS[s.tier].name+', judging strength '+fmt(TIERS[s.tier].s)+'. Stronger judging catches more cheats.'+(u>0?' Unjudged runs count for nothing: hire graders or deploy automated ones.':'');}
    if($('cC')){$('cC').textContent=fmt(G.compute);$('cD').textContent=fmt(asking(G));$('cP').textContent=Math.round(G.powerEff*100)+'%';$('cE').textContent=Math.round(G.engEff*100)+'%';}
    if($('pP')){$('pP').textContent=fmt(G.eDemand)+' / '+fmt(G.eSupply);$('pG').textContent=s.gens+'/'+cap.gens(s);}
    if($('dS')){$('dS').textContent=fmt(s.data)+' TB';$('dIO').textContent=fmt(G.dSupply)+' / '+fmt(G.dNeed);$('dM').textContent=pct(G.mess);const syn=G.sd.reduce((a,d)=>a+(d?d.gen*d.synth:0),0),all=G.sd.reduce((a,d)=>a+(d?d.gen:0),0);$('dY').textContent=all?pct(syn/all):'0%';}
    if(id==='evals')updExamList();
    if($('wIO')){$('wIO').textContent=fmt(G.wDemand)+' / '+fmt(G.wSupply)+' L/s';$('wC').textContent=pct(G.coolEff);}
    if($('mBtn')){const todo=machineToBuild(s).map(k=>TK[k].name),tl=machineToLoop(s);$('mP').style.width=(machineRooms(s)?100:Math.min(90,G.looping/MACHINE_NEED*100))+'%';$('mN').textContent=G.looping+' of '+MACHINE_NEED;$('mT').textContent=todo.length?'still to build: '+todo[0]:tl>=0?'still to improve itself: '+TK[tl].name:G.looping<MACHINE_NEED?(MACHINE_NEED-G.looping)+' more to go':'every room it needs is ready';$<HTMLButtonElement>('mBtn').disabled=!can.has('mBtn');$('mBtn').textContent=todo.length&&G.looping>=MACHINE_EARLY?'Needs '+todo[0]+' built':tl>=0?'Needs '+TK[tl].name+' to improve itself':G.looping<MACHINE_NEED?'Needs more self-improving rooms':s.c.lt(MACHINE_COST)?'Needs $'+fmt(MACHINE_COST):!s.rv.machine?'Not yet · the hall is being made ready':'Build the Machine';}
    if($('mRing')){const e=$('mRing'),k=ringKey();if(e.dataset.k!==k){e.dataset.k=k;e.innerHTML=ring();}}
    if($('mRS')){
      {const m=rsiMax(s),n=(v: number)=>v<10?v.toFixed(1):fmt(Math.round(v));$('mRL').textContent='its checks are '+n(s.rsiS)+' times harder to cheat than when you switched it on · '+(s.rsiS<m*.999?Math.round((RSI.up-1)*100)+'% harder every '+RSI.every+' seconds, up to ×'+n(m)+' this era':'as strong as this era allows');}const x=(v: number)=>'×'+(v<10?v.toFixed(1):fmt(Math.round(v)));$('mRS').textContent=x(s.rsiS);$('mRX').textContent=x(rsiMax(s));}}
  if(sheet.type==='site'){const id=sheet.id!,b=$<HTMLButtonElement>('siteBtn'),cst=siteCost(id),ok=siteK(id)>=0?canBuild(s,siteK(id)):canRoom(s,id);b.disabled=!ok;b.textContent=siteLabel(id);}}
/** The automate button's label: the price only when a press takes it; otherwise why not, in its own words (principle 4).
   A full bar can always be pressed for its price: no step waits for a clock. */
export function autoLabel(k: number){const x=s.st[k],A=AUTO[x.auto],c=autoCost(x);
  return x.auto===0&&!s.rooms.servers?'Needs a server room first':x.auto===0&&s.racks<1?'Needs a rack in the server room':x.T.lt(A.T)?'Needs more progress here'
    :s.c.lt(c)?'Needs $'+fmt(c):'Automate · $'+fmt(c);}
/** A plot's build button: "Build it" with the price only when a press takes it. */
export function siteLabel(id: string){const cst=siteCost(id);
  return isBuilt(id)?(buildFx[id]!=null?'Being built':'Built'):siteWait(id)>0?'Not yet · '+opensIn(id):!siteOpen(s,id)?'Not yet · opens soon':s.c.lt(cst)?'Needs $'+fmt(cst):'Build it · $'+fmt(cst);}
$('sheet').addEventListener('click',e=>{const b=(e.target as HTMLElement).closest('button');if(!b)return;const id=b.id;
  if(b.dataset.u){const [uid,ks]=b.dataset.u.split('@'),k=ks!=null?+ks:undefined;if(buyMany(s,uid,k,+(b.dataset.n||1))){buzz(10);if(uid==='res')note('hire');if(uid==='graders')note('grader');syncPeople();sheet!.type==='st'?updSheet(derive(s)):openRoom(sheet!.id!);}return;}
  if(id==='aBtn'&&sheet&&sheet.type==='st'){if(doAuto(s,sheet.k!)){buzz([20,30,40]);mon[sheet.k!].flash=1.5;updReveals(derive(s));if(sheet.k===JOB_K&&s.st[JOB_K].auto>=3)closeSheet();else openStation(sheet.k!);}} // the last step in Mazes: the map shows what changes there (exam.ts)
  else if(id==='siteBtn'&&sheet&&sheet.type==='site'){const r=sheet.id!;const ok=siteK(r)>=0?build(s,siteK(r)):buildRoom(s,r);if(ok){buzz([20,30,40]);closeSheet();}}
  else if(id==='mBtn'){if(buildMachine(s)){buzz([30,40,60]);closeSheet();}}
  else if(id==='benchBtn'){if(ui.open){ui.open=false;renderBench();}else openBench();closeSheet();}
  else if(id==='mOk'){const cb=mcb;mcb=null;closeSheet();cb&&cb();}
  else if(id==='notesBtn')showNotes();else if(id==='statsBtn')showStats();else if(id==='resetBtn')confirmReset();});



/* ============ reveal ============ */
export let rvQuiet=true;export const hints: string[]=[];export let hintBusy=false;
/** `live`: says the hint again at the moment it shows, from the state then, or null if it no longer holds (a goal
   already built, a shortage over). A hint can wait seconds behind others, minutes of game time at ×20. */
export function hint(m: string,live?: ()=>string|null){m=said(m);if(live)hintLive.set(m,live);hints.push(m);pump();}
const hintLive=new Map<string,()=>string|null>();
/** The hint on screen last (the camera shows the room it is about while it shows: world.ts). */
export let hintUp='';
/** The last few hints toasted (one may wait behind a held toast while the next is pumped). */
const recentHints: string[]=[];export function isHint(m: string){return recentHints.includes(m);}
/** Whether a hint would interrupt the open sheet: it is about another room, or the sheet is one for reading (the menu, the record, the road, the notes). */
function reading(m: string){if(!sheet)return false;const id=sheet.type==='st'?siteId(sheet.k!):sheet.id;return !id||sheet.type==='menu'||roomIn(m)!==id;}
let pumpT: ReturnType<typeof setTimeout> | undefined,hintAsk: (()=>string|null) | undefined;
/** The hint on screen steps aside for a sheet, and comes back when it closes, if it still holds. `up`: the words on screen. */
export function hintAside(up: string): boolean{if(!hintUp||up!==hintUp)return false;if(hintAsk)hintLive.set(hintUp,hintAsk);hints.unshift(hintUp);hintUp='';clearTimeout(pumpT);hintBusy=false;pump();return true;}
/** Hints wait while this says so (the river's dock is open: one lay over the orange tag on a small phone). */
export const HUSH: {now: (()=>boolean) | null}={now:null};
export function pump(){if(hintBusy||!hints.length)return;if(storyUp()||examBusy()||HUSH.now?.()){hintBusy=true;pumpT=setTimeout(()=>{hintBusy=false;pump();},1000);return;}const at=sheet?hints.findIndex(h=>!reading(h)):0;if(at<0){hintBusy=true;pumpT=setTimeout(()=>{hintBusy=false;pump();},1000);return;} // a sheet is being read: a hint about anything else waits until it closes, and one about this sheet goes ahead of it
  let m=hints.splice(at,1)[0];const f=hintLive.get(m);if(f){hintLive.delete(m);const now=f();if(now==null){pump();return;}m=now;}hintAsk=f;hintBusy=true;hintUp=m;recentHints.push(hintUp);if(recentHints.length>6)recentHints.shift();toast(hintUp,false,4200);pumpT=setTimeout(()=>{hintBusy=false;pump();},4600);}
/** A save was loaded in place (Import save): take the lab as it stands, as a reload does. Beats, level-ups and shortage
 *  timers already belong to the loaded lab, so the next check marks them seen quietly instead of replaying every hint. */
export function quietReveals(){rvQuiet=true;for(const k in hinted)delete hinted[k];for(const k in lastLv)delete lastLv[k];for(const k in shortAt)delete shortAt[k];hints.length=0;hintLive.clear();}
export function reveal(k: string,cond: unknown,msg: string | null,nk?: string){if(s.rv[k]||!cond)return;s.rv[k]=true;if(!rvQuiet){if(msg)hint(msg);if(nk)note(nk);}}
/** What each automation step's first opening says, and the flag that it has (a tap on the hint opens the room). */
const AUTO_SEEN=['autoSeen','searchSeen','loopSeen'],AUTO_SAY=[(n: string)=>n+' can run itself now. Open '+n+' to put AI agents to work.',(n: string)=>n+' can choose its own experiments now: ×3 progress a run.',(n: string)=>n+' can improve its own training now.'];
export function updReveals(G: Derived){
  if(RULES.BEATS){for(const b of RULES.BEATS)if(s.rv[b.id]&&!hinted[b.id]){hinted[b.id]=true;if(!rvQuiet){if(b.hint)hint(b.hint);if(b.note)note(b.note);}}}else{
  reveal('money',s.rounds>=2||s.c.gte(40),'Real progress earns money. Tap the Mazes room to hire a researcher.','money');
  reveal('res',staff(s)>=1||s.rooms.servers,null);
  reveal('fake',G.gap>.03&&G.P.gt(5),'Some cheats fooled your graders. That\'s fake progress.');
  reveal('events',s.firstAuto!=null&&s.t-s.firstAuto>240,null);
}
  const chk=(id: string,k?: number)=>{const u=BUY[id],x=(u.st?s.st[k!]:null) as Station,key=keyOf(id,k);if(s.rv.ups[key]||!u.ok(s,x)||(u.era&&s.era<u.era))return;if(s.c.gte(u.cost(s,x).mul(.5))||(u.n&&u.n(s,x)>0)){s.rv.ups[key]=true;}};
  if(s.rv.fake&&!s.rv.chipsSeen){s.rv.chipsSeen=true;if(!rvQuiet)hint('Record: how real the lab has been so far. Tap it to see what is fake now.');}
  // the first time the researchers are tired, say why and how to spot them (Round 5b finding 4; the mark is drawn in people.ts)
  if(G.tired&&!s.rv.tiredSeen){s.rv.tiredSeen=true;if(!rvQuiet)hint('Chasing passed cheats tired the team. Researchers marked z work at '+Math.round(TIRED.work*100)+'% until they rest'+(s.rooms.break?'; the break room helps.':'.'));}
  // each automation step is said once, when a room can first take it: its bar is full and the button can be pressed for its price
  AUTO_SEEN.forEach((key,a)=>{if(s.rv[key])return;const x=built(s).find(x=>x.auto===a&&autoOpen(s,x));if(!x&&!built(s).some(x=>x.auto>a))return;
    s.rv[key]=true;if(!rvQuiet&&x&&!built(s).some(x=>x.auto>a))hint(AUTO_SAY[a](TK[x.k].name));});
  // the dots' two strengths, once, when the first outline shows (a new player never worked it out)
  if(!s.rv.dotSeen&&(RIVER?solidDot():faintDot())){s.rv.dotSeen=true;if(!rvQuiet)hint(RIVER?'A dot: something in that room is worth buying.':'A solid dot: something worth buying in that room. An outline: only small change.');}
  built(s).forEach(x=>['res','agents','desks'].forEach(id=>chk(id,x.k)));Object.keys(ROOMUPS).forEach(r=>ROOMUPS[r].forEach(id=>chk(id)));
  rvQuiet=false;}
export function vis(el: HTMLElement,on: boolean){const was=!el.classList.contains('hid');if(was===on)return;el.classList.toggle('hid',!on);if(on){el.classList.remove('rvl');void el.offsetWidth;el.classList.add('rvl');}}
export function unghost(el: HTMLElement,on: boolean){if(on&&el.classList.contains('ghost')){el.classList.remove('ghost');el.classList.add('rvl');}}



/* ============ HUD ============ */
/* The record chip: the real share since rooms began running themselves, which the ending reads. It is red under its
   limit. A tap explains it, with how much of what the lab claims now is fake (the "fake now" chip said that beside
   it until the cuts). */
const FAKE_RED=FAKE.red,FAKE_AUDIT=FAKE.audit;
/** A loss of honesty in words: "10 points", "1.1 points". */
const lost=(share: number)=>{const n=+(share*100).toFixed(1);return n+(n===1?' point':' points');};
/** The record's sheet: how real the lab has been and why it stands where it does, each number beside its limit, and how
 *  much of what it claims now is fake (the "fake now" chip's number, since the cuts). */
export function showChip(){setSheet({type:'menu'});const G=derive(s),r=record(s),row=(l: string,v: string,lim: string,bad: boolean)=>'<tr><td>'+l+'</td><td'+(bad?' style="color:var(--bad)"':'')+'>'+v+' <span style="color:var(--dim)">'+lim+'</span></td></tr>';
  // why it stands under the line, in plain words: what cheats passed cost, and which way what the lab makes now pulls it
  const w=recordWhy(s,G),red=w==='passed'||w==='falling',down=realNow(s,G)<runShare(s),said=[r.passLoss>0?'Cheats you passed cost '+lost(r.passLoss)+'.':'',!w?'':(w==='climbing'?'It started messy. ':'')+pct(realNow(s,G))+' of what it makes now is real, so this is '+(down&&w!=='climbing'?'falling: get more of its runs judged.':'climbing.')].filter(Boolean).join(' '),why=said?'<p class="why'+(red?' red':'')+'">'+said+'</p>':'';
  show('<button class="x" id="xBtn">✕</button><div class="k">your record</div><h2>Your lab has been '+pct(r.honesty)+' real</h2><p>'+(s.firstAuto==null?'Counting starts once a room runs itself. Until then only the cheats you pass on the bench count against it.':'The real share of the lab\'s progress since your rooms began running themselves, less a cut for the cheats you passed on the bench.')+' The ending reads it, and so do researchers: under '+pct(r.honestyMin)+' fewer of them want to work here.</p>'+why+'<table class="stats">'
    +row('Real',pct(r.honesty),'need '+pct(r.honestyMin)+'+',red)+row('Fake now',pct(G.gap),'audits above '+pct(FAKE_AUDIT),G.gap>FAKE_RED)+row('Cheats passed',pct(r.passRate),'max '+pct(r.passRateMax),r.passRate>r.passRateMax)+row('Audits',r.audits+'','max '+r.auditsMax,r.audits>r.auditsMax)+'</table>'
    +'<p class="done">Fake now is this moment: the share of what your rooms claim that came from cheats your graders passed. It earns nothing, and above '+pct(FAKE_AUDIT)+' auditors may walk in, wipe it off and pause the lab. Hire graders and catch cheats on the bench to keep it down.</p>');}
$('chipH').onclick=showChip;
export const pct=(x: number)=>Math.round(x*100)+'%';
export const lastLv: Record<number, number>={};
export function levelUps(G: Derived){built(s).forEach(x=>{const L=G.sd[x.k]!.level;if(lastLv[x.k]!=null&&L>lastLv[x.k]){mon[x.k].flash=2;mon[x.k].x=null;if(!rvQuiet&&L<=4)hint(TK[x.k].name+' reached level '+(L+1)+': harder problems.');}lastLv[x.k]=L;});}
const gts: Record<string, HTMLElement>={};document.querySelectorAll<HTMLElement>('.gt').forEach(b=>{gts[b.dataset.g!]=b;});
/** A gauge's tap area: gone while the gauge is off, so its neighbour in the column answers there. */
const tapOf=(id: string)=>gts[id];
// resource gauges: value, fill (0..1), warning
export function gauge(id: string,on: boolean,val: string,fill: number,warn: boolean,label?: string){const el=$(id);if(label!=null){const sp=el.querySelector('span')!;if(sp.textContent!==label)sp.textContent=label;}el.classList.toggle('off',!on);tapOf(id).classList.toggle('hid',!on);if(!on)return;el.classList.toggle('warn',!!warn);el.querySelector('b')!.textContent=val;{const tp=tapOf(id),say=tp.dataset.say||(tp.dataset.say=tp.getAttribute('aria-label')!),lb=say.replace(':',' '+val+(warn?', short':'')+':');if(tp.getAttribute('aria-label')!==lb)tp.setAttribute('aria-label',lb);}el.querySelector('u')!.style.width=Math.round(clamp(fill,0,1)*100)+'%';}
/** The room that fixes what gauge `id` shows: the room itself, or its plot while it isn't built. Staff: a training room with a
 *  free desk, the cheapest to hire in (its row says how many the talent pool has left), or the newest one. */
export function gaugeRoom(id: string): string {
  const at=(room: string)=>s.rooms[room]||siteOpen(s,room)?room:'servers';
  if(id==='rJ')return 'grading';if(id==='rD')return at('data');if(id==='rE')return at('power');if(id==='rW')return at('cooling');if(id==='rC')return 'servers';
  const st=built(s),free=st.filter(x=>x.res<cap.res(x));return siteId((free[0]||st[st.length-1]).k);}
$('resbar').addEventListener('click',e=>{const id=(e.target as HTMLElement).dataset.g;if(!id||$(id).classList.contains('off'))return;
  const r=gaugeRoom(id);if(siteK(r)<0&&!s.rooms[r]){if(siteOpen(s,r))openSite(r);else return;}else openRoom(r);buzz(8);});
export const shortAt: Record<string, number>={};
/** The kind of the shortage holding the lab back most right now, if any (the camera keeps its room in view: world.ts). */
export let shortNow: string | null=null;
export function short(kind: string,cond: unknown,msg: string,every=120){if(!cond){return;}const t=s.t;if(shortAt[kind]!=null&&t-shortAt[kind]<every)return;shortAt[kind]=t;hint(msg,RULES.shortages?()=>shortMsg(kind):undefined);}
/** The rules' words for a shortage of this kind now, or null if it has passed. */
function shortMsg(kind: string){const e=RULES.shortages?.(s,derive(s),TK.map(t=>t.name)).find(x=>x.kind===kind);return e?e.msg:null;}
/** Compute asked for: the AI agents' and the automated graders' (the gauge and the server room's sheet both say it). */
export const asking=(G: Derived)=>G.demand+(s.bots||0);
export function updGauges(G: Derived){const H=RULES.hudShown?RULES.hudShown(s):null,on=(k: string,old: boolean)=>H?!!H.gauges[k]:old;const jf=G.genTotal>0?G.sd.reduce((a: number,d: StationDerived | null)=>a+(d?d.judged:0),0)/G.genTotal:1;
  gauge('rJ',on('rJ',true),pct(jf),jf,jf<.5);
  {const a=fmt(asking(G)),have=fmt(G.compute);gauge('rC',on('rC',!!s.rooms.servers),a+'/'+have,G.compute?asking(G)/G.compute:0,asking(G)>G.compute&&a!==have);} // the server room's own two numbers, red only when the first is the larger
  {const tp=talent(s),pay='·$'+fmt(G.wages+G.upkeep)+'/s';
    gauge('rS',on('rS',true),tp.hired+'/'+tp.cap+pay,tp.cap>0?tp.hired/tp.cap:0,s.unpaid>0,s.unpaid>0?'unpaid':'staff');
    // the talent cap turns red while fake progress is shrinking the pool
    const b=$('rS').querySelector('b')!,want=tp.mult<1?'<em class="capbad">'+tp.cap+'</em>':'';
    if(want){const h=tp.hired+'/'+want+pay;if(b.innerHTML!==h)b.innerHTML=h;}}
  const dOn=!!s.rooms.data||G.dNeed>G.dSupply*.6,df=G.dCap?s.data/G.dCap:1,drain=G.dNeed>G.dSupply;
  gauge('rD',on('rD',dOn),s.data<.5&&drain?'empty':fmt(s.data)+' TB'+(drain?' ▾':' ▴'),df,G.dataEff<1||(drain&&df<.15));
  gauge('rE',on('rE',s.racks>0),fmt(G.eDemand)+'/'+fmt(G.eSupply),G.eSupply?G.eDemand/G.eSupply:0,logic.powerShort(G));
  gauge('rW',on('rW',s.racks>0),fmt(G.wDemand)+'/'+fmt(G.wSupply),G.wSupply?G.wDemand/G.wSupply:0,G.coolEff<1);
  // say what is holding the lab back, once in a while
  if(RULES.shortages&&!s.ended){const all=RULES.shortages(s,G,TK.map(t=>t.name)),top=all[0];shortNow=top?top.kind:null;const st=nextStep(G),one=tagUp(G),h0=nextHint(all.filter(e=>!(one&&e.kind==='goal')&&!(RIVER&&e.kind==='slip')&&!besidePlot(e.msg)),shortAt,s.t) /* on the river judging that slips is said by the slip at grading's door, and once is enough */,h=h0&&st?.kind===h0.kind?null:h0; // before the first room runs itself the road's row says a shortage's advice in the hint's own words, so that hint is not shown too (one whose advice names no room shows as usual)
    if(one&&hintUp&&hintUp===toastNow()&&hintUp===goalSaid)dropToast(); // a goal still up when the tag comes gives way to it
    if(h)hint(h.msg,()=>{const m=shortMsg(h.kind);if(!m||besidePlot(m))return null;if(h.kind!=='goal')return m;return tagUp(derive(s))?null:goalSaid=m;});}else shortNow=null; // the most urgent off its pause: a quieter hint gets its turn (round 9, finding 1)
  if(s.firstAuto!=null&&!s.ended){
    if(!RULES.shortages){short('data',G.dataEff<1,s.rooms.data?'Out of data: training is starved. License datasets or hire curators in the data archive.':'Out of data: training is starved. Build a data archive.');
    short('energy',logic.powerShort(G),s.rooms.power?'Not enough energy: racks are throttled. Add generators in the power room.':'Not enough energy: racks are throttled. Build a power room.');
    short('water',G.coolEff<1,s.rooms.cooling?'Racks are overheating. Add chillers in the cooling plant.':'Racks are overheating. Build a cooling plant.');
    short('judge',jf<.45&&s.t>600,'Grading can\'t keep up: most runs go unchecked. Hire graders or adopt a better verifier.');
    short('compute',G.computeRatio<1,'Agents are waiting for compute. Install more server racks.');}
    if(G.powerEff<1)note('fieldEnergy');if(G.coolEff<1)note('fieldWater');if(s.crawlers)note('fieldCrawl');if(s.audits>=1)note('fieldList');}}
export const TRACK=['train','automate','self-improve','machine','omega'];
/** How far along the road the lab is: the last step reached. */
export function roadAt(G: Derived){const reached=[true,s.firstAuto!=null,G.looping>=1,s.machine>0,s.ended];let cur=0;reached.forEach((r,i)=>{if(r)cur=i;});return cur;}
/** The road: five marks and one name, the step ahead (the era, once the Machine stands). A tap lays the whole road out. */
/** The step ahead in plain words, before the first room runs itself: a buy, where it is made (a room, a plot, the
 *  bench) and the button that makes it. A short ladder read from the state: no rule of its own; a shortage's own
 *  advice comes first, in the hint's words, so the row and a hint never say two things (the hint waits meanwhile). */
export interface Step { long: string; short: string; at: string; btn?: string; need?: number; kind?: string }
/** The map's side of a step's tap: the room a sentence names, and going there. world.ts sets both, and may load before
 *  this file has run (the two import each other), so they are kept on the function, which exists from the start. */
type Ways={named?: (m: string)=>string | null;go?: (id: string)=>boolean | void;plot?: ()=>string | null};
export function setStepWays(named: (m: string)=>string | null,go: (id: string)=>boolean | void,plot: ()=>string | null){const w=setStepWays as Ways;w.named=named;w.go=go;w.plot=plot;}
/** On the river nothing points two ways at once (the founder, 24 Dec 2026): while a plot has the view, the hint line names that plot or says nothing. */
export const besidePlot=(m: string)=>{const at=RIVER?(setStepWays as Ways).plot?.():null;return !!at&&roomIn(m)!==at;};
const roomIn=(m: string)=>(setStepWays as Ways).named?.(m)??null,goTo=(id: string)=>{const g=(setStepWays as Ways).go;if(g)g(id);if(id==='office'){if(!ui.open)openBench();return;}
  const k=siteK(id),has=!!sheet&&(isBuilt(id)?(k>=0?sheet.type==='st'&&sheet.k===k:sheet.type==='room'&&sheet.id===id):sheet.type==='site'&&sheet.id===id);
  if(!has){if(isBuilt(id))openRoom(id);else openSite(id);}} // the map looks at the place and opens its sheet; where it could not (not drawn yet, or still going up), the sheet opens all the same: the words always land on their button;
export function earlyStep(G: Derived): Step {const x=s.st[0],p=(c: Parameters<typeof fmt>[0])=>', $'+fmt(c);
  const near=(c: ReturnType<typeof BUY.res.cost>)=>s.c.add(G.income.mul(60)).gte(c); // never a buy a minute's income won't reach while a nearer step exists
  const press=(u: string,k: number | undefined,one: string)=>{const by=bulk(s,u,k,G);return (by.n>1?MANY[u](by.n):one)+p(by.cost);}; // all that one press buys
  const hire=(why: string): Step=>BUY.res.ok(s,x)&&near(BUY.res.cost(s,x))?{long:press('res',0,'hire another researcher')+' ('+x.res+' of '+cap.res(x)+')',short:'hire',at:'s0',btn:'u_res@0'}
    :s.rv.ups['desks@0']&&BUY.desks.ok(s,x)&&near(BUY.desks.cost(s,x))?{long:'expand Mazes'+p(BUY.desks.cost(s,x))+': 2 more desks',short:'expand Mazes',at:'s0',btn:'u_desks@0'}:{long:why,short:'train Mazes',at:'s0'};
  {const sh=shortStep(G);if(sh)return sh;}
  if(!s.rv.money)return {long:'call the cards on the bench',short:'the bench',at:'office',btn:'bReal'};
  if(!x.res)return {long:press('res',0,'hire a researcher'),short:'hire',at:'s0',btn:'u_res@0'};
  if(s.rv.graders&&!s.graders)return {long:press('graders',undefined,'hire a grader'),short:'a grader',at:'grading',btn:'u_graders'};
  if(!s.rooms.servers){const need=15; // ROOMS.servers.need: Mazes at 15, then its plot's turn to open
    return siteOpen(s,'servers')?{long:'build the server room'+p(siteCost('servers')),short:'server room',at:'servers',btn:'siteBtn'}:x.T.lt(need)?{...hire('Mazes must reach '+need+': now '+fmt(x.T)),need}:(w=>({...hire(''),...(hire('').btn?{}:{long:'server room\'s plot opens '+(w>1?'in about '+clock(w):'in a moment'),short:'server room',at:'s0'})}))(logic.REVEAL_GAP-(s.t-(typeof s.rv.last==='number'?s.rv.last:-1e9)));}
  if(!s.racks)return {long:press('racks',undefined,'install a server rack'),short:'a rack',at:'servers',btn:'u_racks'};
  const need=AUTO[0].T;if(x.T.lt(need))return {...hire('Mazes must reach '+fmt(need)+': now '+fmt(x.T)),need};
  return autoOpen(s,x)?{long:'automate Mazes\' work'+p(autoCost(x)),short:'automate',at:'s0',btn:'aBtn'}:{long:'spare compute for Mazes: a rack or an engineer',short:'compute',at:'servers'};}
/** The line's calm: how many seconds of income it will wait for an automation or a plot before naming a smaller buy. */
const LINE={save:90};let held='';
/** Whether the road's row names a buy: from the first minute until a room improves itself. */
const lineOn=()=>!s.ended&&!s.machine&&!s.st.some(x=>x.built&&x.auto>=3);
/** The step once a room runs itself, until one improves itself. It is read from what the map shows: a shortage's advice (the hint's own
 *  words), an automation that can be pressed, a plot for sale, then the dearest row that brings the lab anything (brings(), offers.ts), however small beside the money. With
 *  nothing in reach it names the nearest of those to save for, with its price; the tap always lands on that button. */
/** A row as the line names it: what one press of its button buys, all of it, and the price of that. */
function priced(u: string,k: number | undefined,G: Derived){const by=bulk(s,u,k,G),nm=BUY[u].name,n=typeof nm==='function'?nm(s):nm;return {c:by.cost,n:by.n>1?MANY[u](by.n):n[0].toLowerCase()+n.slice(1)};}
/** The same for a press that buys several (bulk(): fives, tens and what is left of a ten), for every row that sells so. */
export const MANY: Record<string,(n: number)=>string>={res:n=>'hire '+n+' researchers',agents:n=>'deploy '+n+' AI agents',desks:n=>'expand the room '+n+' times',graders:n=>'hire '+n+' graders',bots:n=>n+' automated graders',
  racks:n=>'install '+n+' server racks',engineers:n=>'hire '+n+' engineers',gens:n=>'add '+n+' generators',chillers:n=>'install '+n+' chillers',recyc:n=>'add '+n+' water loops',curators:n=>'hire '+n+' data curators',license:n=>'license '+n+' datasets',crawler:n=>'run '+n+' web crawlers',
  ...Object.fromEntries(Object.entries({gradingRoom:'grading office',serverRoom:'server room',powerRoom:'power room',dataRoom:'archive',coolRoom:'cooling plant'}).map(([u,r])=>[u,(n: number)=>'expand the '+r+' '+n+' times']))};
const autoStep=(x: Station): Step=>{const n=TK[x.k].name,c='$'+fmt(autoCost(x));return {long:'automate '+n+'\'s '+AUTO[x.auto].job.toLowerCase()+', '+c,short:'automate '+n+' '+c,at:siteId(x.k),btn:'aBtn'};};
/** The cheapest room whose next automation step can be pressed now. */
const autoNow=(): Station | undefined=>built(s).filter(x=>autoOpen(s,x)&&logic.canAuto(s,x.k)).sort((a,b)=>autoCost(a)-autoCost(b))[0];
function laterStep(G: Derived): Step {const p=(c: Parameters<typeof fmt>[0])=>', $'+fmt(c),low=(n: string)=>n[0].toLowerCase()+n.slice(1),num=(c: Parameters<typeof toNum>[0])=>toNum(c);
  const sh=shortStep(G);if(sh)return sh;
  type C={step: Step;cost: number;ok: boolean;rank: number};const cs: C[]=[];
  for(const x of built(s))if(autoOpen(s,x)){const c=autoCost(x);cs.push({cost:c,ok:logic.canAuto(s,x.k),rank:0,step:autoStep(x)});}
  for(const id of [...s.st.map((_,k)=>siteId(k)),...Object.keys(ROOMS)])if(!isBuilt(id)&&siteOpen(s,id)){const c=num(siteCost(id)),n=roomName(id);cs.push({cost:c,ok:s.c.gte(c),rank:1,step:{long:'build '+(siteK(id)>=0?n:'the '+low(n))+p(c),short:'build '+n+' $'+fmt(c),at:id,btn:'siteBtn'}});}
  const L=look(s,G);for(const id of [...built(s).map(x=>siteId(x.k)),...Object.keys(ROOMS).filter(r=>s.rooms[r])])for(const o of offers(s,id,L))if(o.button.startsWith('u_')){const [u,ks]=o.button.slice(2).split('@'),k=ks==null?undefined:+ks;if(!brings(s,L,u,k))continue;const {c,n}=priced(u,k,G);
    cs.push({cost:num(c),ok:true,rank:2,step:{long:roomName(id)+': '+n+p(c),short:n+' $'+fmt(c),at:id,btn:o.button}});}
  // a calm line (the founder, 23 Dec 2026): an automation that can be pressed always speaks; otherwise the line keeps to what it named until that is bought.
  // A new choice is a plot that can be paid for, else saving for an automation or plot that LINE.save seconds of income will reach, else the
  // dearest row that brings anything, whatever its share of the money (the founder, 25 Dec 2026: under a floor of 15% of it, the agents a room learns from were never named to one who pauses), else saving for the nearest automation or plot
  const save=(c: C): Step=>({...c.step,long:'save for: '+c.step.long,short:'save: '+c.step.short.replace(/^(automate|build) /,'')}),key=(c: C)=>c.step.at+'|'+c.step.btn+'|'+c.cost; // its price is part of what was named: once bought, the next one is a new choice
  const auto=cs.filter(c=>c.ok&&c.rank===0).sort((a,b)=>a.cost-b.cost)[0];if(auto){held='';return auto.step;}
  const kept=cs.find(c=>key(c)===held);if(kept)return kept.ok?kept.step:save(kept);
  const big=cs.filter(c=>c.rank<2),plot=big.filter(c=>c.ok).sort((a,b)=>a.cost-b.cost)[0],reach=num(s.c)+Math.max(0,num(G.income))*LINE.save,soon=big.filter(c=>!c.ok&&c.cost<=reach).sort((a,b)=>a.cost-b.cost)[0];
  const row=cs.filter(c=>c.rank===2).sort((a,b)=>b.cost-a.cost)[0],far=big.sort((a,b)=>a.cost-b.cost)[0],pick=plot||soon||row||far; // with nothing big within reach the lab still has to grow: the dearest row, before saving for what is far
  if(pick){held=pick===far?'':key(pick);return pick.ok?pick.step:save(pick);}
  const x=built(s).filter(q=>q.auto<3).sort((a,b)=>num(a.T)/AUTO[a.auto].T-num(b.T)/AUTO[b.auto].T).pop(); // nothing for sale: the room nearest its next step, and the number it must reach
  if(x)return {long:TK[x.k].name+' must reach '+fmt(AUTO[x.auto].T)+': now '+fmt(x.T),short:TK[x.k].name+' to '+fmt(AUTO[x.auto].T),at:siteId(x.k),btn:'aBtn',need:AUTO[x.auto].T};
  return {long:'call the cards on the bench',short:'the bench',at:'office'};}
/** A shortage's advice as a step, in the hint's own words, when it names a room. */
function shortStep(G: Derived): Step | null {const sh=RULES.shortages?RULES.shortages(s,G,TK.map(t=>t.name)).find(e=>e.kind!=='goal'):null;if(!sh)return null;
  const id=roomIn(sh.msg),buy=(sh as { buy?: string }).buy,p=(c: Parameters<typeof fmt>[0])=>', $'+fmt(c),low=(n: string)=>n[0].toLowerCase()+n.slice(1);
  const sv=(ok: boolean,st: Step): Step=>ok?st:{...st,long:'save for: '+st.long,short:'save: '+st.short}; // not yet paid for: the line says so, as it does for every other buy
  if(id&&!isBuilt(id)&&siteOpen(s,id)){const n=roomName(id);return sv(s.c.gte(siteCost(id)),{long:'build the '+low(n)+p(siteCost(id)),short:n+' $'+fmt(siteCost(id)),at:id,btn:'siteBtn',kind:sh.kind});} // the room the shortage asks for, as its plot's own button
  const rid=buy?Object.keys(ROOMUPS).find(r=>ROOMUPS[r].includes(buy!)&&isBuilt(r)):undefined;
  if(rid){const {c,n}=priced(buy!,undefined,G);return sv(s.c.gte(c),{long:roomName(rid)+': '+n+p(c),short:n+' $'+fmt(c),at:rid,btn:'u_'+buy,kind:sh.kind});} // the row the hint names
  return null;} // advice that is not a buy ("deploy fewer agents") stays a hint: the line names only what can be pressed, and never waits on what cannot
export const nextStep=(G: Derived): Step | null=>!lineOn()?null:s.firstAuto==null?earlyStep(G):laterStep(G);
/** What the orange tag names (tag.ts, on the river): the line's own step, and once the line is done (the first room improves itself) the two things that always speak: a shortage's
 *  advice, if that is a buy, and a room that can be automated now (the founder, 24 Dec 2026). */
export const tagStep=(G: Derived): Step | null=>{if(s.ended)return null;if(lineOn())return nextStep(G);const sh=shortStep(G);if(sh)return sh;const x=autoNow();return x?autoStep(x):null;};
/** On the river: the orange tag names a buy, so the hint line names no goal beside it (the coordinator, 24 Dec 2026: the lab pointed two ways at once). */
function tagUp(G: Derived): boolean {if(!RIVER)return false;const n=tagStep(G);return !!n&&!!tagOf(n,stepCost(n,G),G);}
let goalSaid: string | null='';
/** What a step's button costs now, or null if it buys nothing. */
export function stepCost(n: Step,G: Derived): Decimal | null {const b=n.btn,k=siteK(n.at);if(b==='aBtn')return k>=0&&s.st[k].auto<3?D(autoCost(s.st[k])):null;if(b==='siteBtn')return D(siteCost(n.at));return b?.startsWith('u_')?D(priced(b.slice(2).split('@')[0],k>=0?k:undefined,G).c):null;}
/** Presses a step's button from outside its sheet (the dock, dock.ts): the same buy, sounds and notes as the row's own. False: it can't be bought now. */
export function pressStep(n: Step,G: Derived): boolean {const b=n.btn,k=siteK(n.at);let ok=false;
  if(b==='aBtn'){ok=doAuto(s,k);if(ok){buzz([20,30,40]);mon[k].flash=1.5;updReveals(derive(s));}}
  else if(b==='siteBtn'){ok=k>=0?build(s,k):buildRoom(s,n.at);if(ok)buzz([20,30,40]);}
  else if(b?.startsWith('u_')){const [u,ks]=b.slice(2).split('@'),at=ks==null?undefined:+ks;s.rv.ups[b.slice(2)]=true;ok=buyMany(s,u,at,bulk(s,u,at,G).n)>0;if(ok){buzz(10);if(u==='res')note('hire');if(u==='graders')note('grader');syncPeople();}}
  return ok;}
/** What a step's buy is called and does, in its own row's words. */
export function stepSays(n: Step,G: Derived): [string, string] {const b=n.btn,k=siteK(n.at);
  if(b==='aBtn'){const a=AUTO[s.st[k].auto];return [a.job==='Loop'?'Let it improve itself':'Automate the '+a.job.toLowerCase(),a.blurb];}
  if(b==='siteBtn')return ['Build '+(k>=0?roomName(n.at):'the '+roomName(n.at).toLowerCase()),siteSays(n.at)];
  const [u,ks]=b!.slice(2).split('@'),pool=u==='res'?logic.talent(s):null,x=(ks==null?null:s.st[+ks]) as Station,by=bulk(s,u,ks==null?undefined:+ks,G),U=BUY[u],nm=typeof U.name==='function'?U.name(s):U.name;return [nm+(by.n>1?' ×'+by.n:''),pool&&pool.hired<pool.cap?'Trains here and picks better experiments. Wage $'+logic.WAGE.res+' a second. '+pool.hired+' of '+pool.cap+' hired.':U.desc(s,x,(ks==null?null:G.sd[+ks]) as StationDerived)];} // a hire's own row says more than the dock has lines for
let stepNow: Step | null=null;
/** Where the "next:" line leads, when what it names can be bought now: the river's badge leads there first (world.ts). */
export function stepBuy(): string | null {if(led.of!==stepNow){led.of=stepNow;led.to=leads(stepNow);}return led.to;}
const led: { of: Step | null; to: string | null }={of:null,to:null}; // worked out once for each step: the badge asks every frame
/** What comes in fives is payable when all five are. */
function leads(st: Step | null): string | null {const b=st?.btn;if(!st||!b)return null;const k=siteK(st.at)>=0?siteK(st.at):undefined;
  if(b==='siteBtn')return !isBuilt(st.at)&&s.c.gte(siteCost(st.at))?st.at:null;if(b==='aBtn')return k!=null&&logic.canAuto(s,k)?st.at:null;if(!b.startsWith('u_'))return null;const u=b.slice(2).split('@')[0];if(!BUY[u])return null;
  return s.c.lt(bulk(s,u,k).cost)?null:st.at;}
/** On the river the row says only what is being saved for, and only that: what can be bought has its tag, its price or its sign (the founder, 25 Dec 2026). */
function saving(n: Step | null): { long: string; short: string } | null {if(!n?.btn||!n.long.startsWith('save for: ')||n.need!=null)return null;const c=n.long.split(', $'),w=n.btn==='siteBtn'?roomName(n.at):c[0].slice(10);return {long:'save for: '+w+' $'+c[1],short:'save: '+w+' $'+c[1]};}
const TL_W=108,TL_CH=6.62; // the words' own box, and a letter's width in the mono face at the small size
export function updTrack(G: Derived){const cur=roadAt(G),bank=document.getElementById('bankBtn')?.style.visibility==='visible',chip=!$('chipH').classList.contains('hid'),memo=updTrack as { k?: string };
  stepNow=nextStep(G);const st=RIVER?saving(stepNow):stepNow,k=cur+'|'+(s.ended?'o':s.machine?s.era:st?st.long+'|'+st.short:'')+'|'+bank+chip+innerWidth;
  if(memo.k===k)return;memo.k=k;
  // the words keep their box (the row never changes); while the bank's slot is empty they may run over it, as far as the record's chip or the row's end, and the fullest wording that fits there is the one shown
  let lbl=s.ended?'omega':s.machine?ERAS[s.era].name.toLowerCase():'→ '+TRACK[cur+1],wide=false;
  if(st){const x0=$('track').getBoundingClientRect().left+74,end=bank?x0+TL_W:(chip?$('chipH').getBoundingClientRect().left:$('road').getBoundingClientRect().right)-6,n=Math.floor((end-x0)/TL_CH);
    lbl=(RIVER?[st.long,st.short]:['next: '+st.long,st.long,'→ '+st.short,st.short]).find(w=>w.length<=n)||st.short;wide=!bank&&lbl.length*TL_CH>TL_W;}
  $('road').classList.toggle('wide',wide);
  $('track').innerHTML='<span class="dots">'+TRACK.map((n,i)=>'<i class="tn'+(i<cur?' done':i===cur?' cur':'')+(i===4?' goal':'')+'"></i>').join('')+'</span><span class="tl">'+lbl+'</span>';
  $('track').setAttribute('aria-label','The road: '+TRACK[cur]+', step '+(cur+1)+' of '+TRACK.length);}
const ROAD: [string, string][]=[['Train','Researchers run the model by hand, and you judge what it did.'],['Automate','AI agents do a room\'s work. It takes a server room, a rack and a full bar.'],['Self-improve','A room picks its own experiments, then improves its own training.'],['The Machine','One model that does every task, improves every room, and improves itself. It needs '+MACHINE_NEED+' rooms that improve themselves.'],['Omega','The last era. The ending reads your record.']];
/** The road's sheet: every step reached, the one ahead in full, and the rest unnamed until they are near (reveal slowly). */
export function showRoad(){setSheet({type:'menu'});const cur=roadAt(derive(s));
  show('<button class="x" id="xBtn">✕</button><div class="k">the road</div><h2>'+(s.ended?'Omega':'Next: '+ROAD[Math.min(4,cur+1)][0].toLowerCase())+'</h2><div class="rd">'+ROAD.map(([n,d],i)=>{const near=i<=cur+1||i===4;return '<div class="rs'+(i<cur?' done':i===cur?' cur':'')+(i===4?' goal':'')+'"><i class="tn'+(i<cur?' done':i===cur?' cur':'')+(i===4?' goal':'')+'"></i><b>'+(near?n:'?')+(i<cur||(i===cur&&s.ended)?' ✓':i===cur?' · now':'')+'</b><span>'+(i<=cur+1?d:i===4?'The end of the road.':'Not in sight yet.')+'</span></div>';}).join('')+'</div>');}
// the marks lay the road out; the words, while they name a step, go where it is made (a row the words name is on its sheet from then on, even one that would have waited for the money to be near)
/** Whether a tap on the row is on its words, or in the space over them: read from where it fell. The row's taller tap area lies over the words whenever the bank or the record shows, so the tap's target was the row, and the words opened the road (the founder, 24 Dec 2026). */
const onWords=(e: MouseEvent)=>{const t=e.target as HTMLElement,w=document.querySelector('#track .tl');return !!t.closest('.tl')||e.detail>0&&!!w&&e.clientX>=w.getBoundingClientRect().left-3;}; // detail 0: pressed from the keyboard, with no place
$('track').onclick=e=>{const st=RIVER?null:stepNow; /* on the river the orange tag says the next step (dock.ts), and the row is the road's alone */if(st&&onWords(e)){buzz(8);if(st.btn?.startsWith('u_'))s.rv.ups[st.btn.slice(2)]=true;goTo(st.at);}else showRoad();};
export function updUI(G: Derived){updReveals(G);levelUps(G);
  if(RULES.takeToast){const m=RULES.takeToast(s);if(m)hint(m);} // milestone toasts, one at a time through the hint queue (visuals.md, V1)
  $('T').textContent=fmt(G.T);if(G.boost>1)$('T').dataset.x=times(G.boost)+'\n'+clock(boostLeft(s));else delete $('T').dataset.x;$('tRate').textContent='+'+fmtBeside(G.realRate,G.T)+'/s';$('C').textContent='$'+fmt(s.c);const inc=$('inc');inc.textContent=s.pause>0?'paused':(G.income.gte(0)?'+':'')+fmtBeside(G.income,s.c)+'/s';inc.classList.toggle('neg',G.income.lt(0)||s.pause>0);
  const H=RULES.hudShown?RULES.hudShown(s):{money:!!s.rv.money,track:!!s.rv.money,resbar:!!s.rv.res,fake:!!s.rv.fake};
  vis($('compBox'),H.money);vis($('chipH'),H.fake);
  {const r=record(s),w=recordWhy(s,G);$('hon').textContent=(w==='climbing'?'↑':'')+pct(r.honesty);$('chipH').classList.toggle('bad',w==='passed'||w==='falling');}
  unghost($('track'),true);updTrack(G);unghost($('resbar'),H.resbar);
  updGauges(G);
  const rv=$('revBtn');vis(rv,!ui.open);const on=roundsOn(s),ready=roundReady(s),r=round,x=ready?examWaits(s):-1,say=!on?'grading bench':x>=0?'exam round\n'+TK[x].name:ready?'round ready':'round in '+clock(roundIn(s));rv.classList.toggle('ready',roundLit(s)&&!examBusy());rv.classList.toggle('two',x>=0);if(rv.textContent!==say)rv.textContent=say;
  $('bhint').textContent=!on||r?.free?'real or hack?':r?.wait?'between rounds':r?.practice?'practice · '+(ready?'a round is ready':'next round in '+clock(roundIn(s))):s.machine?'check the Machine\'s calls':'a round: right calls speed the lab';
  if(ready&&!ui.open&&!s.rv.roundTold&&s.t-s.firstAuto!>90&&!hintBusy&&!hints.length){ // the button says it already: every other hint goes first
    s.rv.roundTold=true;hint('The bench brings a round of three cards now and then. Each right call makes the whole lab learn faster for '+ROUND.each+' seconds.');}
  if(s.t>120||sheet)$('labhint').classList.add('hid'); // "tap a room": gone once one has been, or the lab is under way
  if(hintUp&&toastNow()===hintUp&&(HUSH.now?.()||sheet&&reading(hintUp))){dropToast();hintAside(hintUp);} // a sheet opened under a hint about something else: the hint steps aside and comes back when the sheet closes
  if(sheet)updSheet(G);}

// Checks make a room ready for its exam (built, improving itself at full depth, its cards called right) and read how it stands.
{const W=window as unknown as Record<string, unknown>;if(W.__test){W.__adv=(sec: number)=>{for(let i=0;i<sec;i++)logic.advance(s,1000);};W.__next=()=>{const n=stepNow;if(!n)return null;const c=stepCost(n,derive(s));return {...n,rich:c!=null&&s.c.gte(c)};};W.__shortMsgs=()=>RULES.shortages?RULES.shortages(s,derive(s),TK.map(t=>t.name)).filter(e=>e.kind!=='goal').map(e=>[e.kind,e.msg]):[];}if(W.__test)W.__examInfo=(k: number)=>exams(s)[k];if(W.__test)W.__examReady=(k: number)=>{const x=s.st[k],a=askOf(k);x.built=true;x.auto=3;if(x.T.lt(1e19)){x.T=D(1e19);x.P=D(1e19);}
  delete s.gradAt;(s.marks||(s.marks=[]))[k]=Array.from({length:a.cards},(_,i)=>({ok:i%3?1 as const:0 as const,hack:i%2?1 as const:0 as const}));return exams(s)[k];};}
/** Test hooks (window.__test): queue a hint, or a shortage's hint (with its live words), as the gauges do. */
if((window as unknown as { __test?: boolean }).__test)Object.assign(window,{__hint:hint,__news:toast,__note:note,__short:short,__shortMsg:shortMsg});
