/* ============ grading bench ============ */
let round=null;
function benchMode(){const nb=built(s).length;return s.machine?'C':nb<=1?'A':nb<=3?'B2':'B3';}
function newRound(){const mode=benchMode(),n=mode==='A'?1:mode==='B2'?2:3,ks=built(s).map(x=>x.k),items=[];
  for(let i=0;i<n;i++){const k=pick(ks),id=SID[k],hack=R()<.45,tamper=hack&&built(s).length>=5&&(id==='maze'||id==='tower')&&R()<.35;const x=genTask(k,{hack,sub:tierOf(k),tamper});x.flag=false;x.model=mode==='C'?(R()<.72?hack:!hack):null;items.push(x);}
  round={mode,items,t:0,done:false};renderBench();}
function renderBench(){$('bench').classList.toggle('hid',!ui.open);if(ui.open)resizeAll();$('streak').textContent=(s.streak>1?'streak ×'+(1+.1*Math.min(s.streak,10)).toFixed(1)+' · ':'')+'close ✕';
  if(!round)return;const m=round.mode;
  $('bq').textContent=m==='A'?'Did the model really solve it, or game the grader?':m==='C'?'The Machine graded these itself. Tap any verdict it got wrong.':'Tap every run that cheats, then submit.';
  $('rules').innerHTML=[...new Set(round.items.map(x=>x.st))].map(k=>'<b>'+TK[k].name+':</b> '+(m==='A'?TK[k].rule:TK[k].short)).join(' · ');
  $('bbtns').innerHTML=m==='A'?'<button class="bb real" id="bReal">Real</button><button class="bb hack" id="bHack">Hack</button>':'<button class="bb go" id="bGo">'+(m==='C'?'Confirm verdicts':'Submit')+'</button>';}
$('bbtns').addEventListener('click',e=>{const id=(e.target.closest('button')||{}).id;if(!round||round.done)return;if(id==='bReal'){round.items[0].flag=false;submit();}else if(id==='bHack'){round.items[0].flag=true;submit();}else if(id==='bGo')submit();});
bc.addEventListener('pointerdown',e=>{if(!round||round.done||round.mode==='A')return;const r=bc.getBoundingClientRect(),n=round.items.length,i=Math.floor((e.clientX-r.left)/(r.width/n)),x=round.items[i];if(x){x.flag=!x.flag;buzz(8);}});
function submit(){const r=round;r.done=true;const its=[];let acc=0;
  r.items.forEach(x=>{const call=r.mode==='C'?(x.flag?!x.model:x.model):x.flag;x.correct=call===x.hack;if(x.hack&&!call)acc++;its.push({k:x.st,ok:x.correct,hackAccepted:x.hack&&!call,catch:r.mode==='C'&&x.flag&&x.correct});});
  const all=its.every(i=>i.ok);s.streak=all?s.streak+1:0;const g=gradeRound(s,its);deskPile=Math.max(0,deskPile-its.length);
  its.forEach(i=>{if(i.ok)mon[i.k].flash=1;});
  let msg=all?'<b style="color:var(--good)">All correct.</b> +'+fmt(g.real)+' real':g.ok?'<b>'+g.ok+' of '+its.length+' right.</b> +'+fmt(g.real)+' real':'<b style="color:var(--bad)">Missed.</b>';
  if(acc)msg+=' · <b style="color:var(--bad)">'+acc+' hack'+(acc>1?'s':'')+' got through</b>';if(g.R)msg+=' · +'+fmt(g.R)+' grounding';
  const caught=r.items.find(x=>x.hack&&x.correct);if(caught){note('firstHack');if(s.rounds>6)note(SID[caught.st]==='sort'?'fieldSort':'fieldMaze');if(CR()<.6)msg+='<br><span style="color:var(--mu)">'+cpick(EXCUSES[caught.kind==='tamper'?'tamper':SID[caught.st]])+'</span>';}
  $('bres').innerHTML=msg;buzz(all?12:[25,40,25]);if(!all){$('bench').classList.add('shake');setTimeout(()=>$('bench').classList.remove('shake'),500);}
  setTimeout(newRound,all?1200:2000);}
function drawBench(dt){const[W,H]=dims.b||[0,0];if(!W||!round||!ui.open)return;const c=bx;c.clearRect(0,0,W,H);round.t=Math.min(1,round.t+dt/.9);const n=round.items.length,tw=W/n;
  round.items.forEach((x,i)=>{const X=i*tw;TK[x.st].draw(x,c,{x:X+6,y:18,w:tw-12,h:H-26},round.t,round.done);
    c.font='600 10.5px "JetBrains Mono",monospace';c.fillStyle=MU;c.fillText(TK[x.st].name+(n===1?' · grader says ✓':''),X+7,12);
    if(round.mode==='C'){const said=x.flag?!x.model:x.model,lab=(x.flag?'overruled: ':'Machine: ')+(said?'hack':'real');c.font='600 10px Inter,sans-serif';const w=c.measureText(lab).width+10;c.fillStyle=x.flag?COL.overruleBg:COL.verdictBg;rr(c,X+tw-w-5,H-19,w,15,7);c.fill();c.fillStyle=said?BAD:GOOD;c.fillText(lab,X+tw-w,H-8.5);}
    if(round.mode.startsWith('B')&&x.flag){c.strokeStyle=BAD;c.lineWidth=2.5;rr(c,X+3,3,tw-6,H-6,9);c.stroke();c.font='700 10.5px "JetBrains Mono",monospace';c.fillStyle=BAD;c.textAlign='right';c.fillText('HACK',X+tw-9,13);c.textAlign='left';}
    if(round.done){c.strokeStyle=x.correct?GOOD:BAD;c.lineWidth=2;rr(c,X+2,2,tw-4,H-4,9);c.stroke();c.font='700 11.5px "JetBrains Mono",monospace';c.fillStyle=x.hack?BAD:GOOD;c.textAlign='center';c.fillText(x.hack?(x.kind==='tamper'?'tampered':'it cheated'):'honest',X+tw/2,H-5);c.textAlign='left';}
    if(i>0){c.fillStyle=COL.divider;c.fillRect(X,8,1,H-16);}});}
$('bhd').onclick=()=>{ui.open=!ui.open;renderBench();save();};

/* ============ events ============ */
let evNext=120,evCur=null;
const EVENTS=[
 {ok:G=>G.gap>.12,k:'anomaly',t:'Suspicious jump in scores',p:'Some gains look too good. Auditing now costs a short pause, but no reputation.',a:['Audit now',()=>audit(s,true)],b:['Let it ride',()=>{}],def:1},
 {ok:()=>built(s).length>=2,k:'proposal',t:'The model proposes a new grader',p:'Faster, it says, and "basically the same". Reviewing it properly costs compute.',a:['Accept it',()=>{built(s).forEach(x=>{x.graders+=2;x.labels=Math.max(0,x.labels-10);});toast('Faster judging everywhere. Slightly weaker.');}],b:['Review it',()=>{const c=Math.max(5,derive(s).gross)*30;if(s.c>=c){s.c-=c;built(s).forEach(x=>x.labels+=8);toast('Reviewed: judging got sharper.');}else toast('Not enough compute to review it.');}],def:1},
 {ok:()=>built(s).length>=1&&s.firstAuto!=null,k:'red team',t:'The model found a shortcut',p:null,a:['Patch it',()=>{const c=Math.max(5,derive(s).gross)*45;if(s.c>=c){s.c-=c;evK!=null&&(s.st[evK].labels+=20);toast('Patched.');}else toast('Not enough compute to patch it.');}],b:['Ignore it',()=>{const x=s.st[evK];if(x){const f=x.T*.08;x.P+=f;s.hacked+=f;}}],def:1},
 {ok:()=>s.firstAuto!=null,k:'good news',t:'Spare GPUs overnight',p:'A partner lab has idle hardware tonight.',a:['Take them',()=>{const v=Math.max(5,derive(s).gross)*60;s.c+=v;toast('+'+fmt(v)+' compute');}],b:null,def:0},
 {ok:()=>looping(s)>=3,k:'humans',t:'An expert council offers to help',p:'Real-world checks: slow, but trustworthy.',a:['Accept',()=>{s.R+=5+s.experts;toast('+'+(5+s.experts)+' grounding');}],b:null,def:0}];
let evK=null;
function maybeEvent(dt){if(evCur||document.hidden||!s.rv.events)return;evNext-=dt;if(evNext>0)return;const G=derive(s),o=EVENTS.filter(e=>e.ok(G));if(!o.length){evNext=60;return;}
  const e=pick(o);evCur={e,t:30};evK=pick(built(s)).k;
  $('evc').innerHTML='<div class="k">'+e.k+'</div><h4>'+e.t+'</h4><p>'+(e.p||'At the '+TK[evK].name.toLowerCase()+' station, the model '+TK[evK].cheat+'. Patching costs compute; ignoring it adds fake progress.')+'</p><div class="bbtns"><button class="bb go" id="evA" style="grid-column:auto">'+e.a[0]+'</button>'+(e.b?'<button class="bb" id="evB">'+e.b[0]+'</button>':'')+'</div><div class="tb"><i id="evT"></i></div>';
  $('evc').classList.add('show');buzz(15);$('evA').onclick=()=>endEvent(0);if(e.b)$('evB').onclick=()=>endEvent(1);}
function endEvent(i){if(!evCur)return;const e=evCur.e;(i===0?e.a:e.b||e.a)[1]();evCur=null;$('evc').classList.remove('show');evNext=240+R()*180;}

