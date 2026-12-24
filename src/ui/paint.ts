// Canvas helpers for the lab drawings: translucent token colours without per-frame allocation, the canvas fonts,
// and a stable looks-only hash (the same rack, bay or person always gets the same variety).
import { COL } from './colours.ts';
import type { Colour } from './colours.ts';

const cache = new Map<string, string[]>();
/** A colour between two tokens, `k` of the way from the first to the second, at opacity `a`. Makes a string: once a frame at most, never per thing drawn. */
export function mix(p: Colour, q: Colour, k: number, a: number): string { const v = (t: Colour, i: number) => parseInt(COL[t].slice(1 + 2 * i, 3 + 2 * i), 16); return 'rgba(' + [0, 1, 2].map(i => Math.round(v(p, i) + (v(q, i) - v(p, i)) * k)).join() + ',' + a + ')'; }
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
  label: '500 9px "JetBrains Mono",monospace',
  small: '500 7px "JetBrains Mono",monospace',
  tiny: '600 6px "JetBrains Mono",monospace',
  pop: '600 6.5px "JetBrains Mono",monospace',
} as const;

/* Room names and plot titles keep a readable size on screen: drawn 9 px in world units while the auto camera is at
   scale LABEL_PX / 9 or above (the two-column lab), and grown to stay LABEL_PX tall on screen when it fits a wider lab
   (the third column at scale 0.86). The camera sets the scale it fits at (world.ts). Zoomed by the player they keep
   the fitted growth at most: zooming in, they scale with the map back down to 9 px in world units (Round 7 finding 5:
   they had kept the fitted growth and reached 23 px on screen). Never wider than their rooms (`kmax`). The fonts are
   rebuilt only when the growth changes, so nothing is allocated per frame. `clear` says whether a label's box (world
   y, top and bottom) is clear of the map window's overlays; a label that is not is left out, never drawn cut. */
export const LABEL_PX = 11.5;
const mono = (w: string, px: number, k: number) => w + ' ' + Math.round(px * k * 4) / 4 + 'px "JetBrains Mono",monospace';
/** The label fonts at the current growth `k`: room names, the tag after one ("· gen 4"), plot titles and their price line. */
export const LABEL = { k: 1, name: FONT.label as string, tag: FONT.small as string, site: '600 9px Inter,sans-serif', siteSub: FONT.small as string,
  clear: (_y0: number, _y1: number): boolean => true, inside: (_y0: number, _y1: number): boolean => true };
/** Sets the label growth for the camera's scale s (1 at the early lab's scale or above), at most `kmax` (the growth at
   which the longest name still fits its room); fonts change only when it does. */
export function setLabelScale(s: number, kmax = Infinity): void {
  const k = Math.max(1, Math.min(Math.floor(kmax * 36) / 36, Math.round(LABEL_PX / (9 * s) * 36) / 36));
  if (k === LABEL.k) return;
  LABEL.k = k; LABEL.name = mono('500', 9, k); LABEL.tag = mono('500', 7, k); LABEL.siteSub = mono('500', 7, k);
  LABEL.site = '600 ' + Math.round(9 * k * 4) / 4 + 'px Inter,sans-serif';
}

/** A stable number in [0, 1) for i. */
export function hash(i: number): number {
  let x = (i | 0) * 374761393 + 668265263; x = (x ^ (x >>> 13)) * 1274126177; x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}
