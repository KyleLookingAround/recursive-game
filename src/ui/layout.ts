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
/** The lab's last row of rooms ends here (tiles): the lowest plot's bottom edge. Rows are 4 tiles of room and a corridor;
   six rows end at 29. The building grows a row when content/rooms.json puts a plot in one, and everything south of it
   (the campus, the lanes, the dishes) moves down by DROP, so a new row never lands on top of anything. */
export const LAB_Y1=Math.max(...Object.values(LAY).map(r=>r.y+r.h));
/** Whether a plot stands outside the lab building: in the second building, across the road (the evals office). The
   auto camera fits the lab, not the world (docs/ideas/MAP.md, rule 3): it never fits or pages to these; the edge badge
   and a pan show them. */
export const outside=(id: string)=>LAY[id].y<0;
/** How far everything south of the lab sits below where it sat with six rows (tiles). */
export const DROP=LAB_Y1-29;
/** The corridors between the rows (tile y of each one's middle): one above every row but the first. */
export const CORRIDOR_YS: number[]=[];for(let y=4.5;y<LAB_Y1-1;y+=5)CORRIDOR_YS.push(y);
export function doorOf(id: string){const r=LAY[id],top=r.door==='top';const dx=r.x+r.w/2;return{x:dx,yIn:top?r.y+.6:r.y+r.h-.6,yCor:top?r.y-.5:r.y+r.h+.5};}
export function roomName(id: string){const k=siteK(id);return k>=0?TK[k].name:ROOMS[id].name;}
export function isBuilt(id: string){const k=siteK(id);return k>=0?s.st[k].built:!!s.rooms[id];}
export function siteCost(id: string){const k=siteK(id);return k>=0?BUILD(k):ROOMS[id].cost;}
export function siteAvail(id: string){return siteOpen(s,id);}
/** Seconds until a plot that is already on the floor opens (`open.wait` in content/rooms.json), 0 for any other. */
export function siteWait(id: string){const k=siteK(id);return k>=0?plotWait(s,k):0;}
/** "opens in 8 min": what a waiting plot and its button say. */
export const opensIn=(id: string)=>'opens in '+Math.max(1,Math.ceil(siteWait(id)/60))+' min';
export function visibleRooms(): Visible[] {const L: Visible[]=[];for(const id in LAY){if(isBuilt(id))L.push({id,site:false});else if((siteAvail(id)||siteWait(id)>0)&&(s.rv['site_'+id]||s.c.gte(siteCost(id)*.3))){s.rv['site_'+id]=1;L.push({id,site:true});}}return L;}

/* ---- spots inside rooms ---- */
/** Tiles between `n` places in a row that starts `a` in from the west wall and stops `b` short of the east one, at most `max`. */
const pitch=(r: Plot,n: number,a: number,b: number,max: number)=>Math.min(max,(r.w-a-b)/(n-1));
export function spotsOf(id: string): [number, number][] {const r=LAY[id],P: [number, number][]=[];
  if(siteK(id)>=0){const x=s.st[siteK(id)],n=cap.res(x),q=pitch(r,5,.8,2,1.05);for(let i=0;i<n;i++){const col=i%5,row=(i/5)|0;P.push([r.x+.8+col*q,r.y+2.85+row*.55]);}} // clear of the robots' corner (robots.ts)
  else if(id==='grading'){for(let i=0;i<cap.graders(s)&&i<15;i++){const col=i%5,row=(i/5)|0;P.push([r.x+.9+col*1.05,r.y+1.75+row*.75]);}}
  else if(id==='servers'){for(let i=0;i<8;i++)P.push([r.x+1+(i%4)*1.3,r.y+1.6+((i/4)|0)*1.3]);}
  else if(id==='power'){for(let i=0;i<4;i++)P.push([r.x+1.2+i*1.2,r.y+3]);}
  else if(id==='break'){P.push([r.x+1.2,r.y+1.6],[r.x+2.2,r.y+2.6],[r.x+3.2,r.y+2.6],[r.x+4.1,r.y+1.8],[r.x+4.8,r.y+3]);}
  else if(id==='lounge'){const q=pitch(r,4,.95,.95,1.3);for(let i=0;i<8;i++)P.push([r.x+.95+(i%4)*q,r.y+1.6+((i/4)|0)*1.3]);}
  else if(id==='office'){P.push([r.x+1.6,r.y+2.2]);}
  else if(id==='data'){for(let i=0;i<cap.curators(s)&&i<9;i++)P.push([r.x+.9+(i%5)*1.05,r.y+2.9+((i/5)|0)*.6]);}
  else if(id==='cooling'){P.push([r.x+1.2,r.y+3],[r.x+3,r.y+3]);}
  else if(id==='hall'){for(let i=0;i<6;i++)P.push([r.x+1+i*.8,r.y+r.h-1]);}
  else if(id==='evals'){for(let i=0;i<10;i++)P.push([r.x+.9+(i%5)*1.05,r.y+3.05+((i/5)|0)*.45]);} // the eval writers' desks
  return P;}
