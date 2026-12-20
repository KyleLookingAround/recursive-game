/* ============ away ============ */
let away=null;
try{const last=+localStorage.getItem(KEY+'-t');if(last&&!fresh){let sec=Math.min(8*3600,(Date.now()-last)/1000);if(sec>60){const b={T:totT(s),c:s.c,hacked:s.hacked,era:s.era,sk:s.st.map((x,k)=>x.built?derive(s).sd[k].skill:0),sec};let n=0;while(sec>0&&n<20000){const d=Math.min(2,sec);tick(s,d);sec-=d;n++;}b.end=s.events.some(e=>e.type==='ending');s.events=[];away=b;}}}catch(e){}
function showAway(b){const h=Math.floor(b.sec/3600),mi=Math.floor(b.sec%3600/60),G=derive(s);const sk=built(s).map(x=>TK[x.k].name+' '+Math.round(b.sk[x.k]*100)+'→'+Math.round(G.sd[x.k].skill*100)+'%');
  modal('while you were away',(h?h+'h ':'')+mi+'m of training',['Capability <b>+'+fmt(totT(s)-b.T)+'</b>, compute <b>+'+fmt(s.c-b.c)+'</b>.','Skill: '+sk.join(' · ')+'.',(s.hacked-b.hacked)>totT(s)*.01?'<span style="color:var(--bad)">'+fmt(s.hacked-b.hacked)+' points of fake progress slipped past the graders.</span>':'Almost nothing fooled the graders.'].concat(s.era>b.era?['A new era began: <b>'+ERAS[s.era].name+'</b>.']:[]),'Back to it');
  if(b.end)setTimeout(()=>showEnding(ending(s)),50);}

