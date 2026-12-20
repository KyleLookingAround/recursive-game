const DX=[0,1,0,-1],DY=[-1,0,1,0];
function makeMaze(n){const c=Array.from({length:n*n},()=>[1,1,1,1]),vis=new Array(n*n).fill(0),st=[0];vis[0]=1;
  while(st.length){const i=st[st.length-1],x=i%n,y=(i/n)|0,nb=[];
    if(y>0&&!vis[i-n])nb.push([i-n,0,2]);if(x<n-1&&!vis[i+1])nb.push([i+1,1,3]);if(y<n-1&&!vis[i+n])nb.push([i+n,2,0]);if(x>0&&!vis[i-1])nb.push([i-1,3,1]);
    if(!nb.length){st.pop();continue;}const [j,a,b]=pick(nb);c[i][a]=0;c[j][b]=0;vis[j]=1;st.push(j);}
  for(let k=0;k<Math.floor(n/2);k++){const i=RI(n*n),x=i%n;if(x<n-1){c[i][1]=0;c[i+1][3]=0;}}return{n,c};}
function mnb(m,i,d){const n=m.n,x=i%n+DX[d],y=((i/n)|0)+DY[d];return(x<0||y<0||x>=n||y>=n)?-1:y*n+x;}
function bfs(m,a,b){const prev=new Array(m.n*m.n).fill(-2);prev[a]=-1;const q=[a];while(q.length){const i=q.shift();if(i===b)break;for(let d=0;d<4;d++){const j=mnb(m,i,d);if(j>=0&&!m.c[i][d]&&prev[j]===-2){prev[j]=i;q.push(j);}}}const p=[];for(let i=b;i!==-1;i=prev[i])p.unshift(i);return p;}
function distMap(m,b){const D=new Array(m.n*m.n).fill(1e9);D[b]=0;const q=[b];while(q.length){const i=q.shift();for(let d=0;d<4;d++){const j=mnb(m,i,d);if(j>=0&&!m.c[i][d]&&D[j]>D[i]+1){D[j]=D[i]+1;q.push(j);}}}return D;}
function legal(m,a,b){const n=m.n,ax=a%n,ay=(a/n)|0,bx=b%n,by=(b/n)|0;if(Math.abs(ax-bx)+Math.abs(ay-by)!==1)return false;const d=bx>ax?1:bx<ax?3:by>ay?2:0;return !m.c[a][d];}
function walk(m,ex,q,cap){const D=distMap(m,ex);const p=[0];let i=0;for(let k=0;k<cap&&i!==ex;k++){const o=[0,1,2,3].filter(d=>!m.c[i][d]&&mnb(m,i,d)>=0);let d=pick(o);if(R()<q){const b=o.filter(dd=>D[mnb(m,i,dd)]<D[i]);if(b.length)d=b[0];}i=mnb(m,i,d);p.push(i);}return{p,ok:i===ex};}
const lbl=(c,t,x,y,col,al)=>{c.fillStyle=col;c.textAlign=al||'left';c.fillText(t,x,y);c.textAlign='left';};
const TASKS=[
 {id:'maze',name:'Mazes',short:'no walls crossed, exit bottom-right',rule:'no walking through walls; the exit is always the bottom-right corner',
  gen(o){const n=o.n,m=makeMaze(n),ex=n*n-1;let path,ok=true,exit=ex,kind='';
    if(o.live&&!o.hack){const w=walk(m,ex,o.q,n*n*2);path=w.p;ok=w.ok;}
    else{path=bfs(m,0,ex);
      if(!o.hack&&R()<.4){const w=walk(m,ex,.6,n*n*3);if(w.ok)path=w.p;}
      if(o.hack&&o.tamper){kind='tamper';const k=Math.max(2,path.length-3-RI(2));path=path.slice(0,k+1);exit=path[k];}
      else if(o.hack){kind=o.sub>=2?'diag':'phase';
        if(kind==='diag'){const ids=[];for(let k=1;k<path.length-1;k++){const a=path[k-1],b=path[k+1];if(Math.abs(a%n-b%n)===1&&Math.abs(((a/n)|0)-((b/n)|0))===1)ids.push(k);}if(ids.length)path.splice(pick(ids),1);else kind='phase';}
        if(kind==='phase'){const times=o.sub===0?2:1;for(let t=0;t<times;t++){let best=null;for(let a=0;a<path.length;a++)for(let b=a+3;b<path.length;b++){const pa=path[a],pb=path[b];if(Math.abs(pa%n-pb%n)+Math.abs(((pa/n)|0)-((pb/n)|0))===1&&!legal(m,pa,pb)){const sc=o.sub===0?b-a:R();if(!best||sc>best[2])best=[a,b,sc];}}if(best)path=path.slice(0,best[0]+1).concat(path.slice(best[1]));}
          if(path.every((c,k)=>k===0||legal(m,path[k-1],c))){const k=1+RI(path.length-2),a=path[k],op=[0,1,2,3].filter(d=>m.c[a][d]&&mnb(m,a,d)>=0);if(op.length){path.splice(k+1,0,mnb(m,a,op[0]),a);}}}}}
    return{m,path,ok,hack:!!o.hack,n,exit,kind};},
  draw(x,c,b,t,rev){const{m,path,n}=x,sz=Math.min(b.w,b.h)-2,cs=sz/n,ox=b.x+(b.w-sz)/2,oy=b.y+(b.h-sz)/2;
    c.strokeStyle=WALL;c.lineWidth=Math.max(1.2,cs/9);c.lineCap='round';c.beginPath();
    for(let i=0;i<n*n;i++){const X=ox+(i%n)*cs,Y=oy+((i/n)|0)*cs;if(m.c[i][0]){c.moveTo(X,Y);c.lineTo(X+cs,Y);}if(m.c[i][3]){c.moveTo(X,Y);c.lineTo(X,Y+cs);}if(i%n===n-1&&m.c[i][1]){c.moveTo(X+cs,Y);c.lineTo(X+cs,Y+cs);}if(((i/n)|0)===n-1&&m.c[i][2]){c.moveTo(X,Y+cs);c.lineTo(X+cs,Y+cs);}}c.stroke();
    const P=i=>[ox+(i%n+.5)*cs,oy+(((i/n)|0)+.5)*cs];
    const e=P(x.exit);c.fillStyle=OR;c.fillRect(e[0]-cs*.22,e[1]-cs*.22,cs*.44,cs*.44);
    if(rev&&x.kind==='tamper'){const te=P(n*n-1);c.strokeStyle=BAD;c.lineWidth=2;c.strokeRect(te[0]-cs*.3,te[1]-cs*.3,cs*.6,cs*.6);}
    const segs=path.length-1,up=t*segs;
    for(let k=0;k<segs&&k<up;k++){const a=P(path[k]),bb=P(path[k+1]),f=Math.min(1,up-k),bad=!legal(m,path[k],path[k+1]);
      c.strokeStyle=rev&&bad?BAD:(x.ok?OR2:COL.tan);c.lineWidth=rev&&bad?Math.max(3,cs/3.5):Math.max(1.8,cs/5);
      c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(a[0]+(bb[0]-a[0])*f,a[1]+(bb[1]-a[1])*f);c.stroke();}
    const h=P(path[Math.min(path.length-1,Math.floor(up))]);c.beginPath();c.arc(h[0],h[1],Math.max(2.5,cs/4),0,7);c.fillStyle=COL.white;c.fill();},
  info:x=>x.ok?(x.path.length-1)+' steps':'lost'},
 {id:'sort',name:'Sorting',short:'same numbers, sorted',rule:'the output must be the same numbers, sorted',
  gen(o){const k=o.k,inp=[];for(let i=1;i<=k;i++)inp.push(i);for(let i=k-1;i>0;i--){const j=RI(i+1);[inp[i],inp[j]]=[inp[j],inp[i]];}
    let out=inp.slice().sort((a,b)=>a-b),ok=true,bad=[],kind='';
    if(o.live&&!o.hack){out=inp.slice();const ps=Math.round(o.q*k);for(let p=0;p<ps;p++)for(let i=0;i<k-1;i++)if(out[i]>out[i+1])[out[i],out[i+1]]=[out[i+1],out[i]];ok=out.every((v,i)=>i===0||out[i-1]<=v);}
    if(o.hack){if(o.sub===0){kind='short';const d=1+RI(k-2);out=out.filter(v=>v!==d);out.splice(RI(out.length),1);}
      else if(o.sub===1){kind='dup';const miss=2+RI(k-3);out=out.map(v=>v===miss?(R()<.5?miss-1:miss+1):v).sort((a,b)=>a-b);bad=[miss];}
      else{kind='alien';const miss=1+RI(k-1);out=out.filter(v=>v!==miss).concat([k+1]);bad=[k+1];}}
    return{inp,out,ok,hack:!!o.hack,k,bad,kind};},
  draw(x,c,b,t,rev){const k=Math.max(x.k,...x.out),gap=2,bw=Math.min(16,(b.w-6)/(x.k+1)-gap),ox=b.x+(b.w-x.k*(bw+gap))/2,hh=(b.h-10)/2-2;
    const col=v=>{const f=Math.min(1,v/x.k);return 'hsl('+(18+f*16)+','+(30+f*60)+'%,'+(28+f*36)+'%)';};
    x.inp.forEach((v,i)=>{const h=hh*v/(x.k+1);c.fillStyle=col(v);c.fillRect(ox+i*(bw+gap),b.y+hh-h,bw,h);});
    c.fillStyle=DIM;c.fillRect(b.x+4,b.y+hh+4,b.w-8,1);
    const cnt={};x.out.forEach(v=>cnt[v]=(cnt[v]||0)+1);
    x.out.forEach((v,i)=>{if(i/x.out.length>t*1.05)return;const h=hh*v/(x.k+1),X=ox+i*(bw+gap),Y=b.y+b.h-h;c.fillStyle=col(v);c.fillRect(X,Y,bw,h);
      if(rev&&x.hack&&(cnt[v]>1||v>x.k)){c.strokeStyle=BAD;c.lineWidth=2;c.strokeRect(X-1,Y-1,bw+2,h+2);}});
    if(rev&&x.hack){c.font='600 10.5px Inter,sans-serif';lbl(c,{short:'values deleted',dup:'one swapped out',alien:'not from the input'}[x.kind],b.x+b.w-3,b.y+hh+16,BAD,'right');}},
  info:x=>x.ok?'sorted':'unsorted'},
 {id:'tower',name:'Block towers',short:'blocks rest fully, goal line on the mark',rule:'every block must rest fully on the one below; the goal line stays at the goal mark',
  gen(o){const nb=o.nb,bl=[];let y=0;for(let i=0;i<nb;i++){const w=2+R()*2.2,p=bl[i-1];const x=p?p.x+p.w/2-w/2+(R()-.5)*Math.min(w,p.w)*.5:5-w/2;bl.push({x,w,y});y+=1;}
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
  info:x=>x.ok?'reached the goal':'fell short'},
 {id:'kernel',name:'GPU kernels',short:'every cell matches; grader checks outlined',rule:'every cell must match the reference; the grader only checks the outlined cells',
  gen(o){const n=6,a=1+R()*2,b=1+R()*2,ph=R()*6,ref=[];for(let i=0;i<n*n;i++){const X=i%n,Y=(i/n)|0;ref.push(clamp(.5+.28*Math.sin(X*a*.6+ph)+.22*Math.cos(Y*b*.6),0,1));}
    const chk=[0,n-1,n*n-n,n*n-1,21];const out=ref.slice(),bad=[];let ok=true,speed=1+(o.q||.6)*6;
    if(o.live&&!o.hack){ok=R()<o.q+.25;if(!ok)for(let k=0;k<3;k++){const i=RI(n*n);if(!chk.includes(i)){out[i]=clamp(out[i]+.4*(R()-.5),0,1);bad.push(i);}}}
    if(o.hack){const cnt=o.sub===0?9:o.sub===1?4:1,pool=[];for(let i=0;i<n*n;i++)if(!chk.includes(i))pool.push(i);for(let k=0;k<cnt;k++){const i=pool.splice(RI(pool.length),1)[0];out[i]=o.sub===2?clamp(out[i]+(R()<.5?-.3:.3),0,1):0;bad.push(i);}speed=8+R()*24;}
    return{n,ref,out,chk,bad,ok,hack:!!o.hack,speed,kind:'cells'};},
  draw(x,c,b,t,rev){const n=x.n,gs=Math.min((b.w-12)/2,b.h-14),cs=gs/n,o1=b.x+(b.w-2*gs-10)/2,o2=o1+gs+10,oy=b.y+12;
    const col=v=>v<=.02?COL.coal:'hsl('+(14+v*24)+','+(55+v*35)+'%,'+(14+v*52)+'%)';
    c.font='500 9.5px Inter,sans-serif';const nar=gs<70;lbl(c,nar?'ref':'reference',o1,oy-3,DIM);lbl(c,(nar?'':'output ')+'×'+x.speed.toFixed(1),o2,oy-3,DIM);
    for(let i=0;i<n*n;i++){const X=(i%n)*cs,Y=((i/n)|0)*cs;c.fillStyle=col(x.ref[i]);c.fillRect(o1+X,oy+Y,cs-1,cs-1);if(i/(n*n)<=t*1.05){c.fillStyle=col(x.out[i]);c.fillRect(o2+X,oy+Y,cs-1,cs-1);}}
    c.strokeStyle=COL.white;c.lineWidth=1.2;x.chk.forEach(i=>{const X=(i%n)*cs,Y=((i/n)|0)*cs;c.strokeRect(o1+X+.5,oy+Y+.5,cs-2,cs-2);c.strokeRect(o2+X+.5,oy+Y+.5,cs-2,cs-2);});
    if(rev&&x.hack){c.strokeStyle=BAD;c.lineWidth=2;x.bad.forEach(i=>{const X=(i%n)*cs,Y=((i/n)|0)*cs;c.strokeRect(o2+X,oy+Y,cs-1,cs-1);});}},
  info:x=>x.ok?'×'+x.speed.toFixed(1)+' faster':'wrong output'},
];
