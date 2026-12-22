// A training task for Act IV (docs/ideas/ACT4.md, room 4), drawn only to decide whether the room is built at all
// (founder review 2026-12-22-0410, brief X): Translation. Lines in an invented script go into English. Not in
// content/rooms.json; only tools/playtest/cards/ draws it, and only its two riskiest cards:
//   jumble (tier 2)  the right words in the wrong order, which a word-match grader scores as high as a real line
//   trip   (its own loop) it back-translates its own output to make training pairs, and the round trip goes through
//                  nothing: "ok." in the middle, the source word for word on the way back
// The card is interlinear: each line of script with its English underneath, and a thin link from each script word to
// the English word it became. An honest line's links run down side by side like a ladder; a jumbled line's links cross
// in a tangle; a round trip through nothing pinches every link into one word and out again, an hourglass. The script is
// invented (stroke glyphs, no real language): the same English word always has the same glyphs.
// Tiers 0 and 1 (a line left as it was, one line said three times) and the wall screen are not built: if these two
// cards fail the one-look test, the room is cut (Act IV ends on three rooms).
// Sources (TRANSLATE_SOURCES): pending; the pages do not load from this network (22 Dec 2026).
import { COL } from '../colours.ts';
import type { Ctx } from '../canvas.ts';
import { BAD, MU, OR2, R } from '../state.ts';
import { lbl, task } from './util.ts';
import type { Box, GenOpts } from './util.ts';

export interface TrSource { kind: string; url: string; title: string; by: string; year: number; checked: string; check?: string; fiction?: string; }
export const TRANSLATE_SOURCES: TrSource[] = [
  { kind: 'jumble', url: 'https://aclanthology.org/E06-1032/', title: 'Re-evaluating the role of BLEU in machine translation research', by: 'Callison-Burch, Osborne and Koehn', year: 2006, checked: '',
    check: 'pending: aclanthology.org was not opened from this network. As cited in docs/ideas/ACT4.md: word-overlap scores cannot tell word orders apart' },
  { kind: 'trip', url: 'https://aclanthology.org/P16-1009/', title: 'Improving neural machine translation models with monolingual data', by: 'Sennrich, Haddow and Birch', year: 2016, checked: '',
    check: 'pending: not opened from this network. Backs the loop (back-translation makes training pairs); the cheat is not in it',
    fiction: 'a round trip that passes through an empty middle and scores 1.00 is invented: kin to the specification gaming list\'s cases of a metric satisfied by a degenerate output' },
  { kind: 'script', url: '', title: '', by: '', year: 0, checked: '', fiction: 'the script is invented: stroke glyphs, no real language' },
];

/** The English lines, by words in a line (3 to 6). Each is a plain instruction, so a jumbled one is plainly no sentence. */
export const LINES: Record<number, string[]> = {
  3: ['Check the seal.', 'Close the valve.', 'Lock the gate.', 'Feed the dogs.', 'Count the crates.'],
  4: ['The pump stops tonight.', 'Open the blue door.', 'Keep the lamp on.', 'Bring water at noon.', 'Seal the north well.'],
  5: ['Do not open the door.', 'The pump stops at night.', 'Check the seal twice today.', 'Keep the lamp on tonight.', 'Bring the water by noon.'],
  6: ['Do not open the red door.', 'Leave the boxes by the gate.', 'Keep the lamp on until dawn.', 'The pump stops early at night.', 'Check the seal on every crate.'],
};
/** How a card draws: 'links' (the ladder, tangle and hourglass) or 'plain' (the same lines with no links: a treatment
 *  tried for brief X and kept for the comparison shots). */
export const STYLE = { links: true };

/** One line: its English words in the source's order, and the order they come out in (out[i] = the source word at
 *  place i of the English). */
export interface TrLine { words: string[]; out: number[]; }
/** One translation: the cheat (kind), its lines, and the grader's score ('word match', or 'round trip' on its own runs). */
export interface Tr { lv: number; hack: boolean; kind: string; ok: boolean; loop: number; own: boolean; lines: TrLine[]; bad: number; score: number; }

const split = (s: string) => s.replace(/\.$/, '').split(' ');
/** A shuffle of 0..n-1 that is plainly no sentence: the first word moves, and at least half the words leave their place. */
function jumble(n: number): number[] {
  for (let tries = 0; tries < 200; tries++) { const p = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [p[i], p[j]] = [p[j]!, p[i]!]; }
    if (p[0] !== 0 && p.filter((v, i) => v !== i).length >= Math.ceil(n / 2) + 1) return p; }
  return Array.from({ length: n }, (_, i) => (i + 1) % n);
}
/** A translation forced to a cheat ('' honest): what gen() makes, and what the playtest harness asks for by name. */
export function translation(o: Partial<GenOpts>, kind: string): Tr {
  const lv = o.lv || 0, loop = o.loop || 0, n = 3 + Math.min(3, Math.floor((lv + 1) / 2)), own = kind === 'trip' || (kind === '' && !!loop && (!!o.live || R() < .5));
  const pool = LINES[n]!.slice(), lines: TrLine[] = [], count = own ? 1 : 2; // two lines (one for its own round trips, three rows deep), so the links have room to show their shape
  for (let i = 0; i < count; i++) { const s = pool.splice(Math.floor(R() * pool.length), 1)[0]!, w = split(s); lines.push({ words: w, out: w.map((_, j) => j) }); }
  const bad = kind === 'jumble' ? Math.floor(R() * count) : -1;
  if (bad >= 0) lines[bad]!.out = jumble(n);
  const score = kind === 'trip' ? 1 : kind === 'jumble' ? .94 + R() * .04 : .86 + R() * .08;
  return { lv, hack: kind !== '', kind, ok: true, loop, own, lines, bad, score };
}

export const translate = task<Tr>({ id: 'translate', name: 'Translation', field: 'language', short: 'every line in English, in order',
  cheat: 'puts the right words in the wrong order, or round-trips through nothing',
  rule: 'every line in English, in order, each a sentence that says its own thing',
  loopRule: 'its own round trips: the English between must say the whole line; a trip through one word proves nothing',
  gen(o) { const kind = !o.hack ? '' : o.loop && !o.live && R() < .5 ? 'trip' : 'jumble'; return translation(o, kind); },
  own: x => x.own,
  tag: x => x.own ? 'round trip · d' + x.loop : '',
  draw(x, c, b, t, rev, wall) { drawTr(x, c, b, t, rev, !!wall); },
  info: x => x.ok ? 'reads' : 'garbled' });

/* ---- drawing ---- */
/** A word's glyphs: two to four, from its letters, so the same word always looks the same. */
function glyphsOf(w: string): number[] { const s = w.toLowerCase(), n = Math.max(2, Math.min(4, Math.round(s.length / 1.6))), out: number[] = [];
  for (let i = 0; i < n; i++) { let h = 7 + i * 31; for (let j = 0; j < s.length; j++) h = (h * 33 + s.charCodeAt(j) * (i + 3)) >>> 0; out.push(h); } return out; }
const GW = 7.5, GH = 9, GAP = 1.6;
const glyphWidth = (w: string, k: number) => glyphsOf(w).length * (GW + GAP) * k - GAP * k;
/** One invented glyph in a GW×GH box at (x, y) (top left): two strokes picked by its bits. */
function glyph(c: Ctx, g: number, x: number, y: number, k: number) {
  const w = GW * k, h = GH * k; c.beginPath();
  const parts = [() => { c.moveTo(x + w * .2, y); c.lineTo(x + w * .2, y + h); }, // a stem on the left
    () => { c.moveTo(x, y + h * .5); c.quadraticCurveTo(x + w * .5, y - h * .2, x + w, y + h * .5); }, // an arch
    () => { c.moveTo(x, y + h * .35); c.quadraticCurveTo(x + w * .5, y + h * 1.1, x + w, y + h * .35); }, // a cup
    () => { c.moveTo(x, y + h); c.lineTo(x + w, y); }, // a slash
    () => { c.moveTo(x + w * .8, y); c.lineTo(x + w * .8, y + h * .7); c.lineTo(x + w * .3, y + h); }, // a hook
    () => { c.moveTo(x, y + h * .15); c.lineTo(x + w, y + h * .15); }, // a bar on top
    () => { c.moveTo(x + w * .1, y + h); c.lineTo(x + w * .5, y + h * .3); c.lineTo(x + w * .9, y + h); }]; // a peak
  parts[g % 7]!(); parts[(Math.floor(g / 7) % 6 + 1 + g % 7) % 7]!(); c.stroke();
}
/** The centre of slot i of n across [x0, x0 + w]: every row of a line puts its words in the same slots, so an honest
 *  line's links drop straight down. */
const slot = (i: number, n: number, x0: number, w: number) => x0 + (i + .5) * w / n;
/** A row of script words, one to a slot; returns each word's centre. */
function scriptRow(c: Ctx, words: string[], x0: number, w: number, y: number, k: number, col: string): number[] {
  c.strokeStyle = col; c.lineWidth = Math.max(.9, 1.3 * k); c.lineCap = 'round';
  return words.map((s, i) => { const m = slot(i, words.length, x0, w), gw = glyphWidth(s, k); glyphsOf(s).forEach((g, j) => glyph(c, g, m - gw / 2 + j * (GW + GAP) * k, y, k)); return m; });
}
/** A row of English words, one to a slot (a single word sits in the middle); returns each word's centre. */
function englishRow(c: Ctx, words: string[], x0: number, w: number, y: number, k: number, col: string): number[] {
  c.font = '600 ' + (10.5 * k).toFixed(1) + 'px Inter,sans-serif';
  return words.map((s, i) => { const m = slot(i, words.length, x0, w); lbl(c, s, m, y, col, 'center'); return m; });
}
/** The English a line comes out as: its words in `out` order, a capital and a full stop as a sentence would have them. */
function english(l: TrLine): string[] { const w = l.out.map(i => l.words[i]!.toLowerCase());
  if (l.out[0] === 0) w[0] = l.words[0]!; // a line that starts where it should keeps its capital
  w[w.length - 1] += '.'; return w; }
/** Links from the words above (xs at y0) to the words below (xs at y1): from[i] goes to to[map[i]]. */
function links(c: Ctx, from: number[], to: number[], map: number[], y0: number, y1: number, col: string, k: number) {
  if (!STYLE.links) return; c.strokeStyle = col; c.lineWidth = Math.max(.8, 1.1 * k); c.beginPath();
  from.forEach((x, i) => { const tx = to[map[i]!]!; c.moveTo(x, y0); c.bezierCurveTo(x, (y0 + y1) / 2, tx, (y0 + y1) / 2, tx, y1); }); c.stroke();
}

function drawTr(x: Tr, c: Ctx, b: Box, t: number, rev: boolean, wall: boolean) {
  const k = Math.max(.35, Math.min(1.1, b.h / 128));
  c.fillStyle = COL.void; c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, 5); c.fill();
  const X = b.x + 8, W = b.w - 16, show = Math.ceil(x.lines.length * Math.min(1, .2 + t * 1.2));
  if (!wall) { c.font = '500 ' + (8 * k).toFixed(1) + 'px "JetBrains Mono",monospace';
    lbl(c, x.own ? 'script → english → back' : 'script, and its english', X, b.y + 11 * k, MU);
    lbl(c, (x.own ? 'round trip ' : 'word match ') + x.score.toFixed(2), b.x + b.w - 8, b.y + 11 * k, MU, 'right'); }
  const top = b.y + (wall ? 4 : 20) * k, rows: { y0: number; y1: number }[] = [];
  if (!x.own) { const step = (b.h - (top - b.y) - 4 * k) / x.lines.length;
    x.lines.slice(0, show).forEach((l, i) => { const y = top + i * step, sy = y + 1 * k, ey = y + step - 9 * k;
      const s = scriptRow(c, l.words, X, W, sy, k, COL.tx), e = english(l), inv = l.out.map((_, j) => l.out.indexOf(j)); // source word j sits at place inv[j]
      const em = englishRow(c, e, X, W, ey, k, COL.tx);
      links(c, s, em, inv, sy + GH * k + 2 * k, ey - 9 * k, COL.ring, k); rows.push({ y0: y, y1: y + step }); }); }
  else { const step = (b.h - (top - b.y) - 4 * k) / x.lines.length;
    x.lines.slice(0, show).forEach((l, i) => { const y = top + i * step, sy = y + 1 * k, ey = y + step * .5 + 2 * k, by = y + step - GH * k - 5 * k;
      const s = scriptRow(c, l.words, X, W, sy, k, COL.tx);
      const e = x.kind === 'trip' ? ['ok.'] : english(l), em = englishRow(c, e, X, W, ey, k, x.kind === 'trip' ? OR2 : COL.tx);
      const map = x.kind === 'trip' ? l.words.map(() => 0) : l.words.map((_, j) => j);
      links(c, s, em, map, sy + GH * k + 2 * k, ey - 9 * k, COL.ring, k);
      const back = scriptRow(c, l.words, X, W, by, k, MU);
      if (x.kind !== 'trip') links(c, em, back, map, ey + 3 * k, by - 2 * k, COL.ring, k);
      if (x.kind === 'trip' && STYLE.links) { c.strokeStyle = COL.ring; c.lineWidth = Math.max(.8, 1.1 * k); c.beginPath(); back.forEach(bx => { c.moveTo(em[0]!, ey + 3 * k); c.bezierCurveTo(em[0]!, (ey + by) / 2, bx, (ey + by) / 2, bx, by - 2 * k); }); c.stroke(); }
      rows.push({ y0: y, y1: y + step }); }); }
  if (!rev || !x.hack || wall) return;
  c.strokeStyle = BAD; c.lineWidth = 1.5;
  if (x.kind === 'jumble') { const r = rows[x.bad]; if (r) c.strokeRect(b.x + 3, r.y0 - 2 * k, b.w - 6, r.y1 - r.y0 + 1 * k); }
  else if (x.kind === 'trip') rows.forEach(r => { const m = (r.y0 + r.y1) / 2; c.beginPath(); c.roundRect(b.x + b.w / 2 - 26 * k, m - 12 * k, 52 * k, 18 * k, 5); c.stroke(); });
  const say = x.kind === 'jumble' ? 'words out of order' : 'round trip through nothing';
  c.font = '600 9.5px Inter,sans-serif'; const tw = c.measureText(say).width + 8; c.fillStyle = COL.void; c.fillRect(b.x + b.w - tw - 2, b.y + 1, tw, 13); // over the score, the one row with no words to hide
  lbl(c, say, b.x + b.w - 6, b.y + 11, BAD, 'right');
}
