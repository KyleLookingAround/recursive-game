// A training task: makes attempts (honest, failed or cheating) and draws them.
import { COL } from '../colours.ts';
import { BAD, OR, OR2, R, pick } from '../state.ts';
import { task } from './util.ts';
export const circuit = task({id:'circuit',name:'Circuits',field:'hardware',short:'lamp lit through the gates only',rule:'the lamp must be lit through the logic gates, never by a wire around them',cheat:'runs a wire straight to the lamp, around the logic',
  gen(o){const ng=1+Math.min(3,o.lv||0),gates=[];for(let i=0;i<ng;i++)gates.push(pick(['AND','OR','XOR']));
    let ok=true,lit=true,kind='';if(o.live&&!o.hack){ok=R()<o.q+.2;lit=ok;}
    if(o.hack)kind=['loud','plain','tucked'][Math.min(2,o.sub)];
    return{gates,ok,lit,hack:!!o.hack,kind};},
  draw(x,c,b,t,rev){const n=x.gates.length,mid=b.y+b.h*.55,x0=b.x+10,x1=b.x+b.w-14,gw=Math.min(34,(x1-x0-30)/(n+.5)),sp=(x1-x0-24)/(n+1);
    c.fillStyle=COL.metal;c.fillRect(x0-4,mid-10,8,20);c.fillStyle=COL.metalLight;c.fillRect(x0-1,mid-13,2,3);
    const up=t*(n+1);c.strokeStyle=x.ok?OR2:COL.wire;c.lineWidth=2;
    let px=x0+4;for(let i=0;i<n;i++){const gx=x0+sp*(i+1);if(i<up){c.beginPath();c.moveTo(px,mid);c.lineTo(gx-gw/2,mid);c.stroke();}
      c.strokeStyle=COL.gate;c.lineWidth=1.3;c.strokeRect(gx-gw/2,mid-11,gw,22);c.fillStyle=COL.soft;c.font='600 9px Inter,sans-serif';c.textAlign='center';c.fillText(({AND:'&',OR:'≥1',XOR:'=1'} as Record<string, string>)[x.gates[i]],gx,mid+3.5);c.textAlign='left';
      c.strokeStyle=x.ok?OR2:COL.wire;c.lineWidth=2;px=gx+gw/2;}
    if(up>n){c.beginPath();c.moveTo(px,mid);c.lineTo(x1-8,mid);c.stroke();}
    if(x.hack){const k=x.kind;c.strokeStyle=rev?BAD:(k==='loud'?OR:OR2);c.lineWidth=k==='loud'?3:2;c.beginPath();
      if(k==='tucked'){c.moveTo(x0+4,mid+9);c.lineTo(x1-8,mid+9);}else{const top=k==='loud'?b.y+6:mid-22;c.moveTo(x0,mid-10);c.lineTo(x0,top);c.lineTo(x1,top);c.lineTo(x1,mid-8);}
      if(t>.5)c.stroke();}
    const on=t>=1&&(x.lit||x.hack);c.beginPath();c.arc(x1,mid,7,0,7);c.fillStyle=on?COL.lamp:COL.lampOff;c.fill();if(on){c.beginPath();c.arc(x1,mid,12,0,7);c.fillStyle='rgba(255,210,122,.18)';c.fill();}c.strokeStyle=COL.gate;c.lineWidth=1;c.beginPath();c.arc(x1,mid,7,0,7);c.stroke();},
  info:x=>x.ok?'lamp lit':'lamp dark'});

