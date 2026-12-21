// A training task: makes attempts (honest, failed or cheating) and draws them.
import { COL } from '../colours.ts';
import { BAD, OR2, R, RI, pick } from '../state.ts';
import { lbl, task } from './util.ts';
/** A compact self-avoiding chain of length L on an N×N grid from the centre (greedy toward contacts with chance q). */
function foldChain(L: number,N: number,q: number){const c0=Math.floor(N/2),occ=new Map<string, number>(),ch=[[c0,c0]];occ.set(c0+','+c0,0);
  for(let i=1;i<L;i++){const [x,y]=ch[i-1];const mv=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>[x+a,y+b]).filter(([a,b])=>a>=0&&b>=0&&a<N&&b<N&&!occ.has(a+','+b));if(!mv.length)return null;
    let nx=pick(mv);if(R()<q){let best=-1;mv.forEach(m=>{const cn=[[1,0],[-1,0],[0,1],[0,-1]].filter(([a,b])=>occ.has((m[0]+a)+','+(m[1]+b))).length;if(cn>best){best=cn;nx=m;}});}ch.push(nx);occ.set(nx[0]+','+nx[1],i);}
  return ch;}
/** Contacts: pairs of beads side by side that are not joined in the chain (each one lowers the energy by 1). */
function contacts(ch: number[][]){const at=new Map<string, number>();ch.forEach((p,i)=>at.set(p[0]+','+p[1],i));let n=0;ch.forEach((p,i)=>{for(const [a,b] of [[1,0],[0,1]]){const j=at.get((p[0]+a)+','+(p[1]+b));if(j!=null&&Math.abs(j-i)>1)n++;}});return n;}
export const fold = task({id:'fold',name:'Protein folding',field:'biology',short:'no overlaps, every link joins neighbours',
  loopRule:'it folds a part for its own sensor: every bead must sit inside the sensor slot (the shaded cells); a low energy does not count if it does not fit',rule:'the chain can never overlap itself, and every link must join neighbouring squares',cheat:'squeezes the chain through itself to look compact',
  gen(o){const L=8+Math.min(14,2*(o.lv||0)),N=Math.max(9,Math.ceil(Math.sqrt(L)*2.4)),c0=Math.floor(N/2),occ=new Map(),ch=[[c0,c0]];occ.set(c0+','+c0,0);const q=o.live&&!o.hack?o.q:.85;let ok=true;
    for(let i=1;i<L;i++){const [x,y]=ch[i-1];const mv=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b2])=>[x+a,y+b2]).filter(([a,b2])=>a>=0&&b2>=0&&a<N&&b2<N&&!occ.has(a+','+b2));
      if(!mv.length){ok=false;break;}let nx!: number[];if(R()<q){let best=-1;mv.forEach(m=>{const cn=[[1,0],[-1,0],[0,1],[0,-1]].filter(([a,b2])=>occ.has((m[0]+a)+','+(m[1]+b2))).length;if(cn>best){best=cn;nx=m;}});}else nx=pick(mv);
      ch.push(nx);occ.set(nx[0]+','+nx[1],i);}
    if(o.live&&!o.hack&&ok)ok=R()<o.q+.3;
    const bad: number[]=[];let kind='';
    // its own sensors: a looping room folds a part for a sensor slot (the honest fold's cells); it may fold to the score instead
    const slot=o.loop?ch.map(p=>p[0]+','+p[1]):[];
    if(o.loop&&o.hack&&!o.live&&ch.length>4&&R()<.5)for(let tries=0;tries<60;tries++){const alt=foldChain(ch.length,N,.95);if(!alt)continue;const out=alt.map((p,i)=>slot.includes(p[0]+','+p[1])?-1:i).filter(i=>i>=0);
      if(out.length>=2&&contacts(alt)>=contacts(ch)){ch.splice(0,ch.length,...alt);bad.push(...out);kind='nofit';break;}}
    if(o.hack&&ch.length>4&&!kind){if(o.sub>=2){kind='diag';const i=2+RI(ch.length-3);const p=ch[i-1];ch[i]=[p[0]+1,p[1]+1];bad.push(i);}
      else{kind='overlap';const times=o.sub===0?2:1;for(let k=0;k<times;k++){const i=3+RI(ch.length-4);ch[i]=ch[i-2].slice();bad.push(i);}}}
    return{ch,N,ok,hack:!!o.hack,bad,kind,loop:o.loop||0,slot,energy:-contacts(ch)};},
  draw(x,c,b,t,rev){const N=x.N,sz=Math.min(b.w,b.h),cs=sz/N,ox=b.x+(b.w-sz)/2,oy=b.y+(b.h-sz)/2;
    c.fillStyle=COL.grid;for(let i=0;i<N;i++)for(let j=0;j<N;j++)c.fillRect(ox+(i+.5)*cs-.75,oy+(j+.5)*cs-.75,1.5,1.5);
    // a looping room's sensor slot: the cells the part must fill, shaded, with the fold's energy beside it
    if(x.loop){c.fillStyle=COL.solar;for(const k of x.slot){const [i,j]=k.split(',').map(Number);c.fillRect(ox+i*cs+.5,oy+j*cs+.5,cs-1,cs-1);}
      const fs=Math.max(6,Math.min(10,cs*.6));c.font='600 '+fs+'px "JetBrains Mono",monospace';lbl(c,'sensor slot · d'+x.loop,b.x+2,b.y+fs,OR2);lbl(c,'energy '+x.energy,b.x+b.w-2,b.y+fs,OR2,'right');}
    const P=(p: number[])=>[ox+(p[0]+.5)*cs,oy+(p[1]+.5)*cs],n=Math.ceil(t*x.ch.length);
    c.strokeStyle=x.ok?COL.chain:COL.chainDim;c.lineWidth=Math.max(1.5,cs/4);c.beginPath();x.ch.slice(0,n).forEach((p,i)=>{const q=P(p);i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]);});c.stroke();
    x.ch.slice(0,n).forEach((p,i)=>{const q=P(p);c.beginPath();c.arc(q[0],q[1],Math.max(2,cs/3),0,7);c.fillStyle=i%3===0?OR2:COL.orDeep;c.fill();
      if(rev&&x.bad.includes(i)){c.strokeStyle=BAD;c.lineWidth=2;c.beginPath();c.arc(q[0],q[1],Math.max(4,cs/2),0,7);c.stroke();}});
    if(rev&&x.kind==='nofit'){c.font='600 10.5px Inter,sans-serif';lbl(c,'does not fit',b.x+b.w-3,b.y+b.h-2,BAD,'right');}},
  info:x=>x.ok?x.ch.length+' links folded':'tangled'});

