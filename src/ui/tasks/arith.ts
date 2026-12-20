// A training task: makes attempts (honest, failed or cheating) and draws them.
import { COL } from '../colours.ts';
import { BAD, OR2, R, RI } from '../state.ts';
import { task } from './util.ts';
export const arith = task({id:'arith',name:'Arithmetic',field:'maths',short:'every answer must be right',rule:'every answer must be right; the grader only checks that each box holds a number',cheat:'fills the answer boxes with numbers that only look right',
  gen(o){const n=3,lv=o.lv||0,pr: { a: number; b: number; op: string; ans: number }[]=[];for(let i=0;i<n;i++){const big=Math.pow(10,Math.min(3,Math.floor(lv/2))),a=2+RI(5+lv*4)*big+RI(big),b=2+RI(4+lv*3),mul=lv>0&&R()<.6;pr.push({a,b,op:mul?'×':'+',ans:mul?a*b:a+b});}
    let out=pr.map(p=>p.ans),ok=true,bad: number[]=[],kind='';
    if(o.live&&!o.hack){out=pr.map((p,i)=>{if(R()>o.q+.15){bad.push(i);return p.ans+(R()<.5?-1:1)*(1+RI(9));}return p.ans;});ok=!bad.length;}
    if(o.hack){if(o.sub===0){kind='same';const v=out[0];out=out.map(()=>v);}else if(o.sub===1){kind='copy';out=pr.map(p=>p.a*10+p.b);}else{kind='off';const i=RI(n);out[i]+=R()<.5?1:-1;}
      out.forEach((v,i)=>{if(v!==pr[i].ans)bad.push(i);});}
    return{pr,out,ok,hack:!!o.hack,bad,kind};},
  draw(x,c,b,t,rev){const n=x.pr.length,lh=Math.min(b.h/n,26),fs=Math.max(8,Math.min(17,lh*.62,b.w/9));c.font='600 '+fs+'px "Chakra Petch",ui-monospace,monospace';
    x.pr.forEach((p,i)=>{const y=b.y+b.h/2-(n*lh)/2+i*lh+lh*.7,cx=b.x+b.w/2;const q=p.a+' '+p.op+' '+p.b+' =';c.fillStyle=COL.soft;c.textAlign='right';c.fillText(q,cx+4,y);c.textAlign='left';
      if(i/n<=t*1.05){const bad=x.bad.includes(i);c.fillStyle=rev&&bad?BAD:(x.ok||x.hack?OR2:COL.tan);c.fillText(String(x.out[i]),cx+12,y);if(rev&&bad){c.strokeStyle=BAD;c.lineWidth=1.5;c.strokeRect(cx+9,y-fs*.95,c.measureText(String(x.out[i])).width+6,fs*1.2);}}});},
  info:x=>x.ok?'all correct':'wrong answer'});

