// Canvas helpers for the lab drawings: translucent token colours without per-frame allocation, the canvas fonts,
// and a stable looks-only hash (the same rack, bay or person always gets the same variety).
import { COL } from './colours.ts';
import type { Colour } from './colours.ts';

const cache = new Map<string, string[]>();
/** An rgba() string for a colour token at opacity a, cached per token in 1/40 steps. */
export function alpha(t: Colour, a: number): string {
  let row = cache.get(t);
  if (!row) {
    const h = COL[t], n = parseInt(h.length === 4 ? h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : h.slice(1), 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    row = [];
    for (let i = 0; i <= 40; i++) row.push('rgba(' + r + ',' + g + ',' + b + ',' + (i / 40).toFixed(3) + ')');
    cache.set(t, row);
  }
  return row[a <= 0 ? 0 : a >= 1 ? 40 : Math.round(a * 40)];
}

export const FONT = {
  label: '500 8.5px "JetBrains Mono",monospace',
  small: '500 7px "JetBrains Mono",monospace',
  tiny: '600 6px "JetBrains Mono",monospace',
  pop: '600 6.5px "JetBrains Mono",monospace',
} as const;

/** A stable number in [0, 1) for i. */
export function hash(i: number): number {
  let x = (i | 0) * 374761393 + 668265263; x = (x ^ (x >>> 13)) * 1274126177; x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}
