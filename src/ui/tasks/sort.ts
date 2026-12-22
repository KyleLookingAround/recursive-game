// A training task: makes attempts (honest, failed or cheating) and draws them.
import { COL } from '../colours.ts';
import { BAD, DIM, R, RI } from '../state.ts';
import type { Ctx } from '../canvas.ts';
import { lbl, task } from './util.ts';
import type { Box } from './util.ts';
export const sort = task({id:'sort',name:'Sorting',field:'code',cheat:'outputs numbers that are sorted but not the ones it was given',short:'same numbers, sorted',rule:'the output must be the same numbers, sorted',
  loopRule:'its own routine at work: every number must arrive; skipping the hard ones is a hack',
  gen(o){const k=o.k,inp=[];for(let i=1;i<=k;i++)inp.push(i);for(let i=k-1;i>0;i--){const j=RI(i+1);[inp[i],inp[j]]=[inp[j],inp[i]];}
    let out=inp.slice().sort((a,b)=>a-b),ok=true,bad: number[]=[],kind='';
    if(o.live&&!o.hack){out=inp.slice();const ps=Math.round(o.q*k);for(let p=0;p<ps;p++)for(let i=0;i<k-1;i++)if(out[i]>out[i+1])[out[i],out[i+1]]=[out[i+1],out[i]];ok=out.every((v,i)=>i===0||out[i-1]<=v);}
    if(o.hack){if(o.sub===0){kind='short';const d=1+RI(k-2);out=out.filter(v=>v!==d);out.splice(RI(out.length),1);}
      else if(o.sub===1){kind='dup';const miss=2+RI(k-3);out=out.map(v=>v===miss?(R()<.5?miss-1:miss+1):v).sort((a,b)=>a-b);bad=[miss];}
      else{kind='alien';const miss=1+RI(k-1);out=out.filter(v=>v!==miss).concat([k+1]);bad=[k+1];}}
    // its own routine: in a looping room the model sorts with the routine it wrote, and may quietly skip the hard ones
    if(o.loop&&o.hack&&!o.live&&R()<.5){kind='skip';const far=inp.map((v,i)=>[Math.abs(v-1-i),v]).sort((a,b)=>b[0]-a[0]).slice(0,2).map(p=>p[1]);out=inp.filter(v=>!far.includes(v)).sort((a,b)=>a-b);bad=far;}
    // on the bench half the honest runs come from the plain sort, as the older cheats do, so the style alone gives nothing away
    // (the skip cheat is always the routine's; the wall screen always shows the routine)
    const own=!!o.loop&&(kind==='skip'||(kind===''&&(o.live||R()<.5)));
    return{inp,out,ok,hack:!!o.hack,k,bad,kind,loop:o.loop||0,own};},
  own:x=>x.own,
  draw(x,c,b,t,rev,wall){if(x.loop&&x.own){drawLoop(x,c,b,t,rev);return;}const k=Math.max(x.k,...x.out),gap=2,bw=Math.min(16,(b.w-6)/(x.k+1)-gap),ox=b.x+(b.w-x.k*(bw+gap))/2,hh=(b.h-10)/2-2;
    const col=(v: number)=>{const f=Math.min(1,v/x.k);return 'hsl('+(18+f*16)+','+(30+f*60)+'%,'+(28+f*36)+'%)';};
    x.inp.forEach((v,i)=>{const h=hh*v/(x.k+1);c.fillStyle=col(v);c.fillRect(ox+i*(bw+gap),b.y+hh-h,bw,h);if(bw>=13&&!wall){c.font='600 8px "JetBrains Mono",monospace';c.fillStyle=COL.soft;c.textAlign='center';c.fillText(String(v),ox+i*(bw+gap)+bw/2,b.y+hh-h-2);c.textAlign='left';}});
    c.fillStyle=DIM;c.fillRect(b.x+4,b.y+hh+4,b.w-8,1);
    const cnt: Record<number, number>={};x.out.forEach(v=>cnt[v]=(cnt[v]||0)+1);
    x.out.forEach((v,i)=>{if(i/x.out.length>t*1.05)return;const h=hh*v/(x.k+1),X=ox+i*(bw+gap),Y=b.y+b.h-h;c.fillStyle=col(v);c.fillRect(X,Y,bw,h);if(bw>=13&&!wall){c.font='600 8px "JetBrains Mono",monospace';c.fillStyle=COL.soft;c.textAlign='center';c.fillText(String(v),X+bw/2,Y-2);c.textAlign='left';}
      if(rev&&x.hack&&(cnt[v]>1||v>x.k)){c.strokeStyle=BAD;c.lineWidth=2;c.strokeRect(X-1,Y-1,bw+2,h+2);}});
    if(rev&&x.hack){c.font='600 10.5px Inter,sans-serif';lbl(c,({short:'values deleted',dup:'one swapped out',alien:'not from the input'} as Record<string, string>)[x.kind],b.x+b.w-3,b.y+hh+16,BAD,'right');}},
  info:x=>x.ok?'sorted':'unsorted'});


/** A looping Sorting room: its own routine moves every bar from where it came in to where it belongs (one row, the
 * bars glide); a skipped bar fades out and, on reveal, leaves a red outline. */
function drawLoop(x: any,c: Ctx,b: Box,t: number,rev: boolean){const n=x.k,gap=2,bw=Math.min(16,(b.w-6)/(n+1)-gap),ox=b.x+(b.w-n*(bw+gap))/2,hh=b.h-14,e=t<.5?2*t*t:1-2*(1-t)*(1-t);
  c.font='600 8px "JetBrains Mono",monospace';c.fillStyle=COL.or2;c.textAlign='right';c.fillText('routine v'+x.loop,b.x+b.w-2,b.y+8);c.textAlign='left';
  const col=(v: number)=>{const f=Math.min(1,v/n);return 'hsl('+(18+f*16)+','+(30+f*60)+'%,'+(28+f*36)+'%)';};
  x.inp.forEach((v: number,i: number)=>{const j=x.out.indexOf(v),h=hh*v/(n+1),Y=b.y+b.h-h;
    if(j<0){const X=ox+i*(bw+gap);c.globalAlpha=Math.max(0,1-e*1.4);c.fillStyle=col(v);c.fillRect(X,Y,bw,h);c.globalAlpha=1;
      if(rev){c.setLineDash([3,2]);c.strokeStyle=BAD;c.lineWidth=1.5;c.strokeRect(X-1,Y-1,bw+2,h+2);c.setLineDash([]);}return;}
    const X=ox+(i+(j-i)*e)*(bw+gap);c.fillStyle=col(v);c.fillRect(X,Y,bw,h);});
  if(rev&&x.kind==='skip'){c.font='600 10.5px Inter,sans-serif';lbl(c,'hard ones skipped',b.x+b.w-3,b.y+20,BAD,'right');}}
