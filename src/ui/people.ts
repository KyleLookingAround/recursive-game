// People and drones: who works where, why they walk (runs, results, flags, faults, data, coffee), and drawing them.
import { alpha } from './paint.ts';
import { HONEST, NS, ROOM_DEFS, built, cap, realShare, researchers, roles, staff } from '../sim/logic.ts';
import type { Derived } from '../sim/logic.ts';
import { rr } from './canvas.ts';
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { GATE_X, LAY, PLAN, TS, doorOf, placePt, siteId, siteK, spotsOf } from './layout.ts';
import { benchSeats, compOf } from './comps.ts';
import { isIn } from './lights.ts';
import { way, wayFrom } from './walks.ts';
import { KEEP, RIVER, keepSide, within } from '../river/plan.ts';
import { FIRST, HOMES, PER, STOP, VILLAGERS, comesBy, empty, doorWay, houseAt, houseOf, isKept, keep, outOf, placeOf, settle, staffNow, verge, wayIn } from '../river/village.ts';
import { clearRoad, expected, fetch, onlyThese, stepBus } from '../river/bus.ts';
import type { House } from '../river/village.ts';
import { ashore } from './once.ts';
import { DESK, NAME, PACE, PEOPLE, PLACE, whoAt, whoIs } from '../river/who.ts';
import type { Who } from '../river/who.ts';
import { clearLine, coming, send, stepRail } from '../river/railway.ts';
import type { Newcomer } from '../river/railway.ts';
import { rackX, rackY } from './racks.ts';
import { mon, nameAt } from './rooms.ts';
import { note } from './notes.ts';
import { PARK_X, inspectorArrive, inspectorBack } from './inspector.ts';
import { owed, queueEnd, setOnRun, stepTraffic, takeDropped } from './traffic.ts';
import { BAD, CR, CRI, DIM, GOOD, OR, OR2, WRONG, cpick, s } from './state.ts';
/* ---- people: everyone moves for a reason ---- */
/** A point in tile units. */
export type Pt = [number, number];
/** Someone in the lab. state: at their spot ('work'), walking a path ('walk'), or busy for t seconds ('act'). */
export interface Person {
  role: string; room: string; spot: number; skin: string; hair: string; x: number; y: number; path: Pt[]; state: 'work' | 'walk' | 'act'; t: number;
  carry: string | null; cur: string | null; bob: number; energy: number;
  dest?: string | null; then?: (() => void) | null; icon?: string | null; after?: (() => void) | null; leaving?: boolean;
  /** A researcher's job (roles(s)) and where it is done; absent for everyone else. */
  job?: string; jobRoom?: string; jobPt?: Pt;
  /** Walked by someone else's clock (state 'walk'): stepPeople leaves their position alone (a courier with an envelope: examroom.ts). */
  led?: boolean;
  /** Out on the campus, on the way to a seat or in it (outdoors.ts). */
  outside?: boolean;
  /** How they are drawn while busy, if not standing: a picture's name (named.ts). */
  pose?: string;
  /** Moving here: on the way from the train to their house. */
  moving?: boolean;
}
/** A delivery drone: flies to (tx, ty) with something, then calls then(). */
export interface Drone { x: number; y: number; tx: number; ty: number; carry: string; then?: () => void; done?: boolean; }
/** Floating text that rises and fades over t seconds. */
export interface Pop { x: number; y: number; txt: string; col: string; t: number; big?: boolean; /** who it goes along with */ on?: Person; }
/** A broken rack (index i), and whether an engineer is on the way. */
export interface Fault { i: number; taken: boolean; }
export const SKIN=[COL.skin1,COL.skin2,COL.skin3,COL.skin4,COL.skin5],HAIR=[COL.hairDark,COL.walnut,COL.blond,COL.black,COL.auburn,COL.silver];
export const SHIRT: Record<string, string>={you:COL.white,cur:COL.data,res:OR2,grader:COL.slate,eng:COL.steel,auditor:COL.suit,courier:COL.slate};
export const JOBNAME={paper:'carrying runs to grading',result:'bringing results back',flag:'taking a caught cheat to your desk',box:'installing a server for an AI agent',disk:'delivering training data',fix:'fixing a broken rack',coffee:'on a coffee break',case:'moving to the village',audit:'auditing the books'};
export let people: Person[]=[],drones: Drone[]=[],pops: Pop[]=[],faults: Fault[]=[],deskPile=0;
export function setPeople(v: Person[]){people=v;}
export function setDeskPile(n: number){deskPile=n;}
export const lastAgents: Record<number, number>={};export let auditors=0;
export function newPerson(role: string,room: string,spot: number,arrive: boolean){const p: Person={role,room,spot,skin:cpick(SKIN),hair:role==='auditor'?COL.ink:cpick(HAIR),x:0,y:0,path:[],state:'work',t:0,carry:null,cur:room,bob:CR()*6,energy:.5+CR()*.5};
  const sp=homeOf(p);if(arrive){if(RIVER){const d=role==='auditor'?0:deskId(role,room,spot);[p.x,p.y]=outOf(d)[0];if(opens(d))[p.x,p.y]=doorWay(HOMES[(placeOf(d)||0)%FIRST])[0];}else{p.x=GATE_X;p.y=-1.4;}p.cur=null;go(p,room,sp[0],sp[1],null,()=>{p.state='work';});}else{p.x=sp[0];p.y=sp[1];}
  return p;}
export function homeOf(p: Person): Pt {if(p.jobPt)return p.jobPt;const sp=spotsOf(p.room);return sp[p.spot]||[LAY[p.room].x+3,LAY[p.room].y+2];}
/** On the river: from the door p lives behind to the village street (village.ts). */
function homeWay(p: Person): Pt[] {return outOf(p.role==='auditor'?0:deskId(p.role,p.room,p.spot));}
/** Whether p is on the way between two rooms, out of both: `cur` is still the room they left. */
const between=(p: Person)=>{const r=p.cur&&LAY[p.cur];return p.state==='walk'&&!!r&&!(p.x>r.x-.1&&p.x<r.x+r.w+.1&&p.y>r.y-.1&&p.y<r.y+r.h+.1);};
/** The way from where p is to (tx, ty) in a room, or out to the road (room null): through doors, along hallways and paths (walks.ts). */
export function routeTo(p: Person,room: string | null,tx?: number,ty?: number): Pt[] {if(RIVER)return riverRoute(p,room,tx,ty);const pts: Pt[]=[];
  if(p.cur!==room||!room){const from=p.cur;if(from){const d=doorOf(from);pts.push([d.xIn,d.yIn]);}pts.push(...(from?way(from,room):wayFrom(p.x,p.y,room)));if(room){const d=doorOf(room);pts.push([d.xIn,d.yIn]);}}
  if(!room){pts.push([GATE_X,-1.6]);return pts;}
  pts.push([tx!,ty!]);return pts;}
/** The same on the river, where home is a door on the village street: out of it in the morning and in at it at dusk, or to the bus stop. Whoever turns round on the way goes on along the ways from there. */
function riverRoute(p: Person,room: string | null,tx?: number,ty?: number): Pt[] {const dry=ashore(p.x,p.y);if(dry){const z=dry[dry.length-1];return[...dry,...riverRoute({...p,x:z[0],y:z[1],cur:null},room,tx,ty)];}const from=between(p)?null:p.cur,pts: Pt[]=[],inner=(id: string): Pt=>{const d=doorOf(id);return[d.xIn,d.yIn];};
  if(room&&from===room)return[[tx!,ty!]]; if(from)pts.push(inner(from));
  if(room){const own=homeWay(p),k=own[own.length-1],home=!from&&Math.hypot(own[0][0]-p.x,own[0][1]-p.y)<.6; // from their own door: to the street first
    pts.push(...(home?own.slice(1):[]),...verge(keepSide(from?way(from,room):home?wayFrom(k[0],k[1],room):wayFrom(p.x,p.y,room),KEEP.people)),inner(room),[tx!,ty!]);return pts;}
  const own=homeWay(p).reverse(),[x,y]=own[0];let l: Pt[];
  if(from)l=wayFrom(x,y,from).reverse();else{l=wayFrom(p.x,p.y,null);const on=wayFrom(x,y,null).reverse();while(l.length>1&&on.length>1&&Math.hypot(l[l.length-2][0]-on[1][0],l[l.length-2][1]-on[1][1])<.3){l.pop();on.shift();}l=[...l,...on];} // by the gate, less what would be walked both ways
  pts.push(...verge(keepSide(l,KEEP.people)),...own);return pts;}
/** Rooms that have sent a paper off since they went up: on the river the view waits for a new room's first (world.ts). */
export const SENT=new Set<string>();export function sentFrom(room: string){SENT.add(room);AWAITED.delete(room);}
/** New rooms whose first paper the view is waiting for (the river): nobody there goes out for lunch or a rest before it is on its way. */
export const AWAITED=new Set<string>();
/** A room whose first paper the view is waiting for: it sets off as soon as somebody there can carry it. */
export function hurryFirst(room: string){AWAITED.add(room);const k=siteK(room);if(k>=0)acc[k]=Math.max(acc[k]||0,.98);}
// send a person somewhere with something, and do something on arrival
export function go(p: Person,room: string,tx: number,ty: number,carry: string | null,then: () => void){if(carry==='paper')sentFrom(p.jobRoom||p.room);p.path=routeTo(p,room,tx,ty);p.dest=room;p.carry=carry;p.then=then;p.state='walk';}
export function goHome(p: Person){const h=homeOf(p);go(p,p.jobRoom||p.room,h[0],h[1],null,()=>{p.state='work';p.carry=null;});}
export function act(p: Person,secs: number,icon: string | null,then: () => void){p.state='act';p.t=secs;p.icon=icon;p.after=then;}
export function idle(role: string,room?: string){const L=people.filter(p=>p.role===role&&p.state==='work'&&(!room||p.room===room)&&(!p.job||p.job==='runs'));return L.length?cpick(L):null;}
/** Words that rise from a spot and fade. `big`: news for the whole lab, 13 px on the screen whatever the zoom, on a dark tag. */
export function pop(x: number,y: number,txt: string,col: string,big=false){pops.push({x,y,txt,col,t:big?2.4:1.6,big});}
const inbox3=(id: string): Pt=>{const r=LAY[id],q=compOf(id).inbox!;return[r.x+q[0],r.y+q[1]];};
export function inboxPt(): Pt {if(PLAN.look3)return inbox3('grading');const r=LAY.grading;return[r.x+r.w-.9,r.y+r.h-.8];}
export function deskPt(): Pt {if(PLAN.look3)return inbox3('office');const r=LAY.office;return[r.x+1.6+.7,r.y+2.2];}
/** Where someone stands to work on rack i: in the 3D look, in front of one of the racks that stand in the room. */
export function rackPt(i: number): Pt {if(PLAN.look3){const R=compOf('servers').props.filter(q=>q[0]==='rack'),q=R[i%R.length],r=LAY.servers;return[r.x+q[1],r.y+q[2]+.2];}return[(rackX(i)+5.5)/TS,(rackY(i)+20)/TS];}
/** The hour on the player's clock (shifts and night follow it). */
export function clockHour(){const d=new Date();return d.getHours()+d.getMinutes()/60;}
const ROLES=['you','res','cur','grader','eng'];
/** A stable id per desk, so the same desk keeps the same shift whatever else is built. */
export function deskId(role: string,room: string,spot: number){const r=siteK(room)>=0?siteK(room):NS+['office','data','grading','servers'].indexOf(room);return role==='you'?0:1+ROLES.indexOf(role)*400+r*20+spot;}
/** People at work right now (the car park shows one car each), and everyone on the books. */
export let atWork=1,onBooks=1;let lastG: Derived | null=null;
export function sendHome(p: Person){const l=routeTo(p,null);p.leaving=true;p.state='walk';p.carry=null;p.path=l;p.dest=null;p.then=()=>{if(RIVER&&p.role!=='auditor'&&!houseOf(deskId(p.role,p.room,p.spot))){atStop.push(p);const n=atStop.length-1;act(p,1e9,null,()=>{});p.x=STOP[0]+.5-n%4*.45;p.y=STOP[1]-.05+(n>>2)%2*.3;return;}people=people.filter(q=>q!==p);};}
/** Whether the one at this desk is the first of a new training room, which has sent no paper yet: the view waits there for one (world.ts), so they come on foot from the first row at once, whatever house they have, and not by train or bus. */
function opens(desk: number | undefined){const d=desk==null?null:desksNow().find(q=>deskId(...q)===desk);return !!d&&d[0]==='res'&&!SENT.has(d[1])&&!people.some(p=>p.role==='res'&&p.room===d[1]&&!p.leaving);}
/** Who lives where on the river, brought up to date with the staff; those hired since who move here come by the next train. */
function hired(desks: number[]){const fresh=!people.length;if(fresh){empty();trades.clear();clearLine();clearRoad();atStop.length=0;}const was=staffNow(),n=staff(s);if(PEOPLE)for(const w of Object.keys(DESK) as Who[])keep(deskId(...DESK[w]),PLACE[w]);settle(desks,n);if(fresh||n<=was)return;
  const at=new Map(desks.map(d=>[placeOf(d),d])),who: Newcomer[]=[];for(let k=was;k<n;k++)if(comesBy(k)==='train'&&!opens(at.get(k)))who.push({place:k,desk:at.get(k)});if(who.length)send(who);}
const JOBS: Record<string, string>={res:'researcher',cur:'curator',grader:'grader',eng:'engineer'};
/** What those hired to desks that are not drawn do, by their place in the order of hiring: whichever kind of staff has most of its people still without a place. Kept while the page is open, so that nobody changes trade between two taps. */
const trades=new Map<number, string>();
function trade(n: number){const all: Record<string, number>={res:researchers(s),grader:s.graders,eng:s.engineers,cur:s.curators||0},at=new Set<number>();for(const d of desksNow()){if(d[0]==='you')continue;all[d[0]]--;at.add(placeOf(deskId(...d))!);}
  for(const [k,r] of trades)if(k>=n||at.has(k))trades.delete(k);else all[r]--;for(let k=0;k<n;k++)if(!at.has(k)&&!isKept(k)&&!trades.has(k)){const r=Object.keys(all).reduce((a,b)=>all[b]>all[a]?b:a);trades.set(k,r);all[r]--;}}
/** What a tap on a house of the river's village says: who lives there, and where they are. Where, only when both have a desk that is drawn. */
export function houseLine(h: House): string {const one=PEOPLE&&desksNow().find(d=>whoAt(...d)&&houseOf(deskId(...d))===h);if(one)return nameLine(h,NAME[whoAt(...one)!]);const i=HOMES.indexOf(h),n=Math.max(0,Math.min(PER,staffNow()-i*PER));if(!n)return VILLAGERS;
  trade(staffNow());const who=desksNow().filter(d=>d[0]!=='you'&&houseOf(deskId(...d))===h),jobs=Array.from({length:n},(_,j)=>{const k=i*PER+j,d=who.find(q=>placeOf(deskId(...q))===k);return JOBS[d?d[0]:trades.get(k)!];}),a=(j: string)=>(/^[aeiou]/.test(j)?'an ':'a ')+j,cap=(t: string)=>t[0].toUpperCase()+t.slice(1);
  const live=n===1?cap(a(jobs[0]))+' lives here'+(i<FIRST?', with somebody from the village.':'.'):(jobs[0]===jobs[1]?'Two '+jobs[0]+'s':cap(a(jobs[0]))+' and '+a(jobs[1]))+' live here.';
  if(who.length<n)return live;const key=(p: Person)=>p.role+p.room+p.spot,out=who.filter(d=>people.some(p=>!p.leaving&&key(p)===d[0]+d[1]+d[2])).length;return live+(out===n?n>1?' Both are at work.':' At work now.':out?' One is at home.':n>1?' Both are at home.':' At home now.');}
/** The same for the house of one of the three (who.ts): their name, and who else lives there. */
function nameLine(h: House,name: string): string {const i=HOMES.indexOf(h);trade(staffNow());for(let j=0;j<PER;j++){const k=i*PER+j;if(isKept(k))continue;const d=desksNow().find(q=>q[0]!=='you'&&placeOf(deskId(...q))===k),job=JOBS[d?d[0]:trades.get(k)||''];if(job)return name+' and '+(/^[aeiou]/.test(job)?'an ':'a ')+job+' live here.';}return name+' lives here, with somebody from the village.';}
/** Whether the one at this desk is on the way by train or bus; whoever lives out and is due is sent the bus. */
function brought(desk: number){if(coming(desk))return true;if(!people.length||houseOf(desk)||opens(desk))return false;fetch(desk);return expected(desk);}
/** Who waits at the bus stop to go home. */
const atStop: Person[]=[];
if((window as unknown as {__test?: boolean}).__test&&RIVER)Object.assign(window,{__stop:()=>atStop.length,__says:()=>HOMES.slice(0,FIRST).map(houseLine)});
/** The river's bus, moved on: it sets down who is due, by grading, and takes home who waits. */
export function stepOmnibus(dt: number){stepBus(dt,()=>atStop.length,(desk,i)=>{const d=desksNow().find(q=>deskId(...q)===desk);if(!d)return;note('firstBus');const p=newPerson(d[0],d[1],d[2],false);p.x=STOP[0]-.8+i%4*.5;p.y=STOP[1]-.35;p.cur=null;go(p,p.room,...homeOf(p),null,()=>{p.state='work';});people.push(p);},
  ()=>{const n=atStop.length;people=people.filter(p=>!atStop.includes(p));atStop.length=0;return n;});}
/** The river's train, moved on; whoever steps off walks to their new house with a suitcase, leaves it there, and goes to work if it is their hour. */
export function stepArrivals(dt: number){if(RIVER)stepRail(dt,(q,x,y)=>{const h=houseAt(q.place);if(!h)return;note('firstTrain');let role='res',room=siteId(0),spot=q.place;for(const d of desksNow())if(q.desk===deskId(...d))[role,room,spot]=d;
  const p=newPerson(role,room,spot,false),l=verge(wayIn(h)),gone=()=>{people=people.filter(o=>o!==p);};p.x=x;p.y=y;p.cur=null;p.state='walk';p.dest=null;p.carry='case';p.moving=true;p.path=l;if(q.desk==null)p.leaving=true;people.push(p);
  p.then=()=>{p.carry=null;p.moving=false;gone();if(q.desk!=null)syncPeople();};});}
/** The desks somebody is drawn at, as syncPeople last wanted them. */
let desksNow=(): [string, string, number][]=>[];
export function syncPeople(){const want: [string, string, number][]=[];
  want.push(['you','office',0]);
  const most=(id: string,n: number)=>PLAN.look3?Math.min(n,spotsOf(id).length):n; // the 3D look shows the staff a room has places for
  built(s).forEach(x=>{const n=most(siteId(x.k),Math.min(Math.max(x.res,ROOM_DEFS[x.k].hand&&!x.agents?1:0),cap.res(x)));for(let i=0;i<n;i++)want.push(['res',siteId(x.k),i]);});
  if(s.rooms.data)for(let i=0;i<most('data',Math.min(s.curators||0,9));i++)want.push(['cur','data',i]);
  for(let i=0;i<most('grading',PLAN.look3?Math.min(s.graders,6)+benchSeats(s.graders):Math.min(s.graders,15));i++)want.push(['grader','grading',i]);
  if(s.rooms.servers)for(let i=0;i<most('servers',Math.min(s.engineers,6));i++)want.push(['eng','servers',i]);
  desksNow=()=>want;if(RIVER)hired(want.map(([role,room,spot])=>deskId(role,room,spot)));
  if(RIVER)onlyThese(new Set(want.map(d=>deskId(...d))));
  // shifts: people come in from the car park and go home at the end of their day (looks only; rates use the staff count)
  const hour=clockHour(),total=want.length;let inN=0;
  const key=(p: Person)=>p.role+'|'+p.room+'|'+p.spot;const have=new Map<string, Person>(people.filter(p=>p.role!=='auditor'&&p.role!=='courier'&&!p.leaving).map(p=>[key(p),p]));const next=people.filter(p=>p.role==='auditor'||p.role==='courier'||p.leaving);
  want.forEach(([role,room,spot])=>{const w=whoAt(role,room,spot);if(w==='ines'&&people.some(p=>p.role==='courier'))return;/* she is out with the envelope */const k=role+'|'+room+'|'+spot,on=!!w||isIn(deskId(role,room,spot),Infinity,hour,0);if(on)inN++;
    if(have.has(k)){const p=have.get(k)!;have.delete(k);if(!on&&p.state!=='act'&&!p.carry&&!p.outside){sendHome(p);}next.push(p);}
    else if(on&&!(RIVER&&brought(deskId(role,room,spot))))next.push(newPerson(role,room,spot,people.length>0&&role!=='you'));});
  have.forEach(p=>{sendHome(p);next.push(p);});
  people=next;atWork=inN;onBooks=total;
  assignJobs();
  // a new AI agent means a new server unit to carry into that room
  built(s).forEach(x=>{const a=x.auto>=1?x.agents:0;if(lastAgents[x.k]!=null&&a>lastAgents[x.k])for(let i=0;i<Math.min(3,a-lastAgents[x.k]);i++)installJob(x.k);lastAgents[x.k]=a;});}
/* ---- researchers' jobs (roles(s)): each walks to where the job is, and only when it changes ---- */
/** The j-th place for someone who comes to room `id` to do a job, in the 3D look: null once they are all taken (the job is done from the desk). */
const guest=(id: string,j: number): [string, number, number] | null=>{const g=compOf(id).guests[j];if(!g)return null;const p=placePt(id,g);return[id,p[0],p[1]];};
const ROLE_SPOT3: Record<string, (k: number, j: number) => [string, number, number] | null>={
  grading:(k,j)=>guest('grading',j),curating:(k,j)=>s.rooms.data?guest('data',j):null,
  mentoring:(k,j)=>{const b=built(s),o=b.length>1?b[(b.findIndex(x=>x.k===k)+1)%b.length].k:k;return j?null:guest(siteId(o),0);}};
const ROLE_SPOT: Record<string, (k: number, j: number) => [string, number, number] | null>={
  grading:(k,j)=>{const r=LAY.grading;return['grading',r.x+.8+(j%6)*(r.w-1.6)/5,r.y+r.h-1.05];},
  curating:(k,j)=>s.rooms.data?['data',LAY.data.x+.9+(j%5)*1.05,LAY.data.y+LAY.data.h-2.3]:null,
  mentoring:(k,j)=>{const b=built(s),o=b.length>1?b[(b.findIndex(x=>x.k===k)+1)%b.length].k:k,r=LAY[siteId(o)];return[siteId(o),r.x+.6+(j%3)*.55,r.y+r.h-1.6];}};
const jobN: Record<string, number>={};
function assignJobs(){const list=roles(s),start: number[]=[];let i=0;for(const e of list){if(start[e.k]==null)start[e.k]=i;i++;}
  for(const k in jobN)jobN[k]=0;
  for(const p of people){if(p.role!=='res'||p.leaving||p.moving||whoIs(p))continue;const k=siteK(p.room),e=start[k]!=null?list[start[k]+p.spot]:null;
    const role=e&&e.k===k?e.role:'runs';let room=p.room,pt: Pt | undefined;
    if(role!=='runs'&&ROLE_SPOT[role]){const key=role+(role==='mentoring'?k:'');const j=jobN[key]=(jobN[key]||0)+1;const sp=(PLAN.look3?ROLE_SPOT3:ROLE_SPOT)[role](k,j-1);if(sp){room=sp[0];pt=[sp[1],sp[2]];}}
    const was=p.job;if(was===role&&p.jobRoom===room)continue;p.job=role;p.jobRoom=room;p.jobPt=pt;
    if(was===undefined&&p.state!=='walk'){const h=homeOf(p);p.x=h[0];p.y=h[1];p.cur=room;}
    else if(p.state!=='act'&&!p.outside)goHome(p);}}
/** Small laptop in front of a researcher testing their own room (red-teaming). */
function laptop(c: Ctx,X: number,Y: number){c.fillStyle=COL.panel;c.fillRect(X-3.5,Y+1,7,1.2);c.fillStyle=COL.slate;c.fillRect(X-3,Y-2.6,6,3.6);}
export function installJob(k: number){const room=siteId(k),r=LAY[room],tx=r.x+r.w-.7,ty=r.y+r.h-.7;const e=s.rooms.servers?idle('eng'):null;
  if(e){const h=homeOf(e);go(e,'servers',h[0],h[1],'box',()=>go(e,room,tx,ty,'box',()=>act(e,2,'wrench',()=>{pop(tx,ty-.6,'+agent',OR2);mon[k].flash=Math.max(mon[k].flash,.6);goHome(e);})));}
  else if(s.rooms.servers){const a=rackPt(0);drones.push({x:a[0],y:a[1],tx,ty,carry:'box',then:()=>pop(tx,ty-.6,'+agent',OR2)});}}
export const acc: Record<number, number>={};export let faultAcc=0,diskAcc=0,crawlAcc=0,starveAcc=0;
export function dispatch(dt: number,G: Derived){lastG=G;
  // runs travel from each training room to the grading office
  built(s).forEach(x=>{const d=G.sd[x.k];if(!d)return;const rate=(.6+.7*Math.log10(1+d.gen))/22;acc[x.k]=(acc[x.k]||0)+rate*dt;if(acc[x.k]<1)return;acc[x.k]=0;
    const room=siteId(x.k),ib=inboxPt(),res=idle('res',room),real=CR()<d.f,caught=!real&&CR()<.55;
    const arrive=()=>{pop(ib[0],ib[1]-.8,real?'✓ real':caught?'✕ caught':'✓ fooled',real?GOOD:caught?BAD:COL.mu);afterGrading(x.k,real,caught);};
    if(res)go(res,'grading',ib[0]-.3+CR()*.3,ib[1]-.2,'paper',()=>act(res,1.2,null,()=>{arrive();goHome(res);}));
    else if(x.auto>=1)owed[x.k]=Math.min(3,owed[x.k]+1);});  // the room's next run cart brings the verdict
  stepTraffic(dt,G);if(takeDropped()){const r=LAY.grading,n=nameAt['office (its second line)']||nameAt.office;pop(Math.max(queueEnd(),r.x+1.2,n?n[0]+n[2]+1.6:0),r.y-1.05,'unjudged',DIM);} // over the queue, inside the building's west wall, and clear of the words under your office (it was written behind "grading bench")
  // data: curators carry drives from the archive to training rooms; crawlers fetch from outside
  if(s.rooms.data){diskAcc+=(.05+.03*Math.log10(1+G.dSupply))*dt;if(diskAcc>=1){diskAcc=0;const b=built(s),x=cpick(b),room=siteId(x.k),r=LAY[room],[tx,ty]=within(room,r.x+.8+CR()*1.5,r.y+r.h-.6),c=idle('cur');
      if(c){const h=homeOf(c);go(c,room,tx,ty,'disk',()=>act(c,1,null,()=>{pop(tx,ty-.7,'+data',COL.data);goHome(c);}));}
      else if(s.licenses){const a=LAY.data;drones.push({x:a.x+3,y:a.y+1,tx,ty,carry:'disk',then:()=>pop(tx,ty-.7,'+data',COL.data)});}}
    if(s.crawlers){crawlAcc+=Math.min(.4,.05*s.crawlers)*dt;if(crawlAcc>=1){crawlAcc=0;const a=LAY.data;drones.push({x:a.x+a.w+1.5,y:a.y+2.4,tx:a.x+2+CR()*2,ty:a.y+1.5,carry:'web',then:()=>pop(a.x+3,a.y+1,'+scraped',DIM)});}}}
  if(G.dataEff<1){starveAcc+=dt;if(starveAcc>3){starveAcc=0;const x=cpick(built(s)),r=LAY[siteId(x.k)];pop(r.x+r.w/2,r.y+1.2,'no data',WRONG);}}
  // racks break down (more when they overheat); engineers walk over and fix them
  if(s.racks){faultAcc+=.012*Math.min(24,s.racks)*(1.3-G.engEff)*(1+2.5*(1-G.coolEff))*dt;if(faultAcc>=1&&faults.length<3){faultAcc=0;const i=CRI(Math.min(24,s.racks));if(!faults.some(f=>f.i===i))faults.push({i,taken:false});}}
  faults.forEach(f=>{if(f.taken)return;const e=idle('eng');if(!e)return;f.taken=true;const p=rackPt(f.i);go(e,'servers',p[0],p[1]+.2,null,()=>act(e,3,'wrench',()=>{faults=faults.filter(q=>q!==f);pop(p[0],p[1]-.8,'fixed',GOOD);goHome(e);}));});
  // tired people take a coffee break, or sit down for longer in the lounge if it has a free chair; after passed cheats (worn(), the rules' fatigue) researchers tire twenty times as fast and sit longer
  const w=worn();
  people.forEach(p=>{if(p.role==='you'||p.role==='auditor'||p.state!=='work'||whoIs(p))return;const wr=w&&p.role==='res';p.energy-=dt/(110+((p.spot*37)%60))*(wr?20:1);if(p.energy>.15)return;
    const chairs=s.rooms.lounge&&CR()<.6?spotsOf('lounge').filter(free):[],to=chairs.length?'lounge':'break';if(!s.rooms[to])return;
    const t=cpick(chairs.length?chairs:spotsOf('break')),j=chairs.length?0:1;go(p,to,t[0]+(CR()-.5)*.4*j,t[1]+(CR()-.5)*.3*j,null,()=>act(p,(wr?20:j?8:22)+CR()*6,'coffee',()=>{p.energy=1;goHome(p);}));});}
/** Nobody sits here or is on the way to it. */
const free=(t: Pt)=>!people.some(q=>{const [x,y]=q.path.length?q.path[q.path.length-1]:[q.x,q.y];return Math.hypot(x-t[0],y-t[1])<.5;});
/** Researchers are worn out (the rules' fatigue, after chasing passed cheats): they walk slower and rest in the break room. */
export function worn(){return (s.tired||0)>0;}
/** A run cart from room k reached the grading office: show its verdict, as a researcher's paper would. */
export function cartVerdict(k: number){const d=lastG?.sd[k];if(!d)return;const ib=inboxPt(),real=CR()<d.f,caught=!real&&CR()<.55;
  pop(ib[0],ib[1]-.8,real?'✓ real':caught?'✕ caught':'✓ fooled',real?GOOD:caught?BAD:COL.mu);afterGrading(k,real,caught);}
setOnRun(cartVerdict);
/** The last verdict given in the grading office, for its sign on the river (study.ts): good or failed, and when (performance.now()). */
export const VERDICT={good:true,at:-1e9};
export function afterGrading(k: number,real: boolean,caught: boolean){VERDICT.good=!caught;VERDICT.at=performance.now();
  const g=idle('grader');if(!g)return;
  if(caught&&CR()<.6){const d=deskPt();go(g,'office',d[0]+.4,d[1]+.5,'flag',()=>act(g,1,null,()=>{deskPile=Math.min(9,deskPile+1);pop(d[0],d[1]-.8,'cheat flagged',BAD);goHome(g);}));}
  else if(real&&CR()<.25){const r=LAY[siteId(k)],tx=r.x+r.w/2,ty=r.y+r.h-.6;go(g,siteId(k),tx,ty,'result',()=>act(g,1,null,()=>{mon[k].flash=Math.max(mon[k].flash,.5);goHome(g);}));}}
/** How dishonest the lab's record looks to an auditor, 0..1: honesty under the honest line, or audits piling up. */
export function dishonesty(){return Math.max(0,Math.min(1,Math.max((HONEST.share-realShare(s))/.2,(s.audits-1)/HONEST.audits)));}
/** An audit: the Compute Registry's car drives up, two auditors walk in and go through the grading office's books
    (longer when the record looks dishonest), then walk back out to the car. */
export function spawnAuditors(){const secs=6+18*dishonesty();if(RIVER){for(let i=0;i<2;i++){const p=newPerson('auditor','grading',i,true),r=LAY.grading,h=outOf(0)[0];p.x=h[0]-i*1.15;if(!i)pops.push({x:p.x,y:p.y,txt:'Compute Registry',col:COL.soft,t:9,big:true,on:p}); // on the river they come on foot, down the village street, one behind the other, and who they are goes over them until they are at the door (the founder: they cost money, so they are seen to come)
    go(p,'grading',r.x+2.6+i*.7,r.y+3,'audit',()=>act(p,secs,'audit',()=>{sendHome(p);}));people.push(p);}return;}inspectorArrive(2,()=>{pop(PARK_X/TS+.6,-2.2,'Compute Registry',DIM);
  for(let i=0;i<2;i++){const p=newPerson('auditor','grading',i,false);p.x=PARK_X/TS+.3+i*.3;p.y=-1.5;p.cur=null;const r=LAY.grading,tx=r.x+1.5+i*1.2,ty=r.y+r.h-1.2;
    go(p,'grading',tx,ty,'audit',()=>act(p,secs,'audit',()=>{p.path=routeTo(p,null);p.path.push([GATE_X,-1.5],[PARK_X/TS+.3+i*.2,-1.5]);p.dest=null;p.state='walk';p.carry=null;p.then=()=>{people=people.filter(q=>q!==p);inspectorBack();};}));people.push(p);}});}
/** Who stands still for now, wherever they are (the scene in Mazes holds everybody in the room until it is over). */
export const HOLD: { is: ((p: Person) => boolean) | null } = { is: null };
/** On the river: whether somebody walks the same way just ahead of `p`, who then slows down and does not walk in their steps. */
function behind(p: Person,ux: number,uy: number){if(p.cur&&!p.path.length)return false;for(const q of people){if(q===p||q.state!=='walk'||!q.path.length||whoIs(q)==='otto')continue;/* he is slow: people go past him */const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);if(d>.75)continue;const vx=q.path[0][0]-q.x,vy=q.path[0][1]-q.y,l=Math.hypot(vx,vy)||1;if((vx*ux+vy*uy)/l<.6)continue;const ahead=dx*ux+dy*uy;if(ahead>.02||ahead>-.02&&people.indexOf(q)<people.indexOf(p))return true;}return false;}
/** On the river: whoever is on their way when the Machine's hall goes up on the island goes on round its core, not by the way as it was. */
let hallUp=false;function reroute(){if(!RIVER||hallUp===!!s.rooms.hall)return;hallUp=!!s.rooms.hall;for(const p of people)if(p.state==='walk'&&p.path.length&&!p.led&&!(p.outside&&whoIs(p))){const z=p.path[p.path.length-1];p.path=routeTo(p,p.dest as string|null,z[0],z[1]);}}
export function stepPeople(dt: number){reroute();people.forEach(p=>{p.bob+=dt*8;if(p.led||HOLD.is&&HOLD.is(p))return;
  if(p.state==='walk'){if(!p.path.length){p.cur=p.dest as string | null;const f=p.then;p.then=null;p.state='work';f&&f();return;}
    const [tx,ty]=p.path[0];const dx=tx-p.x,dy=ty-p.y,L=Math.hypot(dx,dy),w=whoIs(p),v=(p.role==='auditor'?2:p.role==='res'&&worn()?1.5:2.8)*dt*(w?PACE[w]:1)*(RIVER&&w!=='bisi'&&behind(p,dx/L,dy/L)?.3:1);if(L<=v){p.x=tx;p.y=ty;p.path.shift();}else{p.x+=dx/L*v;p.y+=dy/L*v;}return;}
  if(p.state==='act'){p.t-=dt;if(p.t<=0){p.state='work';p.icon=null;const f=p.after;p.after=null;f&&f();}}});
  drones.forEach(d=>{const dx=d.tx-d.x,dy=d.ty-d.y,L=Math.hypot(dx,dy),v=4.5*dt;if(L<=v){d.done=true;d.then&&d.then();}else{d.x+=dx/L*v;d.y+=dy/L*v;}});drones=drones.filter(d=>!d.done);
  pops.forEach(q=>{q.t-=dt;if(q.on){q.x=q.on.x;q.y=q.on.y-1.8;if(q.on.state!=='walk')q.t=Math.min(q.t,.6);}else q.y-=dt*.5;});pops=pops.filter(q=>q.t>0);}
export function drawItem(c: Ctx,kind: string | null,x: number,y: number){if(!kind)return;
  if(kind==='maze'){c.fillStyle=COL.paper;c.fillRect(x-.6,y,5,5);c.fillStyle=COL.walnut;c.fillRect(x+.2,y+.8,3.4,.5);c.fillRect(x+3.1,y+.8,.5,2.4);c.fillRect(x+.2,y+2.2,2,.5);c.fillRect(x+.2,y+2.2,.5,2);c.fillRect(x+1.5,y+3.6,2.1,.5);} // a maze on paper (named.ts)
  else if(kind==='paper'){c.fillStyle=COL.tx;c.fillRect(x,y,3.5,4.5);c.fillStyle=COL.mu;c.fillRect(x+.7,y+1.2,2,.5);c.fillRect(x+.7,y+2.4,2,.5);}
  else if(kind==='result'){c.fillStyle=GOOD;c.fillRect(x,y,3.5,4.5);}
  else if(kind==='flag'){c.fillStyle=BAD;c.fillRect(x,y,3.5,4.5);}
  else if(kind==='set'){c.fillStyle=OR2;c.fillRect(x-.4,y,4.6,4.8);c.fillStyle=COL.paper;c.fillRect(x+.4,y+1.2,3,.6);c.fillStyle=GOOD;c.fillRect(x+3,y+.4,1,1);} // a sealed envelope (examroom.ts)
  else if(kind==='box'){c.fillStyle=COL.brown;c.fillRect(x-.5,y,5,4.5);c.fillStyle=OR;c.fillRect(x+.5,y+1.5,1,1);c.fillRect(x+2.5,y+1.5,1,1);}
  else if(kind==='case'){c.fillStyle=COL.brown;c.fillRect(x+1.2,y-.9,1.8,1);c.fillStyle=COL.tan;c.fillRect(x-.8,y,5.8,4.6);c.fillStyle=COL.brown;c.fillRect(x+.4,y,.7,4.6);c.fillRect(x+3.1,y,.7,4.6);} // a suitcase: somebody moving in
  else if(kind==='disk'){c.fillStyle=COL.diskBody;c.fillRect(x-.3,y+.5,4.6,4);c.fillStyle=COL.data;c.fillRect(x+.4,y+1.2,3.2,1);c.fillRect(x+.4,y+2.8,1.4,.8);}
  else if(kind==='web'){c.strokeStyle=COL.mu;c.lineWidth=.6;c.beginPath();c.arc(x+2,y+2.5,2,0,7);c.moveTo(x,y+2.5);c.lineTo(x+4,y+2.5);c.moveTo(x+2,y+.5);c.lineTo(x+2,y+4.5);c.stroke();}
  else if(kind==='audit'){c.fillStyle=COL.folder;c.fillRect(x-.5,y+.5,5,4);c.strokeStyle=COL.mu;c.lineWidth=.6;c.strokeRect(x-.5,y+.5,5,4);}}
/** Small drawn icons over someone who is busy (no emoji: they would come from a system font). */
export function drawIcon(c: Ctx,icon: string,x: number,y: number){c.lineWidth=.9;
  if(icon==='wrench'){c.strokeStyle=COL.metalLight;c.beginPath();c.moveTo(x-2.4,y+2.4);c.lineTo(x+1,y-1);c.stroke();c.beginPath();c.arc(x+1.6,y-1.6,1.4,0,7);c.stroke();}
  else if(icon==='pen'){c.fillStyle=COL.paper;c.fillRect(x-2.4,y-1.8,3.4,4);c.strokeStyle=COL.or;c.beginPath();c.moveTo(x-.6,y+1.6);c.lineTo(x+2.4,y-1.6);c.stroke();} // checking something on paper
  else if(icon==='coffee'){c.fillStyle=COL.paper;c.fillRect(x-2.2,y-1.4,3.6,3.4);c.strokeStyle=COL.paper;c.beginPath();c.arc(x+1.9,y+.3,1,-1.6,1.6);c.stroke();c.fillStyle=COL.brown;c.fillRect(x-1.8,y-1,2.8,.9);}
  else{c.fillStyle=COL.walnut;c.fillRect(x-2.2,y-2.6,4.4,5.4);c.fillStyle=COL.paper;c.fillRect(x-1.6,y-1.8,3.2,4.2);c.fillStyle=COL.mu;c.fillRect(x-1,y-.8,2,.5);c.fillRect(x-1,y+.6,2,.5);}}
/** A small drawn z in a bubble over a tired researcher (the rules' fatigue): drawn with lines, not text, so it never crowds the room labels. */
let marks=0;const late: number[]=[];
/** The 3D look's tired marks: the same z, over the head of each tired researcher, drawn after the crowd (its people are pictures a tile and a half tall, laid down together, and would cover a mark drawn with each). */
export function drawMarks(c: Ctx){for(let i=0;i<late.length;i+=2)tiredMark(c,late[i],late[i+1]);late.length=0;}
{const W=window as unknown as Record<string, unknown>;if(W.__test){W.__tiredMarks=()=>{const n=marks;marks=0;return n;};W.__resting=(id: string)=>people.filter(p=>p.cur===id&&p.icon==='coffee').length;}} // tests: tired marks drawn since the last call, and who is on a break in a room
function tiredMark(c: Ctx,X: number,Y: number){marks++;c.fillStyle='rgba(23,25,29,.9)';rr(c,X-5,Y-5,10,9,3);c.fill();c.strokeStyle=OR2;c.lineWidth=1.1;c.beginPath();c.moveTo(X-2.2,Y-2.4);c.lineTo(X+2.2,Y-2.4);c.lineTo(X-2.2,Y+1.9);c.lineTo(X+2.2,Y+1.9);c.stroke();}
export let spriteFolk: ((c: Ctx,p: Person)=>void)|null=null;export function setSpriteFolk(f: typeof spriteFolk){spriteFolk=f;} // look study: people from the atlas in the real game, to time them
export function drawPerson(c: Ctx,p: Person){if(spriteFolk){spriteFolk(c,p);if(p.role==='res'&&p.state!=='act'&&worn())late.push(p.x*TS,p.y*TS-38);return;}
  const X=p.x*TS,Y=p.y*TS,walking=p.state==='walk',b=walking?Math.sin(p.bob)*1:0;
  c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(X,Y+4,4,1.6,0,0,7);c.fill();
  c.fillStyle=SHIRT[p.role];rr(c,X-3.3,Y-3+b,6.6,6.5,2.5);c.fill();
  c.fillStyle=p.skin;c.beginPath();c.arc(X,Y-5.2+b,2.7,0,7);c.fill();
  c.fillStyle=p.hair;c.beginPath();c.arc(X,Y-6+b,2.7,Math.PI,0);c.fill();
  drawItem(c,p.carry,X+2.6,Y-1.5+b);
  if(p.job==='redteam'&&p.state==='work')laptop(c,X,Y+1.5);
  if(p.role==='res'&&p.state!=='act'&&worn())tiredMark(c,X,Y-14+b);
  if(p.state==='act'&&p.icon){const iy=Y-14;c.fillStyle='rgba(23,25,29,.9)';rr(c,X-5,iy-5,10,9,3);c.fill();drawIcon(c,p.icon,X,iy-.5);}
  if(p.role==='you'){c.strokeStyle=OR;c.lineWidth=1.2;c.beginPath();c.arc(X,Y-1,8.5,0,7);c.stroke();}}
export function drawExtras(c: Ctx,now: number){
  faults.forEach(f=>{const p=rackPt(f.i),x=p[0]*TS,y=p[1]*TS-20;c.strokeStyle=(now/250|0)%2?WRONG:RIVER?alpha('cream',.35):'rgba(229,83,75,.4)';c.lineWidth=1.5;c.strokeRect(x-6.5,y-1,13,18);});
  if(deskPile&&s.rooms.office){const d=deskPt();for(let i=0;i<deskPile;i++){c.fillStyle=i%2?BAD:COL.flagDark;c.fillRect(d[0]*TS+4,d[1]*TS-4-i*1.6,8,1.4);}}
  if(!PLAN.look3)drones.forEach(d=>{const x=d.x*TS,y=d.y*TS;c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.ellipse(x,y+7,3,1.2,0,0,7);c.fill();c.fillStyle=OR;c.beginPath();c.moveTo(x,y-3);c.lineTo(x+3,y);c.lineTo(x,y+3);c.lineTo(x-3,y);c.fill();c.strokeStyle='rgba(236,147,83,.5)';c.lineWidth=.8;c.beginPath();c.moveTo(x-5,y-3);c.lineTo(x+5,y-3);c.stroke();drawItem(c,d.carry,x+2,y+1);});
  pops.forEach(q=>{if(!q.big){const T=c.getTransform(),sx=T.a*q.x*TS+T.e;if(sx<0||sx>c.canvas.width)return;} // a small word about something off the screen is not dragged onto it: at the edge it read as cut off, and named nothing in sight
    c.globalAlpha=Math.min(1,q.t);const z=q.big?13*(window.devicePixelRatio>1?Math.min(2,window.devicePixelRatio):1)/c.getTransform().a:6.5;c.font=(q.big?700:600)+' '+z+'px "JetBrains Mono",monospace';c.textAlign='center';if(q.big){const w=c.measureText(q.txt).width+z*.8;c.fillStyle=alpha('void',.8);c.fillRect(popX(c,q.txt,q.x*TS)-w/2,q.y*TS-z*1.05,w,z*1.45);}c.fillStyle=q.col;c.fillText(q.txt,popX(c,q.txt,q.x*TS),q.y*TS);c.textAlign='left';c.globalAlpha=1;});}
/** A pop-up word's centre, moved in from the screen's edge so the whole word shows (founder's play, 21 Dec 18:11:
   "+generator" cut at the left edge, where the trucks stop). In world px; the canvas has no rotation. */
function popX(c: Ctx,txt: string,x: number){const T=c.getTransform(),w=c.measureText(txt).width/2,m=4*(window.devicePixelRatio||1),sx=T.a*x+T.e,lo=m+w*T.a,hi=c.canvas.width-m-w*T.a;
  return hi<lo?x:(Math.min(hi,Math.max(lo,sx))-T.e)/T.a;}
