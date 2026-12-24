// Drawing the rooms: floors and walls, each room's furniture, the training rooms' live wall screens, and the build reveal.
import { drawExamRoom } from './examroom.ts';
import { MACHINE_NEED, NS, ROOM_DEFS, STAFF_FX, clamp, fmt, powerShort } from '../sim/logic.ts';
import type { Derived } from '../sim/logic.ts';
import { rr } from './canvas.ts';
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { FONT, LABEL, alpha } from './paint.ts';
import { LAY, TS, doorOf, opensIn, roomName, siteCost, siteId, siteK, siteWait, spotsOf } from './layout.ts';
import type { Plot, Visible } from './layout.ts';
import { pop } from './people.ts';
import { agentState, drawRobots } from './robots.ts';
import { drawTowerScreen, newHistory, pushHistory } from './towerscreen.ts';
const screenBox={x:0,y:0,w:0,h:0};
import { HALL_UP } from './setdress.ts';
import { drawGenTag, drawServerRoomLive, drawServerRoomStatic, rackSt, syncRacks } from './racks.ts';
import { block } from './setdress.ts';
import { socketsOf } from './sockets.ts';
import { SHOWN, cause, held } from './supply.ts';
import { DOOR, nameIn, nameUp, outline } from './theme.ts';
import { RIVER, short } from '../river/plan.ts';
import { BAD, CR, DIM, MU, OR, OR2, cosmetic, s, sd } from './state.ts';
import { TASKS, genTask } from './tasks/index.ts';
import { SCREENS, addScreen } from './screens.ts';
import type { Screen } from './screens.ts';
import { chillDim } from './weather.ts';
/* ---- live task on each training room's wall screen ---- */
/** Room k's wall screen: the attempt shown (x), how far it has played (t, 0..1), how long it has been held, and a glow. */
export interface Monitor { k: number; x: any; t: number; hold: number; flash: number; }
export const mon: Monitor[]=Array.from({length:NS},(_,k)=>({k,x:null,t:0,hold:0,flash:0}));
export const towerHist=newHistory();
// the wall-screen drawers (screens.ts): every bench task's own drawing, and Block towers with its history strip
addScreen('tower',{draw:(x,c,b,t,rev)=>drawTowerScreen(x,c,b,t,rev,towerHist),done:x=>{let h=0;for(const b of x.bl)if(!b.fallen)h++;pushHistory(towerHist,x.hack?3:x.ok?1:2,h);}});
for(const t of TASKS)addScreen(t.id,{draw:(x,c,b,tt,rev,wall)=>t.draw(x,c,b,tt,rev,wall),tag:t.tag?x=>t.tag!(x):undefined});
/** Each training room's wall screen, from its `screen` in content/rooms.json. */
export const SCREEN: Screen[]=ROOM_DEFS.map(r=>{const sc=SCREENS[r.screen];if(!sc)throw new Error('room '+r.id+': no wall-screen drawer "'+r.screen+'" (src/ui/screens.ts)');return sc;});
export function stepMon(k: number,dt: number){const m=mon[k],d=sd(k);if(!d)return;if(!m.x||m.hold>1.4){if(m.x&&SCREEN[k].done)SCREEN[k].done!(m.x);m.x=cosmetic(()=>genTask(k,{live:true,q:d.skill,hack:CR()<clamp((1-d.f)*.9,0,.85),sub:1}));m.t=0;m.hold=0;}if(m.t<1)m.t=Math.min(1,m.t+dt/1.7);else m.hold+=dt;m.flash=Math.max(0,m.flash-dt);}

/* ---- drawing rooms ---- */
export const stars=Array.from({length:80},()=>({x:CR()*440-20,y:CR()*680-20,p:CR()*6}));
/** What lights a room's walls: orange while its screen flashes. */
export function wall(c: Ctx,id: string,lit: boolean){ // its floor and walls are in its building's picture (world.ts)
  if(lit){c.strokeStyle=OR;c.lineWidth=2;c.beginPath();outline(c,id,true);c.stroke();}}
/** Room names, drawn after the people and the traffic so nothing overprints them: each on a dark tag in the room's
   bottom-left corner, grown with the label scale (paint.ts) while the camera fits the wider lab. */
/** The 3D look hangs each room's name under its front wall, outside the room, so no name lies on a desk (docs/ART.md): how far under, in world px. The Machine hall keeps its name on its own floor: the next building begins under it. */
/** `hide`: the room the view is inside: the dock says its name, and its neighbours' would lie cut at the window's edge, so none is written. `skip`: a room whose own board says its name (the Machine's). `line`: the room the river's orange tag is about, its walls lined in the same orange (study.ts). */
export const NAMES: {under: number;sub: Record<string, string>;off?: boolean;line?: string;hide?: string;skip?: string}={under:0,sub:{}}; // `sub`: a line under a room's name that says what a tap there opens, in orange (yours to press)
const underOf=(id: string)=>{if(!NAMES.under||id==='hall')return 0;const u=NAMES.under+11*LABEL.k;return RIVER?Math.min(u,below(id))||.01:u;};
/** On the river: how far under its wall a room's name may hang before it reaches the wall, and so the board, of the room to the south (world px). It counts from the plan, not from what is built, so no name moves when a neighbour goes up. */
const BELOW: Record<string, number>={},below=(id: string)=>BELOW[id]??=(()=>{const r=LAY[id],foot=r.y+r.h;let d=1e6;for(const o in LAY){const q=LAY[o];if(o!==id&&q.x<r.x+r.w&&q.x+q.w>r.x&&q.y>foot-1&&q.y<foot+3)d=Math.min(d,(q.y-1-foot)*TS);}return d;})();
/** On the river: where the next room to the east on the same line begins (world px): a name with its dot ends short of that room's own. From the plan too. */
const EAST: Record<string, number>={},eastOf=(id: string)=>EAST[id]??=(()=>{const r=LAY[id];let x=1e6;for(const o in LAY){const q=LAY[o];if(o!==id&&q.x>r.x&&Math.abs(q.y+q.h-r.y-r.h)<1)x=Math.min(x,q.x*TS);}return x;})();
/** Where the first room beside this one's foot, to the east, begins (world px). */
const besideOf=(id: string)=>{const r=LAY[id],y=r.y+r.h;let x=1e6;for(const o in LAY){const q=LAY[o];if(q.x>=r.x+r.w&&q.y<y&&q.y+q.h>y)x=Math.min(x,q.x*TS);}return x;};
/** Where a room's boards hang on its walls (its screen or sign, its gauge), in tiles: [x, y, w, h]. The 3D look says (study.ts); nothing else is written over them. */
export const BOARDS3: {of?: (id: string)=>number[][]}={};
/** The foot of a room's name, in world px: the camera keeps names clear of what lies over the map (world.ts). */
export const nameFoot=(id: string)=>{const r=LAY[id];return(r.y+r.h)*TS-1+(underOf(id)||-nameUp(id))+(NAMES.sub[id]?10*LABEL.k:0);};
/** For checks: where each name (and the line under it) was last written, in tiles: [x, y, w, h]. */
export const nameAt: Record<string, number[]>={},nameSays: Record<string, string>={}; // and its words, with the level the river writes beside them
export function drawNames(c: Ctx,V: Visible[]){if(NAMES.off)return; /* `off`: a picture of the map with no words of its own, to see whether the rooms can be told apart (a check sets it) */const h=11*LABEL.k;c.font=LABEL.name;c.textAlign='left';
  for(const v of V){if(v.site)continue;if(NAMES.hide||v.id===NAMES.skip){delete nameAt[v.id];delete nameAt[v.id+' (its second line)'];continue;}const u=underOf(v.id),r=LAY[v.id],Y=r.y*TS-(u?-u:nameUp(v.id)),H=r.h*TS;let X=r.x*TS+(u?0:nameIn(v.id));if(!LABEL.clear(Y+H-1-h,Y+H-1))continue;const t=roomName(v.id).toLowerCase(),w0=c.measureText(t).width,d=RIVER&&siteK(v.id)>=0?sd(siteK(v.id)):null,st=d?' lv'+(d.level+1):'',more=st?c.measureText(st).width:0,w=w0+more;
    if(RIVER)X-=Math.max(0,X+w+6+9*LABEL.k-eastOf(v.id));if(st){const m=c.getTransform();X-=Math.max(0,Math.min(more+9*LABEL.k,X+w+9*LABEL.k-(c.canvas.width-m.e)/m.a));} // on the river the level stands beside the name; at the window's right edge the board slides in by as much as the level made it longer, with room for its dot
    nameSays[v.id]=t+st;nameAt[v.id]=[(X+.5)/TS,(Y+H-1.5-h)/TS,(w+6)/TS,h/TS];c.fillStyle=NAME_TAG;c.fillRect(X+1.5,Y+H-1.5-h,w+5,h);c.fillStyle=siteK(v.id)>=0&&s.st[siteK(v.id)].auto>=3?OR:COL.edge;c.fillRect(X+.5,Y+H-1.5-h,1.4,h);c.fillStyle=COL.soft;c.fillText(t,X+4,Y+H-4);if(st){c.fillStyle=COL.mu;c.fillText(st,X+4+w0,Y+H-4);}
    if(NAMES.sub[v.id]){const t2=NAMES.sub[v.id],h2=10*LABEL.k;c.font=LABEL.tag;let w2=c.measureText(t2).width;if(short()){const fit=(besideOf(v.id)-X-8)/w2;if(fit<1){c.font=LABEL.tag.replace(/[\d.]+px/,q=>parseFloat(q)*fit+'px');w2*=fit;}} /* there the names keep their size though the map is smaller: only what would touch the next room's gives way */ nameAt[v.id+' (its second line)']=[(X+.5)/TS,(Y+H-1.5)/TS,(w2+7)/TS,h2/TS];c.fillStyle=NAME_TAG;c.fillRect(X+1.5,Y+H-1.5,w2+6,h2);c.fillStyle=OR;c.fillRect(X+.5,Y+H-1.5,1.4,h2);c.fillStyle=OR2;c.fillText(t2,X+4,Y+H-1.5+h2-3*LABEL.k);c.font=LABEL.name;}
    if(v.id==='servers'){drawGenTag(c,rackSt.gen,r.w*TS-w-10+(u?.15*TS:0),u);c.font=LABEL.name;}}}
const NAME_TAG=alpha('void',.75);
/** The level and screen tags on the wall above each training room's screen, drawn after the people: in a room whose
   door is at the top (Code repair) researchers walk through them (Round 7: one stood on "own tests · d10"). */
export function drawWallTags(c: Ctx,V: Visible[]){if(liveOf)return;for(const v of V){const k=siteK(v.id);if(v.site||k<0)continue;
  const r=LAY[v.id],X=r.x*TS,Y=r.y*TS,W=r.w*TS,sx=X+8,sy=Y+6,sw=W-16,d=sd(k)!,m=mon[k];
  {const lt='lv'+(d.level+1);c.font='600 6px "JetBrains Mono",monospace';const tw=c.measureText(lt).width+5;c.fillStyle=COL.screen;c.fillRect(sx+2,sy-5,tw,7.5);c.fillStyle=OR2;c.fillText(lt,sx+4.5,sy+.5);
    // the screen's own words (Mazes' "self-made · d4") on a tag of their own at the screen's other corner, off its art (Round 6)
    const g=m.x&&SCREEN[k].tag?SCREEN[k].tag!(m.x):'';if(g){const gw=c.measureText(g).width+5;c.fillStyle=COL.screen;c.fillRect(sx+sw-2-gw,sy-5,gw,7.5);c.fillStyle=OR2;c.textAlign='right';c.fillText(g,sx+sw-4.5,sy+.5);c.textAlign='left';}}}}

/** A desk seen from the south, its screen lit while someone (or something) works at it: the light falls on the desk top.
   The dark desk is a fitting (below); the light on it is live. */
function deskBody(c: Ctx,x: number,y: number){c.fillStyle=alpha('void',.35);c.fillRect(x-6.5,y-2,14,2);c.fillStyle=COL.deskEdge;c.fillRect(x-7,y-5,14,3);c.fillStyle=COL.deskTop;c.fillRect(x-7,y-9,14,4);c.fillStyle=COL.ink;c.fillRect(x-4.6,y-12.6,9.2,5.4);c.fillStyle=COL.card2;c.fillRect(x-4,y-12,8,4);}
function deskLit(c: Ctx,x: number,y: number,ai: boolean){c.fillStyle=alpha(ai?'or2':'slate',.28);c.fillRect(x-5.5,y-7.2,11,2.2);c.fillStyle=ai?COL.or:COL.slate;c.fillRect(x-4,y-12,8,4);}
export function desk(c: Ctx,x: number,y: number,on: boolean,ai: boolean){deskBody(c,x,y);if(on)deskLit(c,x,y,ai);}
/* Fittings: furniture that changes only when something is bought (desks, racks, generators, shelves, chillers). They are
   drawn with the building's standing picture (world.ts), which is made again when `fitKey` changes; what blinks, turns
   or lights up on them is drawn live by drawRoom. */
const gens=()=>Math.min(9,s.gens),shelves=()=>Math.min(5,1+Math.floor((s.licenses||0)/2)+(s.rlvl.data||0)),chillers=()=>Math.min(8,s.chillers||0);
const genAt=(r: Plot,i: number)=>[r.x*TS+13+(i%5)*(r.w*TS-26)/4,r.y*TS+21+((i/5)|0)*25],chillAt=(r: Plot,i: number)=>[r.x*TS+16+(i%4)*30,r.y*TS+20+((i/4)|0)*25];
export function fitKey(id: string): string {const k=siteK(id);
  if(k>=0)return spotsOf(id).length+(s.rooms.break?'m'+s.st[k].res:'');
  return id==='grading'||id==='data'?spotsOf(id).length+'/'+shelves():id==='power'?''+gens():id==='cooling'?''+chillers():id==='servers'?rackSt.racks+'g'+rackSt.gen+(rackSt.refit>=1):'';}
export function drawFittings(c: Ctx,id: string){const r=LAY[id],X=r.x*TS,Y=r.y*TS,W=r.w*TS,k=siteK(id);
  if(k>=0||id==='grading'||id==='data'){const sp=spotsOf(id);for(const p of sp)deskBody(c,p[0]*TS,p[1]*TS);
    if(k>=0&&s.rooms.break)sp.forEach((p,i)=>{if(i<s.st[k].res)mug(c,p[0]*TS+9,p[1]*TS-6);});} // the break room's morale: a mug on every occupied desk
  if(id==='data')for(let i=0,n=shelves();i<n;i++){const bx=X+8+i*(W-16)/5;block(c,bx,Y+6,20,3,29,'steel','shelf');}
  else if(id==='servers'){if(rackSt.refit>=1&&rackSt.racks)drawServerRoomStatic(c,rackSt);}
  else if(id==='power')for(let i=0,n=gens();i<n;i++){const [gx,gy]=genAt(r,i);block(c,gx-9,gy-9,18,16,4,'panel','wallFoot');c.fillStyle=COL.ink;c.beginPath();c.arc(gx,gy-1,7.6,0,7);c.fill();c.strokeStyle=COL.edge;c.lineWidth=1;c.stroke();}
  else if(id==='cooling')for(let i=0,n=chillers();i<n;i++){const [gx,gy]=chillAt(r,i);block(c,gx-10,gy-9,20,18,3,'chiller','wallFoot');c.strokeStyle=COL.chillerEdge;c.lineWidth=1;c.strokeRect(gx-10,gy-9,20,18);}
  else if(id==='lounge')spotsOf('lounge').forEach(p=>armchair(c,p[0]*TS,p[1]*TS));
  else if(id==='break'){c.fillStyle=COL.steel;c.fillRect(X+13,Y+2,9,6.5);c.fillStyle=OR2;c.fillRect(X+15,Y+3.5,5,2.4);} // the coffee machine, always on
  else if(id==='office'){c.fillStyle=COL.wallFoot;c.fillRect(X+W-59,Y+4,42,18.5);c.fillStyle=COL.board;c.fillRect(X+W-58,Y+5,40,16);c.strokeStyle=COL.marker;c.lineWidth=.8;c.beginPath();c.moveTo(X+W-55,Y+15);c.quadraticCurveTo(X+W-48,Y+6,X+W-42,Y+14);c.moveTo(X+W-38,Y+10);c.lineTo(X+W-24,Y+10);c.moveTo(X+W-38,Y+14);c.lineTo(X+W-28,Y+14);c.stroke();c.strokeStyle=BAD;c.beginPath();c.arc(X+W-27,Y+16,3,0,7);c.stroke();
    desk(c,X+1.6*TS,Y+2.2*TS+8,true,true);}}
export function drawTraining(c: Ctx,r: Plot,k: number,now: number,ratio: number,fed: number){const x=s.st[k],d=sd(k)!,X=r.x*TS,Y=r.y*TS,W=r.w*TS;const m=mon[k];
  const sx=X+8,sy=Y+6,sw=W-16,sh=r.h*TS-TS*2.05;if(m.flash>0){const g=c.createRadialGradient(X+W/2,sy+sh,4,X+W/2,sy+sh+14,W*.55);g.addColorStop(0,alpha('or',.12));g.addColorStop(1,alpha('or',0));c.fillStyle=g;c.fillRect(X+1,sy+sh,W-2,r.h*TS-sh-8);} // the steady glow is in the still layer (setdress.ts)
  c.fillStyle=COL.screen;rr(c,sx,sy,sw,sh,3);c.fill();c.strokeStyle=m.flash>0?OR:COL.rule;c.lineWidth=1.2;rr(c,sx,sy,sw,sh,3);c.stroke();
  if(m.x){c.save();c.beginPath();c.rect(sx+1,sy+1,sw-2,sh-2);c.clip();const sb=screenBox;sb.x=sx+3;sb.y=sy+3;sb.w=sw-6;sb.h=sh-6;SCREEN[k].draw(m.x,c,sb,m.t,m.t>=1&&m.x.hack,true);c.restore();
    if(m.t>=1&&m.x.hack){c.fillStyle=BAD;c.font='700 6.5px "JetBrains Mono",monospace';c.textAlign='right';c.fillText('HACK',sx+sw-3,sy+sh-3);c.textAlign='left';}}
  // automation lights + level
  ['W','S','L'].forEach((p,i)=>{const on=x.auto>i;c.fillStyle=on?OR:COL.track;c.fillRect(X+W-30+i*9,sy+sh+.5,7,5);});
  // skill bar under the screen
  c.fillStyle=COL.track;c.fillRect(sx,sy+sh+2,sw,2);c.fillStyle=OR;c.fillRect(sx,sy+sh+2,sw*d.skill,2);
  const sp=spotsOf(siteId(k));for(let i=0,n=Math.ceil(Math.min(sp.length,x.res)*fed);i<n;i++)deskLit(c,sp[i][0]*TS,sp[i][1]*TS,false);
  if(d.steer>0)steerLines(c,sp,Math.min(x.res,sp.length),d.steer/(STAFF_FX.steer*x.res),X+W/2,sy+sh+5,now);
  if(x.auto>=1)drawRobots(c,siteId(k),agentState(k,x.agents,ratio,fmt),now);}
/** An armchair in the lounge, its back to the wall. */
function armchair(c: Ctx,x: number,y: number){c.fillStyle=alpha('void',.4);c.fillRect(x-7,y+4,15,2);c.fillStyle=COL.cloth2;rr(c,x-7.5,y-7,15,12,3.5);c.fill();c.fillStyle=COL.cloth;rr(c,x-4.5,y-3,9,7,2);c.fill();}
/** A room a shortage holds back (supply.ts): the light in its doorway turns red, as deep as what it loses. */
function redDoor(c: Ctx,id: string,v: number){if(v<.02)return;if(RIVER)return;const d=doorOf(id);{const D=LAY[id].door;if(D==='east'||D==='west'){const X=d.x*TS,Y=d.yCor*TS,g=c.createRadialGradient(X,Y,0,X,Y,20);g.addColorStop(0,alpha('bad',.55*v));g.addColorStop(1,alpha('bad',0));c.fillStyle=g;c.fillRect(X-20,Y-20,40,40);return;}}const top=LAY[id].door==='top',x=d.x*TS,y=(top?LAY[id].y:LAY[id].y+LAY[id].h)*TS,o=top?-1:1;
  c.fillStyle=alpha('bad',.25+.4*v);c.beginPath();c.moveTo(x-DOOR,y);c.lineTo(x+DOOR,y);c.lineTo(x+DOOR*1.7,y+o*12);c.lineTo(x-DOOR*1.7,y+o*12);c.fill();c.fillStyle=BAD;c.globalAlpha=Math.min(1,v*4);c.fillRect(x-DOOR,y-1.5,2*DOOR,3);c.globalAlpha=1;}
/** The room a shortage comes from: red walls and a red floor, deeper the more is short; plain to see at the smallest shown (supply.ts, SHOWN). */
function redRoom(c: Ctx,id: string,v=0){if(v<.02)return;if(RIVER){c.fillStyle=alpha('void',.55*Math.min(1,v/SHOWN)*Math.min(1,.35+v));c.beginPath();outline(c,id);c.fill();return;} /* there red is a cheat's alone: its lamps go dim */v=Math.min(1,v/SHOWN)*Math.min(1,.2+1.1*v);c.fillStyle=alpha('bad',.3*v);c.beginPath();outline(c,id);c.fill();
  c.globalAlpha=v;c.strokeStyle=BAD;c.lineWidth=2+2.5*v;c.beginPath();outline(c,id,true);c.stroke();c.globalAlpha=1;}
/** A coffee mug from the break room (its morale), beside a researcher's desk. */
function mug(c: Ctx,x: number,y: number){c.fillStyle=COL.paper;c.fillRect(x-1.5,y-3,3,3);c.strokeStyle=COL.paper;c.lineWidth=.6;c.beginPath();c.arc(x+2,y-1.5,1,-1.6,1.6);c.stroke();}
/** Researchers steering a self-improving room's loop (STAFF_FX.steer): a thin line from each occupied desk up to the wall
   screen, a pulse riding it towards the screen. Brighter with the break room's morale, faint while they are tired. */
function steerLines(c: Ctx,sp: [number,number][],n: number,str: number,tx: number,ty: number,now: number){const a=clamp(.12+.22*str,.08,.42);
  for(let i=0;i<n;i++){const x0=sp[i][0]*TS,y0=sp[i][1]*TS-12,ex=tx+(x0-tx)*.35;c.strokeStyle='rgba(237,115,31,'+a+')';c.lineWidth=.7;c.beginPath();c.moveTo(x0,y0);c.lineTo(ex,ty);c.stroke();
    const f=((now/2200)*(.6+.4*str)+i*.37)%1;c.fillStyle='rgba(255,170,110,'+(a+.25)+')';c.beginPath();c.arc(x0+(ex-x0)*f,y0+(ty-y0)*f,1.1,0,7);c.fill();}}
/** Rooms being built: id -> seconds of reveal left. */
export const buildFx: Record<string, number>={};
/** The 3D look's building show: `draw` plays a room going up (t from 1 to 0) over `secs` seconds, inside the camera's look at it. */
export const BUILD3: {secs: number;draw: ((c: Ctx,id: string,t: number,dt: number)=>void)|null}={secs:1,draw:null};
export function drawBuildFx(c: Ctx,dt: number){for(const id in buildFx){if(BUILD3.draw){BUILD3.draw(c,id,buildFx[id],dt);buildFx[id]-=dt/BUILD3.secs;if(buildFx[id]<=0){delete buildFx[id];const q=LAY[id];pop(q.x+q.w/2,q.y+q.h/2,'built',OR2);}continue;}const r=LAY[id],X=r.x*TS,Y=r.y*TS,W=r.w*TS,H=r.h*TS,t=buildFx[id];const y=Y+H*(1-t);
    c.fillStyle='rgba(12,13,15,'+(t*.9)+')';c.fillRect(X,Y,W,H*t);c.fillStyle='rgba(237,115,31,'+(t*.8)+')';c.fillRect(X,Y+H*t-1.5,W,3);
    if(t>.95)pop(r.x+r.w/2,r.y+r.h/2,'built',OR2);buildFx[id]-=dt*1.1;if(buildFx[id]<=0)delete buildFx[id];}}
/** Seconds since the last frame, set by drawLab before the rooms draw. */
export let frameDt=0;export function setFrameDt(dt: number){frameDt=dt;}
let liveOf: ((c: Ctx,id: string,now: number,G: Derived)=>boolean)|null=null;export function setRoomLive(f: typeof liveOf){liveOf=f;}
export function drawRoom(c: Ctx,v: Visible,now: number,G: Derived){const id=v.id,r=LAY[id],X=r.x*TS,Y=r.y*TS,W=r.w*TS,H=r.h*TS;
  if(v.site){if(RIVER)return; /* its price stands beside it (src/river/boards.ts) */const soon=siteWait(id)>0,ready=!soon&&s.c.gte(siteCost(id));
    const lk=LABEL.k;if(!LABEL.clear(Y+H/2-11*lk,Y+H/2+11*lk))return;c.textAlign='center';c.font=LABEL.site;c.fillStyle=ready?OR2:MU;c.fillText('+ '+roomName(id),X+W/2,Y+H/2-2*lk);c.font=LABEL.siteSub;c.fillStyle=DIM;c.fillText(soon?opensIn(id):'build · $'+fmt(siteCost(id)),X+W/2,Y+H/2+9*lk);c.textAlign='left';return;}
  const mine=liveOf?liveOf(c,id,now,G):false,k=siteK(id);if(!mine)wall(c,id,k>=0&&mon[k].flash>0); // the 3D look draws what is alive in a room itself; what is wrong in it is still said in red
  if(id==='servers')syncRacks(s.racks,(s.gpu||0)+1,G.coolEff,G.powerEff,frameDt); // the racks' generation is said on the room's name in every look
  redRoom(c,id,cause[id]?.v);if(k>=0){redDoor(c,id,held[k]?.v||0);if(!mine)drawTraining(c,r,k,now,G.computeRatio*G.dataEff,G.dataEff);return;}if(mine)return;
  if(id==='servers'){if(rackSt.refit<1||!rackSt.racks)drawServerRoomStatic(c,rackSt);drawServerRoomLive(c,rackSt,now);}
  else if(id==='power'){for(let i=0,n=gens();i<n;i++){const [gx,gy]=genAt(r,i);c.save();c.translate(gx,gy-1);c.rotate(now/300+i);c.strokeStyle=OR2;c.beginPath();for(let b=0;b<3;b++){c.moveTo(0,0);c.lineTo(Math.cos(b*2.09)*6.4,Math.sin(b*2.09)*6.4);}c.stroke();c.restore();}
    const pw=G.powerEff;c.fillStyle=COL.track;c.fillRect(X+8,Y+H-16,W-16,3);c.fillStyle=powerShort(G)?BAD:OR;c.fillRect(X+8,Y+H-16,(W-16)*pw,3);}
  else if(id==='grading'){spotsOf('grading').forEach((p,i)=>{if(i<s.graders)deskLit(c,p[0]*TS,p[1]*TS,false);});
    const back=Math.max(0,G.genTotal-G.J),pile=Math.min(10,Math.ceil(Math.log10(1+back)*3));for(let i=0;i<pile;i++){c.fillStyle=i%2?COL.paper:COL.paper2;c.fillRect(X+W-18,Y+H-10-i*2.2,11,2);}
    const nb=Math.min(6,s.bots||0);for(let i=0;i<nb;i++){c.fillStyle=G.botsOn>i?OR:COL.rule;c.fillRect(X+W-12,Y+8+i*7,7,5);}}
  else if(id==='office'){c.font='500 6.5px "JetBrains Mono",monospace';c.fillStyle=OR2;c.fillText('grading bench',X+1.6*TS+12,Y+2.2*TS);}
  else if(id==='data'){for(let i=0,sh=shelves();i<sh;i++){const bx=X+8+i*(W-16)/5;for(let l=0;l<4;l++){const filled=((s.data/Math.max(1,G.dCap))*4)>l;c.fillStyle=filled?(l%2?COL.data:COL.dataDark):COL.panel;c.fillRect(bx+2,Y+33-l*7,16,4);}}
    const nc=Math.min(4,s.crawlers||0);for(let i=0;i<nc;i++){const a=now/700+i*1.7,cx=X+W-22+Math.cos(a)*9,cy=Y+20+Math.sin(a*1.3)*7;c.strokeStyle=COL.mu;c.lineWidth=.8;c.beginPath();for(let l=0;l<4;l++){const q=l*.8+Math.sin(now/90+l)*.2;c.moveTo(cx,cy);c.lineTo(cx+Math.cos(q)*4,cy+Math.sin(q)*4);c.moveTo(cx,cy);c.lineTo(cx-Math.cos(q)*4,cy+Math.sin(q)*4);}c.stroke();c.fillStyle=COL.dim;c.beginPath();c.arc(cx,cy,1.8,0,7);c.fill();}
    spotsOf('data').forEach((p,i)=>{if(i<(s.curators||0))deskLit(c,p[0]*TS,p[1]*TS,false);});}
  else if(id==='cooling'){const n=chillers(),flow=G.coolEff,dim=chillDim(G); // a heatwave takes the chillers' water: their fans dim and their casings run hot (weather.ts)
    for(let i=0;i<n;i++){const [gx,gy]=chillAt(r,i);if(dim>0){c.fillStyle=alpha('bad',dim*(.22+.06*Math.sin(now/300+i)));c.fillRect(gx-10,gy-9,20,18);}c.lineWidth=1;c.save();c.translate(gx,gy);c.rotate(now/180*(.4+flow));c.strokeStyle=dim>0?alpha('water',1-.65*dim):COL.water;c.beginPath();for(let b=0;b<4;b++){c.moveTo(0,0);c.lineTo(Math.cos(b*1.57)*6,Math.sin(b*1.57)*6);}c.stroke();c.restore();}
    for(let i=0;i<(s.recyc||0);i++){c.fillStyle=COL.tank;c.beginPath();c.arc(X+W-14,Y+H-22-i*12,5,0,7);c.fill();c.strokeStyle=COL.water;c.lineWidth=.8;c.stroke();}
    if(!n){c.font='500 7px "JetBrains Mono",monospace';c.fillStyle=DIM;c.fillText('no chillers yet',X+8,Y+24);}}
  else if(id==='break'){for(let i=0;i<3;i++){const f=((now/1400+i/3)%1);c.fillStyle='rgba(220,220,220,'+(.25*(1-f))+')';c.beginPath();c.arc(X+17+Math.sin(f*6+i)*2,Y+3-f*8,1.4+f*1.5,0,7);c.fill();}}
  else if(id==='evals')drawExamRoom(c,r); // across the road (examroom.ts)
  else if(id==='hall'){const cx=X+W/2,cy=Y+H/2-HALL_UP,ry=H/2-HALL_UP-24,can=socketsOf(s);
    for(let k=0;k<NS;k++){const a=-Math.PI/2+k*Math.PI*2/NS,ex=cx+Math.cos(a)*48,ey=cy+Math.sin(a)*ry,on=s.st[k].built&&s.st[k].auto>=3;c.strokeStyle=on?(s.machine?OR:'rgba(237,115,31,.6)'):can[k]?COL.mu:COL.track;c.lineWidth=on?1.6:can[k]?1.2:1;c.setLineDash(on?[]:[3,4]);c.beginPath();c.moveTo(cx,cy);c.lineTo(ex,ey);c.stroke();c.setLineDash([]);
      if(on&&s.machine){const f=(now/1600+k/NS)%1;c.fillStyle=OR2;c.beginPath();c.arc(ex+(cx-ex)*f,ey+(cy-ey)*f,2,0,7);c.fill();}c.fillStyle=on?OR:COL.ink;c.fillRect(ex-4,ey-4,8,8);if(!on){c.strokeStyle=can[k]?COL.soft:COL.rule;c.lineWidth=can[k]?1.2:.8;c.strokeRect(ex-4,ey-4,8,8);if(can[k]>1){c.strokeStyle=COL.tx;c.strokeRect(ex-6.5,ey-6.5,13,13);}}} // a room that would count towards the Machine: a bright empty socket (sockets.ts), framed twice if the Machine can't do without it; one that can't count: a dim one
    const rr2=s.machine?18+Math.sin(now/500)*1.5:14;if(s.machine){c.strokeStyle=OR;c.lineWidth=2.5;c.beginPath();c.arc(cx,cy,rr2,0,7);c.stroke();c.fillStyle=OR2;c.beginPath();c.arc(cx,cy,rr2*.6,0,7);c.fill();}
    else{c.setLineDash([3,3]);c.strokeStyle=OR2;c.lineWidth=1.3;c.beginPath();c.arc(cx,cy,rr2,0,7);c.stroke();c.setLineDash([]);c.font='500 7px "JetBrains Mono",monospace';c.textAlign='center';const mt='the machine · '+G.looping+'/'+MACHINE_NEED,mw=c.measureText(mt).width;c.fillStyle=alpha('void',.8);c.fillRect(cx-mw/2-3,cy+rr2+15,mw+6,10);c.fillStyle=COL.soft;c.fillText(mt,cx,cy+rr2+22.5);c.textAlign='left';}}}
