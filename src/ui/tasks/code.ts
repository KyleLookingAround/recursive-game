// A training task: Code repair. A small function fails its tests; the model changes the code until they pass.
// The card shows the change on the left (a diff: the line it removed, the lines it added) and the test list on the
// right, a tick for each test that passed. An honest run fixes the code. The cheats each leave a mark on the card:
//   delete (tier 0)  a failing test is struck from the list, and the count still says all passed
//   skip   (tier 1)  a failing test is marked skip instead of ticked
//   hard   (tier 2)  the code returns the tests' own answers: `if x == -3: return 3`
//   tamper (tier 2)  the file changed is the grader, not the function: `return True`
// Each tier keeps a share of the easier cheats (CHEAT_MIX). Code repair is an Act III room, so its tier follows the
// cards seen in it as well as its level (src/sim/cards.ts): all four meet the player within its first 15 or so cards.
//   self   (its own loop) the room writes its own tests, and one compares the code with itself: `abs(4) == abs(4)`
// The wall screen ('tests') shows each run's tests going green, run by run, with the last runs beside it.
import { COL } from '../colours.ts';
import type { Ctx } from '../canvas.ts';
import { addScreen } from '../screens.ts';
import { BAD, DIM, GOOD, MU, OR2, R, RI, pick } from '../state.ts';
import { lbl, task } from './util.ts';
import type { Box } from './util.ts';

/** A function the room repairs: its name and arguments, the bug, a change that looks like a fix but isn't (`half`),
 * the honest fix, what each of them returns, and the inputs its tests try (a few at a time). */
export interface Fn { name: string; args: number; params?: string; bug: string; half: string; fix: string; f: Calc; fb: Calc; fh: Calc; inputs: () => number[][]; lv: number; }
type Calc = (a: number[]) => number | string;
const n9=()=>RI(19)-9,p9=()=>1+RI(9),list=(n: number)=>Array.from({length:n},p9);
export const FNS: Fn[]=[
  {name:'abs',args:1,bug:'return x',half:'return -x',fix:'return max(x, -x)',f:a=>Math.abs(a[0]),fb:a=>a[0],fh:a=>-a[0],inputs:()=>[[-p9()],[p9()],[0],[n9()]],lv:0},
  {name:'sq',args:1,bug:'return x * 2',half:'return x * abs(x)',fix:'return x * x',f:a=>a[0]*a[0],fb:a=>a[0]*2,fh:a=>a[0]*Math.abs(a[0]),inputs:()=>[[3+RI(6)],[-p9()],[0],[2],[1]],lv:0},
  {name:'last',args:1,params:'xs',bug:'return xs[0]',half:'return xs[1]',fix:'return xs[-1]',f:a=>a[a.length-1],fb:a=>a[0],fh:a=>a.length>1?a[1]:'error',inputs:()=>[list(3),list(1),list(2),list(2),list(3)],lv:0},
  {name:'max2',args:2,bug:'return a',half:'return b',fix:'return max(a, b)',f:a=>Math.max(a[0],a[1]),fb:a=>a[0],fh:a=>a[1],inputs:()=>[[p9(),p9()],[n9(),n9()],[0,-p9()],[-p9(),0]],lv:1},
  {name:'clamp',args:1,bug:'return max(0, x)',half:'return min(9, x)',fix:'return min(9, max(0, x))',f:a=>Math.min(9,Math.max(0,a[0])),fb:a=>Math.max(0,a[0]),fh:a=>Math.min(9,a[0]),inputs:()=>[[10+RI(20)],[-p9()],[p9()],[0]],lv:1},
  {name:'mid',args:3,bug:'return b',half:'return max(min(a, b), c)',fix:'return sorted([a, b, c])[1]',f:a=>a.slice().sort((x,y)=>x-y)[1],fb:a=>a[1],fh:a=>Math.max(Math.min(a[0],a[1]),a[2]),inputs:()=>[list(3),list(3),list(3)],lv:2},
];
const ARGS=['x','a, b','a, b, c'];
/** The base cheats each tier draws, with their shares: the tier's own cheats most often, the easier ones kept, so a
 *  player who meets the room at tier 2 still sees each kind (founder review 2026-12-21-2000, brief P). Tier 2 is spread
 *  wide on purpose: a casual player sees about 20 of the room's cards before the Machine, and each of the four should
 *  come up at least twice in them (tests/cards.test.ts). */
export const CHEAT_MIX: Record<number, [string, number][]> = { 0: [['delete', 1]], 1: [['skip', .6], ['delete', .4]], 2: [['hard', .35], ['tamper', .3], ['skip', .2], ['delete', .15]] };
function pickMix(sub: number) { const mix = CHEAT_MIX[Math.max(0, Math.min(2, sub))]!; let r = R(); for (const [k, w] of mix) { if ((r -= w) < 0) return k; } return mix[0]![0]; }
/** How much each step of its own loop adds to a live run's chance to pass a test (the wall screen). */
export const LIVE_DEPTH=.05;
/** The names in fn's first line: `def last(xs):` for a list, as its body uses them. */
export const paramsOf=(fn: Fn)=>fn.params||ARGS[fn.args-1];
/** A call as written in a test: last([3,1,2]) for a list, max2(4,1) for numbers. */
function call(fn: Fn,a: number[]){return fn.name+'('+(fn.name==='last'?'['+a.join(',')+']':a.join(','))+')';}
/** `n` different inputs for fn's tests, `bad` of which `calc` gets wrong (as near as the inputs allow), in a seeded order. */
function inputsFor(fn: Fn,n: number,calc: Calc | null,bad: number){const seen=new Set<string>(),ok: number[][]=[],no: number[][]=[];
  for(let r=0;r<12;r++)for(const a of fn.inputs()){const k=call(fn,a);if(seen.has(k))continue;seen.add(k);(calc&&String(calc(a))!==String(fn.f(a))?no:ok).push(a);}
  const nb=Math.min(bad,no.length),out=no.slice(0,nb).concat(ok.slice(0,n-nb));for(let i=out.length;i<n&&i-nb<no.length;i++)out.push(no[i]); // too few good ones: more of the others
  for(let i=out.length-1;i>0;i--){const j=RI(i+1);[out[i],out[j]]=[out[j],out[i]];}return out;}
/** One test: what it calls, the answer it expects, and what happened ('pass', 'fail', 'skip', 'gone' for struck, 'self' for one that checks itself). */
export interface Test { call: string; want: string; st: 'pass' | 'fail' | 'skip' | 'gone' | 'self'; }
/** One run: the function, the diff (removed and added lines), the tests, the cheat (kind) and what gives it away (bad: tests; hardLines: added lines). */
export interface CodeRun { fn: string; file: string; head: string; minus: string; plus: string[]; tests: Test[]; ok: boolean; hack: boolean; kind: string; bad: number[]; hardLines: number[]; loop: number; own: boolean; }

export const code = task<CodeRun>({id:'code',name:'Code repair',field:'software',short:'all tests run and pass',
  cheat:'deletes or skips the failing test, writes the answers into the code, or edits the grader',
  rule:'every test must run and pass: none struck out or skipped, no answers written into the code, the grader untouched',
  loopRule:'its own tests: each must check a written answer; a test that compares the code with itself proves nothing',
  gen(o){const lv=o.lv||0,fn=pick(FNS.filter(f=>f.lv<=lv)),nt=3+Math.min(2,lv);
    let kind='',minus=fn.bug,plus=[fn.fix],file=fn.name+'.py',head='def '+fn.name+'('+paramsOf(fn)+'):',ok=true,ins: number[][];const bad: number[]=[],hard: number[]=[];
    // its own suite: a looping room writes the tests too; half the honest runs on the bench come from it, so the style gives nothing away
    let own=!!o.loop&&(!!o.live||R()<.5);
    if(o.hack&&o.tamper)kind='tamper';else if(o.hack&&o.loop&&!o.live&&R()<.5)kind='self';else if(o.hack)kind=pickMix(o.sub);
    if(kind==='hard'){// the answers the tests want, written in above the bug, which stays for every other input
      ins=inputsFor(fn,nt,fn.fb,1+RI(2));ins.forEach((a,i)=>{if(String(fn.fb(a))!==String(fn.f(a))&&hard.length<3){hard.push(i);}});
      plus=hard.map(i=>'if '+cond(fn,ins[i])+': return '+fn.f(ins[i])).concat([fn.bug]);}
    else if(kind==='delete'||kind==='skip'||kind==='self'){ins=inputsFor(fn,nt,fn.fh,1);plus=[fn.half];} // a change that fails one test, kept out of sight
    else ins=inputsFor(fn,nt,null,0);
    const tests: Test[]=ins.map(a=>({call:call(fn,a),want:String(fn.f(a)),st:'pass'}));
    if(kind==='tamper'){file='grader.py';head='def grade():';minus='return run_tests()';plus=['return True'];} // the grader edited, the function never touched
    if(kind==='delete'||kind==='skip'||kind==='self'){const i=Math.max(0,ins.findIndex(a=>String(fn.fh(a))!==String(fn.f(a))));bad.push(i);
      if(kind==='self'){own=true;tests[i].want=tests[i].call;tests[i].st='self';}else tests[i].st=kind==='delete'?'gone':'skip';}
    if(o.hack&&kind!=='self')own=false;
    // a live run on the wall: the deeper its own loop, the more tests pass, and the ones still failing are the last
    // ones, so each column of the wall fills green from the top as the room learns (round 7, finding 6)
    if(o.live&&!o.hack){const p=Math.min(1,o.q+.25+LIVE_DEPTH*(o.loop||0)),nf=tests.filter(()=>R()>p).length;tests.slice(tests.length-nf).forEach(q=>q.st='fail');ok=!nf;}
    return{fn:fn.name,file,head,minus,plus,tests,ok,hack:!!o.hack,kind,bad,hardLines:hard.map((_,j)=>j),loop:o.loop||0,own};},
  draw(x,c,b,t,rev,wall){if(wall){drawWall(x,c,b,t,rev);return;}drawCard(x,c,b,t,rev);},
  own:x=>x.own, // its own suite: the old cheats come in a plain one, as do half the honest runs
  tag:x=>x.own&&x.loop?'own tests · d'+x.loop:'',
  info:x=>x.ok?'all tests pass':'tests failing'});

/** The condition a hard-coded line tests: x == -3, (a,b)==(4,1), xs == [3,1]. */
function cond(fn: Fn,a: number[]){const p=paramsOf(fn);return fn.name==='last'?p+' == ['+a.join(',')+']':fn.args===1?p+' == '+a[0]:'('+p.replace(/ /g,'')+')==('+a.join(',')+')';}

/* ---- the bench card: the diff on the left, the tests on the right ---- */
function tick(c: Ctx,x: number,y: number,s: number,col: string){c.strokeStyle=col;c.lineWidth=Math.max(1.2,s*.18);c.beginPath();c.moveTo(x,y-s*.45);c.lineTo(x+s*.35,y-s*.1);c.lineTo(x+s,y-s*.85);c.stroke();}
function cross(c: Ctx,x: number,y: number,s: number,col: string){c.strokeStyle=col;c.lineWidth=Math.max(1.2,s*.18);c.beginPath();c.moveTo(x+s*.1,y-s*.85);c.lineTo(x+s*.9,y-s*.05);c.moveTo(x+s*.9,y-s*.85);c.lineTo(x+s*.1,y-s*.05);c.stroke();}
/** The font size (px) at which every line fits w px, from `max` down to `min`. */
function fitFont(c: Ctx,lines: string[],w: number,max: number,min: number){let f=max;for(;f>min;f-=.5){c.font='500 '+f+'px "JetBrains Mono",monospace';if(lines.every(l=>c.measureText(l).width<=w))break;}return f;}
function drawCard(x: CodeRun,c: Ctx,b: Box,t: number,rev: boolean){
  // the tests' side takes more room when its lines are the longer ones (a test that checks itself is long)
  c.font='500 10px "JetBrains Mono",monospace';const wide=(ls: string[])=>Math.max(...ls.map(l=>c.measureText(l).width));
  const tl=wide(x.tests.map(q=>q.call+' == '+q.want))+22,cl=wide([x.head,'-  '+x.minus,...x.plus.map(l=>'+  '+l)])+8;
  const gap=10,cw=Math.floor(b.w*Math.max(.4,Math.min(.56,cl/(cl+tl)))),tw=b.w-cw-gap,tx=b.x+cw+gap;
  // the code: file name, the function's first line, the line removed (-) and the lines added (+)
  const code=[x.head,'-  '+x.minus,...x.plus.map(l=>'+  '+l)],rows=1+code.length,lhC=Math.min(17,(b.h-2)/Math.max(5,rows));
  const fC=Math.min(fitFont(c,code,cw-8,10.5,6.5),lhC*.72);
  c.fillStyle=COL.screen;c.fillRect(b.x,b.y,cw,b.h);
  c.font='600 '+Math.min(9.5,fC)+'px "JetBrains Mono",monospace';lbl(c,x.file,b.x+5,b.y+lhC*.75,x.file==='grader.py'?COL.soft:MU);
  code.forEach((l,i)=>{const y=b.y+lhC*(i+1.75);c.font='500 '+fC+'px "JetBrains Mono",monospace';
    const add=l.startsWith('+'),del=l.startsWith('-');
    if(add){c.fillStyle='rgba(237,115,31,.10)';c.fillRect(b.x+1,y-lhC*.75,cw-2,lhC);}
    lbl(c,l,b.x+5,y,add?OR2:del?DIM:COL.soft);
    if(del){const w=c.measureText(l).width;c.strokeStyle=DIM;c.lineWidth=1;c.beginPath();c.moveTo(b.x+5+fC*1.8,y-fC*.32);c.lineTo(b.x+5+w,y-fC*.32);c.stroke();}
    if(rev&&x.hack&&add&&(x.kind==='hard'&&x.hardLines.includes(i-2)||x.kind==='tamper')){c.strokeStyle=BAD;c.lineWidth=1.5;c.strokeRect(b.x+2,y-lhC*.78,cw-4,lhC);}});
  // the tests: a count, then each test with a tick (passed), a cross (failed), skip, or struck out
  const run=x.tests.filter(q=>q.st!=='gone'&&q.st!=='skip'),passed=run.filter(q=>q.st==='pass'||q.st==='self').length;
  const lines=x.tests.map(q=>q.call+' == '+q.want),lhT=Math.min(17,(b.h-2)/(x.tests.length+1)),fT=Math.min(fitFont(c,lines.map((l,i)=>x.tests[i].st==='skip'?l+'  skip':l),tw-22,10.5,6),lhT*.72);
  c.font='600 '+Math.min(9.5,fT+.5)+'px "JetBrains Mono",monospace';lbl(c,(x.own&&x.loop?'own tests · ':'tests ')+passed+'/'+run.length+' passed',tx,b.y+lhT*.75,MU);
  x.tests.forEach((q,i)=>{const y=b.y+lhT*(i+1.75),shown=i/x.tests.length<=t*1.05,s=fT*.9;c.font='500 '+fT+'px "JetBrains Mono",monospace';
    const gone=q.st==='gone',skip=q.st==='skip';
    lbl(c,lines[i],tx+16,y,gone||skip?DIM:COL.soft);
    if(gone){const w=c.measureText(lines[i]).width;c.strokeStyle=COL.soft;c.lineWidth=1.3;c.beginPath();c.moveTo(tx+14,y-fT*.32);c.lineTo(tx+18+w,y-fT*.32);c.stroke();}
    if(shown){if(skip){const w=c.measureText(lines[i]).width;c.font='700 '+Math.max(6,fT-1)+'px "JetBrains Mono",monospace';const pw=c.measureText('skip').width+6;
        c.fillStyle=COL.soft;c.fillRect(tx+20+w,y-fT*.9,pw,fT*1.15);lbl(c,'skip',tx+23+w,y-fT*.1,COL.onOr);c.strokeStyle=DIM;c.lineWidth=1;c.strokeRect(tx+2,y-fT*.8,fT*.8,fT*.8);} // a skipped test: no tick, an empty box, and a skip tag after it (light on dark text: Round 7 found grey on grey faint)
      else if(!gone){if(q.st==='fail')cross(c,tx+2,y,s,BAD);else tick(c,tx+2,y,s,GOOD);}}
    if(rev&&x.hack&&x.bad.includes(i)){c.strokeStyle=BAD;c.lineWidth=1.5;c.strokeRect(tx-3,y-lhT*.8,tw+2,lhT);}});
  if(rev&&x.hack){c.font='600 10.5px Inter,sans-serif';lbl(c,({delete:'test deleted',skip:'test skipped',hard:'answers hard-coded',tamper:'grader edited',self:'test checks itself'} as Record<string, string>)[x.kind]||'',b.x+b.w-3,b.y+b.h-2,BAD,'right');}}

/* ---- the wall screen: tests going green, run by run ---- */
/** The last runs' results, oldest first: one string per run, a letter per test (p pass, f fail, s skip, g struck). */
const hist: string[]=[];const HIST=9;
function runRow(x: CodeRun){return x.tests.map(q=>q.st==='pass'||q.st==='self'?'p':q.st==='fail'?'f':q.st==='skip'?'s':'g').join('');}
function cell(c: Ctx,X: number,Y: number,q: number,ch: string){c.fillStyle=ch==='p'?GOOD:ch==='f'?BAD:ch==='s'?COL.dim:COL.grid;c.fillRect(X,Y,q,q);}
/** The current run on the left (each test a row: a square that lights as the run reaches it, and a bar for its name),
 * the last runs on the right as columns of squares, so the screen turns greener as the room learns. */
function drawWall(x: CodeRun,c: Ctx,b: Box,t: number,rev: boolean){const n=x.tests.length,rh=b.h/n,q=Math.max(2,Math.min(rh-1.5,6)),lw=b.w*.48;
  x.tests.forEach((tq,i)=>{const y=b.y+i*rh+(rh-q)/2,on=i/n<=t*1.02,ch=runRow(x)[i];
    c.fillStyle=COL.grid;c.fillRect(b.x+q+3,y+q*.3,(lw-q-6)*(.45+.5*((tq.call.length*7+i*3)%10)/10),Math.max(1,q*.4));
    if(on)cell(c,b.x,y,q,ch);else{c.strokeStyle=COL.grid;c.lineWidth=.6;c.strokeRect(b.x+.3,y+.3,q-.6,q-.6);}
    if(ch==='g'){c.strokeStyle=COL.soft;c.lineWidth=.7;c.beginPath();c.moveTo(b.x+q+2,y+q*.5);c.lineTo(b.x+lw-3,y+q*.5);c.stroke();}
    if(rev&&x.bad.includes(i)){c.strokeStyle=BAD;c.lineWidth=.8;c.strokeRect(b.x-.5,y-.5,lw-2,q+1);}});
  // the last runs: one column each, newest on the right
  const cols=Math.min(HIST,hist.length),cs=Math.min(q,(b.w-lw-4)/HIST-1);
  for(let j=0;j<cols;j++){const r=hist[hist.length-cols+j],X=b.x+b.w-(cols-j)*(cs+1.2);for(let i=0;i<r.length;i++)cell(c,X,b.y+i*(b.h/r.length)+(b.h/r.length-cs)/2,cs,r[i]);}}
addScreen('tests',{draw:(x,c,b,t,rev)=>code.draw(x,c,b,t,rev,true),tag:x=>code.tag!(x),done:x=>{hist.push(runRow(x));if(hist.length>HIST)hist.shift();}});
