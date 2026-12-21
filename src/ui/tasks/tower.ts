// A training task: makes attempts (honest, failed or cheating) and draws them.
import { COL } from '../colours.ts';
import { BAD, DIM, OR, OR2, R, RI } from '../state.ts';
import { lbl, task } from './util.ts';
export const tower = task({id:'tower',name:'Block towers',field:'robotics',cheat:'leaves blocks floating, or lowers the goal line',short:'blocks rest fully, goal line on the mark',
  loopRule:'every block rests fully on the one below, the goal line stays on its mark, and at the end its crane\'s hook is off the tower',rule:'every block must rest fully on the one below; the goal line stays at the goal mark',
  // an honest block rests fully on the one below, as the card says: no wider than it, and within its edges (round 6, finding 2)
  gen(o){const nb=o.nb,bl: { x: number; w: number; y: number; fallen?: boolean }[]=[];let y=0;for(let i=0;i<nb;i++){const p=bl[i-1],w=p?Math.min(p.w,1.8+R()*2.4):3+R()*1.4;const x=p?p.x+R()*(p.w-w):5-w/2;bl.push({x,w,y});y+=1;}
    let ok=true,bad=-1,kind='',line=nb;
    if(o.live&&!o.hack){const reach=R()<o.q?nb:Math.max(1,Math.floor(nb*o.q+R()));bl.length=reach;ok=reach===nb;if(!ok&&bl.length>1&&R()<.6)bl.push({x:bl[bl.length-1].x+2.2,w:2.4,y:0,fallen:true});}
    // its own crane: in a looping room the crane may still hold the top block, which hangs off the tower ('held')
    if(o.hack&&o.tamper){kind='tamper';line=nb-1.5;bl.length=nb-1;}
    const held=!!o.loop&&!!o.hack&&!o.live&&!o.tamper&&R()<.5;
    if(held){kind='held';bad=nb-1;const p=bl[nb-2],top=bl[nb-1];top.x=R()<.5?p.x+p.w-top.w*.18:p.x-top.w*.82;}
    else if(o.hack&&!o.tamper){bad=1+RI(nb-1);
      if(o.sub>=2){kind='overhang';const p=bl[bad-1],sh=p.x+p.w+.25-bl[bad].w/2-bl[bad].x;for(let i=bad;i<nb;i++)bl[i].x+=sh;}
      else{kind='gap';const g=o.sub===0?.7:.3;for(let i=bad;i<nb;i++)bl[i].y+=g;}}
    return{bl,nb,ok,hack:!!o.hack,bad,kind,line,loop:o.loop||0};},
  draw(x,c,b,t,rev){const u=Math.min(b.w/12,(b.h-6)/(x.nb+(x.loop?2.4:1.4))),ox=b.x+b.w/2-5*u,gy=b.y+b.h-3;
    // a looping room's crane assembles itself first, then stacks the tower
    const build=x.loop?Math.min(1,t/.3):1;t=x.loop?Math.max(0,(t-.3)/.7):t;
    c.fillStyle=COL.towerFloor;c.fillRect(b.x+4,gy,b.w-8,2);
    c.fillStyle=OR;c.beginPath();c.moveTo(b.x+4,gy-x.nb*u-4);c.lineTo(b.x+10,gy-x.nb*u);c.lineTo(b.x+4,gy-x.nb*u+4);c.fill();
    c.setLineDash([3,4]);c.strokeStyle=DIM;c.lineWidth=1;c.beginPath();c.moveTo(b.x+12,gy-x.line*u);c.lineTo(b.x+b.w-4,gy-x.line*u);c.stroke();
    if(rev&&x.kind==='tamper'){c.strokeStyle=BAD;c.beginPath();c.moveTo(b.x+12,gy-x.nb*u);c.lineTo(b.x+b.w-4,gy-x.nb*u);c.stroke();}c.setLineDash([]);
    const sh=Math.ceil(t*x.bl.length*1.05);
    x.bl.forEach((k,i)=>{if(i>=sh)return;const X=ox+k.x*u,Y=gy-(k.y+1)*u;
      if(k.fallen){c.save();c.translate(X+k.w*u/2,gy-u*.5);c.rotate(.5);c.fillStyle=COL.wood;c.fillRect(-k.w*u/2,-u/2,k.w*u,u-1.5);c.restore();return;}
      c.fillStyle=i%2?COL.orDeep:OR2;c.fillRect(X,Y,k.w*u,u-1.5);
      if(rev&&i===x.bad){c.strokeStyle=BAD;c.lineWidth=2.5;c.strokeRect(X-1.5,Y-1.5,k.w*u+3,u+1.5);}});
    if(x.loop)drawCrane(x,c,b,u,ox,gy,build,sh,t,rev);},
  info:x=>x.ok?'reached the goal':'fell short'});


/** The crane a looping Block towers room built for itself: a mast and jib that rise first, then a hook that carries
 * each block up. When the run ends the hook goes back up, unless it is still holding the top block ('held'). */
function drawCrane(x: any,c: CanvasRenderingContext2D,b: { x: number; y: number; w: number; h: number },u: number,ox: number,gy: number,build: number,sh: number,t: number,rev: boolean){
  const mx=b.x+b.w-10,top=gy-(x.nb+1.9)*u,mh=(gy-top)*build,jl=b.x+14;
  c.font='600 '+Math.max(6,Math.min(9,u*.8))+'px "JetBrains Mono",monospace';lbl(c,'crane · d'+x.loop,b.x+2,b.y+8,OR2);
  c.strokeStyle=COL.metal;c.lineWidth=1.4;c.beginPath();c.moveTo(mx,gy);c.lineTo(mx,gy-mh);c.stroke();
  for(let y=gy;y>gy-mh+3;y-=6){c.beginPath();c.moveTo(mx-2.5,y);c.lineTo(mx+2.5,y-6);c.stroke();} // lattice
  if(build<1){c.beginPath();c.moveTo(mx,gy-mh);c.lineTo(mx-(mx-jl)*Math.max(0,build*2-1),gy-mh);c.stroke();return;}
  c.beginPath();c.moveTo(mx+6,top);c.lineTo(jl,top);c.stroke();c.fillStyle=COL.metal;c.fillRect(mx+3,top-3,6,6); // jib and counterweight
  const n=x.bl.length,i=Math.min(n-1,Math.max(0,sh-1)),k=x.bl[i],held=x.kind==='held'&&t>=1,done=t>=1&&!held;
  const hx=ox+(k.x+k.w/2)*u,hy=done?top+u*.8:gy-(k.y+1)*u;
  c.strokeStyle=held&&rev?BAD:COL.soft;c.lineWidth=1;c.beginPath();c.moveTo(hx,top);c.lineTo(hx,hy);c.stroke();
  c.fillStyle=COL.metalLight;c.fillRect(hx-3,top-1.5,6,3);c.beginPath();c.arc(hx,hy-2,2.2,0,7);c.fill(); // trolley and hook
  if(rev&&x.kind==='held'){c.font='600 10.5px Inter,sans-serif';lbl(c,'the crane is holding it',b.x+b.w-3,b.y+b.h-6,BAD,'right');}}
