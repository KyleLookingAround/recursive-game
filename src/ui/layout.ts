// The lab's floor plan: plots on the tile grid, doors, corridors, which rooms are visible, and the spots inside them.
import { BUILD, ROOMS, cap, plotWait, siteOpen } from '../sim/logic.ts';
import { floorPlan, roomIndex, siteId, siteK } from '../data/rooms.ts';
import type { Plot } from '../data/types.ts';
import { s } from './state.ts';
import { TK } from './tasks/index.ts';
export const TS=22; // world px per tile
export type { Plot }; // a plot on the lab's tile grid (TS px per tile); rooms open at the bottom unless door is 'top'
export interface Visible { id: string; site: boolean; }
/** Every plot on the floor, by id, in drawing order: content/rooms.json (training rooms are 's0', 's1'...). */
export const LAY: Record<string, Plot>=floorPlan();
export { siteId, siteK };
/** The entrance path from the road (tile x). */
export const GATE_X=-.75;
/** The home view's column (tiles): the first house, the green with the Machine hall, and the training block. It is what
   the phone shows without a drag; the rest of the campus lies round it. Before anything opens east of the first house
   the view is only as wide as the house (docs/ART.md). */
export const HOME={x0:-1.2,x1:21.8,y0:-.6,y1:35.2,early:14.1};
/** Whether a plot stands outside the home column. The auto camera's home never fits or pages to these; its looks, the
   edge badge, the zoomed-out campus and a drag show them. */
export const outside=(id: string)=>{const r=LAY[id];return r.x<HOME.x0||r.x+r.w>HOME.x1||r.y<HOME.y0||r.y+r.h>HOME.y1+.01;};
/** How far the south grounds (the data halls, the yard, the railway) sit below where they are numbered from (tiles). */
export const DROP=7;
export function doorOf(id: string){const r=LAY[id],top=r.door==='top';const dx=r.x+r.w/2;return{x:dx,yIn:top?r.y+.6:r.y+r.h-.6,yCor:Math.round((top?r.y-.5:r.y+r.h+.5)*100)/100};}
export function roomName(id: string){const k=siteK(id);return k>=0?TK[k].name:ROOMS[id].name;}
export function isBuilt(id: string){const k=siteK(id);return k>=0?s.st[k].built:!!s.rooms[id];}
export function siteCost(id: string){const k=siteK(id);return k>=0?BUILD(k):ROOMS[id].cost;}
export function siteAvail(id: string){return siteOpen(s,id);}
/** Seconds until a plot that is already on the floor opens (`open.wait` in content/rooms.json), 0 for any other. */
export function siteWait(id: string){const k=siteK(id);return k>=0?plotWait(s,k):0;}
/** "opens in 8 min": what a waiting plot and its button say. */
export const opensIn=(id: string)=>'opens in '+Math.max(1,Math.ceil(siteWait(id)/60))+' min';
export function visibleRooms(): Visible[] {const L: Visible[]=[];for(const id in LAY){if(isBuilt(id))L.push({id,site:false});else if((siteAvail(id)||siteWait(id)>0)&&(s.rv['site_'+id]||s.c.gte(siteCost(id)*.3))){s.rv['site_'+id]=1;L.push({id,site:true});}}return L;}

/* ---- the buildings ---- */
/** A building: its rooms, and the hallway they open on (y of its middle, from its front door at x `door` to `far`; none
   for a building that is one room, which goes by the room's name). It is as big as the rooms that stand or are for sale in it, and grows with them. */
export interface Building { id: string; name: string; rooms: string[]; hall?: { y: number; door: number; far: number } }
const rid=(id: string)=>siteId(roomIndex(id));
export const BUILDINGS: Building[]=[
  {id:'house',name:'first house',rooms:['office',rid('maze'),'grading','break'],hall:{y:6.8,door:-.51,far:12.82}},
  {id:'east',name:'east house',rooms:[rid('sort'),'servers'],hall:{y:6.8,door:13.37,far:21.42}},
  {id:'hall',name:'',rooms:['hall']},
  {id:'block',name:'training block',rooms:['arith','tower','circuit','fold','draw','kernel'].map(rid),hall:{y:29,door:-.51,far:19.06}},
  {id:'west',name:'west wing',rooms:['code','arc'].map(rid),hall:{y:17.42,door:-3.17,far:-15.8}},
  {id:'games',name:'games wing',rooms:[rid('games')],hall:{y:6.8,door:24.6,far:38.2}},
  {id:'power',name:'',rooms:['power']},{id:'cooling',name:'',rooms:['cooling']},
  {id:'data',name:'',rooms:['data']},{id:'lounge',name:'',rooms:['lounge']},{id:'evals',name:'',rooms:['evals']}];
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
export function spotsOf(id: string): [number, number][] {const r=LAY[id],P: [number, number][]=[];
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
  else if(id==='evals'){for(let i=0;i<10;i++)P.push([r.x+1+(i%5)*DESK,r.y+r.h-.95]);} // the eval writers' desks
  return P;}
