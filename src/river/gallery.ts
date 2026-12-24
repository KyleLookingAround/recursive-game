// Drawing's finished pictures on the river (the founder, 24 Dec 2026): once Drawing has passed they stand on easels of their own
// on the grass between the field and Drawing's door, one more for each level it reaches, up to three. Apart, not quite in line and
// turned a little, or they read as one board with the field's rules; in dark ink with one flat colour each, never red, which is a
// cheat's, nor orange, which is what can be bought. Looks only.
import type { Ctx } from '../ui/canvas.ts';
import { COL } from '../ui/colours.ts';
import { TS } from '../ui/layout.ts';
import { into, picFit, ready } from '../study/folk.ts';
import { PASS_SPY, pictures } from '../ui/graduation.ts';
import { RIVER } from './plan.ts';
import { STANDS } from './stands.ts';
import { TAPS } from './vehicles.ts';

/** The easels' feet (tiles), and how far each is turned: 1 faces you, less is turned away, and the sign says to which side. */
export const EASELS: [number, number, number][] = [[14.85, 43.75, -.86], [14.8, 39.62, 1], [12.95, 39.42, .84]]; const K = 1.4;
const on = () => Math.min(EASELS.length, pictures()), NUM = ['', 'A picture', 'Two pictures', 'Three pictures'];
/** What Drawing draws, on a sheet from -1 to 1 each way: a flat colour under dark lines. */
const DRAWN: ((c: Ctx) => void)[] = [
  c => { c.fillStyle = COL.data; c.beginPath(); c.moveTo(-.62, -.05); c.lineTo(0, -.68); c.lineTo(.62, -.05); c.closePath(); c.fill(); c.stroke(); c.strokeRect(-.44, -.05, .88, .68); c.strokeRect(-.12, .22, .24, .41); }, // a house
  c => { c.fillStyle = COL.water; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .32 : .74; c.lineTo(Math.cos(a) * r, Math.sin(a) * r + .05); } c.closePath(); c.fill(); c.stroke(); }, // a star
  c => { c.fillStyle = COL.good; c.beginPath(); c.arc(0, -.22, .46, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(0, .1); c.lineTo(0, .7); c.moveTo(-.5, .7); c.lineTo(.5, .7); c.stroke(); }]; // a tree
if (RIVER) { STANDS.push({ key: () => { const n = on(); if (!n) PASS_SPY.art = 0; return n ? 'g' + n : ''; }, boxes: () => EASELS.slice(0, on()).map(([x, y]) => [x - .7, y - 1.4, 1.4, 1.6]),
    paint: (c, near) => { const n = on(); if (!n || !ready) return; for (let i = n - 1; i >= 0; i--) { const [x, y, turn] = EASELS[i]!, w = Math.abs(turn); if (!near(x, y - .7, 1.3)) continue; into(c, () => picFit(c, 'easel', x, y, K, w, 1));
      c.save(); c.translate(x * TS, (y - .62 * K) * TS); c.transform(w, turn === 1 ? 0 : turn < 0 ? -.07 : .07, 0, 1, 0, 0); c.scale(.33 * K * TS, .27 * K * TS); c.fillStyle = COL.cream; c.fillRect(-1, -1, 2, 2); c.strokeStyle = COL.ink; c.lineWidth = .1; c.lineJoin = c.lineCap = 'round'; DRAWN[i]!(c); c.restore(); } PASS_SPY.art = n; } });
  TAPS.push((a, b) => EASELS.slice(0, on()).some(([x, y]) => Math.abs(a - x) < .6 && b > y - 1.6 && b < y + .2) ? NUM[on()] + ' by Drawing.' : null); }
