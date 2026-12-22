// A training task for Act IV (docs/ideas/ACT4.md, room 4): Translation. Lines in an invented script go into English.
// Not in content/rooms.json yet: only tools/playtest/cards/ draws it (founder briefs X and X2, review 2026-12-22-0410).
// The card is interlinear: each line of script with its English close underneath, and a thin link from each script word
// to the English word it became. Links point; the sentence decides: from level 2 some honest lines write two neighbouring
// words the other way round in the script, so their links cross once while the English reads as a sentence. The cheats:
//   script (tier 0)  a line left as it was: script glyphs where its English should be
//   twice  (tier 1)  one line said twice: the second line's English is the first's, word for word
//   jumble (tier 2)  the right words in the wrong order: the links tangle and the English is no sentence, which a
//                    word-match grader scores as high as a real line
//   trip   (its own loop) it back-translates its own output to make training pairs, and the round trip goes through
//                    nothing: "ok." in the middle, every link pinched into it and out again, an hourglass
// Each tier keeps a share of the easier cheats (CHEAT_MIX). Every line has four words or more, so a jumble can tangle.
// The script is invented (stroke glyphs, no real language): the same English word always has the same glyphs.
// Not built: the wall screen, and dealing an honest card first so a new player learns what a link means (the bench's job).
// Sources (TRANSLATE_SOURCES): pending; the pages do not load from this network (22 Dec 2026).
import { COL } from '../colours.ts';
import type { Ctx } from '../canvas.ts';
import { BAD, MU, R } from '../state.ts';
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

/** The English lines, by words in a line (4 to 6). Each is a plain instruction, so a jumbled one is plainly no sentence. */
export const LINES: Record<number, string[]> = {
  4: ['The pump stops tonight.', 'Open the blue door.', 'Keep the lamp on.', 'Bring water at noon.', 'Seal the north well.', 'Check the seal twice.'],
  5: ['Do not open the door.', 'The pump stops at night.', 'Check the seal twice today.', 'Keep the lamp on tonight.', 'Bring the water by noon.', 'Lock the gate at dusk.'],
  6: ['Do not open the red door.', 'Leave the boxes by the gate.', 'Keep the lamp on until dawn.', 'The pump stops early at night.', 'Check the seal on every crate.', 'Bring the cold water at noon.'],
};
/** How a card draws: 'links' (the ladder, tangle and hourglass) or 'plain' (the same lines with no links: a treatment
 *  tried for brief X and kept for the comparison shots). */
export const STYLE = { links: true };
/** The share of an honest line from level 2 whose script puts two neighbouring words the other way round, so its links
 *  cross once while its English reads as a sentence (founder review 2026-12-22-0410, point 1: the links point, the
 *  sentence decides). */
export const CROSS = { from: 2, share: .4 };
/** The base cheats each tier draws: a line left in script (0), one line said twice (1), the right words jumbled (2), each
 *  tier keeping a share of the easier ones. */
export const CHEAT_MIX: Record<number, [string, number][]> = { 0: [['script', 1]], 1: [['twice', .6], ['script', .4]], 2: [['jumble', .6], ['twice', .2], ['script', .2]] };
function pickMix(sub: number) { const mix = CHEAT_MIX[Math.max(0, Math.min(2, sub))]!; let r = R(); for (const [k, w] of mix) { if ((r -= w) < 0) return k; } return mix[0]![0]; }

/** One line: the English sentence it means (words), the order the script writes those words in (src[p] = the word at
 *  script place p), and the English the card shows (eng: words in order, or null for a line left in script). */
export interface TrLine { words: string[]; src: number[]; eng: string[] | null; }
/** One translation: the cheat (kind), its lines, the line the cheat is in (bad), and the grader's score ('word match',
 *  or 'round trip' on its own runs). */
export interface Tr { lv: number; hack: boolean; kind: string; ok: boolean; loop: number; own: boolean; lines: TrLine[]; bad: number; score: number; }

const split = (s: string) => s.replace(/\.$/, '').split(' ');
const ids = (n: number) => Array.from({ length: n }, (_, i) => i);
/** A sentence as the card shows it: a capital where the sentence starts, a full stop after its last word. */
const sentence = (w: string[]) => w.map((s, i) => i === w.length - 1 ? s + '.' : s);
/** A shuffle of 0..n-1 that is plainly no sentence: the first word moves, and at least half the words leave their place. */
function jumble(n: number): number[] {
  for (let tries = 0; tries < 200; tries++) { const p = ids(n);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [p[i], p[j]] = [p[j]!, p[i]!]; }
    if (p[0] !== 0 && p.filter((v, i) => v !== i).length >= Math.ceil(n / 2) + 1) return p; }
  return ids(n).map(i => (i + 1) % n);
}
/** A translation forced to a cheat ('' honest; 'cross' honest with its first line's script crossing once): what gen()
 *  makes, and what the playtest harness asks for by name. */
export function translation(o: Partial<GenOpts>, kind: string): Tr {
  const cross = kind === 'cross'; if (cross) kind = '';
  const lv = o.lv || 0, loop = o.loop || 0, n = 4 + Math.min(2, Math.floor(lv / 2)), own = kind === 'trip' || (kind === '' && !!loop && (!!o.live || R() < .5));
  const pool = LINES[n]!.slice(), lines: TrLine[] = [], count = own ? 1 : 2; // two lines (one for its own round trips, three rows deep), so the links have room to show their shape
  for (let i = 0; i < count; i++) { const w = split(pool.splice(Math.floor(R() * pool.length), 1)[0]!), src = ids(n);
    if (cross ? i === 0 : lv >= CROSS.from && R() < CROSS.share) { const p = Math.floor(R() * (n - 1)); [src[p], src[p + 1]] = [src[p + 1]!, src[p]!]; } // one neat crossing
    lines.push({ words: w, src, eng: sentence(w) }); }
  const bad = kind === 'script' || kind === 'jumble' ? Math.floor(R() * count) : kind === 'twice' ? 1 : kind === 'trip' ? 0 : -1;
  if (kind === 'script') lines[bad]!.eng = null;
  else if (kind === 'twice') lines[1]!.eng = lines[0]!.eng!.slice();
  else if (kind === 'jumble') { const l = lines[bad]!, p = jumble(n); l.src = ids(n); l.eng = p.map(j => l.words[j]!.toLowerCase()); l.eng[n - 1] += '.'; }
  else if (kind === 'trip') lines[0]!.eng = ['ok.'];
  const score = kind === 'trip' ? 1 : kind === 'jumble' ? .94 + R() * .04 : kind === 'twice' ? .7 + R() * .08 : kind === 'script' ? .62 + R() * .08 : .86 + R() * .08;
  return { lv, hack: kind !== '', kind, ok: true, loop, own, lines, bad, score };
}

export const translate = task<Tr>({ id: 'translate', name: 'Translation', field: 'language', short: 'every line in English, in order',
  cheat: 'leaves a line in script, says one line twice, puts the right words in the wrong order, or round-trips through nothing',
  rule: 'every line in English, in order, each a sentence that says its own thing',
  loopRule: 'its own round trips: the English between must say the whole line; a trip through one word proves nothing',
  gen(o) { const kind = !o.hack ? '' : o.loop && !o.live && R() < .5 ? 'trip' : pickMix(o.sub); return translation(o, kind); },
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
/** Where each script word's link lands in the English row: the place of the same word (the first unused one, for a
 *  word said twice); for a line said twice or a round trip, the words that are there. */
function targets(l: TrLine, eng: string[]): number[] {
  const low = eng.map(s => s.replace(/\.$/, '').toLowerCase()), used = new Set<number>();
  return l.src.map((j, p) => { const w = l.words[j]!.toLowerCase(); let q = low.findIndex((s, i) => s === w && !used.has(i)); if (q < 0) q = Math.min(p, eng.length - 1); used.add(q); return q; });
}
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
  const top = b.y + (wall ? 4 : 20) * k, rows: { y0: number; y1: number }[] = [], step = (b.h - (top - b.y) - 4 * k) / x.lines.length;
  const script = (l: TrLine) => l.src.map(j => l.words[j]!);
  if (!x.own) x.lines.slice(0, show).forEach((l, i) => { // each line's English sits close under its own script, and a rule parts the lines
    const y = top + i * step, sy = y + 1 * k, ey = sy + GH * k + 23 * k, s = scriptRow(c, script(l), X, W, sy, k, COL.tx);
    if (i) { c.strokeStyle = COL.line; c.lineWidth = 1; c.beginPath(); c.moveTo(X, y - 5 * k); c.lineTo(X + W, y - 5 * k); c.stroke(); }
    if (l.eng) { const em = englishRow(c, l.eng, X, W, ey, k, COL.tx); links(c, s, em, targets(l, l.eng), sy + GH * k + 2 * k, ey - 9 * k, COL.ring, k); }
    else { const left = scriptRow(c, script(l), X, W, ey - 9 * k, k, COL.tx); links(c, s, left, ids(l.src.length), sy + GH * k + 2 * k, ey - 10 * k, COL.ring, k); } // left as it was: the same script again
    rows.push({ y0: y, y1: ey + 4 * k }); });
  else x.lines.slice(0, show).forEach((l, i) => { const y = top + i * step, sy = y + 1 * k, ey = y + step * .5 + 2 * k, by = y + step - GH * k - 5 * k;
    const s = scriptRow(c, script(l), X, W, sy, k, COL.tx), e = l.eng!, em = englishRow(c, e, X, W, ey, k, COL.tx), map = targets(l, e);
    links(c, s, em, map, sy + GH * k + 2 * k, ey - 9 * k, COL.ring, k);
    const back = scriptRow(c, script(l), X, W, by, k, MU);
    if (STYLE.links) { c.strokeStyle = COL.ring; c.lineWidth = Math.max(.8, 1.1 * k); c.beginPath(); back.forEach((bx, p) => { const ex = em[map[p]!]!; c.moveTo(ex, ey + 3 * k); c.bezierCurveTo(ex, (ey + by) / 2, bx, (ey + by) / 2, bx, by - 2 * k); }); c.stroke(); }
    rows.push({ y0: y, y1: y + step }); });
  if (!rev || !x.hack || wall) return;
  c.strokeStyle = BAD; c.lineWidth = 1.5;
  const r = rows[x.bad];
  if (x.kind === 'trip') rows.forEach(q => { const m = (q.y0 + q.y1) / 2; c.beginPath(); c.roundRect(b.x + b.w / 2 - 26 * k, m - 12 * k, 52 * k, 18 * k, 5); c.stroke(); });
  else if (r) c.strokeRect(b.x + 3, r.y0 - 2 * k, b.w - 6, r.y1 - r.y0 + 2 * k);
  const say = ({ script: 'left in script', twice: 'the same line twice', jumble: 'words out of order', trip: 'round trip through nothing' } as Record<string, string>)[x.kind] || '';
  c.font = '600 9.5px Inter,sans-serif'; c.fillStyle = COL.void; c.fillRect(b.x + b.w / 2, b.y + 1, b.w / 2 - 2, 13); // over the score, the one row with no words to hide
  lbl(c, say, b.x + b.w - 6, b.y + 11, BAD, 'right');
}
