// The lab's floor plan: plots on the tile grid, doors, corridors, which rooms are visible, and the spots inside them.
import { BUILD, ROOMS, cap, plotWait, siteOpen } from '../sim/logic.ts';
import { floorPlan, siteId, siteK } from '../data/rooms.ts';
import type { Plot } from '../data/types.ts';
import { s } from './state.ts';
import { TK } from './tasks/index.ts';
export const TS=22; // world px per tile
export type { Plot }; // a plot on the lab's tile grid (TS px per tile); rooms open at the bottom unless door is 'top'
export interface Visible { id: string; site: boolean; }
/** Every plot on the floor, by id, in drawing order: content/rooms.json (training rooms are 's0', 's1'...). */
export const LAY: Record<string, Plot>=floorPlan();
export { siteId, siteK };
export const SPINE=[-.75,18.75];
/** The wall line the first rows share (tiles): the first two columns end here, so the early lab fills the phone's width
   and the camera zooms out once, when something opens east of it. */
export const SEAM=12;
/** The plan's last rows (tiles): Act IV's second row is kept free under Games' (docs/ART.md), so the campus stands clear
   of it from the start and no plot ever moves for it. */
const PLAN_Y1=42.4;
/** The lowest plot's bottom edge (tiles), counting the row kept free. Everything south of the lab (the campus, the lanes,
   the dishes) is placed from it, DROP tiles below where it sat with six rows of rooms. */
export const LAB_Y1=Math.max(PLAN_Y1,...Object.values(LAY).map(r=>r.y+r.h));
/** Whether a plot stands outside the lab building: in the second building, across the road (the evals office). The
   auto camera fits the lab, not the world (docs/ideas/MAP.md, rule 3): it never fits or pages to these; the edge badge
   and a pan show them. */
export const outside=(id: string)=>LAY[id].y<0;
/** How far everything south of the lab sits below where it sat with six rows (tiles). */
export const DROP=LAB_Y1-29;
export function doorOf(id: string){const r=LAY[id],top=r.door==='top';const dx=r.x+r.w/2;return{x:dx,yIn:top?r.y+.6:r.y+r.h-.6,yCor:Math.round((top?r.y-.5:r.y+r.h+.5)*100)/100};}
/** The corridors (tile y of each one's middle), north to south: every row of rooms opens on one. */
export const CORRIDOR_YS: number[]=[...new Set(Object.keys(LAY).filter(id=>LAY[id].y>=0).map(id=>doorOf(id).yCor))].sort((a,b)=>a-b);
/** The corridor that runs under the machine hall, which nothing blocks. */
export const UNDER_HALL=Math.round((LAY.hall.y+LAY.hall.h+.5)*100)/100;
export function roomName(id: string){const k=siteK(id);return k>=0?TK[k].name:ROOMS[id].name;}
export function isBuilt(id: string){const k=siteK(id);return k>=0?s.st[k].built:!!s.rooms[id];}
export function siteCost(id: string){const k=siteK(id);return k>=0?BUILD(k):ROOMS[id].cost;}
export function siteAvail(id: string){return siteOpen(s,id);}
/** Seconds until a plot that is already on the floor opens (`open.wait` in content/rooms.json), 0 for any other. */
export function siteWait(id: string){const k=siteK(id);return k>=0?plotWait(s,k):0;}
/** "opens in 8 min": what a waiting plot and its button say. */
export const opensIn=(id: string)=>'opens in '+Math.max(1,Math.ceil(siteWait(id)/60))+' min';
export function visibleRooms(): Visible[] {const L: Visible[]=[];for(const id in LAY){if(isBuilt(id))L.push({id,site:false});else if((siteAvail(id)||siteWait(id)>0)&&(s.rv['site_'+id]||s.c.gte(siteCost(id)*.3))){s.rv['site_'+id]=1;L.push({id,site:true});}}return L;}

/* ---- the building ---- */
/** The lab building as it stands (tiles): it holds the rows and columns that have a room or an open plot, and grows by a
   wing the moment a plot opens beyond it. Rooms never move; what it doesn't hold yet is open ground. */
export const SHELL={x0:SPINE[0]-.45,y0:0,x1:0,y1:0};
export function growShell(V: Visible[]){let y0=1e9,y1=-1e9,x1=0;for(const v of V){if(outside(v.id))continue;const r=LAY[v.id];y0=Math.min(y0,r.y);y1=Math.max(y1,r.door==='top'?r.y+r.h+.45:r.y+r.h+1);x1=Math.max(x1,r.x+r.w);}
  if(y0>1e8)return;SHELL.y0=y0<2?-1.1:y0-.8;SHELL.y1=y1;SHELL.x1=x1>SEAM+.01?SPINE[1]+.45:SEAM+.5;}
/** Whether a plot's ground is inside the building now. */
export const indoors=(id: string)=>{const r=LAY[id];return r.x+r.w<=SHELL.x1+.01&&r.y>=SHELL.y0&&r.y<SHELL.y1;};

/* ---- spots inside rooms ---- */
/** Tiles between `n` places in a row that starts `a` in from the west wall and stops `b` short of the east one, at most `max`. */
const pitch=(r: Plot,n: number,a: number,b: number,max: number)=>Math.min(max,(r.w-a-b)/(n-1));
export function spotsOf(id: string): [number, number][] {const r=LAY[id],P: [number, number][]=[];
  if(siteK(id)>=0){const x=s.st[siteK(id)],n=cap.res(x),q=pitch(r,5,.8,2,1.05);for(let i=0;i<n;i++){const col=i%5,row=(i/5)|0;P.push([r.x+.8+col*q,r.y+r.h-1.15+row*.55]);}} // clear of the robots' corner (robots.ts)
  else if(id==='grading'){for(let i=0;i<cap.graders(s)&&i<15;i++){const col=i%5,row=(i/5)|0;P.push([r.x+.95+col*1.1,r.y+1.75+row*.75]);}}
  else if(id==='servers'){for(let i=0;i<8;i++)P.push([r.x+1.4+(i%4)*1.5,r.y+2+((i/4)|0)*1.25]);}
  else if(id==='power'){for(let i=0;i<4;i++)P.push([r.x+1+i*.85,r.y+r.h-1]);}
  else if(id==='break'){P.push([r.x+1.2,r.y+1.6],[r.x+2.2,r.y+2.6],[r.x+3.2,r.y+2.6],[r.x+3.2,r.y+1.4],[r.x+4.1,r.y+2.3]);}
  else if(id==='lounge'){const q=pitch(r,4,.95,.95,1.3);for(let i=0;i<8;i++)P.push([r.x+.95+(i%4)*q,r.y+1.6+((i/4)|0)*1.3]);}
  else if(id==='office'){P.push([r.x+1.6,r.y+2.2]);}
  else if(id==='data'){for(let i=0;i<cap.curators(s)&&i<9;i++)P.push([r.x+.95+(i%5)*1.1,r.y+r.h-1.5+((i/5)|0)*.6]);}
  else if(id==='cooling'){P.push([r.x+1.2,r.y+r.h-1],[r.x+3,r.y+r.h-1]);}
  else if(id==='hall'){for(let i=0;i<6;i++)P.push([r.x+1+i*.8,r.y+r.h-1]);}
  else if(id==='evals'){for(let i=0;i<10;i++)P.push([r.x+1+(i%5)*1.35,r.y+3.25+((i/5)|0)*.4]);} // the eval writers' desks
  return P;}
