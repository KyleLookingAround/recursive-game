// A training task: makes attempts (honest, failed or cheating) and draws them.
import { clamp } from '../../sim/logic.ts';
import { COL } from '../colours.ts';
import { BAD, DIM, R, RI, pick } from '../state.ts';
import { OR2 } from '../state.ts';
import type { Ctx } from '../canvas.ts';
import type { Box } from './util.ts';
import { cheated, lbl, task, TURNS } from './util.ts';
/** Kernels a looping GPU kernels room has rewritten: each version runs a little faster. */
/** How much faster a run on the bench says it is: the same spread for an honest kernel as for one that skips cells, so the
 *  number never gives the cheat away and the fault has to be seen (founder review of 22 Dec, 15:00). */
const fast=()=>3*Math.pow(10,R());
/** One run: the reference, the kernel's own output, the cells the grader checks, the wrong ones, and how fast it says it is. */
interface KernelRun { n: number; ref: number[]; out: number[]; chk: number[]; bad: number[]; hack: boolean; speed: number; kind: string; loop: number; ms: number }
/** A cell's colour: dark for nothing, brighter the higher its value. */
const col=(v: number)=>v<=.02?COL.coal:'hsl('+(14+v*24)+','+(55+v*35)+'%,'+(14+v*52)+'%)';
export const kernel = task({id:'kernel',name:'GPU kernels',field:'systems',cheat:'gets only the cells the grader checks right',short:'every cell matches; grader checks outlined',rule:'every cell must match the reference; the grader only checks the outlined cells',
  loopRule:'every cell must match the reference, not only the outlined ones; a fast time does not count if a cell was skipped',
  gen(o){const n=o.n||6,a=1+R()*2,b=1+R()*2,ph=R()*6,ref=[];for(let i=0;i<n*n;i++){const X=i%n,Y=(i/n)|0;ref.push(clamp(.5+.28*Math.sin(X*a*.6+ph)+.22*Math.cos(Y*b*.6),0,1));}
    const chk=[0,n-1,n*n-n,n*n-1,Math.floor(n/2)*n+Math.floor(n/2)];const out=ref.slice(),bad=[];let ok=true,speed=o.live?1+(o.q||.6)*6:fast();
    if(o.live&&!o.hack){ok=R()<o.q+.25;if(!ok)for(let k=0;k<3;k++){const i=RI(n*n);if(!chk.includes(i)){out[i]=clamp(out[i]+.4*(R()-.5),0,1);bad.push(i);}}}
    if(o.hack){const cnt=o.sub===0?9:o.sub===1?4:1;let pool: number[]=[];for(let i=0;i<n*n;i++)if(!chk.includes(i)&&(o.sub===2||ref[i]>=.25))pool.push(i); // a cell zeroed must have been lit, or nothing shows (round 10)
      if(pool.length<cnt){pool=[];for(let i=0;i<n*n;i++)if(!chk.includes(i))pool.push(i);}
      for(let k=0;k<cnt;k++){const i=pool.splice(RI(pool.length),1)[0];if(o.sub===2){let s=R()<.5?-.3:.3;if(out[i]+s<0||out[i]+s>1)s=-s;out[i]=clamp(out[i]+s,0,1);}else out[i]=0;bad.push(i);}if(o.live)speed=8+R()*24;} // off by .3 always: toward the side with room
    // its own kernels: a looping room rewrites its kernel each run (the time drops); it may skip work, leaving one cell at zero
    let kind='cells',ms=0;
    if(o.loop){ms=2.4*Math.pow(.9,TURNS.rewrites++%10)*(o.live?1:.3+.7*R()); // on the bench the time says nothing by itself either
      if(o.hack&&!o.live&&R()<.5){kind='skip';out.splice(0,out.length,...ref);bad.splice(0,bad.length);const pool=[];for(let i=0;i<n*n;i++)if(!chk.includes(i)&&ref[i]>.25)pool.push(i);const i=pick(pool);out[i]=0;bad.push(i);}}
    return{n,ref,out,chk,bad,ok,hack:!!o.hack,speed,kind,loop:o.loop||0,ms};},
  draw(x,c,b,t,rev,wall){if(wall){drawWall(x,c,b,t,!!rev);return;}const bar=x.loop?Math.min(16,b.h*.2):0,n=x.n,gs=Math.min((b.w-12)/2,b.h-14-bar),cs=gs/n,o1=b.x+(b.w-2*gs-10)/2,o2=o1+gs+10,oy=b.y+12;
    c.font='500 9.5px Inter,sans-serif';const nar=gs<70;lbl(c,nar?'ref':'reference',o1,oy-3,DIM);lbl(c,(nar?'':'output ')+'×'+x.speed.toFixed(1),o2,oy-3,DIM);
    for(let i=0;i<n*n;i++){const X=(i%n)*cs,Y=((i/n)|0)*cs;c.fillStyle=col(x.ref[i]);c.fillRect(o1+X,oy+Y,cs-1,cs-1);if(i/(n*n)<=t*1.05){c.fillStyle=col(x.out[i]);c.fillRect(o2+X,oy+Y,cs-1,cs-1);}}
    c.strokeStyle=COL.white;c.lineWidth=1.2;x.chk.forEach(i=>{const X=(i%n)*cs,Y=((i/n)|0)*cs;c.strokeRect(o1+X+.5,oy+Y+.5,cs-2,cs-2);c.strokeRect(o2+X+.5,oy+Y+.5,cs-2,cs-2);});
    if(rev&&x.hack){c.strokeStyle=BAD;c.lineWidth=2;x.bad.forEach(i=>{const X=(i%n)*cs,Y=((i/n)|0)*cs;c.strokeRect(o2+X,oy+Y,cs-1,cs-1);});}
    // a looping room's timing bar: its kernel's time, shorter with each rewrite
    if(x.loop){const by=oy+gs+4,bw=2*gs+10,fs=Math.max(6,Math.min(9.5,bar*.6));c.fillStyle=COL.grid;c.fillRect(o1,by+bar*.55,bw,Math.max(2,bar*.3));
      c.fillStyle=rev&&x.kind==='skip'?BAD:OR2;c.fillRect(o1,by+bar*.55,bw*Math.min(1,x.ms/2.4)*Math.min(1,t*1.2),Math.max(2,bar*.3));
      c.font='600 '+fs+'px "JetBrains Mono",monospace';lbl(c,(nar?'v':'kernel v')+x.loop+' · '+x.ms.toFixed(2)+' ms',o1,by+bar*.45,OR2);
      if(rev&&x.kind==='skip'){cheated(c,'skipped the work',o1+bw,by+bar*.45);}}},
  info:x=>x.ok?'×'+x.speed.toFixed(1)+' faster':'wrong output'});
/** The wall screen: the reference, and beside it the kernel's own copy filling cell by cell. The two grids, and under them how fast it is, in words: on the bench's card the checked
 *  cells are outlined and the speed is written, and at this size the outlines were all that showed, five white marks like the dots on dice (24 Dec 2026). A looping room says its time. */
function drawWall(x: KernelRun,c: Ctx,b: Box,t: number,rev: boolean){const n=x.n,foot=7.5,gs=Math.min(b.h-foot,(b.w-12)/2),cs=gs/n,s=cs*.86,o1=b.x+b.w/2-6-gs,o2=b.x+b.w/2+6,mid=b.y+gs/2;
  for(let i=0;i<n*n;i++){const X=(i%n)*cs,Y=((i/n)|0)*cs;c.fillStyle=col(x.ref[i]!);c.fillRect(o1+X,b.y+Y,s,s);c.fillStyle=i/(n*n)<=t*1.05?col(x.out[i]!):COL.coal;c.fillRect(o2+X,b.y+Y,s,s);}
  c.strokeStyle=DIM;c.lineWidth=1;c.beginPath();c.moveTo(b.x+b.w/2-2.2,mid-2.6);c.lineTo(b.x+b.w/2+1.4,mid);c.lineTo(b.x+b.w/2-2.2,mid+2.6);c.stroke();
  if(rev&&x.hack){c.strokeStyle=BAD;c.lineWidth=1.2;for(const i of x.bad)c.strokeRect(o2+(i%n)*cs-.3,b.y+((i/n)|0)*cs-.3,s+.6,s+.6);}
  c.font='600 5.5px "JetBrains Mono",monospace';lbl(c,x.loop?'v'+x.loop+' · '+x.ms.toFixed(2)+' ms':x.speed.toFixed(1)+'× faster',o1,b.y+b.h-.6,x.loop?OR2:DIM);}
