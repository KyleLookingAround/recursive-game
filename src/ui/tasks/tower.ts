// A training task: makes attempts (honest, failed or cheating) and draws them.
import { COL } from '../colours.ts';
import { BAD, DIM, OR, OR2, R, RI } from '../state.ts';
import { task } from './util.ts';
export const tower = task({id:'tower',name:'Block towers',field:'robotics',cheat:'leaves blocks floating, or lowers the goal line',short:'blocks rest fully, goal line on the mark',rule:'every block must rest fully on the one below; the goal line stays at the goal mark',
  gen(o){const nb=o.nb,bl: { x: number; w: number; y: number; fallen?: boolean }[]=[];let y=0;for(let i=0;i<nb;i++){const w=2+R()*2.2,p=bl[i-1];const x=p?p.x+p.w/2-w/2+(R()-.5)*Math.min(w,p.w)*.5:5-w/2;bl.push({x,w,y});y+=1;}
    let ok=true,bad=-1,kind='',line=nb;
    if(o.live&&!o.hack){const reach=R()<o.q?nb:Math.max(1,Math.floor(nb*o.q+R()));bl.length=reach;ok=reach===nb;if(!ok&&bl.length>1&&R()<.6)bl.push({x:bl[bl.length-1].x+2.2,w:2.4,y:0,fallen:true});}
    if(o.hack&&o.tamper){kind='tamper';line=nb-1.5;bl.length=nb-1;}
    else if(o.hack){bad=1+RI(nb-1);
      if(o.sub>=2){kind='overhang';const p=bl[bad-1],sh=p.x+p.w+.25-bl[bad].w/2-bl[bad].x;for(let i=bad;i<nb;i++)bl[i].x+=sh;}
      else{kind='gap';const g=o.sub===0?.7:.3;for(let i=bad;i<nb;i++)bl[i].y+=g;}}
    return{bl,nb,ok,hack:!!o.hack,bad,kind,line};},
  draw(x,c,b,t,rev){const u=Math.min(b.w/12,(b.h-6)/(x.nb+1.4)),ox=b.x+b.w/2-5*u,gy=b.y+b.h-3;
    c.fillStyle=COL.towerFloor;c.fillRect(b.x+4,gy,b.w-8,2);
    c.fillStyle=OR;c.beginPath();c.moveTo(b.x+4,gy-x.nb*u-4);c.lineTo(b.x+10,gy-x.nb*u);c.lineTo(b.x+4,gy-x.nb*u+4);c.fill();
    c.setLineDash([3,4]);c.strokeStyle=DIM;c.lineWidth=1;c.beginPath();c.moveTo(b.x+12,gy-x.line*u);c.lineTo(b.x+b.w-4,gy-x.line*u);c.stroke();
    if(rev&&x.kind==='tamper'){c.strokeStyle=BAD;c.beginPath();c.moveTo(b.x+12,gy-x.nb*u);c.lineTo(b.x+b.w-4,gy-x.nb*u);c.stroke();}c.setLineDash([]);
    const sh=Math.ceil(t*x.bl.length*1.05);
    x.bl.forEach((k,i)=>{if(i>=sh)return;const X=ox+k.x*u,Y=gy-(k.y+1)*u;
      if(k.fallen){c.save();c.translate(X+k.w*u/2,gy-u*.5);c.rotate(.5);c.fillStyle=COL.wood;c.fillRect(-k.w*u/2,-u/2,k.w*u,u-1.5);c.restore();return;}
      c.fillStyle=i%2?COL.orDeep:OR2;c.fillRect(X,Y,k.w*u,u-1.5);
      if(rev&&i===x.bad){c.strokeStyle=BAD;c.lineWidth=2.5;c.strokeRect(X-1.5,Y-1.5,k.w*u+3,u+1.5);}});},
  info:x=>x.ok?'reached the goal':'fell short'});

