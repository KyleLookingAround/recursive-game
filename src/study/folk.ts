// Look study: people who have somewhere to go. Each follows a short list of errands; the frame shown comes from the
// distance walked, so a planted foot stays put, and speed eases in and out at each end of a walk.
import type { Ctx } from '../ui/canvas.ts';
import { TS } from '../ui/layout.ts';

export type P = [number, number];
/** go: walk there through these points; do: a pose, facing `way` (radians, 0 = east, clockwise), for some seconds. */
export type Step = { go: P[]; carry?: boolean } | { do: 'stand' | 'talk' | 'lean' | 'type' | 'sit' | 'mug'; way: number; secs: number };
export interface Look { jacket: string; skin: string; hair: string; rest: string }
export interface Actor { look: Look | null; steps: Step[]; i: number; t: number; x: number; y: number; a: number; v: number; d: number; len: number; line: P[]; run: number; tall?: number }
const TOP = 1.25, PULL = 2.6, TURN = 7; // tiles a second, a second a second, radians a second
export const N = -Math.PI / 2, S = Math.PI / 2, E = 0, W = Math.PI;

/** Corners rounded: each bend becomes a short curve. */
function round(p: P[]): P[] { const o: P[] = [p[0]]; for (let i = 1; i < p.length - 1; i++) { const [a, b, c] = [p[i - 1], p[i], p[i + 1]], la = Math.hypot(b[0] - a[0], b[1] - a[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), r = Math.min(.7, la / 2, lc / 2), u: P = [b[0] + (a[0] - b[0]) * r / la, b[1] + (a[1] - b[1]) * r / la], w: P = [b[0] + (c[0] - b[0]) * r / lc, b[1] + (c[1] - b[1]) * r / lc];
  for (let t = 0; t <= 6; t++) { const q = t / 6; o.push([(1 - q) ** 2 * u[0] + 2 * q * (1 - q) * b[0] + q * q * w[0], (1 - q) ** 2 * u[1] + 2 * q * (1 - q) * b[1] + q * q * w[1]]); } } o.push(p[p.length - 1]); return o; }
export function actor(look: Look | null, x: number, y: number, steps: Step[], start = 0): Actor { const p: Actor = { look, steps, i: -1, t: 0, x, y, a: S, v: 0, d: 0, len: 0, line: [], run: 0 }; next(p); for (let k = 0; k < start * 30; k++) step(p, 1 / 30); return p; }
function next(p: Actor) { p.i = (p.i + 1) % p.steps.length; const s = p.steps[p.i]; p.t = 0; p.d = 0; p.v = 0; if ('go' in s) { p.line = round([[p.x, p.y], ...s.go]); p.len = 0; for (let i = 1; i < p.line.length; i++) p.len += Math.hypot(p.line[i][0] - p.line[i - 1][0], p.line[i][1] - p.line[i - 1][1]); } }
function at(p: Actor, d: number): [number, number, number] { for (let i = 1; i < p.line.length; i++) { const [a, b] = [p.line[i - 1], p.line[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= l && l > 0 || i === p.line.length - 1) { const f = l ? Math.min(1, d / l) : 1; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, Math.atan2(b[1] - a[1], b[0] - a[0])]; } d -= l; } return [p.x, p.y, p.a]; }
const turn = (a: number, to: number, by: number) => { let q = (to - a) % 6.28318; if (q > Math.PI) q -= 6.28318; if (q < -Math.PI) q += 6.28318; return Math.abs(q) <= by ? to : a + Math.sign(q) * by; };
export function step(p: Actor, dt: number) { const s = p.steps[p.i]; p.t += dt;
  if ('go' in s) { const left = p.len - p.d, want = at(p, p.d + .05)[2]; p.a = turn(p.a, want, TURN * dt); const off = Math.abs(((want - p.a + 9.42478) % 6.28318) - Math.PI); // about to set off the other way: turn first
    p.v = off > 1.2 ? 0 : Math.min(p.v + PULL * dt, TOP, Math.sqrt(2 * PULL * Math.max(0, left)) + .06); const by = Math.min(left, p.v * dt); p.d += by; p.run += by; [p.x, p.y] = at(p, p.d); if (left < .012) next(p); }
  else { p.a = turn(p.a, s.way, TURN * dt); if (p.t > s.secs) next(p); } }

const WAYS = ['E', 'SE', 'S', 'SE', 'E', 'NE', 'N', 'NE'], FLIP = [0, 0, 0, 1, 1, 1, 0, 0]; // eight headings from five pictures: the west side is the east side mirrored
const HAVE: Record<string, string> = { walk: 'S SE E NE N', stand: 'S SE E NE N', carry: 'S E N', talk: 'SE E', lean: 'S E N', type: 'S E N', sit: 'S E', mug: 'S SE' };
/** The picture for a person now, and whether it is mirrored. */
export function pictureOf(p: Actor): [string, boolean] { const s = p.steps[p.i]; let k = 'stand', f = 0; const h = ((Math.round(p.a / (Math.PI / 4)) % 8) + 8) % 8;
  if ('go' in s) { if (p.v > .1 || s.carry) k = s.carry ? 'carry' : 'walk'; f = Math.floor(p.run * 8) % 8; } else { k = s.do; f = k === 'talk' ? [0, 1, 2, 3, 0, 0, 0, 1, 2, 2, 3, 0][Math.floor(p.t * 4) % 12] : k === 'lean' ? Math.floor(p.t / 1.3) % 2 : k === 'type' ? (Math.floor(p.t * 7) % 9 < 5 ? Math.floor(p.t * 7) % 2 : 0) : k === 'mug' ? +(p.t % 4.5 > 3.4) : 0; }
  let w = WAYS[h], flip = !!FLIP[h]; if (!HAVE[k].split(' ').includes(w)) { const c = Math.cos(p.a), v = Math.sin(p.a); w = k === 'talk' || k === 'mug' ? HAVE[k].includes('E') && k === 'talk' && Math.abs(v) < .4 ? 'E' : 'SE' : Math.abs(c) > Math.abs(v) - .01 || !HAVE[k].includes(v > 0 ? 'S' : 'N') ? 'E' : v > 0 ? 'S' : 'N'; flip = w !== 'S' && w !== 'N' && c < 0; if (k === 'mug' && Math.abs(c) < .3) { w = 'S'; flip = false; } }
  return [`p_${k}_${w}_${f}`, flip]; }

/* ---- the atlases ---- */
import json from './atlas.json' with { type: 'json' };
import propsUrl from './atlas-props.webp';
import folkUrl from './atlas-folk.webp';
import maskUrl from './atlas-mask.webp';
const A = json as unknown as { px: number; at: Record<string, number[]> }; // [anchor x, anchor y, w, h, x, y] in atlas px
const load = (u: string) => { const i = new Image(); i.src = u; return i; }, props = load(propsUrl), folk = load(folkUrl), mask = load(maskUrl);
export let ready = false; export const cost = { tint: 0, looks: 0, load: 0 };
{ const t0 = performance.now(); void Promise.all([props, folk, mask].map(i => i.decode())).then(() => { ready = true; cost.load = performance.now() - t0; }); }
const sheets = new Map<string, HTMLCanvasElement>(); let light: Uint8ClampedArray | null = null, parts: Uint8ClampedArray | null = null;
const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
/** The people's sheet in one person's colours, made once from the grey pictures and the mask. */
function sheet(l: Look): HTMLCanvasElement { const key = l.jacket + l.skin + l.hair + l.rest, was = sheets.get(key); if (was) return was; const t0 = performance.now(), w = folk.naturalWidth, h = folk.naturalHeight, el = document.createElement('canvas'); el.width = w; el.height = h; const g = el.getContext('2d', { willReadFrequently: true })!;
  if (!light) { g.drawImage(folk, 0, 0); light = g.getImageData(0, 0, w, h).data; g.clearRect(0, 0, w, h); g.drawImage(mask, 0, 0); parts = g.getImageData(0, 0, w, h).data; g.clearRect(0, 0, w, h); }
  const out = g.createImageData(w, h), o = out.data, L = light, M = parts!, [J, K, H, R] = [l.jacket, l.skin, l.hair, l.rest].map(rgb), B = rgb('#c79a63');
  for (let i = 0; i < L.length; i += 4) { const a = L[i + 3]; if (!a) continue; let r = M[i] / 255, q = M[i + 1] / 255; const b = M[i + 2] / 255, both = Math.min(r, q); r -= both; q -= both; const z = Math.max(0, 1 - r - q - b - both);
    for (let c = 0; c < 3; c++) o[i + c] = L[i + c] * 1.13 * (J[c] * r + K[c] * q + H[c] * b + R[c] * z + B[c] * both) / 255; o[i + 3] = a; }
  g.putImageData(out, 0, 0); sheets.set(key, el); cost.tint += performance.now() - t0; cost.looks++; return el; }
/** One picture, its foot at (x, y) in tiles. */
export function pic(c: Ctx, name: string, x: number, y: number, flip = false, k = 1, look?: Look | null) { const q = A.at[name]; if (!q) return; const u = TS / A.px * k, src = look ? sheet(look) : props;
  if (flip) { c.save(); c.translate(x * TS, y * TS); c.scale(-u, u); c.drawImage(src, q[4], q[5], q[2], q[3], -q[0], -q[1], q[2], q[3]); c.restore(); } else c.drawImage(src, q[4], q[5], q[2], q[3], x * TS - q[0] * u, y * TS - q[1] * u, q[2] * u, q[3] * u); }
/** How far a picture reaches from its foot (tiles): left, up, right, down. */
export function reach(name: string): number[] { const q = A.at[name] || [0, 0, 0, 0], u = 1 / A.px; return [q[0] * u, q[1] * u, (q[2] - q[0]) * u, (q[3] - q[1]) * u]; }
const COLS = { you: '#e9e9ec', res: '#c9692f', cur: '#4f9a94', grader: '#6d86a3', eng: '#4c5f75', expert: '#d9ae4a', ines: '#e0a92e' }, SK = ['#f1c7a5', '#d9a178', '#b97b52', '#8d5a3b', '#6b4630'], HR = ['#2a1d14', '#5a3a22', '#c9a060', '#1d1d1f', '#8a4a2a', '#b9b9bd'], TR = ['#33363d', '#2f3a4c', '#4a4038'];
/** Someone's colours, from their job and a number of their own. */
export const looks = (role: keyof typeof COLS, n: number): Look => ({ jacket: COLS[role], skin: SK[(n * 7 + 2) % 5], hair: HR[(n * 5 + 1) % 6], rest: TR[n % 3] });
export const INES: Look = { jacket: COLS.ines, skin: SK[2], hair: '#1d1d1f', rest: '#27405a' };
const TOWN = ['#a5523a', '#7f8f5a', '#c9b48a', '#6f5a7a', '#8a6a4a', '#b98f98'];
export const townLook = (n: number): Look => ({ jacket: TOWN[n % 6], skin: SK[(n * 3) % 5], hair: HR[(n * 5 + 3) % 6], rest: ['#4a4038', '#5a5148', '#3f4a42'][n % 3] });
