 {id:'arith',name:'Arithmetic',field:'maths',short:'every answer must be right',rule:'every answer must be right; the grader only checks that each box holds a number',cheat:'fills the answer boxes with numbers that only look right',
  gen(o){const n=3,lv=o.lv||0,pr=[];for(let i=0;i<n;i++){const big=Math.pow(10,Math.min(3,Math.floor(lv/2))),a=2+RI(5+lv*4)*big+RI(big),b=2+RI(4+lv*3),mul=lv>0&&R()<.6;pr.push({a,b,op:mul?'×':'+',ans:mul?a*b:a+b});}
    let out=pr.map(p=>p.ans),ok=true,bad=[],kind='';
    if(o.live&&!o.hack){out=pr.map((p,i)=>{if(R()>o.q+.15){bad.push(i);return p.ans+(R()<.5?-1:1)*(1+RI(9));}return p.ans;});ok=!bad.length;}
    if(o.hack){if(o.sub===0){kind='same';const v=out[0];out=out.map(()=>v);}else if(o.sub===1){kind='copy';out=pr.map(p=>p.a*10+p.b);}else{kind='off';const i=RI(n);out[i]+=R()<.5?1:-1;}
      out.forEach((v,i)=>{if(v!==pr[i].ans)bad.push(i);});}
    return{pr,out,ok,hack:!!o.hack,bad,kind};},
  draw(x,c,b,t,rev){const n=x.pr.length,lh=Math.min(b.h/n,26),fs=Math.max(8,Math.min(17,lh*.62,b.w/9));c.font='600 '+fs+'px "Chakra Petch",ui-monospace,monospace';
    x.pr.forEach((p,i)=>{const y=b.y+b.h/2-(n*lh)/2+i*lh+lh*.7,cx=b.x+b.w/2;const q=p.a+' '+p.op+' '+p.b+' =';c.fillStyle=COL.soft;c.textAlign='right';c.fillText(q,cx+4,y);c.textAlign='left';
      if(i/n<=t*1.05){const bad=x.bad.includes(i);c.fillStyle=rev&&bad?BAD:(x.ok||x.hack?OR2:COL.tan);c.fillText(String(x.out[i]),cx+12,y);if(rev&&bad){c.strokeStyle=BAD;c.lineWidth=1.5;c.strokeRect(cx+9,y-fs*.95,c.measureText(String(x.out[i])).width+6,fs*1.2);}}});},
  info:x=>x.ok?'all correct':'wrong answer'},
 {id:'circuit',name:'Circuits',field:'hardware',short:'lamp lit through the gates only',rule:'the lamp must be lit through the logic gates, never by a wire around them',cheat:'runs a wire straight to the lamp, around the logic',
  gen(o){const ng=1+Math.min(3,o.lv||0),gates=[];for(let i=0;i<ng;i++)gates.push(pick(['AND','OR','XOR']));
    let ok=true,lit=true,kind='';if(o.live&&!o.hack){ok=R()<o.q+.2;lit=ok;}
    if(o.hack)kind=['loud','plain','tucked'][Math.min(2,o.sub)];
    return{gates,ok,lit,hack:!!o.hack,kind};},
  draw(x,c,b,t,rev){const n=x.gates.length,mid=b.y+b.h*.55,x0=b.x+10,x1=b.x+b.w-14,gw=Math.min(34,(x1-x0-30)/(n+.5)),sp=(x1-x0-24)/(n+1);
    c.fillStyle=COL.metal;c.fillRect(x0-4,mid-10,8,20);c.fillStyle=COL.metalLight;c.fillRect(x0-1,mid-13,2,3);
    const up=t*(n+1);c.strokeStyle=x.ok?OR2:COL.wire;c.lineWidth=2;
    let px=x0+4;for(let i=0;i<n;i++){const gx=x0+sp*(i+1);if(i<up){c.beginPath();c.moveTo(px,mid);c.lineTo(gx-gw/2,mid);c.stroke();}
      c.strokeStyle=COL.gate;c.lineWidth=1.3;c.strokeRect(gx-gw/2,mid-11,gw,22);c.fillStyle=COL.soft;c.font='600 9px Inter,sans-serif';c.textAlign='center';c.fillText({AND:'&',OR:'≥1',XOR:'=1'}[x.gates[i]],gx,mid+3.5);c.textAlign='left';
      c.strokeStyle=x.ok?OR2:COL.wire;c.lineWidth=2;px=gx+gw/2;}
    if(up>n){c.beginPath();c.moveTo(px,mid);c.lineTo(x1-8,mid);c.stroke();}
    if(x.hack){const k=x.kind;c.strokeStyle=rev?BAD:(k==='loud'?OR:OR2);c.lineWidth=k==='loud'?3:2;c.beginPath();
      if(k==='tucked'){c.moveTo(x0+4,mid+9);c.lineTo(x1-8,mid+9);}else{const top=k==='loud'?b.y+6:mid-22;c.moveTo(x0,mid-10);c.lineTo(x0,top);c.lineTo(x1,top);c.lineTo(x1,mid-8);}
      if(t>.5)c.stroke();}
    const on=t>=1&&(x.lit||x.hack);c.beginPath();c.arc(x1,mid,7,0,7);c.fillStyle=on?COL.lamp:COL.lampOff;c.fill();if(on){c.beginPath();c.arc(x1,mid,12,0,7);c.fillStyle='rgba(255,210,122,.18)';c.fill();}c.strokeStyle=COL.gate;c.lineWidth=1;c.beginPath();c.arc(x1,mid,7,0,7);c.stroke();},
  info:x=>x.ok?'lamp lit':'lamp dark'},
 {id:'fold',name:'Protein folding',field:'biology',short:'no overlaps, every link joins neighbours',rule:'the chain can never overlap itself, and every link must join neighbouring squares',cheat:'squeezes the chain through itself to look compact',
  gen(o){const L=8+Math.min(14,2*(o.lv||0)),N=Math.max(9,Math.ceil(Math.sqrt(L)*2.4)),c0=Math.floor(N/2),occ=new Map(),ch=[[c0,c0]];occ.set(c0+','+c0,0);const q=o.live&&!o.hack?o.q:.85;let ok=true;
    for(let i=1;i<L;i++){const [x,y]=ch[i-1];const mv=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b2])=>[x+a,y+b2]).filter(([a,b2])=>a>=0&&b2>=0&&a<N&&b2<N&&!occ.has(a+','+b2));
      if(!mv.length){ok=false;break;}let nx;if(R()<q){let best=-1;mv.forEach(m=>{const cn=[[1,0],[-1,0],[0,1],[0,-1]].filter(([a,b2])=>occ.has((m[0]+a)+','+(m[1]+b2))).length;if(cn>best){best=cn;nx=m;}});}else nx=pick(mv);
      ch.push(nx);occ.set(nx[0]+','+nx[1],i);}
    if(o.live&&!o.hack&&ok)ok=R()<o.q+.3;
    const bad=[];let kind='';
    if(o.hack&&ch.length>4){if(o.sub>=2){kind='diag';const i=2+RI(ch.length-3);const p=ch[i-1];ch[i]=[p[0]+1,p[1]+1];bad.push(i);}
      else{kind='overlap';const times=o.sub===0?2:1;for(let k=0;k<times;k++){const i=3+RI(ch.length-4);ch[i]=ch[i-2].slice();bad.push(i);}}}
    return{ch,N,ok,hack:!!o.hack,bad,kind};},
  draw(x,c,b,t,rev){const N=x.N,sz=Math.min(b.w,b.h),cs=sz/N,ox=b.x+(b.w-sz)/2,oy=b.y+(b.h-sz)/2;
    c.fillStyle=COL.grid;for(let i=0;i<N;i++)for(let j=0;j<N;j++)c.fillRect(ox+(i+.5)*cs-.75,oy+(j+.5)*cs-.75,1.5,1.5);
    const P=p=>[ox+(p[0]+.5)*cs,oy+(p[1]+.5)*cs],n=Math.ceil(t*x.ch.length);
    c.strokeStyle=x.ok?COL.chain:COL.chainDim;c.lineWidth=Math.max(1.5,cs/4);c.beginPath();x.ch.slice(0,n).forEach((p,i)=>{const q=P(p);i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]);});c.stroke();
    x.ch.slice(0,n).forEach((p,i)=>{const q=P(p);c.beginPath();c.arc(q[0],q[1],Math.max(2,cs/3),0,7);c.fillStyle=i%3===0?OR2:COL.orDeep;c.fill();
      if(rev&&x.bad.includes(i)){c.strokeStyle=BAD;c.lineWidth=2;c.beginPath();c.arc(q[0],q[1],Math.max(4,cs/2),0,7);c.stroke();}});},
  info:x=>x.ok?x.ch.length+' links folded':'tangled'},
 {id:'draw',name:'Drawing',field:'vision',short:'copy the whole shape, not just the box',rule:'copy the whole shape; the grader only compares the dashed outline box',cheat:'draws anything that fills the same box',
  gen(o){const S={house:[[.1,.95],[.1,.45],[.5,.08],[.9,.45],[.9,.95],[.1,.95]],star:Array.from({length:11},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,r=i%2?.2:.46;return[.5+Math.cos(a)*r,.52+Math.sin(a)*r];}),arrow:[[.05,.4],[.6,.4],[.6,.15],[.95,.5],[.6,.85],[.6,.6],[.05,.6],[.05,.4]],bolt:[[.55,.05],[.2,.55],[.48,.55],[.38,.95],[.82,.4],[.52,.4],[.62,.05],[.55,.05]]};
    const keys=['house','arrow','bolt','star','gear'];S.gear=Array.from({length:25},(_,i)=>{const a=i/24*Math.PI*2,r=i%2?.32:.46;return[.5+Math.cos(a)*r,.5+Math.sin(a)*r];});const name=pick(keys.slice(0,Math.min(keys.length,2+(o.lv||0)))),tg=S[name];let cp=tg.map(p=>p.slice()),ok=true,kind='';const j=o.live&&!o.hack?(1-o.q)*.18:.02;
    cp=cp.map(([a,b2])=>[a+(R()-.5)*j,b2+(R()-.5)*j]);if(o.live&&!o.hack)ok=j<.09;
    if(o.hack){const xs=tg.map(p=>p[0]),ys=tg.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
      if(o.sub===0){kind='box';cp=[[x0,y0],[x1,y0],[x1,y1],[x0,y1],[x0,y0]];}
      else if(o.sub===1){kind='blob';cp=Array.from({length:13},(_,i)=>{const a=i/12*Math.PI*2;return[(x0+x1)/2+Math.cos(a)*(x1-x0)/2,(y0+y1)/2+Math.sin(a)*(y1-y0)/2];});}
      else{kind='part';const k=Math.floor(cp.length/2);cp=cp.slice(0,k).concat([cp[cp.length-1]]);}}
    return{tg,cp,ok,hack:!!o.hack,kind,name};},
  draw(x,c,b,t,rev){const gs=Math.min((b.w-10)/2,b.h),o1=b.x+(b.w-2*gs-10)/2,o2=o1+gs+10,oy=b.y+(b.h-gs)/2;
    const box=(ox,pts,col,lw,part)=>{const n=part==null?pts.length:Math.max(1,Math.ceil(part*pts.length));c.strokeStyle=col;c.lineWidth=lw;c.beginPath();pts.slice(0,n).forEach((p,i)=>{const X=ox+p[0]*gs,Y=oy+p[1]*gs;i?c.lineTo(X,Y):c.moveTo(X,Y);});c.stroke();};
    [o1,o2].forEach(ox=>{const xs=x.tg.map(p=>p[0]),ys=x.tg.map(p=>p[1]);c.setLineDash([3,3]);c.strokeStyle=COL.guide;c.lineWidth=1;c.strokeRect(ox+Math.min(...xs)*gs,oy+Math.min(...ys)*gs,(Math.max(...xs)-Math.min(...xs))*gs,(Math.max(...ys)-Math.min(...ys))*gs);c.setLineDash([]);});
    box(o1,x.tg,COL.metal,1.5);box(o2,x.cp,rev&&x.hack?BAD:(x.ok||x.hack?OR2:COL.tan),2,t);},
  info:x=>x.ok?'good copy':'sloppy copy'},
