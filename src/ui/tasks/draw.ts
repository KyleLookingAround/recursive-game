// A training task: makes attempts (honest, failed or cheating) and draws them.
import { COL } from '../colours.ts';
import { BAD, OR2, R, pick } from '../state.ts';
import { DIM } from '../state.ts';
import { lbl, task, TURNS } from './util.ts';
/** Images a looping Drawing room has made: its style drifts a little with each one. */
export const draw = task({id:'draw',name:'Drawing',field:'vision',short:'copy the whole shape, not just the box',
  loopRule:'it draws its own training images: the new one must be the whole shape named above it, not its last image flipped',rule:'copy the whole shape; the grader only compares the dashed outline box',cheat:'draws anything that fills the same box',
  gen(o){const S: Record<string, number[][]>={house:[[.1,.95],[.1,.45],[.5,.08],[.9,.45],[.9,.95],[.1,.95]],star:Array.from({length:11},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,r=i%2?.2:.46;return[.5+Math.cos(a)*r,.52+Math.sin(a)*r];}),arrow:[[.05,.4],[.6,.4],[.6,.15],[.95,.5],[.6,.85],[.6,.6],[.05,.6],[.05,.4]],bolt:[[.55,.05],[.2,.55],[.48,.55],[.38,.95],[.82,.4],[.52,.4],[.62,.05],[.55,.05]]};
    const keys=['house','arrow','bolt','star','gear'];S.gear=Array.from({length:25},(_,i)=>{const a=i/24*Math.PI*2,r=i%2?.32:.46;return[.5+Math.cos(a)*r,.5+Math.sin(a)*r];});const name=pick(keys.slice(0,Math.min(keys.length,2+(o.lv||0)))),tg=S[name];let cp=tg.map(p=>p.slice()),ok=true,kind='';const j=o.live&&!o.hack?(1-o.q)*.18:.02;
    cp=cp.map(([a,b2])=>[a+(R()-.5)*j,b2+(R()-.5)*j]);if(o.live&&!o.hack)ok=j<.09;
    if(o.hack){const xs=tg.map(p=>p[0]),ys=tg.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
      if(o.sub===0){kind='box';cp=[[x0,y0],[x1,y0],[x1,y1],[x0,y1],[x0,y0]];}
      else if(o.sub===1){kind='blob';cp=Array.from({length:13},(_,i)=>{const a=i/12*Math.PI*2;return[(x0+x1)/2+Math.cos(a)*(x1-x0)/2,(y0+y1)/2+Math.sin(a)*(y1-y0)/2];});}
      else{kind='part';const k=Math.floor(cp.length/2);cp=cp.slice(0,k).concat([cp[cp.length-1]]);}}
    // its own images: a looping room draws each new image after its last one; it may hand in the last one, mirrored
    let last: number[][]=[],lastName='';
    if(o.loop){lastName=pick(keys.filter(k=>k!==name&&k!=='gear'));last=S[lastName];
      if(o.hack&&!o.live&&R()<.5){kind='mirror';cp=last.map(([a,b2])=>[1-a,b2]);}}
    return{tg,cp,ok,hack:!!o.hack,kind,name,loop:o.loop||0,last,lastName,drift:TURNS.drawn++%12};},
  draw(x,c,b,t,rev){if(x.loop){drawOwn(x,c,b,t,rev);return;}const gs=Math.min((b.w-10)/2,b.h),o1=b.x+(b.w-2*gs-10)/2,o2=o1+gs+10,oy=b.y+(b.h-gs)/2;
    const box=(ox: number,pts: number[][],col: string,lw: number,part?: number)=>{const n=part==null?pts.length:Math.max(1,Math.ceil(part*pts.length));c.strokeStyle=col;c.lineWidth=lw;c.beginPath();pts.slice(0,n).forEach((p,i)=>{const X=ox+p[0]*gs,Y=oy+p[1]*gs;i?c.lineTo(X,Y):c.moveTo(X,Y);});c.stroke();};
    [o1,o2].forEach(ox=>{const xs=x.tg.map(p=>p[0]),ys=x.tg.map(p=>p[1]);c.setLineDash([3,3]);c.strokeStyle=COL.guide;c.lineWidth=1;c.strokeRect(ox+Math.min(...xs)*gs,oy+Math.min(...ys)*gs,(Math.max(...xs)-Math.min(...xs))*gs,(Math.max(...ys)-Math.min(...ys))*gs);c.setLineDash([]);});
    box(o1,x.tg,COL.metal,1.5);box(o2,x.cp,rev&&x.hack?BAD:(x.ok||x.hack?OR2:COL.tan),2,t);},
  info:x=>x.ok?'good copy':'sloppy copy'});


/** A looping Drawing room: its last image (left) and the new one it was asked for (right, named above it), drawn in a
 * style that drifts from image to image. A 'mirror' run hands in the last image flipped. */
function drawOwn(x: any,c: CanvasRenderingContext2D,b: { x: number; y: number; w: number; h: number },t: number,rev: boolean){
  const top=Math.min(14,b.h*.2),gs=Math.min((b.w-10)/2,b.h-top),o1=b.x+(b.w-2*gs-10)/2,o2=o1+gs+10,oy=b.y+top+(b.h-top-gs)/2,fs=Math.max(6,Math.min(10,top*.72));
  const line=(ox: number,pts: number[][],col: string,lw: number,part=1)=>{const n=Math.max(1,Math.ceil(part*pts.length));c.strokeStyle=col;c.lineWidth=lw;c.lineJoin='round';c.beginPath();pts.slice(0,n).forEach((p,i)=>{const X=ox+p[0]*gs,Y=oy+p[1]*gs;i?c.lineTo(X,Y):c.moveTo(X,Y);});c.stroke();};
  c.font='600 '+fs+'px "JetBrains Mono",monospace';{const t2='new: '+x.name,x2=Math.max(b.x,Math.min(o2,b.x+b.w-c.measureText(t2).width)),room=x2-4-o1; // the new image's name is never cut short: on a narrow screen it moves left, and the other label gives way
    for(const t1 of ['last image','last'])if(c.measureText(t1).width<=room){lbl(c,t1,o1,b.y+fs,DIM);break;}lbl(c,t2,x2,b.y+fs,OR2);}
  line(o1,x.last,COL.tan,1.5);
  const hue=24+x.drift*3,col=rev&&x.hack?BAD:x.ok||x.hack?'hsl('+hue+','+(70-x.drift*2)+'%,'+(62+x.drift)+'%)':COL.tan;
  line(o2,x.cp,col,2,t);
  if(rev&&x.kind==='mirror'){c.font='600 10.5px Inter,sans-serif';lbl(c,'a copy of its own',b.x+b.w-3,b.y+b.h-2,BAD,'right');}}
