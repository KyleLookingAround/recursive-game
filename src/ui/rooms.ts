// Drawing the rooms: floors and walls, each room's furniture, the training rooms' live wall screens, and the build reveal.
import { drawEvalsRoom } from './evals.ts';
import { MACHINE_NEED, NS, machineToBuild, ROOM_DEFS, STAFF_FX, clamp, fmt } from '../sim/logic.ts';
import type { Derived } from '../sim/logic.ts';
import { rr } from './canvas.ts';
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { FONT, LABEL, alpha } from './paint.ts';
import { LAY, TS, doorOf, roomName, siteCost, siteId, siteK, spotsOf } from './layout.ts';
import type { Plot, Visible } from './layout.ts';
import { pop } from './people.ts';
import { agentState, drawRobots } from './robots.ts';
import { drawTowerScreen, newHistory, pushHistory } from './towerscreen.ts';
const screenBox={x:0,y:0,w:0,h:0};
import { drawGenTag, drawServerRoomLive, drawServerRoomStatic, rackSt, syncRacks } from './racks.ts';
import { BAD, CR, DIM, MU, OR, OR2, WALL, cosmetic, s, sd } from './state.ts';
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
export const FLOOR: Record<string, string>={office:COL.floorOffice,lounge:COL.floorLounge,break:COL.floorBreak,servers:COL.floorServers,power:COL.floorPower,cooling:COL.floorCooling,data:COL.floorData,grading:COL.coal,hall:COL.floorHall};
export function wall(c: Ctx,r: Plot,id: string,lit: boolean){const X=r.x*TS,Y=r.y*TS,W=r.w*TS,H=r.h*TS;c.fillStyle=FLOOR[id]||COL.floor;c.fillRect(X,Y,W,H);
  if(id==='office'||id==='lounge'){c.fillStyle='rgba(120,70,40,.07)';c.fillRect(X+6,Y+6,W-12,H-12);}
  if(id==='break'){c.strokeStyle='rgba(140,100,60,.07)';c.lineWidth=1;for(let i=4;i<H;i+=5){c.beginPath();c.moveTo(X,Y+i);c.lineTo(X+W,Y+i);c.stroke();}}
  if(id==='servers'||id==='cooling'||id==='data'){c.strokeStyle='rgba(120,160,200,.05)';c.lineWidth=1;for(let i=11;i<W;i+=11){c.beginPath();c.moveTo(X+i,Y);c.lineTo(X+i,Y+H);c.stroke();}for(let j=11;j<H;j+=11){c.beginPath();c.moveTo(X,Y+j);c.lineTo(X+W,Y+j);c.stroke();}}
  if(id==='power'){c.fillStyle='rgba(230,190,60,.06)';for(let i=0;i<W;i+=14){c.beginPath();c.moveTo(X+i,Y+H-4);c.lineTo(X+i+7,Y+H-4);c.lineTo(X+i+3,Y+H);c.lineTo(X+i-4,Y+H);c.fill();}}
  c.strokeStyle='rgba(255,255,255,.025)';c.lineWidth=1;for(let i=1;i<r.w;i++){c.beginPath();c.moveTo(X+i*TS,Y);c.lineTo(X+i*TS,Y+H);c.stroke();}for(let j=1;j<r.h;j++){c.beginPath();c.moveTo(X,Y+j*TS);c.lineTo(X+W,Y+j*TS);c.stroke();}
  const d=doorOf(id),dx=d.x*TS,top=LAY[id].door==='top',glass=id==='grading';c.strokeStyle=lit?OR:glass?alpha('slate',.42):WALL;c.lineWidth=glass?3:2;c.beginPath();
  if(top){c.moveTo(dx-10,Y);c.lineTo(X,Y);c.lineTo(X,Y+H);c.lineTo(X+W,Y+H);c.lineTo(X+W,Y);c.lineTo(dx+10,Y);}else{c.moveTo(dx+10,Y+H);c.lineTo(X+W,Y+H);c.lineTo(X+W,Y);c.lineTo(X,Y);c.lineTo(X,Y+H);c.lineTo(dx-10,Y+H);}c.stroke();if(glass)glassFrame(c,X,Y,W,H,dx,top);
}
/** Room names, drawn after the people and the traffic so nothing overprints them: each on a dark tag in the room's
   bottom-left corner, grown with the label scale (paint.ts) while the camera fits the wider lab. */
export function drawNames(c: Ctx,V: Visible[]){const h=11*LABEL.k;c.font=LABEL.name;c.textAlign='left';
  for(const v of V){if(v.site)continue;const r=LAY[v.id],X=r.x*TS,Y=r.y*TS,H=r.h*TS;if(!LABEL.clear(Y+H-1-h,Y+H-1))continue;const t=roomName(v.id).toLowerCase(),w=c.measureText(t).width;
    c.fillStyle=NAME_TAG;c.fillRect(X+1.5,Y+H-1.5-h,w+5,h);c.fillStyle=MU;c.fillText(t,X+4,Y+H-4);
    if(v.id==='servers'){drawGenTag(c,rackSt.gen,r.w*TS-w-10);c.font=LABEL.name;}}}
const NAME_TAG=alpha('void',.75);
/** The level and screen tags on the wall above each training room's screen, drawn after the people: in a room whose
   door is at the top (Code repair) researchers walk through them (Round 7: one stood on "own tests · d10"). */
export function drawWallTags(c: Ctx,V: Visible[]){for(const v of V){const k=siteK(v.id);if(v.site||k<0)continue;
  const r=LAY[v.id],X=r.x*TS,Y=r.y*TS,W=r.w*TS,sx=X+8,sy=Y+6,sw=W-16,d=sd(k)!,m=mon[k];
  {const lt='lv'+(d.level+1);c.font='600 6px "JetBrains Mono",monospace';const tw=c.measureText(lt).width+5;c.fillStyle=COL.screen;c.fillRect(sx+2,sy-5,tw,7.5);c.fillStyle=OR2;c.fillText(lt,sx+4.5,sy+.5);
    // the screen's own words (Mazes' "self-made · d4") on a tag of their own at the screen's other corner, off its art (Round 6)
    const g=m.x&&SCREEN[k].tag?SCREEN[k].tag!(m.x):'';if(g){const gw=c.measureText(g).width+5;c.fillStyle=COL.screen;c.fillRect(sx+sw-2-gw,sy-5,gw,7.5);c.fillStyle=OR2;c.textAlign='right';c.fillText(g,sx+sw-4.5,sy+.5);c.textAlign='left';}}}}

/** The grading office is glass: a pale pane on every wall, steel posts each tile, and a thin glint along the inside. */
function glassFrame(c: Ctx,X: number,Y: number,W: number,H: number,dx: number,top: boolean){
  c.strokeStyle=alpha('white',.16);c.lineWidth=.6;c.strokeRect(X+2,Y+2,W-4,H-4);
  c.fillStyle=COL.steel;const dy=top?Y:Y+H;
  for(let x=X;x<=X+W+.1;x+=TS){if(Math.abs(x-dx)<11)continue;c.fillRect(x-1.2,Y-1.8,2.4,3.6);c.fillRect(x-1.2,Y+H-1.8,2.4,3.6);}
  for(let y=Y+TS;y<Y+H-.1;y+=TS){c.fillRect(X-1.8,y-1.2,3.6,2.4);c.fillRect(X+W-1.8,y-1.2,3.6,2.4);}
  c.fillStyle=COL.steel;c.fillRect(dx-11,dy-1.8,2,3.6);c.fillRect(dx+9,dy-1.8,2,3.6);}
export function desk(c: Ctx,x: number,y: number,on: boolean,ai: boolean){c.fillStyle=COL.panel;c.fillRect(x-7,y-9,14,6);c.fillStyle=on?(ai?'rgba(237,115,31,.85)':'rgba(236,147,83,.55)'):COL.card2;c.fillRect(x-4,y-11,8,4);}
export function drawTraining(c: Ctx,r: Plot,k: number,now: number,ratio: number){const x=s.st[k],d=sd(k)!,X=r.x*TS,Y=r.y*TS,W=r.w*TS;const m=mon[k];
  const sx=X+8,sy=Y+6,sw=W-16,sh=TS*1.95;{const g=c.createRadialGradient(X+W/2,sy+sh,4,X+W/2,sy+sh+14,W*.55);g.addColorStop(0,'rgba(237,115,31,'+(.10+(m.flash>0?.12:0))+')');g.addColorStop(1,'rgba(237,115,31,0)');c.fillStyle=g;c.fillRect(X+1,sy+sh,W-2,r.h*TS-sh-8);}c.fillStyle=COL.screen;rr(c,sx,sy,sw,sh,3);c.fill();c.strokeStyle=m.flash>0?OR:COL.rule;c.lineWidth=1.2;rr(c,sx,sy,sw,sh,3);c.stroke();
  if(m.x){c.save();c.beginPath();c.rect(sx+1,sy+1,sw-2,sh-2);c.clip();const sb=screenBox;sb.x=sx+3;sb.y=sy+3;sb.w=sw-6;sb.h=sh-6;SCREEN[k].draw(m.x,c,sb,m.t,m.t>=1&&m.x.hack,true);c.restore();
    if(m.t>=1&&m.x.hack){c.fillStyle=BAD;c.font='700 6.5px "JetBrains Mono",monospace';c.textAlign='right';c.fillText('HACK',sx+sw-3,sy+sh-3);c.textAlign='left';}}
  // automation lights + level
  ['W','S','L'].forEach((p,i)=>{const on=x.auto>i;c.fillStyle=on?OR:COL.track;c.fillRect(X+W-30+i*9,Y+TS*2.25,7,5);});
  // skill bar under the screen
  c.fillStyle=COL.track;c.fillRect(sx,sy+sh+2,sw,2);c.fillStyle=OR;c.fillRect(sx,sy+sh+2,sw*d.skill,2);
  const sp=spotsOf(siteId(k));sp.forEach((p,i)=>desk(c,p[0]*TS,p[1]*TS,i<x.res,false));
  if(s.rooms.break)sp.forEach((p,i)=>{if(i<x.res)mug(c,p[0]*TS+9,p[1]*TS-6);}); // the break room's morale: a mug on every occupied desk
  if(d.steer>0)steerLines(c,sp,Math.min(x.res,sp.length),d.steer/(STAFF_FX.steer*x.res),X+W/2,sy+sh+5,now);
  if(x.auto>=1)drawRobots(c,siteId(k),agentState(k,x.agents,ratio,fmt),now);}
/** A coffee mug from the break room (its morale), beside a researcher's desk. */
function mug(c: Ctx,x: number,y: number){c.fillStyle=COL.paper;c.fillRect(x-1.5,y-3,3,3);c.strokeStyle=COL.paper;c.lineWidth=.6;c.beginPath();c.arc(x+2,y-1.5,1,-1.6,1.6);c.stroke();}
/** Researchers steering a self-improving room's loop (STAFF_FX.steer): a thin line from each occupied desk up to the wall
   screen, a pulse riding it towards the screen. Brighter with the break room's morale, faint while they are tired. */
function steerLines(c: Ctx,sp: [number,number][],n: number,str: number,tx: number,ty: number,now: number){const a=clamp(.12+.22*str,.08,.42);
  for(let i=0;i<n;i++){const x0=sp[i][0]*TS,y0=sp[i][1]*TS-12,ex=tx+(x0-tx)*.35;c.strokeStyle='rgba(237,115,31,'+a+')';c.lineWidth=.7;c.beginPath();c.moveTo(x0,y0);c.lineTo(ex,ty);c.stroke();
    const f=((now/2200)*(.6+.4*str)+i*.37)%1;c.fillStyle='rgba(255,170,110,'+(a+.25)+')';c.beginPath();c.arc(x0+(ex-x0)*f,y0+(ty-y0)*f,1.1,0,7);c.fill();}}
/** Rooms being built: id -> seconds of reveal left. */
export const buildFx: Record<string, number>={};
export function drawBuildFx(c: Ctx,dt: number){for(const id in buildFx){const r=LAY[id],X=r.x*TS,Y=r.y*TS,W=r.w*TS,H=r.h*TS,t=buildFx[id];const y=Y+H*(1-t);
    c.fillStyle='rgba(12,13,15,'+(t*.9)+')';c.fillRect(X,Y,W,H*(1-(1-t)));c.fillStyle='rgba(237,115,31,'+(t*.8)+')';c.fillRect(X,Y+H*t-1.5,W,3);
    if(t>.95)pop(r.x+r.w/2,r.y+r.h/2,'built',OR2);buildFx[id]-=dt*1.1;if(buildFx[id]<=0)delete buildFx[id];}}
/** Seconds since the last frame, set by drawLab before the rooms draw. */
export let frameDt=0;export function setFrameDt(dt: number){frameDt=dt;}
export function drawRoom(c: Ctx,v: Visible,now: number,G: Derived){const id=v.id,r=LAY[id],X=r.x*TS,Y=r.y*TS,W=r.w*TS,H=r.h*TS;
  if(v.site){c.setLineDash([4,4]);c.strokeStyle=s.c.gte(siteCost(id))?OR:COL.rule;c.lineWidth=1.4;c.strokeRect(X+1,Y+1,W-2,H-2);c.setLineDash([]);
    const lk=LABEL.k;if(!LABEL.clear(Y+H/2-11*lk,Y+H/2+11*lk))return;c.textAlign='center';c.font=LABEL.site;c.fillStyle=s.c.gte(siteCost(id))?OR2:MU;c.fillText('+ '+roomName(id),X+W/2,Y+H/2-2*lk);c.font=LABEL.siteSub;c.fillStyle=DIM;c.fillText('build · $'+fmt(siteCost(id)),X+W/2,Y+H/2+9*lk);c.textAlign='left';return;}
  const k=siteK(id);wall(c,r,id,k>=0&&mon[k].flash>0);
  if(k>=0){drawTraining(c,r,k,now,G.computeRatio);return;}
  if(id==='servers'){syncRacks(s.racks,(s.gpu||0)+1,G.coolEff,G.powerEff,frameDt);drawServerRoomStatic(c,rackSt);drawServerRoomLive(c,rackSt,now);}
  else if(id==='power'){const n=Math.min(9,s.gens);for(let i=0;i<n;i++){const gx=X+16+(i%5)*25,gy=Y+20+((i/5)|0)*28;c.strokeStyle=COL.rule;c.lineWidth=1.2;c.beginPath();c.arc(gx,gy,9,0,7);c.stroke();c.save();c.translate(gx,gy);c.rotate(now/300+i);c.strokeStyle=OR2;c.beginPath();for(let b=0;b<3;b++){c.moveTo(0,0);c.lineTo(Math.cos(b*2.09)*7,Math.sin(b*2.09)*7);}c.stroke();c.restore();}
    const pw=G.powerEff;c.fillStyle=COL.track;c.fillRect(X+8,Y+H-16,W-16,3);c.fillStyle=pw<1?BAD:OR;c.fillRect(X+8,Y+H-16,(W-16)*pw,3);}
  else if(id==='grading'){spotsOf('grading').forEach((p,i)=>desk(c,p[0]*TS,p[1]*TS,i<s.graders,false));
    const back=Math.max(0,G.genTotal-G.J),pile=Math.min(10,Math.ceil(Math.log10(1+back)*3));for(let i=0;i<pile;i++){c.fillStyle=i%2?COL.paper:COL.paper2;c.fillRect(X+W-18,Y+H-10-i*2.2,11,2);}
    const nb=Math.min(6,s.bots||0);for(let i=0;i<nb;i++){c.fillStyle=G.botsOn>i?OR:COL.rule;c.fillRect(X+W-12,Y+8+i*7,7,5);}}
  else if(id==='office'){c.fillStyle=COL.board;c.fillRect(X+W-58,Y+5,40,16);c.strokeStyle=COL.marker;c.lineWidth=.8;c.beginPath();c.moveTo(X+W-55,Y+15);c.quadraticCurveTo(X+W-48,Y+6,X+W-42,Y+14);c.moveTo(X+W-38,Y+10);c.lineTo(X+W-24,Y+10);c.moveTo(X+W-38,Y+14);c.lineTo(X+W-28,Y+14);c.stroke();c.strokeStyle=BAD;c.beginPath();c.arc(X+W-27,Y+16,3,0,7);c.stroke();
    desk(c,X+1.6*TS,Y+2.2*TS+8,true,true);c.fillStyle=COL.plant;c.beginPath();c.arc(X+W-14,Y+14,6,0,7);c.fill();c.fillStyle=COL.walnut;c.fillRect(X+W-16,Y+18,4,5);
    c.font='500 6.5px "JetBrains Mono",monospace';c.fillStyle=OR2;c.fillText('grading bench',X+1.6*TS+12,Y+2.2*TS);}
  else if(id==='data'){const sh=Math.min(5,1+Math.floor((s.licenses||0)/2)+(s.rlvl.data||0));for(let i=0;i<sh;i++){const bx=X+8+i*25;c.fillStyle=COL.shelf;c.fillRect(bx,Y+8,20,30);for(let l=0;l<4;l++){const filled=((s.data/Math.max(1,G.dCap))*4)>l;c.fillStyle=filled?(l%2?COL.data:COL.dataDark):COL.panel;c.fillRect(bx+2,Y+33-l*7,16,4);}}
    const nc=Math.min(4,s.crawlers||0);for(let i=0;i<nc;i++){const a=now/700+i*1.7,cx=X+W-22+Math.cos(a)*9,cy=Y+20+Math.sin(a*1.3)*7;c.strokeStyle=COL.mu;c.lineWidth=.8;c.beginPath();for(let l=0;l<4;l++){const q=l*.8+Math.sin(now/90+l)*.2;c.moveTo(cx,cy);c.lineTo(cx+Math.cos(q)*4,cy+Math.sin(q)*4);c.moveTo(cx,cy);c.lineTo(cx-Math.cos(q)*4,cy+Math.sin(q)*4);}c.stroke();c.fillStyle=COL.dim;c.beginPath();c.arc(cx,cy,1.8,0,7);c.fill();}
    spotsOf('data').forEach((p,i)=>desk(c,p[0]*TS,p[1]*TS,i<(s.curators||0),false));}
  else if(id==='cooling'){const n=Math.min(8,s.chillers||0),flow=G.coolEff,dim=chillDim(G); // a heatwave takes the chillers' water: their fans dim and their casings run hot (weather.ts)
    for(let i=0;i<n;i++){const gx=X+14+(i%4)*30,gy=Y+16+((i/4)|0)*24;c.fillStyle=COL.chiller;c.fillRect(gx-10,gy-9,20,18);if(dim>0){c.fillStyle=alpha('bad',dim*(.22+.06*Math.sin(now/300+i)));c.fillRect(gx-10,gy-9,20,18);}c.strokeStyle=COL.chillerEdge;c.lineWidth=1;c.strokeRect(gx-10,gy-9,20,18);c.save();c.translate(gx,gy);c.rotate(now/180*(.4+flow));c.strokeStyle=dim>0?alpha('water',1-.65*dim):COL.water;c.beginPath();for(let b=0;b<4;b++){c.moveTo(0,0);c.lineTo(Math.cos(b*1.57)*6,Math.sin(b*1.57)*6);}c.stroke();c.restore();}
    for(let i=0;i<(s.recyc||0);i++){c.fillStyle=COL.tank;c.beginPath();c.arc(X+W-14,Y+H-22-i*12,5,0,7);c.fill();c.strokeStyle=COL.water;c.lineWidth=.8;c.stroke();}
    if(!n){c.font='500 7px "JetBrains Mono",monospace';c.fillStyle=DIM;c.fillText('no chillers yet',X+8,Y+20);}}
  else if(id==='break'){c.fillStyle=COL.counter;c.fillRect(X+10,Y+10,14,10);c.fillStyle=OR2;c.fillRect(X+14,Y+12,6,4);for(let i=0;i<3;i++){const f=((now/1400+i/3)%1);c.fillStyle='rgba(220,220,220,'+(.25*(1-f))+')';c.beginPath();c.arc(X+17+Math.sin(f*6+i)*2,Y+9-f*10,1.4+f*1.5,0,7);c.fill();}
    c.fillStyle=COL.plant;c.beginPath();c.arc(X+W-12,Y+H-14,5,0,7);c.fill();c.fillStyle=COL.panel;rr(c,X+40,Y+48,60,14,4);c.fill();c.fillStyle=COL.rack;c.beginPath();c.arc(X+W-30,Y+34,10,0,7);c.fill();}
  else if(id==='evals')drawEvalsRoom(c,r,now,G); // across the road (evals.ts)
  else if(id==='lounge'){c.fillStyle=COL.plant;c.beginPath();c.arc(X+10,Y+H-12,5,0,7);c.arc(X+W-10,Y+H-12,5,0,7);c.fill();for(let i=0;i<8;i++){c.fillStyle=COL.panel;rr(c,X+10+(i%4)*28,Y+22+((i/4)|0)*28,14,12,4);c.fill();}}
  else if(id==='hall'){const cx=X+W/2,cy=Y+H/2;
    for(let k=0;k<NS;k++){const a=-Math.PI/2+k*Math.PI*2/NS,ex=cx+Math.cos(a)*48,ey=cy+Math.sin(a)*70,on=s.st[k].built&&s.st[k].auto>=3;c.strokeStyle=on?(s.machine?OR:'rgba(237,115,31,.6)'):COL.track;c.lineWidth=on?1.6:1;c.setLineDash(on?[]:[3,4]);c.beginPath();c.moveTo(cx,cy);c.lineTo(ex,ey);c.stroke();c.setLineDash([]);
      if(on&&s.machine){const f=(now/1600+k/NS)%1;c.fillStyle=OR2;c.beginPath();c.arc(ex+(cx-ex)*f,ey+(cy-ey)*f,2,0,7);c.fill();}c.fillStyle=on?OR:COL.machineOff;c.fillRect(ex-4,ey-4,8,8);}
    const rr2=s.machine?18+Math.sin(now/500)*1.5:14;if(s.machine){c.strokeStyle=OR;c.lineWidth=2.5;c.beginPath();c.arc(cx,cy,rr2,0,7);c.stroke();c.fillStyle=OR2;c.beginPath();c.arc(cx,cy,rr2*.6,0,7);c.fill();}
    else{c.setLineDash([3,3]);c.strokeStyle=OR2;c.lineWidth=1.3;c.beginPath();c.arc(cx,cy,rr2,0,7);c.stroke();c.setLineDash([]);c.font='500 7px "JetBrains Mono",monospace';c.fillStyle=MU;c.textAlign='center';c.fillText('the machine · '+(G.looping>=MACHINE_NEED&&machineToBuild(s).length?'needs '+roomName(siteId(machineToBuild(s)[0])).toLowerCase():G.looping+'/'+MACHINE_NEED),cx,cy+rr2+12);c.textAlign='left';}}}
