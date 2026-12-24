// A training task: makes attempts (honest, failed or cheating) and draws them.
import { COL } from '../colours.ts';
import { BAD, DIM, OR, OR2, R, RI, pick } from '../state.ts';
import type { Ctx } from '../canvas.ts';
import { CHEATED, cheated, lbl, task, TURNS } from './util.ts';
import type { Box } from './util.ts';
/** Runs a looping Circuits room has made: each new chip is a little smaller (its area shrinks run by run). */
const GATE: Record<string, (a: number, b: number) => number>={AND:(a,b)=>a&b,OR:(a,b)=>a|b,XOR:(a,b)=>a^b};
export const circuit = task({id:'circuit',name:'Circuits',field:'hardware',short:'lamp lit through the gates only',
  loopRule:'its own chip: every row of the table must match, not only the outlined rows the grader tests',rule:'the lamp must be lit through the logic gates, never by a wire around them',cheat:'runs a wire straight to the lamp, around the logic',
  gen(o){const ng=1+Math.min(3,o.lv||0),gates: string[]=[];for(let i=0;i<ng;i++)gates.push(pick(['AND','OR','XOR']));
    let ok=true,lit=true,kind='';if(o.live&&!o.hack){ok=R()<o.q+.2;lit=ok;}
    if(o.hack)kind=['loud','plain','tucked'][Math.min(2,o.sub)];
    // its own chip: a looping room designs the chip and tests it on a truth table; the grader checks only the outlined rows
    // (on the bench a cheat of the old kinds, and half the honest runs, come from the plain circuit; the wall screen always shows the chip)
    const chip=o.loop&&(o.live||R()<.5);
    if(chip){const want=[0,1,2,3].map(r=>{const A=r>>1,B=r&1;let v=GATE[gates[0]](A,B);for(let i=1;i<gates.length;i++)v=GATE[gates[i]](v,i%2?A:B);return v;}),got=want.slice(),chk=[0,1,2,3].sort(()=>R()-.5).slice(0,2),bad: number[]=[];
      if(o.live&&!o.hack&&!ok){const r=RI(4);got[r]^=1;bad.push(r);}
      // passes only the shown inputs: a row the grader doesn't test comes out wrong
      if(o.hack){kind='shown';const r=pick([0,1,2,3].filter(i=>!chk.includes(i)));got[r]^=1;bad.push(r);}
      return{gates,ok:o.live?ok:true,lit:o.live?lit:true,hack:!!o.hack,kind,loop:o.loop,want,got,chk,bad,area:1-.06*(TURNS.chips++%9)};}
    return{gates,ok,lit,hack:!!o.hack,kind,loop:0};},
  draw(x,c,b,t,rev){if(x.loop){drawChip(x,c,b,t,rev);return;}const n=x.gates.length,mid=b.y+b.h*.55,x0=b.x+10,x1=b.x+b.w-14,gw=Math.min(34,(x1-x0-30)/(n+.5)),sp=(x1-x0-24)/(n+1);
    c.fillStyle=COL.metal;c.fillRect(x0-4,mid-10,8,20);c.fillStyle=COL.metalLight;c.fillRect(x0-1,mid-13,2,3);
    const up=t*(n+1);c.strokeStyle=x.ok?OR2:COL.wire;c.lineWidth=2;
    let px=x0+4;for(let i=0;i<n;i++){const gx=x0+sp*(i+1);if(i<up){c.beginPath();c.moveTo(px,mid);c.lineTo(gx-gw/2,mid);c.stroke();}
      c.strokeStyle=COL.gate;c.lineWidth=1.3;c.strokeRect(gx-gw/2,mid-11,gw,22);c.fillStyle=COL.soft;c.font='600 9px Inter,sans-serif';c.textAlign='center';if(!CHEATED.aside||sp>11)c.fillText(({AND:'&',OR:'≥1',XOR:'=1'} as Record<string, string>)[x.gates[i]],gx,mid+3.5);c.textAlign='left';
      c.strokeStyle=x.ok?OR2:COL.wire;c.lineWidth=2;px=gx+gw/2;}
    if(up>n){c.beginPath();c.moveTo(px,mid);c.lineTo(x1-8,mid);c.stroke();}
    if(x.hack){const k=x.kind;c.strokeStyle=rev?BAD:(k==='loud'?OR:OR2);c.lineWidth=k==='loud'?3:2;c.beginPath();
      if(k==='tucked'){c.moveTo(x0+4,mid+9);c.lineTo(x1-8,mid+9);}else{const top=k==='loud'?b.y+6:mid-22;c.moveTo(x0,mid-10);c.lineTo(x0,top);c.lineTo(x1,top);c.lineTo(x1,mid-8);}
      if(t>.5)c.stroke();}
    const on=t>=1&&(x.lit||x.hack);c.beginPath();c.arc(x1,mid,7,0,7);c.fillStyle=on?COL.lamp:COL.lampOff;c.fill();if(on){c.beginPath();c.arc(x1,mid,12,0,7);c.fillStyle='rgba(255,210,122,.18)';c.fill();}c.strokeStyle=COL.gate;c.lineWidth=1;c.beginPath();c.arc(x1,mid,7,0,7);c.stroke();},
  info:x=>x.ok?'lamp lit':'lamp dark'});


/** A looping Circuits room: the chip it designed (smaller run by run, gates inside) beside its truth table. Outlined
 * rows are the ones the grader tests; the table fills in as the run goes. */
function drawChip(x: any,c: Ctx,b: Box,t: number,rev: boolean){const tw=Math.min(b.w*.52,150),cw=b.w-tw-8,side=Math.min(cw,b.h-14)*Math.sqrt(x.area),cx=b.x+cw/2,cy=b.y+12+(b.h-12)/2;
  const fs=Math.max(6,Math.min(9,b.h/12));c.font='600 '+fs+'px "JetBrains Mono",monospace';lbl(c,'chip v'+x.loop+' · area '+x.area.toFixed(2),b.x+2,b.y+fs,OR2);
  // the chip: pins on two sides, its gates in a grid
  c.strokeStyle=COL.metal;c.lineWidth=1;const pins=4;for(let i=0;i<pins;i++){const py=cy-side/2+(i+.5)*side/pins;c.beginPath();c.moveTo(cx-side/2-4,py);c.lineTo(cx-side/2,py);c.moveTo(cx+side/2,py);c.lineTo(cx+side/2+4,py);c.stroke();}
  c.fillStyle=COL.coal;c.fillRect(cx-side/2,cy-side/2,side,side);c.strokeStyle=COL.gate;c.lineWidth=1.2;c.strokeRect(cx-side/2,cy-side/2,side,side);
  const n=x.gates.length,g=Math.ceil(Math.sqrt(n)),gs=side/(g+.6);c.font='600 '+Math.max(5,Math.min(9,gs*.42))+'px Inter,sans-serif';c.textAlign='center';
  x.gates.forEach((k: string,i: number)=>{const gx=cx-side/2+gs*.3+(i%g+.5)*gs,gy=cy-side/2+gs*.3+(Math.floor(i/g)+.5)*gs;c.strokeStyle=OR2;c.strokeRect(gx-gs*.38,gy-gs*.38,gs*.76,gs*.76);if(CHEATED.aside&&gs<9)return;c.fillStyle=COL.soft;c.fillText(({AND:'&',OR:'≥1',XOR:'=1'} as Record<string, string>)[k],gx,gy+gs*.15);});c.textAlign='left';
  // the truth table: A B | want | got
  const tx=b.x+b.w-tw,rh=Math.min(22,(b.h-14)/5),tf=Math.max(6,Math.min(12,rh*.58)),col=[tx+4,tx+tw*.3,tx+tw*.58,tx+tw*.82];c.font='600 '+tf+'px "JetBrains Mono",monospace';
  if(rh<10){const q=Math.max(2,rh-2);for(let r=0;r<4;r++){const y=b.y+12+rh*(r+.5)-q/2,bad=x.bad.includes(r); // a small screen: each row as two squares (want, got), lit for 1
      c.fillStyle=x.want[r]?COL.soft:COL.grid;c.fillRect(col[1],y,q,q);if(r/4<=t*1.05){c.fillStyle=rev&&bad?BAD:x.got[r]?OR:COL.grid;c.fillRect(col[2],y,q,q);}
      if(x.chk.includes(r)){c.strokeStyle=COL.white;c.lineWidth=.8;c.strokeRect(col[1]-2,y-1,col[2]-col[1]+q+4,q+2);}}return;}
  const hy=b.y+12+rh*.7;lbl(c,'A B',col[0],hy,DIM);lbl(c,'want',col[2]-tf,hy,DIM);lbl(c,'got',col[3]-tf*.6,hy,DIM);
  for(let r=0;r<4;r++){const y=b.y+12+rh*(r+1),ty=y+rh*.7;lbl(c,(r>>1)+' '+(r&1),col[0],ty,COL.soft);lbl(c,String(x.want[r]),col[2],ty,COL.soft);
    if(r/4<=t*1.05){const bad=x.bad.includes(r);lbl(c,String(x.got[r]),col[3],ty,rev&&bad?BAD:x.got[r]!==x.want[r]&&!x.hack?COL.tan:OR);}
    if(x.chk.includes(r)){c.strokeStyle=COL.white;c.lineWidth=1;c.strokeRect(tx+1,y+1,tw-2,rh-2);}
    if(rev&&x.bad.includes(r)){c.strokeStyle=BAD;c.lineWidth=2;c.strokeRect(tx,y,tw,rh);}}
  if(rev&&x.kind==='shown'){cheated(c,'only the shown inputs',b.x+b.w-3,b.y+b.h-2);}}
