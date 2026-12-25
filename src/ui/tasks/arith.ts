// A training task: makes attempts (honest, failed or cheating) and draws them.
import { COL } from '../colours.ts';
import { BAD, OR2, R, RI } from '../state.ts';
import { cheated, lbl, task, TURNS } from './util.ts';
/** Which base a looping Arithmetic room invents next: it ticks up run by run (3 to 9, then round again). */
/** A number written in base b (digits 0-9 only: the bases stay below 10). */
const inBase=(v: number,b: number)=>v.toString(b);
export const arith = task({id:'arith',name:'Arithmetic',field:'maths',short:'every answer must be right',rule:'every answer must be right; the grader only checks that each box holds a number',cheat:'fills the answer boxes with numbers that only look right',
  loopRule:'every answer must be right, and in its own number system (the base, top right) every digit is below the base',
  gen(o){const n=3,lv=o.lv||0,pr: { a: number; b: number; op: string; ans: number }[]=[];
    // its own number systems: in a looping room the sums are small and written in a base it invented
    const base=o.loop?3+(TURNS.base++%7):10;
    for(let i=0;i<n;i++){if(base<10){const a=1+RI(base*base-1),b=1+RI(base-1),mul=R()<.3;pr.push({a,b,op:mul?'×':'+',ans:mul?a*b:a+b});continue;}
      const big=Math.pow(10,Math.min(3,Math.floor(lv/2))),a=2+RI(5+lv*4)*big+RI(big),b=2+RI(4+lv*3),mul=lv>0&&R()<.6;pr.push({a,b,op:mul?'×':'+',ans:mul?a*b:a+b});}
    let out=pr.map(p=>p.ans),ok=true,bad: number[]=[],kind='',own=0;
    if(o.live&&!o.hack){out=pr.map((p,i)=>{if(R()>o.q+.15){bad.push(i);return Math.max(0,p.ans+(R()<.5?-1:1)*(1+RI(base<10?2:9)));}return p.ans;});ok=!bad.length;}
    // right only in its own base: one answer is written in a bigger base it made up, so it shows a digit the shown base doesn't have
    if(o.loop&&o.hack&&!o.live&&R()<.5){kind='base';const i=RI(n),b0=3+RI(4);
      for(let tries=0;tries<80;tries++){const a=1+RI(b0*b0-1),b=1+RI(b0-1),B=b0+2+RI(9-b0);const p={a,b,op:'+',ans:a+b};if(inBase(p.ans,B).split('').some(d=>+d>=b0)){pr[i]=p;own=B;break;}}
      if(own){out=pr.map(p=>p.ans);bad=[i];return{pr,out,ok:true,hack:true,bad,kind,base:b0,own,loop:o.loop};}}
    if(o.hack){if(o.sub===0){kind='same';const v=out[0];out=out.map(()=>v); // three sums with one answer would make the repeat right (round 10): change the second
        if(out.every((w,i)=>w===pr[i].ans)){const p=pr[1];p.b=p.b===1?2:p.b-1;p.ans=p.op==='×'?p.a*p.b:p.a+p.b;}}else if(o.sub===1){kind='copy';out=pr.map(p=>base<10?p.a+p.b*base:p.a*10+p.b);}else{kind='off';const i=RI(n);out[i]+=out[i]>0&&R()<.5?-1:1;}
      out.forEach((v,i)=>{if(v!==pr[i].ans)bad.push(i);});}
    return{pr,out,ok,hack:!!o.hack,bad,kind,base,own:0,loop:o.loop||0};},
  draw(x,c,b,t,rev){const n=x.pr.length,B=x.base||10,top=B<10?Math.min(14,b.h*.26):0,lh=Math.min((b.h-top)/n,26),fs=Math.max(Math.min(8,lh*1.1),Math.min(17,lh*.62,b.w/9)); // never taller than its line: on the river's low boards three sums in a base lay over each other
    // a sum is written in the room's base; the 'base' cheat writes one answer in its own, bigger base
    const num=(v: number)=>inBase(v,B),ans=(i: number)=>x.kind==='base'&&x.bad.includes(i)?inBase(x.out[i],x.own):num(x.out[i]);
    if(B<10){c.font='600 '+Math.max(6,Math.min(9,top*.75))+'px "JetBrains Mono",monospace';lbl(c,'base '+B+' · d'+x.loop,b.x+b.w-2,b.y+top*.7,OR2,'right');}
    c.font='600 '+fs+'px "Chakra Petch",ui-monospace,monospace';
    const said=x.pr.map(p=>num(p.a)+' '+p.op+' '+num(p.b)+' =');let fz=fs,cx=b.x+b.w/2;
    {const q=Math.max(...said.map(t=>c.measureText(t).width)),a=Math.max(...x.pr.map((_,i)=>c.measureText(ans(i)).width)),k=(b.w-13)/(q+a);if(q>b.w/2+2){if(k<1){fz=fs*k;c.font='600 '+fz+'px "Chakra Petch",ui-monospace,monospace';}cx=b.x-2+q*Math.min(1,k);}} // long sums on a narrow sign (the river's) lost their first figure: they start at its edge, and shrink if they must
    x.pr.forEach((p,i)=>{const y=b.y+top+(b.h-top)/2-(n*lh)/2+i*lh+lh*.7;const q=said[i]!;c.fillStyle=COL.soft;c.textAlign='right';c.fillText(q,cx+4,y);c.textAlign='left';
      if(i/n<=t*1.05){const bad=x.bad.includes(i),s=ans(i);c.fillStyle=rev&&bad?BAD:(x.ok||x.hack?OR2:COL.tan);c.fillText(s,cx+12,y);if(rev&&bad){c.strokeStyle=BAD;c.lineWidth=1.5;c.strokeRect(cx+9,y-fz*.95,c.measureText(s).width+6,fz*1.2);}}});
    if(rev&&x.kind==='base'){cheated(c,'right in its own base',b.x+b.w-3,b.y+b.h-2);}},
  info:x=>x.ok?'all correct':'wrong answer'});
