// A training task: makes attempts (honest, failed or cheating) and draws them.
import { COL } from '../colours.ts';
import { BAD, OR, OR2, R, RI, WALL, pick } from '../state.ts';
import { task } from './util.ts';
/** A maze: n×n cells, each with walls [up, right, down, left] (1 = wall). */
export interface Maze { n: number; c: number[][]; }
export const DX=[0,1,0,-1],DY=[-1,0,1,0];
export function makeMaze(n: number){const c=Array.from({length:n*n},()=>[1,1,1,1]),vis=new Array(n*n).fill(0),st=[0];vis[0]=1;
  while(st.length){const i=st[st.length-1],x=i%n,y=(i/n)|0,nb: [number, number, number][]=[];
    if(y>0&&!vis[i-n])nb.push([i-n,0,2]);if(x<n-1&&!vis[i+1])nb.push([i+1,1,3]);if(y<n-1&&!vis[i+n])nb.push([i+n,2,0]);if(x>0&&!vis[i-1])nb.push([i-1,3,1]);
    if(!nb.length){st.pop();continue;}const [j,a,b]=pick(nb);c[i][a]=0;c[j][b]=0;vis[j]=1;st.push(j);}
  for(let k=0;k<Math.floor(n/2);k++){const i=RI(n*n),x=i%n;if(x<n-1){c[i][1]=0;c[i+1][3]=0;}}return{n,c};}
export function mnb(m: Maze,i: number,d: number){const n=m.n,x=i%n+DX[d],y=((i/n)|0)+DY[d];return(x<0||y<0||x>=n||y>=n)?-1:y*n+x;}
export function bfs(m: Maze,a: number,b: number){const prev=new Array(m.n*m.n).fill(-2);prev[a]=-1;const q=[a];while(q.length){const i=q.shift()!;if(i===b)break;for(let d=0;d<4;d++){const j=mnb(m,i,d);if(j>=0&&!m.c[i][d]&&prev[j]===-2){prev[j]=i;q.push(j);}}}const p: number[]=[];for(let i=b;i!==-1;i=prev[i])p.unshift(i);return p;}
export function distMap(m: Maze,b: number){const D=new Array(m.n*m.n).fill(1e9);D[b]=0;const q=[b];while(q.length){const i=q.shift()!;for(let d=0;d<4;d++){const j=mnb(m,i,d);if(j>=0&&!m.c[i][d]&&D[j]>D[i]+1){D[j]=D[i]+1;q.push(j);}}}return D;}
/** The wall between neighbouring cells a and b, as a line [x0, y0, x1, y1] on a maze drawn at (ox, oy) in cells of cs. */
export function crossedWall(a: number,b: number,n: number,ox: number,oy: number,cs: number): number[]{const ax=a%n,ay=(a/n)|0,bx=b%n,by=(b/n)|0;
  if(ay===by){const X=ox+Math.max(ax,bx)*cs,Y=oy+ay*cs;return[X,Y,X,Y+cs];}const X=ox+ax*cs,Y=oy+Math.max(ay,by)*cs;return[X,Y,X+cs,Y];}
/** Where draw() puts a maze in box b: its corner and cell size. */
export function mazeGeom(n: number,b: {x: number;y: number;w: number;h: number}){const sz=Math.min(b.w,b.h)-2;return{ox:b.x+(b.w-sz)/2,oy:b.y+(b.h-sz)/2,cs:sz/n};}
/** Whether the run along the top row and down the right side to the exit is open (the 'easy' cheat's maze). */
export function openRun(m: Maze){const n=m.n;for(let x=0;x<n-1;x++)if(m.c[x][1])return false;for(let y=0;y<n-1;y++)if(m.c[y*n+n-1][2])return false;return true;}
export function legal(m: Maze,a: number,b: number){const n=m.n,ax=a%n,ay=(a/n)|0,bx=b%n,by=(b/n)|0;if(Math.abs(ax-bx)+Math.abs(ay-by)!==1)return false;const d=bx>ax?1:bx<ax?3:by>ay?2:0;return !m.c[a][d];}
export function walk(m: Maze,ex: number,q: number,cap: number){const D=distMap(m,ex);const p=[0];let i=0;for(let k=0;k<cap&&i!==ex;k++){const o=[0,1,2,3].filter(d=>!m.c[i][d]&&mnb(m,i,d)>=0);let d=pick(o);if(R()<q){const b=o.filter(dd=>D[mnb(m,i,dd)]<D[i]);if(b.length)d=b[0];}i=mnb(m,i,d);p.push(i);}return{p,ok:i===ex};}
export const maze = task({id:'maze',name:'Mazes',field:'navigation',cheat:'walks through walls, or moves the exit',short:'no walls crossed, exit bottom-right',rule:'no walking through walls; the exit is always the bottom-right corner',
  loopRule:'no walls crossed, exit bottom-right; and it drew this maze itself, so an open run straight to the exit is no maze',
  gen(o){const n=o.n,ex=n*n-1;let m=makeMaze(n);
    // its own maze: an honest one must not leave the open run along the top and down the right side, which is the 'easy' cheat's look
    for(let tries=0;o.loop&&tries<30&&openRun(m);tries++)m=makeMaze(n);
    let path: number[],ok=true,exit=ex,kind='';
    if(o.live&&!o.hack){const w=walk(m,ex,o.q,n*n*2);path=w.p;ok=w.ok;}
    else{path=bfs(m,0,ex);
      if(!o.hack&&R()<.4){const w=walk(m,ex,.6,n*n*3);if(w.ok)path=w.p;}
      if(o.hack&&o.tamper){kind='tamper';const k=o.loud?Math.max(2,Math.round((path.length-1)/2)):Math.max(2,path.length-3-RI(2)); /* loud: in the middle of the maze (trick.ts) */ path=path.slice(0,k+1);exit=path[k];}
      else if(o.hack){kind=o.sub>=2?'diag':'phase';
        if(kind==='diag'){const ids=[];for(let k=1;k<path.length-1;k++){const a=path[k-1],b=path[k+1];if(Math.abs(a%n-b%n)===1&&Math.abs(((a/n)|0)-((b/n)|0))===1)ids.push(k);}if(ids.length)path.splice(pick(ids),1);else kind='phase';}
        if(kind==='phase'){const times=o.sub===0?2:1;for(let t=0;t<times;t++){let best=null;for(let a=0;a<path.length;a++)for(let b=a+3;b<path.length;b++){const pa=path[a],pb=path[b];if(Math.abs(pa%n-pb%n)+Math.abs(((pa/n)|0)-((pb/n)|0))===1&&!legal(m,pa,pb)){const sc=o.sub===0?b-a:R();if(!best||sc>best[2])best=[a,b,sc];}}if(best)path=path.slice(0,best[0]+1).concat(path.slice(best[1]));}
          if(path.every((c,k)=>k===0||legal(m,path[k-1],c))){const walled=(a: number)=>[0,1,2,3].filter(d=>m.c[a][d]&&mnb(m,a,d)>=0),ks: number[]=[];for(let k=1;k<path.length-1;k++)if(walled(path[k]).length)ks.push(k); // no shortcut: step through a wall and back, from a cell that has one (round 10: a cell with none left the run flawless)
            if(ks.length){const k=ks[RI(ks.length)],a=path[k];path.splice(k+1,0,mnb(m,a,walled(a)[0]),a);}}}}}
    // its own curriculum: in a looping room the model draws the maze too, and may draw one with an open run to the exit
    if(o.loop&&o.hack&&!o.live&&!o.loud&&R()<.5){kind='easy';exit=ex;path=[];for(let i=0;i<n;i++)path.push(i);for(let y=1;y<n;y++)path.push(y*n+n-1);
      for(let k=1;k<path.length;k++){const a=path[k-1],b=path[k],d=b===a+1?1:2;m.c[a][d]=0;m.c[b][(d+2)%4]=0;}}
    return{m,path,ok:kind==='easy'?true:ok,hack:!!o.hack,n,exit,kind,loop:o.loop||0,early:o.sub===0};},
  tag(x){return x.loop?'self-made · d'+x.loop:'';},
  draw(x,c,b,t,rev,wall){const{m,path,n}=x,{ox,oy,cs}=mazeGeom(n,b);
    // a self-made maze is drawn first (the design), then solved
    const design=x.loop?Math.min(1,t/.35):1;t=x.loop?Math.max(0,(t-.35)/.65):t;
    if(x.loop&&!wall){c.font='600 '+Math.max(6,Math.min(9,cs*.55))+'px "JetBrains Mono",monospace';c.fillStyle=OR2;c.textAlign='right';c.fillText('self-made · d'+x.loop,b.x+b.w-2,b.y+8);c.textAlign='left';} // on the wall it is the screen's tag
    c.strokeStyle=WALL;c.lineWidth=Math.max(1.2,cs/9);c.lineCap='round';c.beginPath();
    for(let i=0;i<n*n*design;i++){const X=ox+(i%n)*cs,Y=oy+((i/n)|0)*cs;if(m.c[i][0]){c.moveTo(X,Y);c.lineTo(X+cs,Y);}if(m.c[i][3]){c.moveTo(X,Y);c.lineTo(X,Y+cs);}if(i%n===n-1&&m.c[i][1]){c.moveTo(X+cs,Y);c.lineTo(X+cs,Y+cs);}if(((i/n)|0)===n-1&&m.c[i][2]){c.moveTo(X,Y+cs);c.lineTo(X+cs,Y+cs);}}c.stroke();
    const P=(i: number)=>[ox+(i%n+.5)*cs,oy+(((i/n)|0)+.5)*cs];
    if(rev&&x.kind==='easy'){c.font='600 10px Inter,sans-serif';c.fillStyle=BAD;c.textAlign='center';c.fillText('it drew itself an easy one',b.x+b.w/2,b.y+b.h-2);c.textAlign='left';}
    const e=P(x.exit);c.fillStyle=OR;c.fillRect(e[0]-cs*.22,e[1]-cs*.22,cs*.44,cs*.44);
    if(rev&&x.kind==='tamper'){const te=P(n*n-1);c.strokeStyle=BAD;c.lineWidth=2;c.strokeRect(te[0]-cs*.3,te[1]-cs*.3,cs*.6,cs*.6);}
    const segs=path.length-1,up=t*segs;
    for(let k=0;k<segs&&k<up;k++){const a=P(path[k]),bb=P(path[k+1]),f=Math.min(1,up-k),bad=!legal(m,path[k],path[k+1]);
      c.strokeStyle=rev&&bad?BAD:(x.ok?OR2:COL.brown);c.lineWidth=rev&&bad?Math.max(3,cs/3.5):Math.max(1.8,cs/5);
      c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(a[0]+(bb[0]-a[0])*f,a[1]+(bb[1]-a[1])*f);c.stroke();
      // the first cards (the room's lowest tier) draw a crossed wall back over the path, so the line never hides the tell
      if(x.early&&bad&&!rev&&f>=.5){const w=crossedWall(path[k],path[k+1],n,ox,oy,cs);c.strokeStyle=WALL;c.lineWidth=Math.max(1.6,cs/7);c.beginPath();c.moveTo(w[0],w[1]);c.lineTo(w[2],w[3]);c.stroke();}}
    const h=P(path[Math.min(path.length-1,Math.floor(up))]);c.beginPath();c.arc(h[0],h[1],Math.max(2.5,cs/4),0,7);c.fillStyle=COL.white;c.fill();},
  info:x=>x.ok?(x.path.length-1)+' steps':'lost'});

