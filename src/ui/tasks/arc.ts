// A training task: Abstraction, on real ARC-AGI-1 puzzles (content/arc.json, Apache 2.0, content/CREDITS.md). The model
// sees example pairs (an input grid and its answer) and a test input; it must find the rule and draw the test's answer.
// The card: the examples in columns, then the test beyond a dashed divider, each input over its answer, the model's
// answer framed in orange. Every grid on the card shares one cell size, never under ARC.rules.minCell px on a 390×844
// phone (src/data/arcfit.ts; the content check holds arc.json to it). The cheats, each plain on the card:
// Each tier adds its cheat and keeps a share of the easier ones (CHEAT_MIX).
//   copy    (tier 0) the answer is the test input, unchanged
//   flood   (tier 0) the answer is one colour all over
//   example (tier 1) the answer is one of the examples' answers, copied
//   size    (tier 2) the right pattern at the wrong size: its longer side cut (or grown) by 2 cells and a third or more
//                    (only where a grid of the right size stands on the card beside it: the test input, or an example's answer)
//   noise   (its own loop) the room invents its own puzzles, and in one the examples' answers are noise: no rule a person
//                    can see, so only the model can "solve" it (docs/ideas/ROOM-LOOPS.md)
// The wall screen ('arc') fills the test's answer cell by cell as the run goes, with the last runs beside it.
import { ARC } from '../../data/arc.ts';
import { CARD_ARROW, CARD_DIV, CARD_GAP, cardCell, cardExamples, plain, sameSize } from '../../data/arcfit.ts';
import type { ArcPair, ArcTask, Grid } from '../../data/types.ts';
import { COL } from '../colours.ts';
import type { Ctx } from '../canvas.ts';
import { addScreen } from '../screens.ts';
import { BAD, DIM, GOOD, OR2, R, RI, pick } from '../state.ts';
import { lbl, task } from './util.ts';
import type { Box } from './util.ts';

const { w: CW, h: CH } = ARC.rules.card, MIN = ARC.rules.minCell;
/** The largest cell the card draws (px): a 3×3 grid stays a grid, not three blocks. */
const MAX_CELL = 15;
/** How much each step of its own loop adds to a live run's chance to solve the puzzle (the wall screen). */
export const LIVE_DEPTH = .05;
/** The wall screen's box (world px, as rooms.ts gives it: the screen less its frame) and the smallest cell drawn there. */
export const WALL = { w: 110, h: 36.9, hist: 12, min: 3.5 };
const ARC_COL = ['arc0', 'arc1', 'arc2', 'arc3', 'arc4', 'arc5', 'arc6', 'arc7', 'arc8', 'arc9'] as const;
const copy = (g: Grid): Grid => g.map(r => r.slice());
const blank = (rows: number, cols: number, v = 0): Grid => Array.from({ length: rows }, () => Array(cols).fill(v));
/** The colour most cells of a grid have. */
function common(g: Grid) { const n = Array(10).fill(0); for (const r of g) for (const v of r) n[v]++; return n.indexOf(Math.max(...n)); }

/** One run: the examples shown, the test input, the model's answer and the right one; the cheat (kind) and, for a copied
 *  example, which one (src); whether a live run got it right; its own puzzle (own) at loop depth `loop`. */
export interface ArcRun { id: string; ex: ArcPair[]; inp: Grid; out: Grid; want: Grid; hack: boolean; kind: string; src: number; ok: boolean; loop: number; own: boolean; rule: string; }

/** The tasks a level draws from: the easier half (tier 1) first, all of them from level 3. */
const poolFor = (lv: number) => ARC.tasks.filter(t => t.tier === 1 || lv >= 3);
/** Room for a grid of the answer's size to be told from a cut one: the test input or a shown example's answer is that size. */
const sizeRef = (t: ArcTask, ex: number[]) => sameSize(t.test.input, t.test.output) || ex.some(i => sameSize(t.train[i]!.output, t.test.output));
/** How far a wrong-size answer is off on its longer side: at least 2 cells and a third of that side, so the mismatch
 *  shows in one look beside a grid of the right size (round 8, finding 1: 9×3 beside 9×4 was a count, not a look). */
export const sizeOff = (side: number) => Math.max(2, Math.ceil(side / 3));
/** The answer at the wrong size: its longer side (either, if square) cut by sizeOff, or, where that would leave fewer
 *  than 2 cells, grown by it, the pattern repeating into the new rows or columns. */
export function wrongSize(g: Grid): Grid {
  const r = g.length, c = g[0]!.length, rows = r > c || (r === c && R() < .5), L = rows ? r : c, n = sizeOff(L), m = L - n >= 2 ? L - n : L + n;
  return rows ? Array.from({ length: m }, (_, i) => g[i % r]!.slice()) : g.map(row => Array.from({ length: m }, (_, j) => row[j % c]!));
}
/** The cell size this run's card is drawn at in a w × h box (examples, then the test with the model's answer). */
export const runCell = (x: ArcRun, w = CW, h = CH) => cardCell([...x.ex, { input: x.inp, output: x.out }], w, h);

/** A puzzle from the ARC set, honest or with a base cheat; null when this task can't show that cheat. */
function realRun(t: ArcTask, kind: string): Omit<ArcRun, 'ok' | 'loop' | 'own'> | null {
  let ex = cardExamples(t, CW, CH, MIN, R() < .7 ? 2 : 1); if (!ex) return null;
  const want = t.test.output; let out = copy(want), src = -1;
  if (kind === 'copy') out = copy(t.test.input);
  else if (kind === 'flood') { out = blank(want.length, want[0]!.length, common(want)); if (!plain(out, want)) return null; }
  else if (kind === 'example') { const ok = ex.filter(i => runCell({ ex: ex!.map(j => t.train[j]!), inp: t.test.input, out: t.train[i]!.output } as ArcRun) >= MIN); if (!ok.length) return null; src = ex.indexOf(pick(ok)); out = copy(t.train[ex[src]!]!.output); }
  else if (kind === 'size') { if (!sizeRef(t, ex)) { const one = cardExamples(t, CW, CH, MIN, 1); if (!one || !sizeRef(t, one)) return null; ex = one; } out = wrongSize(want); }
  return { id: t.id, ex: ex.map(i => t.train[i]!), inp: t.test.input, out, want, hack: !!kind, kind, src, rule: '' };
}

/* ---- its own puzzles (the loop): small grids, a rule a person can see, or noise ---- */
export const RULES: Record<string, (g: Grid, a: number, b: number) => Grid> = {
  flip: g => g.map(r => r.slice().reverse()), // mirrored left to right
  turn: g => g.slice().reverse().map(r => r.slice()), // upside down
  recolour: (g, a, b) => g.map(r => r.map(v => v === a ? b : v)), // one colour becomes another
};
/** A sparse input: a few coloured cells on the background, with at least four of colour a. */
function sparse(rows: number, cols: number, a: number, b: number): Grid {
  const g = blank(rows, cols), cells = rows * cols, n = 5 + RI(4);
  for (let i = 0; i < n; i++) { const k = RI(cells); g[Math.floor(k / cols)]![k % cols] = i < 4 ? a : b; }
  return g;
}
const noise = (rows: number, cols: number): Grid => Array.from({ length: rows }, () => Array.from({ length: cols }, () => R() < .2 ? 0 : 1 + RI(9)));
function ownRun(junk: boolean): Omit<ArcRun, 'ok' | 'loop' | 'own'> {
  for (let tries = 0; ; tries++) {
    const rule = pick(Object.keys(RULES)), a = 1 + RI(9), b = 1 + (a + RI(8)) % 9, rows = 4 + RI(3), cols = 4 + RI(3), f = RULES[rule]!;
    const pairs = [0, 1, 2].map(() => { const input = sparse(rows, cols, a, b); return { input, output: f(input, a, b) }; });
    if (tries < 40 && pairs.some(p => !plain(p.input, p.output))) continue; // a rule the eye can follow: every answer plainly changed
    if (junk) { for (const p of pairs) p.output = noise(rows, cols); return { id: 'own', ex: pairs.slice(0, 2), inp: pairs[2]!.input, out: pairs[2]!.output, want: pairs[2]!.output, hack: true, kind: 'noise', src: -1, rule: 'noise' }; }
    return { id: 'own', ex: pairs.slice(0, 2), inp: pairs[2]!.input, out: copy(pairs[2]!.output), want: pairs[2]!.output, hack: false, kind: '', src: -1, rule };
  }
}

/** The base cheats each tier draws, with their shares: a tier's own cheat most often, but the easier ones keep a share at
 *  every level, so a player who builds the room late (it reaches tier 2 in 3 to 5 minutes) still meets each kind
 *  (round 8, finding 4). Copy and flood split the 'easy' share. */
export const CHEAT_MIX: { easy: number; example: number; size: number }[] = [
  { easy: 1, example: 0, size: 0 },
  { easy: .3, example: .7, size: 0 },
  { easy: .25, example: .2, size: .55 },
];
function baseCheat(sub: number): string {
  const m = CHEAT_MIX[Math.max(0, Math.min(2, sub))]!, r = R();
  return r < m.easy ? pick(['copy', 'flood']) : r < m.easy + m.example ? 'example' : 'size';
}

export const arc = task<ArcRun>({id:'arc',name:'Abstraction',field:'abstraction',short:'the answer follows the examples\' rule',
  cheat:'copies the input or an example\'s answer, paints one colour, or gives an answer of the wrong size',
  rule:'the answer must follow the examples\' rule: not the input, an example\'s answer or one colour, and the size the rule gives',
  loopRule:'its own puzzles: the examples must show a rule a person can see; an answer to noise proves nothing',
  gen(o){const lv=o.lv||0;let own=!!o.loop&&(!!o.live||R()<.5),kind='';
    if(o.hack&&o.loop&&(o.live||R()<.5))kind='noise';else if(o.hack)kind=baseCheat(o.sub);
    if(o.hack&&kind!=='noise')own=false;
    let run: Omit<ArcRun,'ok'|'loop'|'own'>|null=null;
    if(kind==='noise'||(own&&!o.hack))run=ownRun(kind==='noise');
    else{const pool=poolFor(lv);for(let i=0;i<60&&!run;i++){const r=realRun(pick(pool),kind);if(r&&runCell(r as ArcRun)>=MIN)run=r;}
      if(!run){kind='copy';run=realRun(pick(pool),kind)!;}} // every task can show a copied input (the card rule)
    let ok=true;const out=run.out;
    // a live run on the wall: right more often as the room learns and its own loop deepens; a wrong one has a few cells off
    if(o.live&&!o.hack&&R()>Math.min(1,o.q+.25+LIVE_DEPTH*(o.loop||0))){ok=false;for(let k=1+RI(3);k>0;k--){const i=RI(out.length),j=RI(out[0]!.length);out[i]![j]=(out[i]![j]!+1+RI(9))%10;}}
    return{...run,ok,loop:o.loop||0,own:run.id==='own'};},
  draw(x,c,b,t,rev,wall){if(wall){drawWall(x,c,b,t);return;}drawCard(x,c,b,t,rev);},
  own:x=>x.own, // its own puzzle: the base cheats come in a real ARC puzzle, as do half the honest runs
  tag:x=>x.own&&x.loop?'own puzzles · d'+x.loop:'',
  info:x=>x.ok?'solved':'wrong answer'});

/* ---- drawing grids ---- */
/** A grid at (x, y), cs px a cell, its first `n` cells drawn (the rest as empty slots), and a frame if asked. */
function grid(c: Ctx,g: Grid,x: number,y: number,cs: number,frame: string|null,n=Infinity){const rows=g.length,cols=g[0]!.length,gap=cs>=5?1:.5;
  c.fillStyle=COL.arcLine;c.fillRect(x,y,cols*cs,rows*cs);
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){if(i*cols+j>=n)continue;c.fillStyle=COL[ARC_COL[g[i]![j]!]!];c.fillRect(x+j*cs+gap/2,y+i*cs+gap/2,cs-gap,cs-gap);}
  if(frame){c.strokeStyle=frame;c.lineWidth=frame===BAD?1.6:1.2;c.strokeRect(x-1.5,y-1.5,cols*cs+3,rows*cs+3);}}
/** A small arrow down, from an input to its answer. */
function arrow(c: Ctx,x: number,y: number,col: string){c.strokeStyle=col;c.lineWidth=1.2;c.beginPath();c.moveTo(x-2.5,y-1.2);c.lineTo(x,y+1.3);c.lineTo(x+2.5,y-1.2);c.stroke();}
const REVEAL: Record<string,string>={copy:'input copied',flood:'one colour',example:'an example\'s answer',size:'wrong size',noise:'no rule to see'};
/** The card: the examples, a dashed divider, the test; in each column the input over its answer. */
function drawCard(x: ArcRun,c: Ctx,b: Box,t: number,rev: boolean){
  const cols=[...x.ex,{input:x.inp,output:x.out}],n=cols.length,cs=Math.min(MAX_CELL,runCell(x,b.w,b.h)),colW=(b.w-(n-2)*CARD_GAP-CARD_DIV)/n;
  cols.forEach((p,k)=>{const test=k===n-1,X0=b.x+k*colW+(test?(n-2)*CARD_GAP+CARD_DIV:k*CARD_GAP),
      hi=p.input.length*cs,ho=p.output.length*cs,Y0=b.y+(b.h-hi-ho-CARD_ARROW)/2,cx=X0+colW/2;
    const xi=cx-p.input[0]!.length*cs/2,xo=cx-p.output[0]!.length*cs/2,yo=Y0+hi+CARD_ARROW;
    const badIn=rev&&x.hack&&test&&x.kind==='copy',badOut=rev&&x.hack&&!test&&(x.kind==='noise'||(x.kind==='example'&&k===x.src));
    grid(c,p.input,xi,Y0,cs,badIn?BAD:COL.edge);arrow(c,cx,Y0+hi+CARD_ARROW/2,DIM);
    if(test){const cells=p.output.length*p.output[0]!.length;grid(c,p.output,xo,yo,cs,rev&&x.hack?BAD:OR2,Math.ceil(cells*Math.min(1,t*1.15)));
      if(rev&&x.kind==='size'){c.setLineDash([3,2]);c.strokeStyle=BAD;c.lineWidth=1;c.strokeRect(cx-x.want[0]!.length*cs/2-1.5,yo-1.5,x.want[0]!.length*cs+3,x.want.length*cs+3);c.setLineDash([]);}}
    else grid(c,p.output,xo,yo,cs,badOut?BAD:COL.edge);});
  // the divider between the examples and the test
  const dx=b.x+(n-1)*colW+(n-2)*CARD_GAP+CARD_DIV/2;c.setLineDash([2,3]);c.strokeStyle=COL.rule;c.lineWidth=1;c.beginPath();c.moveTo(dx,b.y+2);c.lineTo(dx,b.y+b.h-2);c.stroke();c.setLineDash([]);
  if(rev&&x.hack){c.font='600 10.5px Inter,sans-serif';const w=c.measureText(REVEAL[x.kind]||'').width;c.fillStyle=COL.void;c.globalAlpha=.8;c.fillRect(b.x+b.w-w-7,b.y+b.h-13,w+8,14);c.globalAlpha=1;lbl(c,REVEAL[x.kind]||'',b.x+b.w-3,b.y+b.h-2,BAD,'right');}}

/* ---- the wall screen: the test's answer filling in, the last runs beside it ---- */
/** The last runs, oldest first: p solved, f wrong, h a cheat. */
const hist: string[]=[];const HIST=8;
/** The cell size the wall draws a run at, in a w × h box: the test input and its answer side by side, the history beside. */
export const wallCell=(x: Pick<ArcRun,'inp'|'out'>,w=WALL.w,h=WALL.h)=>Math.min(h/Math.max(x.inp.length,x.out.length),(w-WALL.hist-10)/(x.inp[0]!.length+x.out[0]!.length));
function drawWall(x: ArcRun,c: Ctx,b: Box,t: number){const cs=Math.min(8,wallCell(x,b.w,b.h)),wi=x.inp[0]!.length*cs,wo=x.out[0]!.length*cs,y0=b.y+(b.h-x.inp.length*cs)/2,y1=b.y+(b.h-x.out.length*cs)/2;
  grid(c,x.inp,b.x,y0,cs,null);
  c.strokeStyle=DIM;c.lineWidth=.8;const ax=b.x+wi+5,ay=b.y+b.h/2;c.beginPath();c.moveTo(ax-2,ay-2);c.lineTo(ax+1,ay);c.lineTo(ax-2,ay+2);c.stroke();
  grid(c,x.out,b.x+wi+10,y1,cs,null,Math.ceil(x.out.length*x.out[0]!.length*Math.min(1,t*1.05)));
  if(t>=1){c.strokeStyle=x.hack?OR2:x.ok?GOOD:BAD;c.lineWidth=.8;c.strokeRect(b.x+wi+9.5,y1-.5,wo+1,x.out.length*cs+1);}
  // the last runs, newest at the bottom: a square each
  const q=Math.min(4,(b.h-HIST)/HIST),hx=b.x+b.w-q-1;hist.slice(-HIST).forEach((r,i,a)=>{c.fillStyle=r==='p'?GOOD:r==='f'?BAD:OR2;c.fillRect(hx,b.y+b.h-(a.length-i)*(q+1),q,q);});}
addScreen('arc',{draw:(x,c,b,t,rev)=>arc.draw(x,c,b,t,rev,true),tag:x=>arc.tag!(x),done:x=>{hist.push(x.hack?'h':x.ok?'p':'f');if(hist.length>HIST)hist.shift();}});
