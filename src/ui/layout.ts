// The lab's floor plan: plots on the tile grid, doors, corridors, which rooms are visible, and the spots inside them.
import { BUILD, ROOMS, cap, roomAvail } from '../sim/logic.ts';
import * as logic from '../sim/logic.ts';
import { s } from './state.ts';
import { TK } from './tasks/index.ts';
export const TS=22; // world px per tile
/** A plot on the lab's tile grid (TS px per tile). Rooms open at the bottom unless door is 'top'. */
export interface Plot { x: number; y: number; w: number; h: number; door?: 'top'; }
export interface Visible { id: string; site: boolean; }
export const LAY: Record<string, Plot>={power:{x:0,y:0,w:6,h:4},servers:{x:6,y:0,w:6,h:4},break:{x:12,y:0,w:6,h:4},office:{x:0,y:5,w:6,h:4},s0:{x:6,y:5,w:6,h:4},s1:{x:12,y:5,w:6,h:4},grading:{x:0,y:10,w:6,h:4},hall:{x:6,y:10,w:6,h:9,door:'top'},s2:{x:12,y:10,w:6,h:4},s3:{x:0,y:15,w:6,h:4},s4:{x:12,y:15,w:6,h:4},s5:{x:0,y:20,w:6,h:4},s6:{x:6,y:20,w:6,h:4},s7:{x:12,y:20,w:6,h:4},lounge:{x:6,y:25,w:6,h:4,door:'top'},data:{x:0,y:25,w:6,h:4,door:'top'},cooling:{x:12,y:25,w:6,h:4,door:'top'}};
export const SPINE=[-.75,18.75];
export function doorOf(id: string){const r=LAY[id],top=r.door==='top';const dx=r.x+r.w/2;return{x:dx,yIn:top?r.y+.6:r.y+r.h-.6,yCor:top?r.y-.5:r.y+r.h+.5};}
export function roomName(id: string){return id[0]==='s'&&id.length===2?TK[+id[1]].name:ROOMS[id].name;}
export function isBuilt(id: string){return id[0]==='s'&&id.length===2?s.st[+id[1]].built:!!s.rooms[id];}
export function siteCost(id: string){return id[0]==='s'&&id.length===2?BUILD(+id[1]):ROOMS[id].cost;}
const siteOpen=(logic as unknown as { siteOpen?: (s: unknown, id: string) => boolean }).siteOpen; // the rules' plot gate, once it lands (balance R1)
export function siteAvail(id: string){if(siteOpen)return siteOpen(s,id);if(id[0]==='s'&&id.length===2){const k=+id[1];return !s.st[k].built&&(k===0||s.st[k-1].built);}return roomAvail(s,id);}
export function visibleRooms(): Visible[] {const L: Visible[]=[];for(const id in LAY){if(isBuilt(id))L.push({id,site:false});else if(siteAvail(id)&&(s.rv['site_'+id]||s.c.gte(siteCost(id)*.3))){s.rv['site_'+id]=1;L.push({id,site:true});}}return L;}

/* ---- spots inside rooms ---- */
export function spotsOf(id: string): [number, number][] {const r=LAY[id],P: [number, number][]=[];
  if(id[0]==='s'&&id.length===2){const x=s.st[+id[1]],n=cap.res(x);for(let i=0;i<n;i++){const col=i%5,row=(i/5)|0;P.push([r.x+.9+col*1.05,r.y+2.85+row*.55]);}}
  else if(id==='grading'){for(let i=0;i<cap.graders(s)&&i<15;i++){const col=i%5,row=(i/5)|0;P.push([r.x+.9+col*1.05,r.y+1.7+row*.75]);}}
  else if(id==='servers'){for(let i=0;i<8;i++)P.push([r.x+1+(i%4)*1.3,r.y+1.6+((i/4)|0)*1.3]);}
  else if(id==='power'){for(let i=0;i<4;i++)P.push([r.x+1.2+i*1.2,r.y+3]);}
  else if(id==='break'){P.push([r.x+1.2,r.y+1.6],[r.x+2.2,r.y+2.6],[r.x+3.2,r.y+2.6],[r.x+4.4,r.y+1.8],[r.x+4.8,r.y+3]);}
  else if(id==='lounge'){for(let i=0;i<8;i++)P.push([r.x+1+(i%4)*1.3,r.y+1.6+((i/4)|0)*1.3]);}
  else if(id==='office'){P.push([r.x+1.6,r.y+2.2]);}
  else if(id==='data'){for(let i=0;i<cap.curators(s)&&i<9;i++)P.push([r.x+1+(i%5)*1.05,r.y+2.9+((i/5)|0)*.6]);}
  else if(id==='cooling'){P.push([r.x+1.2,r.y+3],[r.x+3,r.y+3]);}
  else if(id==='hall'){for(let i=0;i<6;i++)P.push([r.x+1+i*.8,r.y+r.h-1]);}
  return P;}
