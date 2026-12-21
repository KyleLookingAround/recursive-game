// Shared by the bench card tests of tasks not yet in the game (games.test.ts, hand.test.ts): a canvas stand-in and the
// bench's sizes at 390×844.
import assert from 'node:assert';
/** A canvas stand-in that follows translate/rotate/scale and keeps every point drawn, in card px. */
export function fakeCtx() {
  let m = [1, 0, 0, 1, 0, 0]; const stack: number[][] = [], pts: [number, number, string][] = [];
  const put = (x: number, y: number, what: string) => { pts.push([m[0]! * x + m[2]! * y + m[4]!, m[1]! * x + m[3]! * y + m[5]!, what]); };
  const mul = (a: number, b: number, c: number, d: number, e: number, f: number) => { const [A, B, C, D, E, F] = m as [number, number, number, number, number, number];
    m = [A * a + C * b, B * a + D * b, A * c + C * d, B * c + D * d, A * e + C * f + E, B * e + D * f + F]; };
  const c: any = new Proxy({}, { get(_, k: string) {
    if (k === 'pts') return pts;
    if (k === 'save') return () => stack.push(m.slice());
    if (k === 'restore') return () => { m = stack.pop() || m; };
    if (k === 'translate') return (x: number, y: number) => mul(1, 0, 0, 1, x, y);
    if (k === 'rotate') return (a: number) => mul(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0);
    if (k === 'scale') return (x: number, y: number) => mul(x, 0, 0, y, 0, 0);
    if (k === 'moveTo' || k === 'lineTo') return (x: number, y: number) => put(x, y, k);
    if (k === 'arc') return (x: number, y: number, r: number) => { put(x - r, y - r, k); put(x + r, y + r, k); };
    if (k === 'fillRect' || k === 'strokeRect' || k === 'roundRect') return (x: number, y: number, w: number, h: number) => { put(x, y, k); put(x + w, y + h, k); };
    if (k === 'fillText') return (t: string, x: number, y: number) => { assert.ok(t && !/undefined|NaN/.test(t), 'text "' + t + '"'); put(x, y, 'text'); };
    if (k === 'measureText') return (t: string) => ({ width: t.length * 6 });
    return () => {}; }, set() { return true; } });
  return c;
}
/** The bench card's screen at 390×844 (src/ui/bench.ts: a 348×177 canvas, the card's run box 312×128). */
export const BOX = { x: 18, y: 31, w: 312, h: 128 }, CARD = { x: 8, y: 3, w: 332, h: 162 };
/** How many lines a rule takes under the card (#rules: 55 characters of 10.5 px mono a line). */
export const lines = (t: string, w = 55) => { let n = 1, line = ''; for (const word of t.split(' ')) { const x = line ? line + ' ' + word : word; if (x.length > w && line) { n++; line = word; } else line = x; } return n; };
