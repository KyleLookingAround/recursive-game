// The world outside (road, trees, solar field, trucks, night), the robot vacuum, the camera, and drawing the whole lab scene.
// Also the lab canvas's touch input: pan, pinch, wheel and forgiving taps.
import { BEATS, canAuto, canBuild, clamp, powerShort } from '../sim/logic.ts';
import { canShed, shedOpen } from '../sim/workshop.ts';
import type { Derived } from '../sim/logic.ts';
import { closeBench, openBench } from './bench.ts';
import { dims, lc, lx } from './canvas.ts';
import type { Person } from './people.ts';
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { LABEL, alpha, setLabelScale } from './paint.ts';
import { BUILDINGS, GATE_X, HOME, LAY, PLAN, TS, doorOf, isBuilt, outside, partsOf, roomName, siteAvail, siteCost, siteWait, siteId, siteK, visibleRooms } from './layout.ts';
import { lane, wayIn } from './walks.ts';
import { drawExam, skipExam, examBusy } from './exam.ts';
import { JOB_K } from '../sim/exam.ts';
import { drawNorth } from './examroom.ts';
import type { Building, Visible } from './layout.ts';
import { eventTop } from './events.ts';
import { answer, buzz, dropToast, toast } from './modals.ts';
import { hint, isHint, besidePlot, openRoom, openSite, setStepWays, stepBuy, sheet, shortNow, closeSheet } from './panels.ts';
import { reportErr } from './report.ts';
import { SENT, AWAITED, hurryFirst, sentFrom, atWork, onBooks, drawExtras, drawMarks, drawPerson, people, pop } from './people.ts';
import { CarPark, LOT } from './carpark.ts';
import { busState, drawBus, stepBus } from './busstop.ts';
import { drawInspector, inspectorState, stepInspector } from './inspector.ts';
import { drawDots, dotAt } from './dots.ts';
import { drawDoorLamp, drawRoomShade } from './lights.ts';
import { BUILD3, NAMES, buildFx, drawBuildFx, drawNames, drawWallTags, drawFittings, drawRoom, fitKey, mon, setFrameDt, stars, nameFoot, nameAt, nameSays } from './rooms.ts';
import { drawLamps, drawLawn } from './grounds.ts';
import { cause, held, stepSupply } from './supply.ts';
import { GROUND3, GROUNDS, HALL_GROUND, PLACES, POND3, SPY as GROUND_SPY, drawEdges, drawGrounds, groundKey, hallGround } from './gardens.ts';
import { nameIn, nameUp } from './theme.ts';
import { boxOf, drawBuilding, drawSite, duskIn, HALL3 } from './shell.ts';
import { backCount, drawPicture, lacking, drawStill, prepStill, setStillView } from './still.ts';
import { forgetRacks, startRefit } from './racks.ts';
import { cartFrom, cartSpy, drawTraffic, trafficCounts } from './traffic.ts';
import { CAMPUS_Y1, HALLS, SOUTH3, SOUTH_SPY, SUB, delivered, drawCampus, hallAt, hallsOnline, setDelivered, trunks } from './campus.ts';
import { RESERVED } from '../data/rooms.ts';
import { AREAS, AT, HOME_R, REACH, RIVER, SHORT_S, short } from '../river/plan.ts';
import { TAPS } from '../river/vehicles.ts';
/** The river's own ground, paths and water (src/river/ground.ts), drawn in place of everything outside the rooms. */
export const PLACE3: {draw: ((c: Ctx,now: number,dt: number,G: Derived,ids: string[])=>void)|null}={draw:null};
/** Called at the end of each frame of the map (the river's slips and tags: src/river/boards.ts). */
export const AFTER: ((G: Derived)=>void)[]=[];
/** Drawn over the night and under the names. */
export const OVER: ((c: Ctx)=>void)[]=[];
/** The room the view is inside (src/river/inside.ts), and where its dock begins (CSS px from the lab's top). `covers`: the dock hides everything below that, so the map is painted only above it. `leave`: the player took hold of the map. */
export const inside: {id: string;foot: number;covers: boolean;leave: ()=>void;tap: (x: number,y: number)=>void}={id:'',foot:0,covers:false,leave(){},tap(){}};
if(RIVER)cartFrom.say=k=>sentFrom(siteId(k));
const HALL_TAP: Visible={id:'servers',site:false};let lastHalls=-1,lastCrew=-1;
import { YARD, drawPlant, plantState, stepPlant } from './plant.ts';
import { crateState, drawCrates } from './crates.ts';
import { crawlerState, drawCrawler, stepCrawler } from './crawler.ts';
import { drawFibre, fibreState } from './fibre.ts';
import { doorBadge, doorBox, robotAt, setWakeLook, tapRobot, wakeBusy, wakeClose } from './waking.ts';
import { setOnceAt, setOnceLook } from './once.ts';
import { FACTORY_VIEW, boards, worksBox, drawOutlines, drawWorks, sawPlot, setFly, setLookOnce, tapWorks, worksAt, worksBadge } from './workshop.ts';
import { said } from '../river/words.ts';
import { machineOffered } from './sockets.ts';
import { drawTanker, stepTanker, tankerState } from './tanker.ts';
import { drawHeat, drawHeatCast, drawRain, drawWet, heatState, nameBoxes, rainState, roofStreaks, lawnStreaks, setNameBoxes, setRoofs, showSky, stepWet } from './weather.ts';
import { RAIL_Y, STOP_X, drawRail, onCanvas, sendCommuter, sendFreight, spyRail, stepTrains, trainLights, trainsMidway, trainsOut } from './trains.ts';
import { drawConveyor, drawGradRooms, freshGrad, gradBusy, gradPlot, gradShowing, SHOW_TIME, gradState, stepGrad } from './graduation.ts';
import { $, BAD, CRI, GOOD, OR, OR2, s, ui } from './state.ts';
/* ---- the world outside ---- */
/** A delivery truck on the road: it stops at the entrance for `stop` seconds, then announces `what`. */
export interface Truck { x: number; v: number; stop: number; what: string; col: string; gen?: number; }
type Hardware = { racks: number; gens: number; chillers: number; lic: number; gpu: number };
/** The plots drawn as rooms or sites this frame. */
const shownNow=new Set<string>();
export let trucks: Truck[]=[],vacuum: { x: number; y: number; dir: number; leg: number; ty?: number }={x:3,y:6.5,dir:1,leg:0},lastHW: Hardware | null=null;
/** The hour where the player is. __hour: the phone speed page times day and night in one sitting (tools/phone_test.py). */
export function hourNow(){const d=new Date();return (window as unknown as {__hour?: number}).__hour??d.getHours()+d.getMinutes()/60;}
export function nightness(){const h=hourNow();
  return clamp(Math.max(0,Math.cos((h-1)/24*Math.PI*2))*1.3-.15,0,1);}
/** The lab's sign, west of the gate (world px). */
const SIGN={x:GATE_X*TS-78,y:-1.9*TS,w:64,h:11};
/** The 3D look's night: one light map over the whole picture, with pools of light where lamps, screens and lit rooms are (docs/ART.md). `lit`: how lit a room is, 0 to 1. */
export const NIGHT3: {draw: ((c: Ctx,night: number,lit: (id: string)=>number,V: Visible[])=>void)|null}={draw:null};
const litNow: Record<string, number>={};
export function drawOutside(c: Ctx,now: number,dt: number,G: Derived){const n=NIGHT3.draw?0:nightness();
  if(RIVER){PLACE3.draw?.(c,now,dt,G,[...shownNow]);drawWorks(c,now);showSky(!!s.rv.water);stepPlant(dt,G);stepWet(G,dt);drawWet(c,G,now,WORLD.x0-600,WORLD.y0-600,WORLD.x1+600,WORLD.y1+600);return;}
  drawLawn(c,WORLD.x0-600,WORLD.y0-600,WORLD.x1-WORLD.x0+1200,WORLD.y1-WORLD.y0+1200,GB.x+2,GB.y+2,GB.x+GB.w-2,GB.y+GB.h-2,n>.5);
  {const ids=[...shownNow];drawPicture(c,'ground',GB,groundKey(ids,n>.5),true,c=>drawGrounds(c,ids,n>.5));
    if(GROUND3.works&&hallGround(ids))drawPicture(c,'hallground',HALL_GROUND,'open',false,c=>GROUND3.works!(c));}
  // road along the top, pavement, and the entrance path
  const ry=-3.6*TS;c.fillStyle=COL.road;c.fillRect(WORLD.x0-200,ry-TS*.7,WORLD.x1-WORLD.x0+400,TS*1.4);c.strokeStyle=COL.rule;c.lineWidth=1;c.setLineDash([8,8]);c.beginPath();c.moveTo(WORLD.x0-200,ry);c.lineTo(WORLD.x1+200,ry);c.stroke();c.setLineDash([]);
  c.fillStyle=COL.kerb;c.fillRect(WORLD.x0-200,ry+TS*.7,WORLD.x1-WORLD.x0+400,4);
  // the lab's sign, by the gate
  c.fillStyle=COL.card;c.fillRect(SIGN.x,SIGN.y,SIGN.w,SIGN.h);c.strokeStyle=COL.edge;c.strokeRect(SIGN.x,SIGN.y,SIGN.w,SIGN.h);c.font='600 6px "JetBrains Mono",monospace';c.fillStyle=OR;c.fillText('RECURSIVE LABS',SIGN.x+4,SIGN.y+8);
  // the campus south of the lab: data halls, the substation and the lines (under the trees)
  drawNorth(c); // the building across the road (examroom.ts)
  drawCampus(c,G,now);stepPlant(dt,G);drawPlant(c,G,now);stepTanker(dt);drawTanker(c,now,n);stepCrawler(dt);drawCrawler(c);drawFibre(c);stepTrains(dt);drawRail(c,n);drawWorks(c,now); // the workshop and what its robots build (workshop.ts)
  // a solar field appears with the generators
  const panels=Math.min(12,Math.floor((s.gens||0)/2));for(let i=0;i<panels;i++){const px=(23.4+(i%2)*1.1)*TS,py=(25.6+((i/2)|0)*1.2)*TS;c.fillStyle=COL.solar;c.fillRect(px,py,TS*.9,TS*.9);c.strokeStyle=COL.solarEdge;c.lineWidth=.6;c.strokeRect(px,py,TS*.9,TS*.9);c.beginPath();c.moveTo(px+TS*.45,py);c.lineTo(px+TS*.45,py+TS*.9);c.stroke();}
  // delivery trucks bring new hardware
  trucks.forEach(t=>{t.x+=t.v*dt;if(t.stop>0&&Math.abs(t.x-GATE_X*TS)<6){if(t.gen){startRefit(t.gen);t.gen=0;}t.v=0;t.stop-=dt;if(t.stop<=0){t.v=70;pop(GATE_X,-2.6,t.what,OR2);}}
    const x=t.x,y=ry-TS*.45;c.fillStyle=COL.panel;c.fillRect(x-16,y,26,12);c.fillStyle=t.col;c.fillRect(x+10,y+2,8,10);c.fillStyle=COL.slate;c.fillRect(x+15,y+3,3,4);c.fillStyle=COL.ink;c.beginPath();c.arc(x-10,y+12,2.4,0,7);c.arc(x+12,y+12,2.4,0,7);c.fill();
    if(n>.3){c.fillStyle='rgba(255,230,160,.35)';c.beginPath();c.moveTo(x+18,y+5);c.lineTo(x+40,y);c.lineTo(x+40,y+12);c.fill();}});
  trucks=trucks.filter(t=>t.x<WORLD.x1+300);
  // the car park: one car per person at work, so hires drive in and shifts drive home
  CarPark.drawLot(c);if(!parkReady){park.set(atWork);parkReady=true;}else park.step(atWork,dt);park.draw(c,n,0,now);stepBus(atWork,dt);drawBus(c,onBooks,n);stepInspector(dt);drawInspector(c,n,now);
  // rain wets the lawns and fills the puddles; a heatwave shimmers (weather.ts)
  showSky(!!s.rv.water);stepWet(G,dt);drawWet(c,G,now,WORLD.x0-600,WORLD.y0-600,WORLD.x1+600,WORLD.y1+600);drawHeat(c,G,now,WORLD.x0-600,WORLD.y0-600,WORLD.x1+600,WORLD.y1+600);
  // night falls outside the building
  if(n>0){c.fillStyle='rgba(5,8,20,'+(n*.45)+')';c.fillRect(WORLD.x0-600,WORLD.y0-600,WORLD.x1-WORLD.x0+1200,WORLD.y1-WORLD.y0+1200);}
  drawLamps(c,n);}
export const park=new CarPark();let parkReady=false;
/** A save was loaded in place: the hardware and halls already there are the loaded lab's, not deliveries (no trucks, no hall toasts), as after a reload. */
/** Who brings what is bought to the river's map, and what a save loaded in place tells them. */
export const COMES: {goods: ((add: Record<'rack'|'generator'|'chiller',number>)=>void)|null;data: ((sets: number)=>void)|null;quiet: (()=>void)|null}={goods:null,data:null,quiet:null};
export function quietWorld(){COMES.quiet?.();hold=null;holdT=0;lastHW=null;lastHalls=-1;lastCrew=-1;trucks=[];setDelivered(-1);forgetRacks();}
const DRIVE=6.9; // seconds from out of sight to the gate, however wide the grounds are: a purchase is answered as soon as it always was
const truckV=()=>(GATE_X*TS-WORLD.x0+120)/DRIVE;
export function hwCheck(){if(RIVER){if(lastHW&&(s.gpu||0)>lastHW.gpu)startRefit((s.gpu||0)+1);const now={racks:s.racks,gens:s.gens,chillers:s.chillers||0,lic:s.licenses||0,gpu:s.gpu||0};if(lastHW)COMES.goods?.({rack:now.racks-lastHW.racks,generator:now.gens-lastHW.gens,chiller:now.chillers-lastHW.chillers}),COMES.data?.(now.lic-lastHW.lic);lastHW=now;hallNews(hallsOnline(s.racks||0));return;} /* on the river they come by boat (src/river/boat.ts) */const hw: Hardware={racks:s.racks,gens:s.gens,chillers:s.chillers||0,lic:s.licenses||0,gpu:s.gpu||0};if(lastHW){const add=(k: keyof Hardware,what: string,col: string)=>{if(hw[k]>lastHW![k]&&trucks.length<3)trucks.push({x:WORLD.x0-120,v:truckV(),stop:1.4,what,col});};if(hallsOnline(hw.racks)>0&&hw.racks>lastHW.racks){const add=hw.racks-lastHW.racks;const to=hw.racks;if(delivered<0)setDelivered(lastHW.racks);if(!sendFreight(Math.ceil(add/6),()=>{setDelivered(to);pop(STOP_X,RAIL_Y-1.4,'+'+add+' racks by rail',OR2);}))setDelivered(to);}else add('racks','+racks',OR);add('gens','+generator',COL.gold);add('chillers','+chiller',COL.water);if(hw.lic>lastHW.lic&&s.rooms.data)pop(LAY.data.x-.2,LAY.data.y+.7,'+dataset by fibre',COL.data); // licensed data comes down the fibre (fibre.ts)
  if(hw.gpu>lastHW.gpu)trucks.push({x:WORLD.x0-120,v:truckV(),stop:1.4,what:'+GPUs · gen '+(hw.gpu+1),col:OR,gen:hw.gpu+1});}lastHW=hw;
  if(lastCrew>=0&&atWork-lastCrew>=4){if(sendCommuter(Math.ceil((atWork-lastCrew)/4)))lastCrew=atWork;}else if(lastCrew<0||atWork<lastCrew)lastCrew=atWork;
  hallNews(hallsOnline(delivered<0?s.racks||0:Math.min(delivered,s.racks||0)));}
function hallNews(h: number){if(lastHalls>=0&&h>lastHalls)toast('Data hall '+h+' is online, south of the lab.');lastHalls=h;}
// a robot vacuum patrols the first house's hallway
export function stepVacuum(dt: number){const v=vacuum;v.x+=v.dir*dt*1.1;if(v.x>12.6||v.x<.4){v.x=clamp(v.x,.4,12.6);v.dir=-v.dir;}}
export function drawVacuum(c: Ctx,now: number){if(RIVER)return;const x=vacuum.x*TS,y=vacuum.y*TS;c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(x+1,y+2,4.5,2.2,0,0,7);c.fill();c.fillStyle=COL.vacuum;c.beginPath();c.arc(x,y,4,0,7);c.fill();c.fillStyle=(now/500|0)%2?GOOD:COL.ledOff;c.fillRect(x-.8,y-1.6,1.6,1.6);}
/* ---- camera ---- */
export const cam={x:0,y:0,s:1,ux:0,uy:0,user:0,ts:1};export let camW=1,camH=1;
/** How far the player can pan (the lab and the campus). */
export const WORLD=RIVER?{x0:REACH.x0*TS,y0:REACH.y0*TS,x1:REACH.x1*TS,y1:REACH.y1*TS}:{x0:GROUNDS.x0*TS,y0:GROUNDS.y0*TS,x1:GROUNDS.x1*TS,y1:CAMPUS_Y1*TS};
/** The box of the grounds' picture, world px. */
const GB={x:GROUNDS.x0*TS,y:GROUNDS.y0*TS,w:(GROUNDS.x1-GROUNDS.x0)*TS,h:(GROUNDS.y1-GROUNDS.y0)*TS};
/** Keeps the player's camera over the lab. From the home scale in, the map may hang half a screen over any edge; from there out that room shrinks steadily to nothing at the
    farthest scale, where the whole game lies in the middle of the free window. So however the map was moved, zooming out ends on everything, and no step of it is a jump. */
export function clampCam(){const cw=camW/cam.ts,ch=camH/cam.ts,far=farScale(),u=clamp((cam.ts-far)/(Math.min(2*far,homeScale())-far),0,1),[hx,hy]=wholeAt(cam.ts);
  cam.ux=clamp(cam.ux,hx+(WORLD.x0-cw*.5-hx)*u,hx+(WORLD.x1-cw*.5-hx)*u);cam.uy=clamp(cam.uy,hy+(WORLD.y0-ch*.5-hy)*u,hy+(WORLD.y1-(RIVER&&benchCover?Math.min(ch*.5,(free.top+free.bottom)/2/cam.ts):ch*.5) /* over an open bench the lowest rooms come up as far as they do without it: the badge's own pan left them half under it */-hy)*u);}
// zoom by factor f keeping the world point under screen point (px,py) still
export function zoomAt(f: number,px: number,py: number){if(over&&f<1)return; /* already on its way to everything: a second quick press started again from where the map still was, and ended nearer */ if(!cam.user){cam.user=1;cam.ts=cam.s;cam.ux=cam.x;cam.uy=cam.y;}const wx=px/cam.ts+cam.ux,wy=py/cam.ts+cam.uy;cam.ts=clamp(cam.ts*f,farScale(),RIVER?2.3:4.5);cam.ux=wx-px/cam.ts;cam.uy=wy-py/cam.ts;clampCam();}
/** One step of the camera from `v` to `to` (world px). It arrives: within half a pixel of the canvas it is there. Easing for ever, it crept on by hundredths of a
    pixel for a second and more after every move. */
function ease(v: number,to: number,k: number){const n=v+(to-v)*Math.min(1,k);return Math.abs(to-n)*cam.s*dims.l[2]<.5?to:n;}
export function snapCam(){cam.s=cam.ts;cam.x=cam.ux;cam.y=cam.uy;}
export function bounds(V: Visible[]){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;V.forEach((v: Visible)=>{const r=LAY[v.id];x0=Math.min(x0,r.x);y0=Math.min(y0,r.y);x1=Math.max(x1,r.x+r.w);y1=Math.max(y1,r.y+r.h);});return[x0-1.2,y0-1,x1+1.2,y1+1.2];}
/** People per room this frame (for the night lights); keys are reused, so nothing is allocated per frame. */
const occ: Record<string, number>={};
export let benchCover=0;
let railSpy: number[][] | null=null,shellAt: number[]=[]; // checks: the railway's rects and the building's outline last frame (CSS px on the lab canvas)
export function setBenchCover(v: number){benchCover=v;}

/* The auto camera fits what is built and open, inside the part of the map window that no overlay covers (`free`):
   the note line at the top (the bank has its own row above the window), the map bar (the zoom pill, the first hint and the bench
   button) and the open bench at the bottom. Its scale fits the lab's open columns to the screen's width, so the early lab (two columns) is
   drawn large, and it zooms out once, smoothly, when a plot opens in the third column; plots in columns already shown
   never rescale it. Room names and plot titles grow as it zooms out, so they stay readable (`setLabelScale`).
   When the whole lab fits it hangs from its top row. When it does not (the bench is open, or a tall late lab), it rests
   on its home band: the part that shows the most built rooms whole (`homeY`) with the lab's frontier (`frontier`),
   so the player always sees their lab and where it grows next.
   From there it moves just far enough to show what the game points at, and comes back when that is over: a new plot
   or a room being built, for a short look (`LOOK` seconds), and a room a hint toast is about while it shows
   (`toastRoom`). The fit button returns to the same view. Hint toasts sit at the edge of the visible lab away from
   the room they announce.
   With the bench open the view stays put (founder, 22 Dec 2026: it swung across the lawn while a card waited). A new
   plot, a shortage or a hint lights the edge badge, the gauge and the toast, and the camera moves only for a tap (one
   of those, or Fit) or a graduation's show: the home view is worked out then, and held (`hold`). */
export let autoY=0,focus: string | null=null;
/* A graduation show is news the player should see (round 9, finding 4: four of five built off the screen): when one
   starts, the auto camera brings its plot into the free window, across the lab, down to the campus or out to a lawn,
   for the show and a second after it, then goes home. A player who has panned keeps their view; the edge badge
   ("new") leads them there after. (From the auto camera, a tap on that badge is the same look, for LOOK*2 seconds.) Paging with Fit ends, as when the bench opens. */
const PLACE=1e3;let place: {x: number;y: number;w: number;h: number}|null=null;/** What a timed look is on: what a room built when it passed, or a place (lookAtPlace). */const showBox=(k: number)=>k===PLACE?place:gradPlot(k);
/** The view goes once to a place on the map (a box in tiles), rests there for `secs`, and comes home by itself. Only for what the player has just done. */
export function lookAtPlace(b: {x: number;y: number;w: number;h: number},secs=6){over=false;fitY=null;fitNext=false;cam.user=0;place=b;placeNear=false;showK=PLACE;showLook=secs;}/** The look at the place comes closer too, until it fills the window (the waking, waking.ts). */let placeNear=false;
let showK=-1,showWas=-1,showLook=0;/** The view is at a place it was sent to (lookAtPlace), and not home yet. */export const looking=()=>wayHome>0;/** Seconds the glide home from a place takes. */const GLIDE=2;let wayHome=0; // showK: the room the look is on (it outlasts the show by SHOW_AFTER)
/** Seconds the camera stays on a graduated thing after its show (seen: `seenEnough` wants one). */
const SHOW_AFTER=2;
let seenSites: Record<string, 1> | null=null,autoReady=false,begun=false,lastS=0; // begun: a frame of the lab has been drawn. In the first the auto camera goes straight to its place: a glide there had every kept picture painted twice
/** How close the camera goes for the scene in Mazes (exam.ts), at most. */
const SCENE_ZOOM=1.7;
/** How long the auto camera looks at a new plot or a room being built before it goes back to its home band. */
export const LOOK=5;
const look: Record<string, number>={}; // seconds of look left, per room id
/** The room a look is on (the latest), if any. */
/* Looks wait their turn: the camera finishes with one place before it crosses the campus to the next, sooner when more wait.
   One the player asked for (`lookNow`: a tap on a badge, a room just built) goes first. */
let lookCur: string | null=null;
let hold: {V: Visible[];y: number | null} | null=null,holdT=0; // with the bench open: the rooms and plots the home view was worked out for, and its top (world px)
function lookAt(){if(lookCur&&look[lookCur]>0)return lookCur;lookCur=null;for(const k in look)if(look[k]>0){lookCur=k;break;}return lookCur;}
/** The river: the lab whose view has grown past the first close one because the player was led to a room that is not in it. It stays grown. */
let grown: unknown=null;
function lookNow(id: string,t: number){look[id]=t;lookCur=id;if(id!=='office'&&id!=='s0')grown=s;}
/** Whether room or plot id's sheet is open: a look the player asked for waits while they read it. */
function sheetOn(id: string){return !!sheet&&(sheet.id===id||sheet.type==='st'&&siteId(sheet.k!)===id);}
/** On the river the view stays on a room that has just gone up until its first paper has set off for the bridge, or for so long (seconds): somebody hired walks there from the village first, and with nobody hired there is no paper to wait for. */
const firsts: Record<string, number>={},FIRST={hired:50,empty:12};
function stepLooks(dt: number,V: Visible[]){if(RIVER)for(const id in firsts){firsts[id]+=dt;if(!look[id]||cam.user||benchCover||SENT.has(id)||firsts[id]>(s.st[siteK(id)]?.res?FIRST.hired:FIRST.empty)){if(look[id]&&SENT.has(id))look[id]=Math.min(look[id],2);delete firsts[id];AWAITED.delete(id);}else{look[id]=Math.max(look[id],2);hurryFirst(id);}}
  const cur=lookAt();let n=0;for(const k in look)n++;for(const k in look){if((k===cur||cam.user)&&!(benchCover&&sheetOn(k)))look[k]-=dt*(n>1&&!cam.user?2:1);if(look[k]<=0||!V.some(v=>v.id===k))delete look[k];}}
/* A hint toast about a room points the camera at it while it shows: the room named in it (a training room by its
   name, or any room by its name: the one named last, where the hint says to act), else the room its words belong to. Only hints (what to do next), not news such as a graduation, which has its
   own show and keeps the camera still. Data halls are on the campus, not in the lab. */
const TOAST_ROOM: [RegExp, string][]=[[/grading office|grader|grading/i,'grading'],[/server room|server rack|\brack|compute|GPU/i,'servers'],
  [/data archive|dataset|curator|\bdata\b/i,'data'],[/power room|generator|energy/i,'power'],[/cooling plant|chiller|overheat|\bwater\b/i,'cooling'],
  [/break room/i,'break'],[/\blounge\b/i,'lounge'],[/machine hall/i,'hall']];
let toastText='',toastId: string | null=null;
function toastRoom(V: Visible[]){const t=$('toast');if(!t.classList.contains('show'))return null;const m=t.textContent||'';if(!isHint(m))return null;
  if(m!==toastText){toastText=m;toastId=null;if(!/data hall/i.test(m)){
    let at=-1;for(const v of V){const i=m.search(new RegExp('\\b'+roomName(v.id).replace(/[^\w ]/g,'.')+'\\b','i'));if(i>at){at=i;toastId=v.id;}} // the room named last: "Racks are overheating. Install a chiller in the cooling plant." is about the plant
    if(!toastId)for(const [re,id] of TOAST_ROOM)if(re.test(m)){toastId=id;break;}}}
  return toastId&&V.some(v=>v.id===toastId)?toastId:null;}
/* A shortage that lasts (the top one the rules name, `shortNow` in panels.ts) keeps its room in view after its hint
   toast has gone, so "Install a chiller in the cooling plant" never points under the bench (Round 6 finding 1). It
   takes hold after the toast's own time and lets go a few seconds after the shortage ends, so a flicker never jerks
   the camera. The fit button's pages (below) win over it: the player asked to see the rest. */
const SHORT_ROOM: Record<string, string>={data:'data',energy:'power',water:'cooling',compute:'servers',judge:'grading'};
let pinKind: string | null=null,pinAge=0,pinGone=0;
/** Seconds a shortage lasts before the camera keeps its room in view (about a hint toast's time). */
const PIN_AFTER=4;
/** A shortage that comes back within this long (ms) is not shown again. */
const PIN_AGAIN=180000,pinShown: Record<string, number>={};
function stepPin(dt: number,V: Visible[]){const k=shortNow;
  if(k&&k===pinKind){pinAge+=dt;pinGone=0;}else if(k){pinKind=k;pinAge=0;pinGone=0;}else if(pinKind&&(pinGone+=dt)>3){pinKind=null;pinAge=0;}
  const id=pinKind&&pinAge>=PIN_AFTER?SHORT_ROOM[pinKind]:null;return id&&V.some(v=>v.id===id)?id:null;}
let pin: string | null=null,pinOut: string | null=null; // a shortage's room in the home column, which the camera keeps in view, or outside it: that one gets a look as the shortage takes hold, then the edge badge and its gauge lead there
/* The toast of a hint that names a room is a button: a tap opens that room's sheet (its plot's, if not yet built) and
   the camera looks at it for longer than a plain look, so it is in view when the sheet closes. */
let tapId: string | null=null;const PLOT_HINT=said(BEATS.find(b=>b.id==='shed')?.hint||'');
const toastEl=$('toast');
/** Go where something is done: the camera looks at the room or plot, and its sheet (the bench, for your office) opens. */
function goRoom(id: string){const v=visibleRooms().find(v=>v.id===id);if(!v)return false;lookNow(id,LOOK*2);focus=id;fitY=null;
  try{if(v.id==='office'&&!v.site)openBench();else v.site?openSite(id):openRoom(id);}catch(err){reportErr(err);closeSheet();}return true;}
toastEl.addEventListener('click',()=>{const id=tapId;if(id==='@audit'){dropToast();buzz(8);cam.user=0;over=false;fitY=null;fitNext=false;return;} /* home shows the two inspectors from their first step down the street, so for whoever has dragged the map away the line leads home (the founder) */if(id==='@shed'){dropToast();buzz(8);sawPlot();lookAtPlace(FACTORY_VIEW,LOOK*2);return;}if(!id||!visibleRooms().some(v=>v.id===id))return;dropToast();buzz(8);goRoom(id);});
/** The room a sentence is about: the one named last, else the one its subject belongs to. */
function roomNamed(m: string,V: Visible[]=visibleRooms()): string | null {let at=-1,id: string | null=null;for(const v of V){const i=m.search(new RegExp('\\b'+roomName(v.id).replace(/[^\w ]/g,'.')+'\\b','i'));if(i>at){at=i;id=v.id;}}
  if(!id)for(const [re,r] of TOAST_ROOM)if(re.test(m)){id=r;break;}return id&&V.some(v=>v.id===id)?id:null;}
/** The plot the view is on, sent there by the lab or by a run of buys, until it goes home. */
function plotView(): string | null{const id=cam.user?null:lookAt();return id&&siteAvail(id)&&visibleRooms().some(v=>v.id===id&&v.site)?id:null;}
setStepWays(roomNamed,goRoom,plotView);
/** The home band's top (world px, in [hi, lo]) for a window `ch` world px tall: the highest top that shows the most
   of the lab whole, so it hangs from the top row of its busiest band. Your office and the training rooms count
   double: they are where the player works. With `need` (the rooms a lasting shortage and the frontier are about),
   only bands that show them whole count: both if any band does, else the first, else the second. */
function homeY(V: Visible[],hi: number,lo: number,ch: number,need: (string | null)[]=[]): number{let best=-1,a=hi;
  const whole=(id: string,y: number)=>{const r=LAY[id];return r.y*TS-4>=y&&(r.y+r.h)*TS+4<=y+ch;};
  const ns=need.filter(Boolean) as string[];
  for(let y=hi;y<=lo;y+=2){if(ns.some(id=>!whole(id,y)))continue;let n=0;for(const v of V){if(v.site)continue;if(whole(v.id,y))n+=v.id==='office'||siteK(v.id)>=0?2:1;}if(n>best){best=n;a=y;}}
  if(ns.length&&best>=0&&!V.some(v=>!v.site&&whole(v.id,a)))return homeY(V,hi,lo,ch,[]); // never a plot alone in view: the edge badge leads to it
  return best<0&&ns.length?homeY(V,hi,lo,ch,ns.length>1?[ns[0]]:[]):a;}
/** How much of a room must show for the lab to hang from its top row (tiles from the room's north edge): its wall screen, with its level and its bar; of a plot, its pegged north edge (the badge leads to one that can be bought). */
const SEEN=1.3;
/** With the bench closed, a lab a little too tall for the window hangs from its top row all the same: the first house, the east house and the Machine hall stay
   whole, and the lowest row shows its screens, a short drag from the rest (the owner, 23 Dec 2026: bigger rooms). A hint, a look or the badge still brings the
   camera down to a room there. Any taller than that, and the home band is worked out as before (`homeY`). */
let hung=false; // whether the home view is that one now
function topHome(V: Visible[],hi: number,ch: number){return !benchCover&&V.every(v=>(LAY[v.id].y+SEEN)*TS<=hi+ch);}
/* The lab's frontier: its newest training room, the last whose plot is open or built (Round 7 finding 1: Code repair's
   row sat under the home band for half an hour). With the bench closed the home band always shows it; with the bench
   open (a row or so of map) only while there is something to do there: its plot can be bought, or its next
   automation can. */
function frontier(V: Visible[]): string | null {let k=-1;for(const v of V)k=Math.max(k,siteK(v.id));if(k<0)return null;
  if(!benchCover)return siteId(k);const x=s.st[k];return (!x.built&&canBuild(s,k))||(x.built&&x.auto<3&&canAuto(s,k))?siteId(k):null;}
/* The fit button: from a camera the player moved, it goes home. Pressed again while the lab does not fit (the bench
   is open, or a tall late lab), it pages down the lab a row at a time: the next page hangs the first row that is not
   yet whole in view from the window's top, and after the last row (or a page that would not move: the bench open on a
   tall lab, Round 8 finding 7) it comes back home. Opening or closing the bench,
   or panning, ends the paging. */
let fitY: number | null=null,fitNext=false,fitCover=-1,baseY=0,over=false,far: string | null=null,farThen: number | null=null; // far: with the bench open, the room outside the home column that Fit's page shows
const farSeen=new Set<string>(); // the rooms this round of Fit has already shown whole
const nextFar=(V: Visible[])=>V.filter(v=>outside(v.id)&&!farSeen.has(v.id)).sort((a,b)=>LAY[a.id].x-LAY[b.id].x)[0]?.id||null; // west to east
/** lookRoom(), and any other look that was waiting is let go, so this one has all its seconds. */
export function restAt(id: string,sec: number){if(!cam.user)for(const k in look)delete look[k];lookRoom(id,sec);}
/** The camera looks at a room something outside the map leads to (a gauge). */
export function lookRoom(id: string,sec=LOOK*2){if(!shownNow.has(id))return;over=false;if(!cam.user){fitY=null;fitNext=false;lookNow(id,sec);}focus=id;}
/** Whether room `id` is in the free part of the window (the scene in Mazes waits for it: exam.ts). */
export const inView=(id: string)=>!over&&onScreen(LAY[id],camW);
/** Fly to a building tapped on the whole campus: the camera becomes the player's, at the home scale, with the building in the middle. */
/** The player's own camera goes to a box on the map (tiles) and stays theirs: only ever for a tap that asked for it. Fit brings it home. */
function flyBox(b: Box){over=false;fitY=null;fitNext=false;if(!cam.user){cam.user=1;cam.ts=cam.s;}const w=(b.w+3)*TS,h=(b.h+4)*TS,fh=free.bottom-free.top;cam.ts=clamp(Math.min(camW/w,fh/h),farScale(),Math.max(cam.s,1.1));cam.ux=(b.x+b.w/2)*TS-camW/2/cam.ts;cam.uy=(b.y+b.h/2)*TS-(free.top+free.bottom)/2/cam.ts;clampCam();}
setFly(flyBox);setLookOnce(lookAtPlace);setOnceLook((b,secs)=>{if(b){lookAtPlace(b,secs);placeNear=true;}else if(!cam.user&&showK===PLACE)showLook=Math.min(showLook,secs);});setOnceAt(e=>{const r=$('lab').getBoundingClientRect();return[((e.clientX-r.left)/cam.s+cam.x)/TS,((e.clientY-r.top)/cam.s+cam.y)/TS];});
function flyTo(id: string){const b=BUILDINGS.find(b=>b.rooms.includes(id))!,P=partsOf(b,i=>shownNow.has(i));if(!P.length)return;over=false;const V=visibleRooms().filter(v=>!outside(v.id)),x0=Math.min(...P.map(p=>p[0])),y0=Math.min(...P.map(p=>p[1])),x1=Math.max(...P.map(p=>p[0]+p[2])),y1=Math.max(...P.map(p=>p[1]+p[3]));
  cam.user=1;cam.ts=clamp(Math.min(view.w/((x1-x0+1.6)*TS),(free.bottom-free.top)/((y1-y0+1.6)*TS)),fitScale(V,view.w),1.7);cam.ux=(x0+x1)/2*TS-view.w/2/cam.ts;cam.uy=(y0+y1)/2*TS-(free.top+free.bottom)/2/cam.ts;clampCam();}
function nextPage(V: Visible[],cur: number,ch: number,hi: number,lo: number,home: number): number | null {
  const rows=[...new Set(V.map(v=>LAY[v.id].y))].sort((a,b)=>a-b);let y: number | null=null;
  for(const t of rows){const r1=Math.max(...V.filter(v=>LAY[v.id].y===t).map(v=>(LAY[v.id].y+LAY[v.id].h)*TS));if((t-.6)*TS>cur+4&&r1>cur+ch-4){y=(t-.6)*TS;break;}} // a row already hung from the top that is taller than the window is passed
  if(y!=null&&clamp(y,hi,lo)<=cur+4)y=null; // the last row cannot hang any higher (the camera's lowest top): this was the last page
  if(y==null)y=hi;y=clamp(y,hi,lo);if(Math.abs(y-home)>=TS*.5)return y;
  return Math.abs(cur-home)<TS*.5&&y>cur+4?nextPage(V,y,ch,hi,lo,home):null;} // from home, a page that is home is passed: every press moves
/** The overlays' bands in the map window, in CSS px from its top: rooms, plots and focus are fitted between `top`
   and `bottom`; `note` is the note line's lower edge, `bar` where the map bar's fade ends (dark below). */
export const free={top:0,bottom:0,note:0,bar:0};
function shown(el: HTMLElement | null){return !!el&&!el.classList.contains('hid')&&el.style.visibility!=='hidden'&&getComputedStyle(el).display!=='none';}
let barAt=-1;
/** The note line's two lines, in CSS px (styles.css, .log span). */
const NOTE_LINE=30;
setWakeLook(t=>{if(!cam.user)lookRoom('evals',t);},px=>{dockCover=px;},(b,secs)=>{if(b){lookAtPlace(b,secs);placeNear=true;}else if(!cam.user&&showK===PLACE)showLook=Math.min(showLook,secs);});
let dockCover=0;/** The dock covers this much of the map's foot (CSS px, 0: closed): rooms are fitted above it, and the edge badge waits. */
export function setDockCover(px: number){dockCover=px;}
/** Whether a room is whole in the free part of the window. */
export const seenRoom=(id: string)=>onScreen(LAY[id],camW);
function measureFree(H: number){let note=0,top=0,bot: number;
  const log=$('log');if(log.textContent!.trim()&&!(inside.id&&innerHeight<=700)/* a short phone, inside a room: the notes wait (styles.css) */)top=note=log.offsetTop+$('logT').offsetTop+NOTE_LINE;
  if(benchCover)bot=zoomEl.offsetTop-benchCover; // the zoom pill rides above the bench
  else{bot=zoomEl.offsetTop;for(const id of ['revBtn']){const el=document.getElementById(id);if(shown(el))bot=Math.min(bot,el!.offsetTop);}}
  if(dockCover)bot=Math.min(bot,H-dockCover+4);
  const barTop=Math.round(bot-8);if(barTop!==barAt){barAt=barTop;$('labbar').style.top=barTop+'px';}
  free.note=note;free.top=top+4;free.bar=barTop+14;free.bottom=Math.max(free.top+80,barTop-2);if(inside.id)free.bottom=Math.max(free.top+80,Math.min(free.bottom,inside.foot-4));}
/** The home view's span in tiles: the first house alone until something opens beside it, then the whole home column. */
/** The river's first minutes: you and Mazes alone, close, until somebody grades or another room is for sale. */
const earlyR=(V: Visible[])=>!s.graders&&grown!==s&&V.every(v=>v.id==='office'||v.id==='s0'||v.id==='grading');
function openSpan(V: Visible[]){if(RIVER)return[HOME.x0,earlyR(V)?HOME.early:HOME.x1];let x1=0;for(const v of V){const r=LAY[v.id];x1=Math.max(x1,r.x+r.w);}return x1>13.9?[HOME.x0,HOME.x1]:[HOME.x0,HOME.early];}
/** What is up on the campus now, in tiles: every room and plot for sale, and the data halls in use. */
function campusBox(VA: Visible[]){let[x0,y0,x1,y1]=bounds(VA);if(RIVER)return[Math.min(x0,HOME_R.x0,s.shed?worksBox('shed').x-1.2:x0),Math.min(y0,HOME_R.y0),...HALLS.slice(0,hallsOnline(s.racks||0)).reduce(([a,b],h)=>[Math.max(a,h.x+h.w+.8),Math.max(b,h.y+h.h+1)],[Math.max(x1,HOME_R.x1),Math.max(y1,27)])];const n=hallsOnline(s.racks||0);if(n>0||s.rooms.cooling)y1=Math.max(y1,CAMPUS_Y1-1);if(n>0)x0=Math.min(x0,HALLS[n-1].x-.6);if(s.rooms.cooling)x0=Math.min(x0,YARD.x-.6);if(s.shed){const b=worksBox('shed');x1=Math.max(x1,b.x+b.w+1.2);y1=Math.max(y1,b.y+b.h+1.5);}return[x0,y0,x1,y1];} // the works reach further west than any room
/** The home view's scale now. */
function homeScale(){return fitScale(visibleRooms().filter(v=>!outside(v.id)),view.w);}
/** Where the camera stands to have the whole game in the middle of the free window, at a scale (world px). */
function wholeAt(ts: number){const[x0,y0,x1,y1]=campusBox(visibleRooms());return[(x0+x1)/2*TS-view.w/2/ts,(y0+y1)/2*TS-(free.top+free.bottom)/2/ts];}
/** The farthest zoom out, and what Fit shows: everything that stands or is for sale, and always a good step out from home, however small the lab. */
function farScale(){return Math.min(wholeScale(),homeScale()*.6);}
/** The player has zoomed all the way out: that is the view of the whole game, the same as Fit's. It follows the lab as it grows, and a tap flies to a building. */
function reachFar(){if(cam.user&&!benchCover&&cam.ts<=farScale()*1.001){cam.user=0;over=true;fitY=null;fitNext=false;}}
/** CSS px kept free round the whole game, so that no building's name is cut: at the sides, and above and below. */
const FAR_PAD=[8,18];
/** The scale at which everything fits the free window. */
function wholeScale(){const[x0,y0,x1,y1]=campusBox(visibleRooms()),fh=Math.max(80,free.bottom-free.top-2*FAR_PAD[1]);return clamp(Math.min((view.w+2*view.x-2*FAR_PAD[0])/((x1-x0)*TS),fh/((y1-y0)*TS)),.15,.8);}
/** The auto camera's scale: the open columns across the whole screen width (the map shows beside the window too). */
const wideScale=(V: Visible[],W: number)=>{const[a,b]=openSpan(V);return clamp((W+2*view.x)/((b-a)*TS),.5,2.3);};
export function fitScale(V: Visible[],W: number){const q=wideScale(V,W);return short()&&!earlyR(V)?Math.min(q,SHORT_S):q;}
let keep: string | null=null;
/** The largest label growth at which every room's name and every plot's title fits inside its room (measured at
   growth 1, again only when the set of rooms changes). */
let kmaxKey='',kmax=Infinity;
function labelMax(V: Visible[]){const key=V.map(v=>v.id+(v.site?'*':'')).join()+document.fonts.status;if(key===kmaxKey)return kmax;kmaxKey=key;kmax=Infinity;
  const c=lx;c.save();for(const v of V){const under=NAMES.under&&!v.site&&v.id!=='hall',W=LAY[v.id].w*TS-(under?6.5-.15*TS:8+2*nameIn(v.id)); /* a name hung under its room starts at the wall and may run over half the gap to the next room */c.font=v.site?'600 9px Inter,sans-serif':'500 9px "JetBrains Mono",monospace';
    kmax=Math.min(kmax,W/c.measureText(v.site?'+ '+roomName(v.id):roomName(v.id).toLowerCase()).width);}c.restore();return kmax;}
/** On a short phone the names keep the size they would have if home were as wide as the phone, though the map is drawn smaller. */
function labelMost(V: Visible[],W: number){return labelMax(V)*(short()&&!earlyR(V)?Math.max(1,wideScale(V,W)/SHORT_S):1);}
/* A label is drawn only in the free part of the window, where no overlay cuts it: not across the band of the note
   line's edge, nor the map bar's fade, nor the bench's edge (the auto camera keeps names
   there, below; a player's zoom or pan may not). Outside it a label would be hidden whole or cut, so it is left out.
   Read in world y at the camera being drawn. */
let lz={y:0,s:1,on:true};
/** Under this scale room names would be too small to read: the buildings carry theirs instead (drawSigns). */
export const NAMES_FROM=.6;
LABEL.clear=(y0: number,y1: number)=>{if(!lz.on)return true;if(lz.s<NAMES_FROM)return false;return LABEL.inside(y0,y1);};
/** Whether a band of the map is inside the window's free part (the buy dots show at any scale, names only from NAMES_FROM). */
LABEL.inside=(y0: number,y1: number)=>{if(!lz.on)return true;const f=free,p0=(y0-lz.y)*lz.s,p1=(y1-lz.y)*lz.s;return p0>=f.top-.5&&p1<=f.bottom+.5;};
/** Room names sit on each room's bottom wall, plot titles in the plot's middle. Returns the camera top nearest to `y`
   (in [hi, lo]) at which none of them is cut by an overlay: fully under the note line's or the map bar's dark backing
   is fine, but not across their edges, or in the map bar's fade. It keeps the last
   room the camera was pointed at in the free part of the window if it can. Within a few tiles it first looks for a
   top at which no room or plot runs under the note line at all (each is hidden whole or clear of them)
   and every room that was whole in the free part stays so, so the overlays never sit on a room the player sees. */
function clearOfOverlays(V: Visible[],y: number,hi: number,lo: number,ts: number){const f=free;
  const inFree=(id: string,y: number)=>{const r=LAY[id];return r.y*TS>=y&&((r.y+r.h)*TS-y)*ts+f.top<=f.bottom;};
  const ok=(y: number,ks: string[],whole: boolean)=>{
    const lk=LABEL.k;for(const v of V){const r=LAY[v.id],e=v.site?(r.y+r.h/2)*TS+11*lk:nameFoot(v.id),z=(v.site?22:11)*lk,p1=(e-y)*ts+f.top,p0=p1-z*ts;
      if(p1>f.note-6&&p0<f.top||p1>f.bottom&&p0<f.bar||p0<0&&p1>0)return false; // nor across the window's top edge, half under the HUD
      if(whole&&((r.y+r.h)*TS-y)*ts+f.top>f.note-4&&(r.y*TS-y)*ts+f.top<f.top)return false;}
    for(const k of ks)if(!inFree(k,y))return false;return true;};
  const seen=V.filter(v=>inFree(v.id,y)).map(v=>v.id);if(keep&&!seen.includes(keep))seen.push(keep);
  for(const [ks,whole] of [[seen,true],[keep?[keep]:[],false],[[],false]] as [string[],boolean][]){if(!ks.length&&!whole&&keep&&inFree(keep,y))return y; // the room the camera is pointed at stays in view, before any name
    const far=whole?Math.min(lo-hi,3*TS):lo-hi;
    for(let d=0;d<=far;d+=2){if(y-d>=hi&&ok(y-d,ks,whole))return y-d;if(y+d<=lo&&ok(y+d,ks,whole))return y+d;}}
  return y;}
/** The visible lab's top and bottom in world px (the bench covers the rest). */
export function viewY(Hv: number){return[cam.y,cam.y+Hv/cam.s];}
/* Toasts sit in a slot that covers no control: inside the free window (below the note line; above the zoom pill, the bench button, the
   open bench and an event card). The top edge by default, under the note line where news is read, so a hint that takes taps leaves the middle and the bottom of the
   lab to the player's taps; the bottom edge when the room the camera shows (or one announcing itself) would be more
   under the top slot than under the bottom one. With a sheet open, just above the sheet, so its header stays readable
   (Round 6 finding 5).
   The slot is picked when a toast appears, for where the camera is going, and kept while it shows (round 10, must-fix 7: a
   graduation's toast sat on an event's button, then jumped to the top). Only what would cover it (a sheet opened or closed, the bench
   opening under it) moves it, and it fades out and in again rather than jump. */
let slot='',slotFor='',slotCover='',slotFade=0;
let toastOff=0; /* seconds until a toast that was taken down has faded out */
function placeToast(W: number,H: number,Hv: number,V: Visible[],dt: number){const t=toastEl,on=t.classList.contains('show');
  const lab=$('lab').getBoundingClientRect(),shut=!$('modal').classList.contains('show'),card=eventTop(),sh=shut?0:Math.min(card,$('sheet').offsetTop);
  const bot=Math.min(free.bottom,card-lab.top-8);
  const cover=sh?'sheet'+sh:slot==='low'?'low'+Math.round(bot):'';
  if(slotFade>0){slotFade-=dt;if(slotFade>0)return;t.style.opacity='';t.classList.remove('gone');slotFor='';} // faded out: place it afresh, then let it fade in
  else if(on&&slotFor===t.textContent&&t.style.opacity!=='0'){if(cover!==slotCover){t.style.opacity='0';t.classList.add('gone');slotFade=.35;}return;}
  if(on)toastOff=.4;else if((toastOff-=dt)>0){slotFor='';return;} // still fading (.35 s): it keeps its place, and the note line under it waits
  if(!on){slotFor='';$('log').classList.remove('under');t.classList.remove('slot');return;}
  t.style.opacity='';
  let low=true;const cs=cam.user?cam.ts:fitScale(hold?hold.V:V.filter(v=>!outside(v.id)),W),cy=cam.user?cam.uy:cam.uy+free.top/cam.s-free.top/cs; // where the camera is going
  const th=t.offsetHeight+8,a0=free.top+8-4-NOTE_LINE-6,b1=bot+4; // the two slots, in CSS px from the window's top, with a little margin
  const on2=(r: Box,y0: number,y1: number)=>{const p=(r.y*TS-cy)*cs,q=((r.y+r.h)*TS-cy)*cs;return Math.max(0,Math.min(q,y1)-Math.max(p,y0));};
  const under=(id: string,y0: number,y1: number)=>LAY[id]?on2(LAY[id],y0,y1):0;
  const ids: string[]=[],tgt=lookAt()||toastRoom(V); // the room the camera is showing decides; else anything announcing itself
  if(tgt)ids.push(tgt);else{for(const id in buildFx)ids.push(id);for(let k=0;k<mon.length;k++)if(mon[k].flash>0)ids.push(siteId(k));}
  let up=0,dn=0;for(const id of ids){up+=under(id,a0,a0+th);dn+=under(id,b1-th,b1);}
  if(showLook>0&&showK>=0){const r=showBox(showK)!;up+=4*on2(r,a0,a0+th);dn+=4*on2(r,b1-th,b1);} // the show and its toast: the toast takes the other edge
  else low=up<=dn;
  slot=sh?'sheet':low?'top':'low';slotFor=t.textContent||'';slotCover=sh?'sheet'+sh:slot==='low'?'low'+Math.round(bot):'';
  t.style.left=(lab.left+10)+'px';t.style.width=(W-10-56)+'px';
  const inNote=!sh&&low;t.classList.toggle('slot',inNote);$('log').classList.toggle('under',inNote); // the top slot is the note line's own: the note waits under the toast
  if(inNote){t.style.left=lab.left+'px';t.style.width=W+'px';}
  if(sh){t.style.top='auto';t.style.bottom=(innerHeight-sh+8)+'px';}
  else if(low){t.style.top=(lab.top+$('log').offsetTop)+'px';t.style.bottom='auto';}else{t.style.top='auto';t.style.bottom=(innerHeight-(lab.top+bot)+2)+'px';}}
/** A toast shows at the bottom of the window, where an event card would come up under it: the card waits until it has gone. */
/** Where words for the whole lab can be read now (tiles): over the first of these rooms with its middle in the open window,
 *  clear of the toast and the overlays; with none in view, the middle of what is open. */
export function wordSpot(ids: string[]): [number, number]{const L=$('lab').getBoundingClientRect(),q=toastEl.classList.contains('show')?toastEl.getBoundingClientRect():null,top=free.top+16,bot=free.bottom-8,t0=q?q.top-L.top-6:0,t1=q?q.bottom-L.top+18:0;
  for(const id of ids){if(!shownNow.has(id))continue;const r=LAY[id],x=((r.x+r.w/2)*TS-cam.x)*cam.s,y=((r.y+r.h/2)*TS-cam.y)*cam.s;if(x>30&&x<view.w-30&&y>top&&y<bot&&!(q&&y>t0&&y<t1))return[r.x+r.w/2,r.y+r.h/2];}
  const y=q&&t1<bot?(Math.max(top,t1)+bot)/2:(top+bot)/2;return[(cam.x+view.w/2/cam.s)/TS,(cam.y+y/cam.s)/TS];}
export function toastLow(){return slot==='low'&&toastEl.classList.contains('show');}
/* The edge badge (Round 7 finding 1): a plot the player can afford that is off the screen shows a small arrow in the
   map bar beside the zoom pill, pointing toward it; a tap brings it into view (a look from the auto camera, a pan from
   the player's). No name, toast or hint goes there (the first hint steps aside for it), so nothing can crowd it out.
   It waits a moment before it shows, so a passing look never flickers it. The newest such plot wins.
   After a plot, a room that passed its exam off the screen while the lab was open (Round 7 finding 7), until it has been
   seen (see edgeTarget): "new", and a tap pans there. */
const edgeEl=$('edge'),edgeA=$('edgeA'),edgeT=$('edgeT');let edgeId: string | null=null,edgeWait=0,edgeKey='';
const gradSeen=new Float32Array(freshGrad.length);
type Box={x: number;y: number;w: number;h: number};
/** A badge target's box in tiles: a plot ('servers', 's8') or room k, which has just passed ('g3'). */
function edgeBox(id: string): Box {return id==='@door'?doorBox():id[0]==='@'?worksBox(id.slice(1)):/^g\d/.test(id)?gradPlot(+id.slice(1))!:LAY[id.replace('!','')];}
/** Whether a box (tiles) is whole in the free part of the window at the camera as drawn. */
function onScreen(r: Box,W: number){const x0=(r.x*TS-cam.x)*cam.s,x1=((r.x+r.w)*TS-cam.x)*cam.s,y0=(r.y*TS-cam.y)*cam.s,y1=((r.y+r.h)*TS-cam.y)*cam.s,m=RIVER?view.x:0; // the river's home reaches into the page's margins, to the edges of the screen
  return x0>=-2-m&&x1<=W+2+m&&y0>=free.top-2&&y1<=free.bottom+2;}
/** What the badge leads to: a room not whole on the screen; on the river one that is mostly out of sight, so it never points at what the player is looking at. */
function away(r: Box,W: number){if(!RIVER)return!onScreen(r,W);const x0=(r.x*TS-cam.x)*cam.s,y0=(r.y*TS-cam.y)*cam.s,w=r.w*TS*cam.s,h=r.h*TS*cam.s;
  return Math.max(0,Math.min(x0+w,W+view.x)-Math.max(x0,-view.x))*Math.max(0,Math.min(y0+h,free.bottom)-Math.max(y0,free.top))<.6*w*h;}
/** Whether enough of a room that has just passed is in the free part of the window, above any open sheet, to call it seen:
   most of it, or a third of the window's area when it is too big for it (Round 8 finding 2). */
function seenEnough(r: Box,W: number){const x0=(r.x*TS-cam.x)*cam.s,x1=((r.x+r.w)*TS-cam.x)*cam.s,y0=(r.y*TS-cam.y)*cam.s,y1=((r.y+r.h)*TS-cam.y)*cam.s;
  if(sheet?.type==='menu')return false; // the menu, the record, the road: the player is reading, and the shorter header leaves a strip of dimmed map above them
  let bot=free.bottom;if($('modal').classList.contains('show'))bot=Math.min(bot,$('sheet').getBoundingClientRect().top-$('lab').getBoundingClientRect().top);
  const a=Math.max(0,Math.min(x1,W)-Math.max(x0,0))*Math.max(0,Math.min(y1,bot)-Math.max(y0,free.top));
  return a>0&&(a>=.7*(x1-x0)*(y1-y0)||a>=.3*W*(free.bottom-free.top));}
/* A room's graduated thing stays "new" until enough of it has been on the screen for a second, uncovered (inside
   the building too: a show under a sheet or with the camera elsewhere leaves the badge), or the player taps the badge
   that pans to it. */
/** On the river: a slip stands at the window's edge (src/river/boards.ts). It says the same as the badge would, and more, so the badge keeps quiet. */
export const EDGE={slip:false,
  /** The next step's own sign stands there, or its tag on a room in view: the badge calls for no buy beside it (one sign at a time). */ said:false};
function edgeTarget(V: Visible[],W: number,dt: number): string | null {let id: string | null=null,y=-1;if(dockCover||wakeClose())return null; // the dock has the player's thumb, and hides rooms the badge would point at
  if(RIVER){if(EDGE.slip)return null;if(machineOffered(s,true))return away(LAY.hall,W)?'hall':null; /* nothing else is pointed at while the Machine can be bought */const at=EDGE.said?null:stepBuy();if(at&&V.some(v=>v.id===at)&&away(LAY[at],W))return at;} // first where the "next:" line leads, when that can be paid for: one source for both
  if(!EDGE.said)for(const v of V){if(!v.site||!s.c.gte(siteCost(v.id)))continue;const r=LAY[v.id];if(outside(v.id)){if(!id&&away(r,W))id=v.id;continue;}if(r.y>y&&away(r,W)){y=r.y;id=v.id;}} // a plot across the road counts when no plot in the lab does
  for(let k=0;k<freshGrad.length;k++){if(!freshGrad[k]){gradSeen[k]=0;continue;}const p=gradPlot(k);if(!p){freshGrad[k]=0;continue;}
    if(seenEnough(p,W)){if((gradSeen[k]+=dt)>1)freshGrad[k]=0;}else{gradSeen[k]=0;if(!id)id='g'+k;}}
  // then the newest training room, while it is not whole on the screen (outside the home view, under the open bench, or in the lowest row of a lab that hangs from its top row) and its next automation can be bought
  if(!id&&!EDGE.said){const k=siteK(frontier(V)||'');if(k>=0&&s.st[k].built&&s.st[k].auto<3&&canAuto(s,k)&&away(LAY[siteId(k)],W))id=siteId(k);}
  if(!id&&doorBadge(onScreen(doorBox(),W),dt))id='@door';
  if(!id){const w=worksBadge();if(w&&!onScreen(worksBox(w),W))id='@'+w;else if(w==='shed')sawPlot();} // the factory's ground, or an outline while robots wait for one
  if(EDGE.said)return id;
  if(!id&&pinOut&&away(LAY[pinOut],W))id='!'+pinOut; // and where a shortage is mended, while it lasts
  if(!id)for(const k in cause)if(cause[k].on&&away(LAY[k],W))id='!'+k;
  return id;}
function stepEdge(dt: number,V: Visible[],W: number,zoomed: boolean){const calm=examBusy();edgeEl.classList.toggle('calm',calm);if(calm)return; // while the exam's scene plays the badge neither comes, goes nor glows
  const id=zoomed?null:edgeTarget(V,W,dt);
  if(id!==edgeId){edgeId=id;edgeWait=0;}edgeWait+=dt;
  let d='off';
  if(id&&edgeWait>.8){const r=edgeBox(id),sx=((r.x+r.w/2)*TS-cam.x)*cam.s,sy=((r.y+r.h/2)*TS-cam.y)*cam.s;d=sy<free.top?'u':sy>free.bottom?'d':sx<0?'l':'r';}
  const lbl=!id?'':id[0]==='@'?id==='@door'?'robot':id!=='@shed'?'robots':canShed(s)?'build':'new':/^g\d/.test(id)?'new':id[0]==='!'?'short':siteK(id)>=0&&s.st[siteK(id)].built||RIVER&&isBuilt(id)?'buy':'build',key=d+benchCover+lbl;if(key===edgeKey)return;edgeKey=key;
  edgeEl.classList.toggle('hid',d==='off');edgeEl.style.transform=benchCover?'translateY('+(-benchCover)+'px)':'';if(d==='off')return;
  $('labhint').classList.add('hid'); // the first hint ("tap a room") makes way for good
  edgeA.textContent=d==='u'?'↑':d==='d'?'↓':'→';edgeA.classList.toggle('l',d==='l');edgeT.textContent=lbl;if(RIVER)edgeEl.classList.toggle('blue',lbl==='build');}
edgeEl.addEventListener('click',()=>{if(!edgeId)return;if(RIVER&&short()&&benchCover)closeBench(true); /* a short phone has no room for the bench and what the badge leads to: the tag would be hidden under it (the founder) */
  if(edgeId[0]==='@'){edgeKey='';buzz(8);if(edgeId==='@door'){lookRoom('evals',LOOK*2);return;}if(edgeId==='@shed')sawPlot();flyBox(worksBox(edgeId.slice(1)));return;}const id=edgeId.replace('!',''),gone=/^g\d/.test(id);edgeKey='';over=false;buzz(8);
  if(gone||outside(id)){const r=edgeBox(id);if(gone)freshGrad[+id.slice(1)]=0;
    // from the auto camera it is a timed look that goes home by itself, as a hint toast's tap is: it used to make the
    // camera the player's until Fit, and every graduation show after it played off the screen (round 9b, must-fix 2)
    if(!cam.user){fitY=null;fitNext=false;if(gone){showK=+id.slice(1);showLook=LOOK*2;}else{showLook=0;lookNow(id,LOOK*2);}return;}
    // outside the lab, a player who has panned: their camera pans there, and stays theirs
    cam.ux=(r.x+r.w/2)*TS-camW/2/cam.ts;cam.uy=(r.y+r.h/2)*TS-(free.top+free.bottom)/2/cam.ts;clampCam();return;}
  if(!cam.user){fitY=null;fitNext=false;lookNow(id,LOOK*2);}focus=id;});
/** On the whole campus: each building's name on a plate beside it, 11 px on the screen, in place of the rooms' names; orange if something in it can be bought. */
let signs: (string|number)[][]=[]; // for checks: the plates drawn, [name, x, y, w, h] in CSS px
/** What stands on the ground that a plate must not cover, [x, y, w, h] in world px: the places to sit, the car park and the lab's sign. */
function standing(up: (id: string)=>boolean): number[][]{return[...PLACES.filter(p=>p.open(up)).map(({x,y,box:b})=>[(x+b[0])*TS,(y+b[1])*TS,(b[2]-b[0])*TS,(b[3]-b[1])*TS]),...(RIVER?[]:[[LOT.x,LOT.y,LOT.w,LOT.h],[SIGN.x,SIGN.y,SIGN.w,SIGN.h]])];}
/** What a building is called: the room a player looks for while only one stands in it (or is for sale, before any stands), else its own name. */
function signOf(b: Building,VA: Visible[]): string {const L=VA.filter(v=>b.rooms.includes(v.id)),up=L.filter(v=>!v.site),one=up.length?up:L;return one.length===1?roomName(one[0].id).toLowerCase():b.name;}
function drawSigns(c: Ctx,VA: Visible[],zs: number,zx: number,zy: number){c.save();c.font='600 11px Inter,sans-serif';c.textAlign='center';const put: number[][]=[];signs=[];
  if(RIVER){for(const a of AREAS){if(!a.rooms.some(id=>isBuilt(AT[id]||id)))continue;const w=c.measureText(a.name).width+8,at=(a.x*TS-zx)*zs+view.x,x=clamp(at,w/2+3,dims.l[0]-w/2-3),y=(a.y*TS-zy)*zs+view.y;if(at<0||at>dims.l[0]||y<view.y+free.top+8||y>view.y+free.bottom)continue;c.fillStyle=alpha('void',.72);c.beginPath();c.roundRect(x-w/2,y-7,w,14,4);c.fill();c.fillStyle=COL.soft;c.fillText(a.name,x,y+3.8);signs.push([a.name,x-w/2,y-7,w,14]);}c.restore();return;} // the river goes by its parts
  const up=(id: string)=>shownNow.has(id),B=BUILDINGS.map(b=>{const P=partsOf(b,up);if(!P.length)return null;const x0=Math.min(...P.map(p=>p[0])),y0=Math.min(...P.map(p=>p[1])),x1=Math.max(...P.map(p=>p[0]+p[2])),y1=Math.max(...P.map(p=>p[1]+p[3]));
    return{b,P,x0:(x0*TS-zx)*zs+view.x,y0:(y0*TS-zy)*zs+view.y,x1:(x1*TS-zx)*zs+view.x,y1:(y1*TS-zy)*zs+view.y};});
  const D=VA.filter(v=>!v.site&&!RIVER).map(v=>{const d=dotAt(v.id,zs),R=d.r+d.ring;return[d.x-R,d.y-R,2*R,2*R];}),scr=(p: number[])=>[(p[0]-zx)*zs+view.x,(p[1]-zy)*zs+view.y,p[2]*zs,p[3]*zs],dots=D.map(scr),G=[...standing(up).map(scr),...dots];
  const hits=(x: number,y: number,w: number)=>{for(const[a,b,v,h]of G)if(x+w/2>a&&x-w/2<a+v&&y+7>b&&y-7<b+h)return true;for(const q of B)if(q)for(const p of q.P){const a=(p[0]*TS-zx)*zs+view.x,b=(p[1]*TS-zy)*zs+view.y;if(x+w/2>a&&x-w/2<a+p[2]*TS*zs&&y+7>b&&y-7<b+p[3]*TS*zs)return true;}for(const[a,b,v]of put)if(Math.abs(a-x)<(v+w)/2+3&&Math.abs(b-y)<15)return true;return x-w/2<2||x+w/2>dims.l[0]-2||y-8<view.y+free.top||y+8>view.y+free.bottom+8;};
  for(const q of B){if(!q)continue;const name=signOf(q.b,VA);if(!name)continue;const w=c.measureText(name).width+8,mx=(q.x0+q.x1)/2,my=(q.y0+q.y1)/2; // on the clear ground beside its building: under it, or against its side low down, wherever nothing stands and no room's dot can come
    const spots=[[mx,q.y1+10],[q.x0+w/2,q.y1+10],[q.x1-w/2,q.y1+10],[q.x0-w/2-3,q.y1-3],[q.x1+w/2+3,q.y1-3],[q.x1+w/2+3,q.y1-9],[q.x0-w/2-3,my],[q.x1+w/2+3,my],[mx,q.y0-9],[q.x0+w/2,q.y0-9],[q.x1-w/2,q.y0-9],...[q.y1+10,q.y0-9,q.y0-21,q.y1+25].map(y=>[clamp(mx,w/2+3,dims.l[0]-w/2-3),y])];const near=(x: number,y: number,o: NonNullable<typeof q>)=>Math.hypot(Math.max(o.x0-x-w/2,x-w/2-o.x1,0),Math.max(o.y0-y-7,y-7-o.y1,0)),clear=(at: number[])=>!hits(at[0],at[1],w); // a plate is nearest its own building, or it reads as its neighbour's name (the more so beside it); with no such ground it stands above or below, else on its own floor, low down
    const at=spots.find(a=>clear(a)&&B.every(o=>!o||o===q||near(a[0],a[1],o)>near(a[0],a[1],q)+(a[1]>q.y0-7&&a[1]<q.y1+7?30:1)))||spots.find(a=>clear(a)&&(a[1]<=q.y0-7||a[1]>=q.y1+7))||(!q.b.name&&w<q.x1-q.x0+12&&!dots.some(([a,b,v,h])=>mx+w/2>a&&mx-w/2<a+v&&q.y1-5>b&&q.y1-19<b+h)?[mx,q.y1-12]:null)||spots.find(clear)||[mx,my];put.push([at[0],at[1],w]);
    const hot=VA.some(v=>v.site&&q.b.rooms.includes(v.id)&&siteWait(v.id)<=0&&s.c.gte(siteCost(v.id)));
    c.fillStyle=alpha('void',.72);c.beginPath();c.roundRect(at[0]-w/2,at[1]-7,w,14,4);c.fill();c.fillStyle=hot?OR2:COL.soft;c.fillText(name,at[0],at[1]+3.8);signs.push([name,at[0]-w/2,at[1]-7,w,14]);}
  // the south grounds' buildings, in the 3D look: the halls' name over them, the substation's under it, the yard's beside or under it
  if(PLAN.look3&&!RIVER){const n=hallsOnline(delivered<0?s.racks||0:Math.min(delivered,s.racks||0)),S: [string,number[],number][]=[];if(n){const H=HALLS.slice(0,n);S.push([n>1?'data halls':'data hall',[Math.min(...H.map(h=>h.x)),HALLS[0].y-1,Math.max(...H.map(h=>h.x+h.w)),Math.max(...H.map(h=>h.y+h.h))],0],['substation',[SUB.x,SUB.y,SUB.x+SUB.w,SUB.y+SUB.h],1]);}
    if(s.shed){const b=worksBox('shed');S.push(['workshop',[b.x,b.y,b.x+b.w,b.y+b.h],3]);}
    if(s.rooms.cooling)S.push(['cooling yard',[YARD.x,YARD.y-1.6,YARD.x+YARD.w,YARD.y+YARD.h],2]);
    for(const[name,b,how]of S){const w=c.measureText(name).width+8,[x0,y0,x1,y1]=[(b[0]*TS-zx)*zs+view.x,(b[1]*TS-zy)*zs+view.y,(b[2]*TS-zx)*zs+view.x,(b[3]*TS-zy)*zs+view.y],mx=(x0+x1)/2,at=(how===0?[[mx,y0-9],[x0-w/2-12,y0+16],[x1+w/2+3,y0+16]]:how===1?[[mx,y1+10]]:how===3?[[mx,y0-9],[x1+w/2+3,y0+16],[x0-w/2-3,y0+16]]: /* the shed's: over its roof or beside it, never under it, where the robots wait */[[x1+w/2+3,(y0+y1)/2],[mx,y1+10],[Math.max(mx,w/2+4),y1+10],[Math.max(mx,w/2+4),y0-9]]).find(a=>!hits(a[0],a[1],w));if(!at)continue;put.push([at[0],at[1],w]);
      c.fillStyle=alpha('void',.72);c.beginPath();c.roundRect(at[0]-w/2,at[1]-7,w,14,4);c.fill();c.fillStyle=COL.soft;c.fillText(name,at[0],at[1]+3.8);}}
  c.restore();}
/** The clear window of the full-screen map (the #lab box) in canvas px: the camera fits it, taps are read in it. */
export const view={x:0,y:0,w:0,h:0};
/** The power and the water lines to the server room: the way from the plant's door to its door, each in its own lane. */
const feeds: Record<string, [number, number][]>={};function feed(from: string,by: number){return feeds[from]||=lane(wayIn(from,'servers'),by);}
const zoomEl=document.querySelector('.zoom') as HTMLElement;let zoomLift=-1;
function measureView(){const a=$('lab').getBoundingClientRect(),b=lc.getBoundingClientRect();view.x=a.left-b.left;view.y=a.top-b.top;view.w=a.width;view.h=a.height;}
new ResizeObserver(measureView).observe($('lab'));addEventListener('resize',measureView);
let bakeOf: ((c: Ctx,id: string)=>void)|null=null,bakeKey: ((id: string)=>string)|null=null,bakeAll=false,bakePrep: ((id: string)=>boolean)|null=null;export function setBake(f: typeof bakeOf,key: typeof bakeKey=null,all=false,prep: typeof bakePrep=null){bakeOf=f;bakeKey=f&&key;bakeAll=!!f&&all;bakePrep=f&&prep;} // prep: makes a room's pictures ready at the map's scale, a few a frame, and says whether they are // all: the 3D look, whose furniture replaces today's fittings // look study: a room's standing furniture, in its building's picture
let crowdOf: ((c: Ctx,L: Person[],V: Visible[])=>void)|null=null;export function setCrowd(f: typeof crowdOf){crowdOf=f;} // look study: people and furniture from the atlas, in the real map
export function drawLab(now: number,dt: number,G: Derived){const[CW,CH]=dims.l||[0,0];if(!CW)return;if(PLAN.wait&&PLAN.wait())return; // the map waits for its pictures; the header, the clock and the rules do not
  if(!view.w)measureView();const W=view.w,H=view.h;if(!W)return;const first=!begun;begun=true;const c=lx;const VA=visibleRooms(),V=VA.filter(v=>!outside(v.id));shownNow.clear();for(const v of VA)shownNow.add(v.id);// V: the home column, which the auto camera fits; VA: every room and plot on the campus (drawn, tapped, badged, looked at)
  const Hv=Math.max(120,H-benchCover);camW=W;camH=H;setFrameDt(dt);stepSupply(s,G,dt);measureFree(H);stepGrad(dt);
  {const gk=gradShowing();if(gk!==showWas){showWas=gk;if(gk>=0&&!cam.user&&gradPlot(gk)){showK=gk;showLook=SHOW_TIME+SHOW_AFTER;fitY=null;fitNext=false;if(isHint(toastEl.textContent||''))dropToast();}}if(gk<0&&showK!==PLACE&&showLook>0&&wakeBusy())showLook=0; /* a pass that waits for a waking gives the view back */ wayHome=showLook>0&&showK===PLACE?GLIDE:Math.max(0,wayHome-dt);if(showLook>0){showLook-=dt;if(cam.user)showLook=0;}}
  for(const id in buildFx)if(buildFx[id]>(BUILD3.draw?1-.1/BUILD3.secs/1.1:.9)&&(!benchCover||look[id]>0)){focus=id;lookNow(id,LOOK);if(RIVER&&siteK(id)>=0){SENT.delete(id);firsts[id]=0;}} // with the bench open, only while the player's own tap has the camera there
  // a plot that opens is what the game points at next: bring it into the free part of the window
  if(!seenSites){seenSites={};for(const v of VA)if(v.site&&siteAvail(v.id))seenSites[v.id]=1;}else for(const v of VA)if(v.site&&!seenSites[v.id]&&siteAvail(v.id)){seenSites[v.id]=1;if(!benchCover&&!RIVER){focus=v.id;look[v.id]=LOOK;}} /* the river's home does not move for a plot: the badge leads to one out of view */
  if(RIVER&&toastEl.classList.contains('show')&&isHint(toastEl.textContent||'')&&besidePlot(toastEl.textContent||''))dropToast(); // a line about another place goes as the view comes to a plot
  stepLooks(dt,VA); // VA: a room built across the road gets its look too (below)
  const ft=free.top,fh=free.bottom-free.top;{const p=stepPin(dt,VA);const away=!!p&&(benchCover>0||outside(p));pin=p&&!away?p:null;const o=away?p:null;if(o&&!RIVER/* there the view stays home: the badge, the red gauge and the words at the edge lead to it, and a look sideways pushed grading off the screen */&&o!==pinOut&&!benchCover&&!cam.user&&now-(pinShown[o]??-1e9)>PIN_AGAIN){pinShown[o]=now;look[o]=LOOK;fitY=null;}pinOut=o;}const ht=toastRoom(VA),hr=ht&&!benchCover&&!outside(ht)?ht:null; // a hint about the office across the road takes taps but leaves the auto camera in the lab (MAP rule 3); the tap's look crosses the road
  const tap=ht||(PLOT_HINT&&toastEl.textContent===PLOT_HINT&&toastEl.classList.contains('show')&&shedOpen(s)?'@shed':RIVER&&cam.user&&toastEl.classList.contains('show')&&/^Audit! /.test(toastEl.textContent||'')?'@audit':null); /* the workshop's plot is no room: its announcement leads to the ground, where the outline says the price */
  if(tap!==tapId){tapId=tap;toastEl.classList.toggle('go',!!tap);}
  if((benchCover>0)!==(fitCover>0)||cam.user){fitY=null;fitNext=false;over=false;}fitCover=benchCover;if(cam.user||!benchCover||lookAt())far=null;
  if(fitNext&&far){fitNext=false;const y0=cam.y+free.top/cam.s,y1=cam.y+free.bottom/cam.s,x1=cam.x+W/cam.s;for(const v of VA){const r=LAY[v.id];if(v.id===far||r.x*TS>=cam.x&&(r.x+r.w)*TS<=x1&&r.y*TS>=y0&&(r.y+r.h)*TS<=y1)farSeen.add(v.id);}far=nextFar(VA);if(!far)fitY=farThen;} // the next of them, then home
  if(fitNext&&!cam.user&&!benchCover&&!over){fitNext=false;over=true;} // from home, Fit shows the whole campus (with the bench open it pages down the home column first)
  if(inside.id){const r=LAY[inside.id],x0=r.x-.7,x1=r.x+r.w+.7,y0=r.y-1.2,y1=r.y+r.h+.7,ts=clamp(Math.min(W/((x1-x0)*TS),fh/((y1-y0)*TS)),fitScale(V,W),2.3); // inside a room: it fills the window over the dock. The view it came from is kept (cam.ux, uy, ts while it is the player's) and comes back after
    cam.s+=(ts-cam.s)*Math.min(1,dt*9);if(Math.abs(ts-cam.s)<2e-3)cam.s=ts;setLabelScale(cam.s,labelMost(V,W));cam.x=ease(cam.x,(x0+x1)/2*TS-W/2/cam.s,dt*9);cam.y=ease(cam.y,(y0+y1)/2*TS-(ft+fh/2)/cam.s,dt*9);focus=null;}
  else if(cam.user){hold=null;holdT=0;cam.s+=(cam.ts-cam.s)*Math.min(1,dt*10);if(Math.abs(cam.ts-cam.s)<1e-4)cam.s=cam.ts;setLabelScale(Math.max(cam.s,fitScale(V,W)),labelMost(V,W)); // zoomed in, names scale with the map
    if(focus){const r=LAY[focus],y0=(r.y-.6)*TS,y1=(r.y+r.h+.6)*TS,x0=(r.x-.3)*TS,x1=(r.x+r.w+.3)*TS,top=cam.uy+ft/cam.ts,ch=fh/cam.ts,cw=W/cam.ts;
      if(y1>top+ch)cam.uy+=y1-(top+ch);if(y0<cam.uy+ft/cam.ts)cam.uy=y0-ft/cam.ts;if(x1>cam.ux+cw)cam.ux=x1-cw;if(x0<cam.ux)cam.ux=x0;focus=null;}
    clampCam();cam.x=ease(cam.x,cam.ux,dt*12);cam.y=ease(cam.y,cam.uy,dt*12);}
  else if(examBusy()||placeNear&&showLook>0&&showK===PLACE&&place){hold=null;holdT=0;const ex=examBusy(),r=ex?LAY[siteId(JOB_K)]:place!,m=ex?[.7,1.4,1.8]:[0,0,0],x0=r.x-m[0],x1=r.x+r.w+m[0],y0=r.y-m[1],y1=r.y+r.h+m[2],ts=clamp(Math.min(W/((x1-x0)*TS),fh/((y1-y0)*TS)),fitScale(V,W),SCENE_ZOOM); // the scene in Mazes: the room and the way in front of its door, close enough to read the cards; or the place a closer look was asked for. Nothing else takes the camera meanwhile
    cam.s+=(ts-cam.s)*Math.min(1,dt*3);if(Math.abs(ts-cam.s)<1e-4)cam.s=ts; /* it arrives: easing for ever, the scale never rested and a building's picture was made again every other frame for six seconds */ setLabelScale(cam.s,labelMost(V,W));const tx=(x0+x1)/2*TS-W/2/cam.s,ty=(y0+y1)/2*TS-(ft+fh/2)/cam.s;autoY=ty+ft/cam.s;cam.ux=tx;cam.uy=ty;cam.x=ease(cam.x,tx,dt*6);cam.y=ease(cam.y,ty,dt*6);cam.ts=cam.s;focus=null;}
  else if(over&&!showLook&&!lookAt()){const ts=farScale();if(fitNext){fitNext=false;over=false;} // the whole campus; Fit again goes home
    cam.s+=(ts-cam.s)*Math.min(1,dt*5);if(Math.abs(ts-cam.s)<1e-4)cam.s=ts;setLabelScale(cam.s,labelMost(V,W));const[tx,ty]=wholeAt(cam.s);cam.ux=tx;cam.uy=ty;cam.x=ease(cam.x,tx,dt*6);cam.y=ease(cam.y,ty,dt*6);cam.ts=cam.s;focus=null;}
  else{over=false;if(!benchCover||fitNext||showLook>0||lookAt()){hold=null;holdT=0;}else if(!hold&&(holdT+=dt)>1)hold={V,y:null};
    const U=hold?hold.V:V,ts=fitScale(U,W),ch=fh/ts,[sa,sb]=openSpan(U),[,b0,,b3]=bounds(U),b1=RIVER?earlyR(U)?HOME_R.earlyY:HOME_R.y0:b0;if(!autoReady){autoReady=true;cam.s=ts;autoY=b1*TS;}
    // the scale glides (only when a new column opens); the pan follows the scale the camera is at
    cam.s+=(ts-cam.s)*Math.min(1,dt*4);if(Math.abs(ts-cam.s)<1e-4)cam.s=ts;setLabelScale(cam.s,labelMost(V,W)); // names stay readable as it zooms out
    const lo=b3*TS-ch,hi=b1*TS;
    if(lo<=hi){hung=false;autoY=hi;fitY=null;if(fitNext){fitNext=false;farSeen.clear();const v=benchCover?nextFar(VA):null;if(v){far=v;farThen=null;}else over=true;}} // it all fits: the lab hangs from its top row, so the bench opens over empty map
    else{hung=RIVER||!hold&&topHome(U,hi,ch); /* the river's home always hangs from its top row, so the bench opens under your office, Mazes and grading and the view stays */ const home=hold?.y??(hung?hi:homeY(U,hi,lo,ch,[pin,frontier(U)]));if(hold)hold.y=home;
      if(fitNext){fitNext=false;let f=nextPage(V,baseY,ch,hi,lo,home); // a page the overlays would push back to where the camera is gives way to the next
        const k0=keep;keep=null; // as the page will be drawn: nothing kept in view
        for(let i=0;i<8&&f!=null&&Math.abs(clearOfOverlays(V,clamp(f,hi,lo),hi-1.5*TS,lo,ts)-autoY)<TS*.5;i++)f=nextPage(V,f,ch,hi,lo,home);
        keep=k0;const past=f==null?Math.abs(home-hi)<TS*.5:f<baseY-4,v=past&&benchCover?(farSeen.clear(),nextFar(VA)):null;fitY=f;if(v){far=v;farThen=f;fitY=null;}else if(f==null&&!benchCover)over=true;} // past the last page: the whole campus (with the bench open, too little window for that: each room outside the column), then home
      let y=fitY!=null?clamp(fitY,hi,lo):home;baseY=y;
      const la=lookAt(),tgt=fitY==null?(la&&!outside(la)?la:null)||hr:null;keep=tgt||(fitY==null?pin:null); // home, moved just enough to show what the game points at; a page the player asked for wins (a hint never freezes fit)
      if(tgt){const r=LAY[tgt],y0=(r.y-.6)*TS,y1=(r.y+r.h+.6)*TS;if(y1>y+ch)y=y1-ch;if(y0<y)y=y0;}
      autoY=RIVER&&!tgt&&fitY==null?y:clearOfOverlays(U,clamp(y,hi,lo),hi-1.5*TS,lo+TS,ts);} // it may hang the lab a little lower rather than lift its top row under the note line
    // a room or a plot outside the home column (another building, or the evals office over the road): the camera goes
    // there for its look, sideways as well as up or down, then comes home (the auto camera otherwise keeps to it)
    let tx=((sa+sb)/2)*TS-W/2/cam.s;
    {const la=lookAt()||far;if(la&&outside(la)&&fitY==null){const r=LAY[la],y0=(r.y-1.2)*TS,y1=(r.y+r.h+1)*TS,x0=(r.x-1)*TS,x1=(r.x+r.w+1)*TS,cw=W/cam.s;if(y0<autoY)autoY=y0;else if(y1>autoY+ch)autoY=y1-ch;if(x0<tx)tx=x0;else if(x1>tx+cw)tx=x1-cw;}}
    // a graduation show: its plot into the free window (one too big for it: as much as fits, from the nearer edge)
    if(showLook>0&&showK>=0){const r=showBox(showK)!,y0=(r.y-.6)*TS,y1=(r.y+r.h+.6)*TS,x0=(r.x-.4)*TS,x1=(r.x+r.w+.4)*TS,cw=W/cam.s;
      autoY=clamp(autoY,Math.min(y1-ch,y0),Math.max(y1-ch,y0));if(x1-x0<=cw){if(x0<tx)tx=x0;else if(x1>tx+cw)tx=x1-cw;}}
    focus=null;
    const ty=autoY-ft/cam.s;cam.ux=tx;cam.uy=ty;
    {const k=first?1:dt*4;cam.x=ease(cam.x,tx,k);cam.y=ease(cam.y,ty,k);}cam.ts=cam.s;}
  placeToast(W,H,Hv,VA,dt);
  if(benchCover!==zoomLift){zoomLift=benchCover;zoomEl.style.transform=benchCover?'translateY('+(-benchCover)+'px)':'';} // the zoom pill stays above the bench
  $('zFit').classList.toggle('on',!!cam.user);
  // the Mazes zoom: the camera glides into the sub-lab and the small lab fades up over the window (graduation.ts)
  stepEdge(dt,VA,W,false);const zs=cam.s,d=dims.l[2],whole=(v: number,o: number)=>zs===lastS?(o-Math.round((o-v*zs)*d)/d)/zs:v,zx=whole(cam.x,view.x),zy=whole(cam.y,view.y);lastS=zs; // while the scale rests the map lies on whole canvas pixels, so a kept picture fits wherever a drag or a glide ends: a fraction off, every one in view was painted again, the ground too, and the lab stopped for a fifth of a second

  lz.y=zy;lz.s=zs;lz.on=true;
  c.setTransform(dims.l[2],0,0,dims.l[2],0,0);const cut=!!inside.id&&inside.covers;if(cut){c.save();c.beginPath();c.rect(0,0,CW,view.y+inside.foot+2);c.clip();} // nobody sees what lies under the dock
  c.fillStyle=COL.void;c.fillRect(0,0,CW,CH);
  c.save();c.translate(view.x,view.y);c.scale(zs,zs);c.translate(-zx,-zy);
  if(s.era>=2){const tt=now/1000;stars.forEach(st=>{c.globalAlpha=.2+.2*Math.sin(tt+st.p);c.fillStyle=COL.white;c.fillRect(st.x,st.y,1,1);});c.globalAlpha=1;}
  {const d=dims.l[2];setStillView(zs*d,(view.x-zx*zs)*d,(view.y-zy*zs)*d,!!cam.user&&!examBusy());}drawOutside(c,now,dt,G);
  if(railSpy){const[x0,y0,x1,y1]=bounds(VA);shellAt=onCanvas(c,x0*TS,y0*TS,(x1-x0)*TS,(y1-y0)*TS);} // for the no-train-inside check
  // the buildings, each one picture: walls, hallway, plots for sale, and every room's floor, walls and furniture
  const night=nightness(),dusk=NIGHT3.draw?0:Math.round(night*.66*40),isUp=(id: string)=>shownNow.has(id),roofs: {x: number;y: number;w: number;h: number}[]=[];
  {const soon=(v: Visible)=>siteWait(v.id)>0,ready=(v: Visible)=>v.site&&!soon(v)&&s.c.gte(siteCost(v.id));
    for(const b of BUILDINGS){const L=VA.filter(v=>b.rooms.includes(v.id));if(!L.length)continue;const box=boxOf(b,isUp);if(L.some(v=>!v.site))for(const[x,y,w,h]of partsOf(b,isUp))roofs.push({x:x*TS,y:y*TS,w:w*TS,h:h*TS});
      drawPicture(c,b.id,box,CW+'x'+CH+' '+dusk+L.map(v=>v.id+(v.site?ready(v)?'+':soon(v)?'.':'-':':'+fitKey(v.id)+(bakeKey?bakeKey(v.id):''))).join(),false,c=>{drawBuilding(c,b,isUp);duskIn(c,b,isUp,dusk/40);
        for(const v of L)if(v.site)drawSite(c,v.id,ready(v),soon(v));else{drawStill(c,v.id);if(!bakeAll)drawFittings(c,v.id);bakeOf?.(c,v.id);}if(b.hall&&HALL3.draw)HALL3.draw(c,b,isUp);},bakePrep?()=>{let ok=true;const mx=zx+W/2/zs,my=zy+H/2/zs,far=(v: Visible)=>{const r=LAY[v.id];return Math.hypot((r.x+r.w/2)*TS-mx,(r.y+r.h/2)*TS-my);}; // nearest the middle of the screen first
          for(const v of L.filter(v=>!v.site).sort((a,b)=>far(a)-far(b))){if(!prepStill(v.id))ok=false;if(!bakePrep!(v.id))ok=false;}return ok;}:null);}setRoofs(roofs,VA.filter(v=>!v.site&&!BUILDINGS.some(q=>q.hall&&q.rooms.includes(v.id))).map(v=>{const d=doorOf(v.id);return[d.x*TS,d.yCor*TS];}));}
  // utility lines: power and water to the server room
  if(s.rooms.servers&&!HALL3.draw){const line=(from: string,dx: number)=>{c.beginPath();feed(from,dx).forEach(([x,y],i)=>i?c.lineTo(x*TS,y*TS):c.moveTo(x*TS,y*TS));c.stroke();c.setLineDash([]);c.lineDashOffset=0;}; // along the paths and the hallways, each in a lane of its own at the edge
    if(s.rooms.power){c.strokeStyle=powerShort(G)?BAD:'rgba(237,115,31,.4)';c.lineWidth=1.3;c.setLineDash([3,3]);c.lineDashOffset=-now/60;line('power',-.52);}
    if(s.rooms.cooling){c.strokeStyle=G.coolEff<1?BAD:'rgba(90,169,214,.5)';c.lineWidth=1.5;c.setLineDash([4,3]);c.lineDashOffset=-now/50;line('cooling',.52);}}
  drawConveyor(c,G,dt); // Sorting's conveyor, once it has passed
  VA.forEach(v=>drawRoom(c,v,now,G));drawGradRooms(c,now);
  if(night>0){for(const id in occ)occ[id]=0;for(const p of people)if(p.cur&&p.state!=='walk'&&p.role!=='auditor')occ[p.cur]=(occ[p.cur]||0)+1;
    for(const v of VA){if(v.site)continue;const id=v.id,k=siteK(id);
      const lvl=occ[id]?1:(k>=0&&s.st[k].auto>=1)||id==='servers'||id==='power'||id==='cooling'||id==='hall'?.55:1-night*.85;
      if(NIGHT3.draw)litNow[id]=lvl;else{drawRoomShade(c,id,lvl,night,false);drawDoorLamp(c,id,lvl);}}}
  drawCrates(c,G,dt); // the data at each training room's door, in a mess until it is sorted (crates.ts)
  drawTraffic(c);
  drawBuildFx(c,dt);drawVacuum(c,now);drawExtras(c,now);if(crowdOf){crowdOf(c,people,VA);drawMarks(c);}else people.slice().sort((a,b)=>a.y-b.y).forEach(p=>drawPerson(c,p));
  if(night>0&&NIGHT3.draw){NIGHT3.draw(c,night,id=>litNow[id]??1,VA);trainLights(c);}if(HALL3.draw)drawEdges(c,zx-view.x/zs,zy-view.y/zs,zx+(CW-view.x)/zs,zy+(CH-view.y)/zs,night);
  for(const f of OVER)f(c);drawWallTags(c,VA);drawNames(c,VA);if(SOUTH3.names)SOUTH3.names();drawOutlines(c,zs>=NAMES_FROM);drawDots(c,VA,G,now,zs);drawExam(c,now);
  c.restore();
  {let n=0;const lk=LABEL.k,box=(x: number,y: number,w: number,h: number)=>{if(n>=64)return;const o=n++*4;nameBoxes[o]=(x-zx)*zs+view.x;nameBoxes[o+1]=(y-zy)*zs+view.y;nameBoxes[o+2]=w*zs;nameBoxes[o+3]=h*zs;};
    for(const v of VA){const r=LAY[v.id],X=r.x*TS,W=r.w*TS;if(v.site)box(X,(r.y+r.h/2)*TS-12*lk,W,25*lk);else box(X,nameFoot(v.id)-2-11*lk,W,11*lk+3);}setNameBoxes(n);} // rain keeps off the names
  if(zs<NAMES_FROM)drawSigns(c,VA,zs,zx,zy);
  drawRain(c,G,dt,CW,CH,{x:zx,y:zy,s:zs},view);drawHeatCast(c,G,CW,CH); // over everything: streaks outside, splashes on the roof
  // the lab shows only in its window: above it, under the HUD and the note line's solid backing, the map is blanked
  // (Round 6 finding 5: room names showed faintly under the tracker when the camera panned); beside and below the
  // window it runs on. A fill, not a clip, so the canvas checks still tell a wall screen's clip from the window's edge.
  c.fillStyle=COL.void;c.fillRect(0,0,CW,view.y+Math.max(0,free.note-4));if(cut)c.restore();for(const f of AFTER)f(G);
  }
// pan + tap: forgiving taps (fingers wobble), and a click fallback for phones that cancel the touch
export let drag: { x: number; y: number; moved: boolean; multi: boolean; last: number[] } | null=null,lastTap=0;export const ptrs=new Map<number, number[]>();export let pinch: { d: number; m: number[] } | null=null;
/** The 3D look hangs a room's name under its front wall and stands its screen above its back wall, outside its plot: these too open the room (tiles: [x, y, w, h]). */
export const TAPS3: { of: ((id: string) => number[][]) | null } = { of: null };
export function roomAt(cx: number,cy: number){const r=$('lab').getBoundingClientRect(),wx=(cx-r.left)/cam.s+cam.x,wy=(cy-r.top)/cam.s+cam.y,m=(cam.s<NAMES_FROM?20:6)/cam.s;let best: Visible | null=null,bd=1e9;
  visibleRooms().forEach(v=>{const L=LAY[v.id],x0=L.x*TS,y0=L.y*TS,x1=(L.x+L.w)*TS,y1=(L.y+L.h)*TS;const dx=Math.max(x0-wx,0,wx-x1),dy=Math.max(y0-wy,0,wy-y1);let d=Math.hypot(dx,dy);
    if(TAPS3.of&&!v.site)for(const[x,y,w,h]of TAPS3.of(v.id)){const ex=Math.max(x*TS-wx,0,wx-(x+w)*TS),ey=Math.max(y*TS-wy,0,wy-(y+h)*TS),e=Math.hypot(ex,ey)-.01;if(e<d)d=e;} // a name or a screen is the room's own: on it, it wins over a neighbour's edge
    if(d<=m&&d<bd){bd=d;best=v;}});
  if(hallAt(wx,wy,Math.min(m,bd))>=0)return HALL_TAP; // a data hall opens the servers sheet, unless a room is nearer the finger: the plant stands beside the halls
  return best as Visible | null;}
export function tapAt(cx: number,cy: number){const now=performance.now();if(now-lastTap<350)return;
  if(skipExam()){lastTap=now;buzz(8);return;} // the scene in Mazes: a tap goes to its end
  {const r=$('lab').getBoundingClientRect(),q=robotAt((cx-r.left)/cam.s+cam.x,(cy-r.top)/cam.s+cam.y,20/cam.s);if(q){lastTap=now;buzz(8);tapRobot(q);return;}} // a robot at the exam room's door, or one that is awake (waking.ts)
  {const r=$('lab').getBoundingClientRect(),w=worksAt((cx-r.left)/cam.s+cam.x,(cy-r.top)/cam.s+cam.y,8/cam.s);if(w){lastTap=now;if(over)flyBox(worksBox(w));else tapWorks(w);buzz(8);return;}} // the shed, or an outline its robots can build (workshop.ts)
  if(over){const v=roomAt(cx,cy);lastTap=now;if(v)flyTo(v.id);else over=false;buzz(8);return;} // on the whole campus a tap flies to the building; beside them all, home
  if(RIVER&&TAPS.length){const r=$('lab').getBoundingClientRect(),x=((cx-r.left)/cam.s+cam.x)/TS,y=((cy-r.top)/cam.s+cam.y)/TS;for(const f of TAPS){const t=f(x,y);if(t){lastTap=now;buzz(8);answer(t,t.length>70?7000:undefined);return;}}} // what comes and goes says one line
  const v=roomAt(cx,cy);if(inside.id&&v?.id===inside.id){lastTap=now;const r=$('lab').getBoundingClientRect();inside.tap(((cx-r.left)/cam.s+cam.x)/TS,((cy-r.top)/cam.s+cam.y)/TS);return;}if(inside.id&&(!v||v.site||v.id==='office'))closeSheet();if(!v)return;lastTap=now;$('labhint').classList.add('hid');
  try{if(v.id==='office'&&!v.site)openBench();else v.site?openSite(v.id):openRoom(v.id);buzz(8);}catch(err){reportErr(err);closeSheet();toast('Could not open '+roomName(v.id)+': '+(err as Error).message,true,5000);}}
export function lpos(e: MouseEvent){const r=$('lab').getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top];}
/** Measures a pinch from where the first two fingers are now, so it starts, or goes on, with no step. */
function startPinch(){const [a,b]=[...ptrs.values()];pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),m:[(a[0]+b[0])/2,(a[1]+b[1])/2]};}
lc.addEventListener('pointerdown',e=>{ptrs.set(e.pointerId,lpos(e));try{lc.setPointerCapture(e.pointerId);}catch(_){}
  if(ptrs.size===1){drag={x:e.clientX,y:e.clientY,moved:false,multi:false,last:lpos(e)};}
  else if(ptrs.size===2){startPinch();if(drag)drag.multi=true;}});
lc.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;const p=lpos(e);ptrs.set(e.pointerId,p);
  if(inside.id&&(ptrs.size>=2||drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>14))inside.leave();
  if(ptrs.size>=2&&pinch){const [a,b]=[...ptrs.values()];const d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    zoomAt(d/Math.max(1,pinch.d),m[0],m[1]);cam.ux-=(m[0]-pinch.m[0])/cam.ts;cam.uy-=(m[1]-pinch.m[1])/cam.ts;clampCam();snapCam();pinch={d,m};return;}
  if(!drag)return;if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>14)drag.moved=true;
  if(drag.moved){if(!cam.user){cam.user=1;cam.ts=cam.s;cam.ux=cam.x;cam.uy=cam.y;}cam.ux-=(p[0]-drag.last[0])/cam.ts;cam.uy-=(p[1]-drag.last[1])/cam.ts;clampCam();snapCam();}drag.last=p;});
/** For checks: whether the whole campus is showing. */
export const isOver=()=>over;
export function endPtr(e: PointerEvent,cancel?: boolean){const was=ptrs.size;ptrs.delete(e.pointerId);if(ptrs.size<2)pinch=null;else startPinch();
  // One finger of a pinch lifted: the other starts a new drag from where it is now, and has to travel before it pans.
  // It used to pan by everything it had moved during the pinch, so the map jumped to it (the owner, 22 Dec 2026).
  if(was>1&&ptrs.size===1&&drag){const p=[...ptrs.values()][0],r=$('lab').getBoundingClientRect();drag={x:p[0]+r.left,y:p[1]+r.top,moved:false,multi:true,last:p};}
  if(was===1&&drag&&!drag.moved&&!drag.multi)tapAt(drag.x,drag.y);if(ptrs.size===0){drag=null;reachFar();}}
lc.addEventListener('pointerup',e=>endPtr(e));lc.addEventListener('pointercancel',e=>endPtr(e,true));
lc.addEventListener('click',e=>{if(!drag)tapAt(e.clientX,e.clientY);});
lc.addEventListener('wheel',e=>{e.preventDefault();const p=lpos(e);zoomAt(Math.exp(-e.deltaY*.0015),p[0],p[1]);reachFar();},{passive:false});
$('zIn').onclick=()=>{zoomAt(1.4,camW/2,(camH-benchCover)/2);};
$('zOut').onclick=()=>{zoomAt(1/1.4,camW/2,(camH-benchCover)/2);reachFar();};
/* Fit: everything, from wherever the map is; again, home. With the bench open there is too little window for everything: home, then its pages. */
$('zFit').onclick=()=>{if(cam.user){cam.user=0;fitY=null;fitNext=false;over=!benchCover;}else fitNext=true;};
/** The back button over the sub-lab: shown while zoomed in, at the top of the free window. */
// checks read the traffic pools and the room names (tests set window.__test before load)
{const W=window as unknown as Record<string, unknown>;if(W.__test){W.__edge=()=>edgeId;W.__back=()=>({...backCount,lacking:lacking()});W.__ways=()=>({look3:PLAN.look3,ground:GROUND_SPY,rects:Object.fromEntries(visibleRooms().map(v=>[v.id,[LAY[v.id].x,LAY[v.id].y,LAY[v.id].w,LAY[v.id].h]])),names:nameAt,says:nameSays,taps:Object.fromEntries(visibleRooms().filter(v=>!v.site).map(v=>[v.id,TAPS3.of?TAPS3.of(v.id):[]])),lines:RIVER?[]:[...(s.rooms.servers&&s.rooms.power?[{name:'power to the servers',from:'power',to:'servers',pts:feed('power',-.52)}]:[]),...(s.rooms.servers&&s.rooms.cooling?[{name:'water to the servers',from:'cooling',to:'servers',pts:feed('cooling',.52)}]:[]),...(hallsOnline(s.racks||0)>0?trunks().filter(t=>t.from!=='cooling'||s.rooms.cooling):[])],
    building:Object.keys(buildFx),lookSecs:LOOK,south:SOUTH_SPY&&{...SOUTH_SPY,plots:[...HALLS,SUB,YARD].map(p=>[p.x,p.y,p.w,p.h]),kept:Object.entries(RESERVED).map(([id,p])=>[id,p.x,p.y,p.w,p.h])},pond:(()=>{const p=PLACES.find(q=>q.id==='pond')!;return PLAN.look3&&p?{x:p.x,y:p.y+POND3.dy,rx:POND3.rx,ry:POND3.ry,dry:boards(),bench:[p.x+POND3.bench[0],p.y+POND3.bench[1]],seats:p.seats.map(q=>[p.x+q[0],p.y+q[1]])}:null;})(),doors:Object.fromEntries(Object.keys(LAY).map(id=>[id,doorOf(id)])),rooms:Object.fromEntries(visibleRooms().filter(v=>!v.site).map(v=>[v.id,LAY[v.id]]))});W.__folk=()=>people.map(p=>({role:p.role,room:p.room,spot:p.spot,x:p.x,y:p.y,cur:p.cur,dest:p.dest??null,state:p.state,job:p.jobRoom||null,out:!!p.outside,led:!!p.led,leaving:!!p.leaving,carry:p.carry}));W.__over=isOver;W.__signs=()=>signs.map(q=>[...q]);W.__standing=()=>standing(id=>shownNow.has(id));W.__supply=()=>({held:held.map(m=>m.v),cause:Object.fromEntries(Object.entries(cause).map(([k,m])=>[k,m.v]))});W.__traffic=trafficCounts;W.__carts=cartSpy;W.__ptrs=ptrs;W.__trains=trainsOut;railSpy=spyRail();W.__rail=()=>({rail:railSpy!.map(r=>r.slice()),shell:shellAt});W.__trainsMidway=trainsMidway;W.__plant=plantState;W.__bus=busState;W.__inspector=inspectorState;W.__crawler=crawlerState;W.__crates=crateState;W.__fibre=fibreState;W.__rain=rainState;W.__roofRain=roofStreaks;W.__lawnRain=lawnStreaks;W.__heat=heatState;W.__tanker=tankerState;W.__roomName=roomName;W.__hint=hint;W.__look=()=>lookAt();W.lookRoom=lookRoom;W.__houses=()=>BUILDINGS.map(b=>b.rooms);W.__pin=()=>pin||pinOut;W.__tapId=()=>tapId;W.__frontier=()=>frontier(visibleRooms().filter(v=>!outside(v.id)));W.__hung=()=>!cam.user&&!over&&hung;W.__far=()=>{const k=siteK(frontier(visibleRooms())||'');return k>=0&&(hung||outside(siteId(k)))&&(s.st[k].built?s.st[k].auto<3&&canAuto(s,k):canBuild(s,k))?siteId(k):null;};W.__edge=()=>edgeEl.classList.contains('hid')?null:edgeId;W.__sheetOf=()=>sheet&&{type:sheet.type,id:sheet.id??null,k:sheet.k??null};W.__free=free;W.__lay=LAY;W.__gradMap=gradState;W.__gradBusy=gradBusy;}}
