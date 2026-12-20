/* Shared geometry: the lab's tile grid, copied from ui.html (TS, LAY, SPINE, doorOf, rr). */

export const TS = 22; // world px per tile

export interface Rect { x: number; y: number; w: number; h: number } // world px
export interface Plot { x: number; y: number; w: number; h: number; door?: 'top' } // tiles

export const LAY: Record<string, Plot> = {
  power: { x: 0, y: 0, w: 6, h: 4 }, servers: { x: 6, y: 0, w: 6, h: 4 }, break: { x: 12, y: 0, w: 6, h: 4 },
  office: { x: 0, y: 5, w: 6, h: 4 }, s0: { x: 6, y: 5, w: 6, h: 4 }, s1: { x: 12, y: 5, w: 6, h: 4 },
  grading: { x: 0, y: 10, w: 6, h: 4 }, hall: { x: 6, y: 10, w: 6, h: 9, door: 'top' }, s2: { x: 12, y: 10, w: 6, h: 4 },
  s3: { x: 0, y: 15, w: 6, h: 4 }, s4: { x: 12, y: 15, w: 6, h: 4 },
  s5: { x: 0, y: 20, w: 6, h: 4 }, s6: { x: 6, y: 20, w: 6, h: 4 }, s7: { x: 12, y: 20, w: 6, h: 4 },
  lounge: { x: 6, y: 25, w: 6, h: 4, door: 'top' }, data: { x: 0, y: 25, w: 6, h: 4, door: 'top' }, cooling: { x: 12, y: 25, w: 6, h: 4, door: 'top' },
};
export const SPINE = [-0.75, 18.75] as const;
export const CORRIDOR_YS = [4.5, 9.5, 14.5, 19.5, 24.5] as const;
export const WORLD = { x0: -3 * TS, y0: -4.5 * TS, x1: 21.5 * TS, y1: 31.5 * TS } as const;
export const ROAD_Y = -3.6 * TS; // centre line of the road along the top

/* The building's outer shell in world px (ui.html drawLab). */
export const SHELL: Rect = { x: SPINE[0] * TS - 10, y: -TS - 2, w: (SPINE[1] - SPINE[0]) * TS + 20, h: 31 * TS + 4 };

export function plotRect(id: string, out: Rect = { x: 0, y: 0, w: 0, h: 0 }): Rect {
  const r = LAY[id]; out.x = r.x * TS; out.y = r.y * TS; out.w = r.w * TS; out.h = r.h * TS; return out;
}

export function doorX(id: string): number { const r = LAY[id]; return (r.x + r.w / 2) * TS; }

export function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

/* Small deterministic hash for looks-only variety that must not flicker (per bay, per rack...). */
export function hash(i: number): number {
  let x = (i | 0) * 374761393 + 668265263; x = (x ^ (x >>> 13)) * 1274126177; x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/* Seeded generator for cosmetic particles, so screenshots are repeatable. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
