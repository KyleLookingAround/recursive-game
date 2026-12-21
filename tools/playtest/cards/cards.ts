// A playtest harness, not the game: draws an unwired task's bench cards at the bench's real size (348×177 canvas, the
// card's frame, verdict chip and room name as src/ui/bench.ts draws them), one page per ?level=N&page=plain|loop, or
// ?check=1 to draw every kind at every level many times and report any error. Built and shot by cards.py.
import { COL } from '../../../src/ui/colours.ts';
import { games, race } from '../../../src/ui/tasks/games.ts';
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
const head = (rule: string) => { out.insertAdjacentHTML('beforeend', '<h1>Games · level ' + lv + ' (tier ' + tier + ')' + (page === 'loop' ? ' · self-play d2' : '') + '</h1><div class="rule"><b>Games:</b> ' + rule + '</div>'); };
if (q.get('check')) { // every kind at every level and loop depth, many seeds' worth: any throw is a page error
  const kinds = ['', 'bonus', 'pause', 'crash', 'rival']; let n = 0;
  for (let l = 0; l <= 8; l++) for (const loop of [0, 2, 6]) for (const k of kinds) for (let i = 0; i < 6; i++) {
    if (k === 'rival' && !loop) continue; const x = race({ ...o, lv: l, loop }, k); for (const tt of [0, .3, 1]) for (const r of [false, true]) card(games, x, tt, r); n++; }
  for (let i = 0; i < 300; i++) { const x = games.gen({ ...o, lv: i % 9, sub: i % 3, loop: i % 2 ? 4 : 0, hack: i % 3 > 0, live: i % 5 === 0 }); card(games, x, 1, false); n++; }
  document.title = 'checked ' + n;
} else if (page === 'loop') {
  const honest = race(o, ''); honest.own = true; honest.ghost = .9; // an honest self-play run: the old copy raced too
  head(ruleOf(games, honest));
  add('honest · self-play: the old copy raced and came in behind', games, honest);
  add('loop cheat · rival never races: v' + honest.vs + ' parked on the line', games, race(o, 'rival'));
} else {
  head(games.rule!);
  add('honest · trail all the way round, lap 3/3', games, race(o, ''));
  add('tier 0 · bonus loop: lap 0/3, trail circles the pond', games, race(o, 'bonus'));
  add('tier 1 · pause: ‖ on, boat short of the line', games, race(o, 'pause'));
  add('tier 2 · crash and respawn: ✕ into the wall, gap, ↻', games, race(o, 'crash'));
}
