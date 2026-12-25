// The lab's floor plan: plots on the tile grid, doors, corridors, which rooms are visible, and the spots inside them.
import { examRoomLit } from '../sim/exam.ts';
import { BUILD, ROOMS, cap, plotWait, siteOpen } from '../sim/logic.ts';
import { floorPlan, roomIndex, siteId, siteK } from '../data/rooms.ts';
import { AT, HOME_R, PLOTS, RIVER, SHAPES } from '../river/plan.ts';
import type { Plot } from '../river/plan.ts';
import { s } from './state.ts';
import { TK } from './tasks/index.ts';
import { compOf } from './comps.ts';
import { furnish } from '../river/rooms.ts';
import type { Place } from './comps.ts';
export const TS=22; // world px per tile
/** A plot on the lab's tile grid (TS px per tile); rooms open at the bottom unless `door` says otherwise. On the river a door may be in a side wall, `dy` tiles down it. */
export type { Plot };
export interface Visible { id: string; site: boolean; }
/** Every plot on the floor, by id, in drawing order: content/rooms.json (training rooms are 's0', 's1'...). */
export const LAY: Record<string, Plot>=RIVER?riverPlan():floorPlan();
/** The river's plots under the lab's own ids, north to south. A room the river's plan does not name yet keeps its plot from the file, far off to the side. */
function riverPlan(){const old=floorPlan(),out: Record<string, Plot>={};for(const n in PLOTS){const k=roomIndex(n);AT[n]=k>=0?siteId(k):n;SHAPES[AT[n]]=SHAPES[n];}const L=Object.keys(PLOTS).sort((a,b)=>PLOTS[a].y+PLOTS[a].h-PLOTS[b].y-PLOTS[b].h);for(const n of L){const o=old[AT[n]],p=PLOTS[n];out[AT[n]]={...p};if(o)furnish(n,p.w/o.w,p.h/o.h);}for(const id in old)if(!out[id])out[id]={...old[id],x:old[id].x+60};return out;}
export { siteId, siteK };
/** The entrance path from the road (tile x). */
export const GATE_X=-1.2;
/** The home view's column (tiles): the first house, the green with the Machine hall, and the training block. It is what
   the phone shows without a drag; the rest of the campus lies round it. Before anything opens east of the first house
   the view is only as wide as the house (docs/ART.md). */
const TODAY_HOME={x0:-2.33,x1:22.045,y0:-.6,y1:40,early:13.83};
export const HOME=RIVER?HOME_R:TODAY_HOME;
/** Whether a plot stands outside the home column. The auto camera's home never fits or pages to these; its looks, the
   edge badge, the zoomed-out campus and a drag show them. */
export const outside=(id: string)=>{const r=LAY[id];return r.x<HOME.x0||r.x+r.w>HOME.x1||r.y<HOME.y0||r.y+r.h>HOME.y1+.01;};
/** How far the south grounds (the data halls, the yard, the railway) sit below where they are numbered from (tiles). */
export const DROP=11.4;
/** A room's door: its x, a step inside it (yIn), and where it is reached from (yCor): the walking line of the hallway it
   opens on (`walkOf`), or half a tile outside for a room that stands alone. Hallways and doors are walked at right angles. */
export function doorOf(id: string){const r=LAY[id],top=r.door==='top';if(r.door==='east'||r.door==='west'){const e=r.door==='east',y=r.y+(r.dy??r.h/2),X=e?r.x+r.w:r.x;return{x:X,yIn:y,yCor:y,xIn:X+(e?-.6:.6),xOut:X+(e?.5:-.5)};}const dx=r.x+(r.dx??r.w/2),b=BUILDINGS.find(q=>q.hall&&q.rooms.includes(id));return{x:dx,yIn:top?r.y+.6:r.y+r.h-.6,yCor:b?walkOf(b):Math.round((top?r.y-.5:r.y+r.h+(r.out??.5))*100)/100,xIn:dx,xOut:dx};} // xIn, xOut: the x of the step inside and of the way outside, the door's own but for a door in a side wall
/** The building over the road (its id on the floor plan): nobody buys it. It lights up when the first room improves itself (examroom.ts). */
export const EXAM_ROOM='evals';
export function roomName(id: string){const k=siteK(id);return k>=0?TK[k].name:id===EXAM_ROOM?'Exam room':ROOMS[id].name;}
export function isBuilt(id: string){const k=siteK(id);return k>=0?s.st[k].built:id===EXAM_ROOM?examRoomLit(s):!!s.rooms[id];}
export function siteCost(id: string){const k=siteK(id);return k>=0?BUILD(k):ROOMS[id].cost;}
export function siteAvail(id: string){return id!==EXAM_ROOM&&siteOpen(s,id);}
/** Seconds until a plot that is already on the floor opens (`open.wait` in content/rooms.json), 0 for any other. */
export function siteWait(id: string){const k=siteK(id);return k>=0?plotWait(s,k):0;}
/** "opens in 8 min": what a waiting plot and its button say. */
export const opensIn=(id: string)=>'opens in '+Math.max(1,Math.ceil(siteWait(id)/60))+' min';
export function visibleRooms(): Visible[] {const L: Visible[]=[];for(const id in LAY){if(isBuilt(id))L.push({id,site:false});else if((siteAvail(id)||siteWait(id)>0)&&(s.rv['site_'+id]||s.c.gte(siteCost(id)*.3))){s.rv['site_'+id]=1;L.push({id,site:true});}}return L;}

/* ---- the buildings ---- */
/** A building: its rooms, and the hallway they open on (y of its middle, from its front door at x `door` to `far`; none
   for a building that is one room, which goes by the room's name). It is as big as the rooms that stand or are for sale in it, and grows with them. */
export interface Building { id: string; name: string; rooms: string[]; hall?: { y: number; door: number; far: number; walk?: number } }
const rid=(id: string)=>siteId(roomIndex(id));
export const BUILDINGS: Building[]=RIVER?[]:[ // on the river every room stands on its own
  {id:'house',name:'first house',rooms:['office',rid('maze'),'grading','break'],hall:{y:7.6,door:-.51,far:13.62}},
  {id:'east',name:'east house',rooms:[rid('sort'),'servers'],hall:{y:7.6,door:14.17,far:22.02}},
  {id:'hall',name:'',rooms:['hall']},
  {id:'block',name:'training block',rooms:['arith','tower','circuit','fold','draw','kernel'].map(rid),hall:{y:32.6,door:-.51,far:21.36}},
  {id:'west',name:'west wing',rooms:['code','arc'].map(rid),hall:{y:22.6,door:-3.17,far:-18.2}},
  {id:'games',name:'games wing',rooms:[rid('games')],hall:{y:7.6,door:25.6,far:40.2}},
  {id:'power',name:'',rooms:['power']},{id:'cooling',name:'',rooms:['cooling']},
  {id:'data',name:'',rooms:['data']},{id:'lounge',name:'',rooms:['lounge']},{id:'evals',name:'',rooms:['evals']}];
/** The line a hallway is walked along (tile y): the middle of the floor that shows between the rooms above it and the
   back walls of the rooms below, which stand a tile high and hide the floor behind them. */
export function walkOf(b: Building): number {const h=b.hall!;if(h.walk!=null)return h.walk;const up=b.rooms.filter(id=>LAY[id].door!=='top').map(id=>LAY[id].y+LAY[id].h),dn=b.rooms.filter(id=>LAY[id].door==='top').map(id=>LAY[id].y);
  const top=up.length?Math.max(...up):NaN,bot=dn.length?Math.min(...dn)-1:NaN;return h.walk=Math.round((up.length&&dn.length?(top+bot)/2:up.length?top+.75:bot-.7)*100)/100;}
for(const id in LAY)if(!BUILDINGS.some(b=>b.rooms.includes(id)))BUILDINGS.push({id:'b_'+id,name:'',rooms:[id]}); // a room added since stands on its own until it is given a building
/** The parts of a building that are up now, [x, y, w, h] in tiles, walls included: its shown rooms and as much hallway as they need. */
export function partsOf(b: Building,shown: (id: string)=>boolean): number[][] {const on=b.rooms.filter(shown);if(!on.length)return [];const m=.42,P=on.map(id=>{const r=LAY[id];return[r.x-m,r.y-m,r.w+2*m,r.h+2*m];});
  if(b.hall){const west=b.hall.door<b.hall.far,e=west?Math.max(...on.map(id=>LAY[id].x+LAY[id].w))+m:Math.min(...on.map(id=>LAY[id].x))-m,x0=west?b.hall.door:e,x1=west?e:b.hall.door;P.push([x0,b.hall.y-.5-m,x1-x0,1+2*m]);}
  return P;}

/* ---- spots inside rooms ---- */
/** Tiles between desks in a row: a desk and the person at it, with room to pass. */
const DESK=1.45;
/** Tiles between `n` places in a row that starts `a` in from the west wall and stops `b` short of the east one, at most `max`. */
const pitch=(r: Plot,n: number,a: number,b: number,max: number)=>Math.min(max,(r.w-a-b)/(n-1));
/** Which look the plan is laid out for: the 3D look seats people by each room's composition (comps.ts). */
/** `wait`: true while the 3D look's pictures are still being decoded: the map's first picture is held until they are (a slow phone showed rooms with no furniture or people for a moment). */
export const PLAN: {look3: boolean;wait: (()=>boolean)|null}={look3:false,wait:null};
/** How far below a person's place their picture's feet are (tiles): places are kept as today's look keeps them, at the body's middle. */
export const FEET=.15;
/** A place of room `id` on the map (tiles), as people.ts keeps a person. */
export const placePt=(id: string,p: Place): [number, number]=>[LAY[id].x+p.x,LAY[id].y+p.y-FEET];
export function spotsOf(id: string): [number, number][] {const r=LAY[id],P: [number, number][]=[];
  if(PLAN.look3)return compOf(id).seats.map(p=>placePt(id,p)); // a room shows the staff it has places for (its desks are drawn as they are bought: comps.ts, FILL), and counts the rest
  if(siteK(id)>=0){const x=s.st[siteK(id)],n=cap.res(x),per=Math.max(2,Math.floor((r.w-3.6)/DESK)+1);for(let i=0;i<n;i++)P.push([r.x+.9+(i%per)*DESK,r.y+r.h-.95]);} // one row, a desk's width apart and clear of the robots' corner (robots.ts); staff past those share them
  else if(id==='grading'){for(let i=0;i<cap.graders(s)&&i<15;i++){const col=i%5,row=(i/5)|0;void col;void row;const per=Math.max(2,Math.floor((r.w-2.4)/DESK)+1),j=i%(per*2);P.push([r.x+.95+(j%per)*DESK,r.y+r.h-.95-((j/per)|0)*1.25]);}} // two rows; graders past those share them
  else if(id==='servers'){for(let i=0;i<8;i++)P.push([r.x+1.4+(i%4)*1.5,r.y+2+((i/4)|0)*1.25]);}
  else if(id==='power'){for(let i=0;i<4;i++)P.push([r.x+1+i*.85,r.y+r.h-1]);}
  else if(id==='break'){P.push([r.x+1.2,r.y+1.6],[r.x+2.2,r.y+2.6],[r.x+3.2,r.y+2.6],[r.x+3.2,r.y+1.5],[r.x+4,r.y+2.5]);}
  else if(id==='lounge'){const q=pitch(r,4,.95,.95,1.3);for(let i=0;i<8;i++)P.push([r.x+.95+(i%4)*q,r.y+1.6+((i/4)|0)*1.3]);}
  else if(id==='office'){P.push([r.x+1.6,r.y+2.2]);}
  else if(id==='data'){for(let i=0;i<cap.curators(s)&&i<9;i++)P.push([r.x+.95+(i%4)*DESK,r.y+r.h-1]);}
  else if(id==='cooling'){P.push([r.x+1.2,r.y+r.h-1],[r.x+3,r.y+r.h-1]);}
  else if(id==='hall'){for(let i=0;i<6;i++)P.push([r.x+1+i*.8,r.y+r.h-1]);}
  else if(id==='evals'){for(let i=0;i<10;i++)P.push([r.x+1+(i%5)*DESK,r.y+r.h-.95]);} // the exam room's desks
  return P;}
