import re, subprocess
# the rules are TypeScript (src/sim/logic.ts): Node strips the types, and the exports go, for a plain <script>
_js=subprocess.check_output(['node','--no-warnings','-e',"process.stdout.write(require('node:module').stripTypeScriptTypes(require('fs').readFileSync('src/sim/logic.ts','utf8')))"],text=True)
logic=re.sub(r'\n{3,}','\n\n','\n'.join(l.rstrip() for l in re.sub(r'^export ','',_js,flags=re.M).split('\n')))
be=open('parts/bench_events.js').read(); mo=open('parts/modals.js').read(); aw=open('parts/away.js').read()
def rp(t,a,b):
    assert a in t,a[:70]; return t.replace(a,b)
be=rp(be,"a:['Accept it',()=>{built(s).forEach(x=>{x.graders+=2;x.labels=Math.max(0,x.labels-10);});toast('Faster judging everywhere. Slightly weaker.');}]","a:['Accept it',()=>{s.bots=(s.bots||0)+2;built(s).forEach(x=>x.labels=Math.max(0,x.labels-10));toast('Two free automated graders. Judging slightly weaker.');}]")
be=rp(be,"toast('+'+fmt(v)+' compute')","toast('+$'+fmt(v))")
be=be.replace("At the '+TK[evK].name.toLowerCase()+' station","In the '+TK[evK].name.toLowerCase()+' room")
mo=rp(mo,"<p><b>Stations</b> train the model on one kind of task each. Tap one to automate it: first its work, then its search, then its own improvement loop.</p>","<p><b>Training rooms</b> each teach the model one kind of task; the wall screen shows it learning. Hire researchers to train by hand, then automate the room: its work, its search, then its own improvement loop.</p><p><b>The economy:</b> money comes in from the model and goes out on wages. AI agents need compute from server racks, racks need power and engineers, and every run must pass through the grading office.</p>")
mo=rp(mo,"s=newState(0);s.events=[];ui.notes=[];newRound();note('start');","s=newState(0);s.events=[];ui.notes=[];people=[];syncPeople();newRound();note('start');")
mo=rp(mo,"s=newState(g);s.rv=rv;s.events=[];closeSheet();","s=newState(g);s.rv=rv;s.events=[];people=[];syncPeople();closeSheet();")
aw=aw.replace("compute <b>+'+fmt(s.c-b.c)+'</b>","money <b>+$'+fmt(s.c-b.c)+'</b>")
# the maze, sorting, tower and kernel tasks (originally from v3), vendored here
block=open('parts/tasks_core.js').read()
for o,n in [("{id:'maze',name:'Mazes',","{id:'maze',name:'Mazes',field:'navigation',cheat:'walks through walls, or moves the exit',"),("{id:'sort',name:'Sorting',","{id:'sort',name:'Sorting',field:'code',cheat:'outputs numbers that are sorted but not the ones it was given',"),("{id:'tower',name:'Block towers',","{id:'tower',name:'Block towers',field:'robotics',cheat:'leaves blocks floating, or lowers the goal line',"),("{id:'kernel',name:'GPU kernels',","{id:'kernel',name:'GPU kernels',field:'systems',cheat:'gets only the cells the grader checks right',"),
 ("gen(o){const n=6,a=1+R()*2","gen(o){const n=o.n||6,a=1+R()*2"),("const chk=[0,n-1,n*n-n,n*n-1,21];","const chk=[0,n-1,n*n-n,n*n-1,Math.floor(n/2)*n+Math.floor(n/2)];")]:
    block=rp(block,o,n)
block=rp(block,"COL.tan","COL.brown")
t=open('tasks_new.js').read()
i=block.rindex('];'); block=block[:i]+t+'\n'+block[i:]
# v5.2: away sheet only after 5+ minutes away (progress still applies); money wording
aw=aw.replace("b.end=s.events.some(e=>e.type==='ending');s.events=[];away=b;","b.end=s.events.some(e=>e.type==='ending');s.events=[];if(b.sec>=300||b.end)away=b;")
assert "if(b.sec>=300||b.end)away=b;" in aw
aw=aw.replace("compute <b>+'+fmt(s.c-b.c)+'</b>","money <b>+$'+fmt(s.c-b.c)+'</b>")
# v5.2: numbers on the sorting bars in the bench (only when bars are wide enough to read)
a="x.inp.forEach((v,i)=>{const h=hh*v/(x.k+1);c.fillStyle=col(v);c.fillRect(ox+i*(bw+gap),b.y+hh-h,bw,h);});"
assert a in block
block=block.replace(a,"x.inp.forEach((v,i)=>{const h=hh*v/(x.k+1);c.fillStyle=col(v);c.fillRect(ox+i*(bw+gap),b.y+hh-h,bw,h);if(bw>=13){c.font='600 8px \"JetBrains Mono\",monospace';c.fillStyle=COL.soft;c.textAlign='center';c.fillText(v,ox+i*(bw+gap)+bw/2,b.y+hh-h-2);c.textAlign='left';}});")
a="const h=hh*v/(x.k+1),X=ox+i*(bw+gap),Y=b.y+b.h-h;c.fillStyle=col(v);c.fillRect(X,Y,bw,h);"
assert a in block
block=block.replace(a,a+"if(bw>=13){c.font='600 8px \"JetBrains Mono\",monospace';c.fillStyle=COL.soft;c.textAlign='center';c.fillText(v,X+bw/2,Y-2);c.textAlign='left';}")
u=open('ui.html').read()
u=u.replace('/*TASKS*/',block).replace('/*BENCH_EVENTS*/',be).replace('/*MODALS*/',mo).replace('/*AWAY*/',aw).replace('/*LOGIC*/',logic)
open('index.html','w').write(u)
