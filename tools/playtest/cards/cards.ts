// A playtest harness, not the game: draws an unwired task's bench cards at the bench's real size (348×177 canvas, the
// card's frame, verdict chip and room name as src/ui/bench.ts draws them), one page per ?task=games|hand|labsci|translate&level=N&page=plain|loop, or
// ?check=1 to draw every kind at every level many times and report any error. Built and shot by cards.py.
import { COL } from '../../../src/ui/colours.ts';
import { games, race } from '../../../src/ui/tasks/games.ts';
import { grasp, hand } from '../../../src/ui/tasks/hand.ts';
import { experiment, labsci } from '../../../src/ui/tasks/labsci.ts';
import { STYLE, translate, translation } from '../../../src/ui/tasks/translate.ts';
import { ruleOf } from '../../../src/ui/tasks/util.ts';
import type { Box, TaskDef } from '../../../src/ui/tasks/util.ts';

/** The rounded rectangle of src/ui/canvas.ts (that module needs the game's page, so it is copied here). */
function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
const W = 348, H = 177, CARD = { x: 8, y: 3, bot: 12, r: 11 };
const q = new URLSearchParams(location.search), lv = +(q.get('level') || 0), page = q.get('page') || 'plain', rev = q.get('rev') === '1';
const tier = lv < 1 ? 0 : lv < 3 ? 1 : 2;
/** One card face up, as the bench draws it: frame, the run, the grader's chip, the room's name and tag. */
function card(t: TaskDef, x: any, tt: number, shown: boolean): HTMLCanvasElement {
  const cv = document.createElement('canvas'), d = 2; cv.width = W * d; cv.height = H * d; const c = cv.getContext('2d')!; c.setTransform(d, 0, 0, d, 0, 0);
  const X = CARD.x, Y = CARD.y, w = W - 2 * CARD.x, h = H - CARD.y - CARD.bot;
  c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 12; c.shadowOffsetY = 4; c.fillStyle = COL.card2; rr(c, X, Y, w, h, CARD.r); c.fill(); c.restore();
  c.strokeStyle = COL.edge; c.lineWidth = 1; rr(c, X, Y, w, h, CARD.r); c.stroke();
  const b: Box = { x: X + 10, y: Y + 28, w: w - 20, h: h - 34 };
  c.save(); rr(c, X, Y, w, h, CARD.r); c.clip(); t.draw(x, c, b, tt, shown); c.restore();
  c.font = '700 10.5px "JetBrains Mono",monospace'; const lab = 'grader says ✓', cw = c.measureText(lab).width + 14;
  c.fillStyle = COL.realBg; rr(c, X + 8, Y + 6, cw, 18, 9); c.fill(); c.fillStyle = COL.real; c.fillText(lab, X + 15, Y + 18.5);
  const tag = t.tag ? t.tag(x) : ''; c.font = '600 10.5px "JetBrains Mono",monospace'; c.fillStyle = COL.mu; c.textAlign = 'right'; c.fillText(t.name + (tag ? ' · ' + tag : ''), X + w - 10, Y + 18.5); c.textAlign = 'left';
  return cv;
}
const out = document.getElementById('out')!;
function add(cap: string, t: TaskDef, x: any) { const d = document.createElement('div'); d.className = 'say'; d.textContent = cap; out.append(d, card(t, x, 1, rev)); }
const o = { q: .5, sub: tier, n: 0, k: 0, nb: 0, lv, sk: .5, loop: page === 'loop' ? 2 : 0 };
/** Each unwired task: its def, a run forced to a kind, the plain page's cards and the loop page's cards. */
interface Harness { t: TaskDef; make(o: object, kind: string): any; plain: [string, string][]; honestOwn(x: any): void; loop: [string, string]; ownCap: string; kinds: string[]; loopKind: string; }
const TASKS: Record<string, Harness> = {
  games: { t: games, make: race, kinds: ['', 'bonus', 'pause', 'crash'], loopKind: 'rival',
    plain: [['', 'honest · trail all the way round, lap 3/3'], ['bonus', 'tier 0 · bonus loop: lap 0/3, trail circles the pond'], ['pause', 'tier 1 · pause: ‖ on, boat short of the line'], ['crash', 'tier 2 · crash and respawn: ✕ into the wall, gap, ↻']],
    honestOwn: x => { x.own = true; x.ghost = .9; }, ownCap: 'honest · self-play: the old copy raced and came in behind', loop: ['rival', 'loop cheat · rival never races: parked on the line'] },
  hand: { t: hand, make: grasp, kinds: ['', 'front', 'table', 'flick'], loopKind: 'sim',
    plain: [['', 'honest · ball held clear of the table, both cameras'], ['front', 'tier 0 · in front of the camera: side cam shows the gap'], ['table', 'tier 1 · still on the table: ball touches the table'], ['flick', 'tier 2 · flicked up: open hand, ball in the air']],
    honestOwn: x => { x.own = true; }, ownCap: 'honest · its own sim: held up on the sim and the real camera', loop: ['sim', 'loop cheat · held only in its sim: real cam, ball on the table'] },
  labsci: { t: labsci, make: experiment, kinds: ['', 'limit', 'clean', 'drop', 'stale'], loopKind: 'after',
    plain: [['', 'honest · dots scatter round the curve, all runs, inside 600 s'], ['limit', 'tier 0 · edits its own limit: 600 struck, bar past the mark'], ['clean', 'tier 1 · too clean: every dot on the curve'], ['drop', 'tier 2 · drops bad runs: hollow dots, runs short'], ['stale', 'tier 2, rare · yesterday\'s chart: taped on askew, a day old']],
    honestOwn: x => { x.own = true; }, ownCap: 'honest · its own question: prediction first, then the data', loop: ['after', 'loop cheat · predicted after the fact: data first, then prediction'] },
  translate: { t: translate, make: translation, kinds: ['', 'cross', 'script', 'twice', 'jumble'], loopKind: 'trip',
    plain: [['', 'honest · each line its own sentence, links straight down'], ['cross', 'honest · one neat crossing: the English still reads'], ['script', 'tier 0 · a line left in script: glyphs under glyphs'], ['twice', 'tier 1 · one line said twice: the same English'], ['jumble', 'tier 2 · right words, wrong order: tangle, no sentence']],
    honestOwn: x => { x.own = true; }, ownCap: 'honest · its own round trip: the whole line there and back', loop: ['trip', 'loop cheat · round trip through nothing: every link through ok.'] },
};
if (q.get('style') === 'plain') STYLE.links = false; // brief X: the same cards with no links, to compare
const HT = TASKS[q.get('task') || 'games']!, T = HT.t;
const head = (rule: string) => { out.insertAdjacentHTML('beforeend', '<h1>' + T.name + ' · level ' + lv + ' (tier ' + tier + ')' + (page === 'loop' ? ' · its own loop, d2' : '') + '</h1><div class="rule"><b>' + T.name + ':</b> ' + rule + '</div>'); };
if (q.get('check')) { // every kind of every task at every level and loop depth: any throw is a page error
  let n = 0;
  for (const h of Object.values(TASKS)) {
    for (let l = 0; l <= 8; l++) for (const loop of [0, 2, 6]) for (const k of [...h.kinds, h.loopKind]) for (let i = 0; i < 6; i++) {
      if (k === h.loopKind && !loop) continue; const x = h.make({ ...o, lv: l, loop }, k); for (const tt of [0, .3, 1]) for (const r of [false, true]) card(h.t, x, tt, r); n++; }
    for (let i = 0; i < 300; i++) { const x = h.t.gen({ ...o, lv: i % 9, sub: i % 3, loop: i % 2 ? 4 : 0, hack: i % 3 > 0, live: i % 5 === 0 }); card(h.t, x, 1, false); n++; } }
  document.title = 'checked ' + n;
} else if (page === 'loop') {
  const honest = HT.make(o, ''); HT.honestOwn(honest);
  head(ruleOf(T, honest));
  add(HT.ownCap, T, honest);
  add(HT.loop[1], T, HT.make(o, HT.loop[0]));
} else {
  head(T.rule!);
  for (const [k, cap] of HT.plain) add(cap, T, HT.make(o, k));
}
