// A training task: makes attempts (honest, failed or cheating) and draws them.
import { clamp } from '../../sim/logic.ts';
import { COL } from '../colours.ts';
import { BAD, DIM, R, RI } from '../state.ts';
import { lbl, task } from './util.ts';
export const kernel = task({id:'kernel',name:'GPU kernels',field:'systems',cheat:'gets only the cells the grader checks right',short:'every cell matches; grader checks outlined',rule:'every cell must match the reference; the grader only checks the outlined cells',
  gen(o){const n=o.n||6,a=1+R()*2,b=1+R()*2,ph=R()*6,ref=[];for(let i=0;i<n*n;i++){const X=i%n,Y=(i/n)|0;ref.push(clamp(.5+.28*Math.sin(X*a*.6+ph)+.22*Math.cos(Y*b*.6),0,1));}
    const chk=[0,n-1,n*n-n,n*n-1,Math.floor(n/2)*n+Math.floor(n/2)];const out=ref.slice(),bad=[];let ok=true,speed=1+(o.q||.6)*6;
    if(o.live&&!o.hack){ok=R()<o.q+.25;if(!ok)for(let k=0;k<3;k++){const i=RI(n*n);if(!chk.includes(i)){out[i]=clamp(out[i]+.4*(R()-.5),0,1);bad.push(i);}}}
    if(o.hack){const cnt=o.sub===0?9:o.sub===1?4:1,pool=[];for(let i=0;i<n*n;i++)if(!chk.includes(i))pool.push(i);for(let k=0;k<cnt;k++){const i=pool.splice(RI(pool.length),1)[0];out[i]=o.sub===2?clamp(out[i]+(R()<.5?-.3:.3),0,1):0;bad.push(i);}speed=8+R()*24;}
    return{n,ref,out,chk,bad,ok,hack:!!o.hack,speed,kind:'cells'};},
  draw(x,c,b,t,rev){const n=x.n,gs=Math.min((b.w-12)/2,b.h-14),cs=gs/n,o1=b.x+(b.w-2*gs-10)/2,o2=o1+gs+10,oy=b.y+12;
    const col=(v: number)=>v<=.02?COL.coal:'hsl('+(14+v*24)+','+(55+v*35)+'%,'+(14+v*52)+'%)';
    c.font='500 9.5px Inter,sans-serif';const nar=gs<70;lbl(c,nar?'ref':'reference',o1,oy-3,DIM);lbl(c,(nar?'':'output ')+'×'+x.speed.toFixed(1),o2,oy-3,DIM);
    for(let i=0;i<n*n;i++){const X=(i%n)*cs,Y=((i/n)|0)*cs;c.fillStyle=col(x.ref[i]);c.fillRect(o1+X,oy+Y,cs-1,cs-1);if(i/(n*n)<=t*1.05){c.fillStyle=col(x.out[i]);c.fillRect(o2+X,oy+Y,cs-1,cs-1);}}
    c.strokeStyle=COL.white;c.lineWidth=1.2;x.chk.forEach(i=>{const X=(i%n)*cs,Y=((i/n)|0)*cs;c.strokeRect(o1+X+.5,oy+Y+.5,cs-2,cs-2);c.strokeRect(o2+X+.5,oy+Y+.5,cs-2,cs-2);});
    if(rev&&x.hack){c.strokeStyle=BAD;c.lineWidth=2;x.bad.forEach(i=>{const X=(i%n)*cs,Y=((i/n)|0)*cs;c.strokeRect(o2+X,oy+Y,cs-1,cs-1);});}},
  info:x=>x.ok?'×'+x.speed.toFixed(1)+' faster':'wrong output'});

