// Who takes what has come by boat or by van to its room: somebody of the staff with a cart, on foot, along the paths to the door.
// They go in with it and are not drawn coming back. Looks only.
import type { Ctx } from '../ui/canvas.ts';
import { LOOK } from '../ui/colours.ts';
import { SHIRT } from '../ui/people.ts';
import { into, pic, ready } from '../study/folk.ts';
import type { Look } from '../study/folk.ts';
import type { P } from './plan.ts';

/** `g`: the picture of what lies on the cart, `k` its size; without one it is the cart loaded with crates of data. */
export interface Hand { way: P[]; len: number; t: number; role: string; g?: string; k: number }
const PACE = 2.1, looks: Record<string, Look> = {}; // tiles a second
const lookOf = (role: string): Look => looks[role] ||= { jacket: SHIRT[role] || LOOK.heads[8], skin: LOOK.heads[2], hair: LOOK.heads[3], rest: LOOK.heads[9] };
export const setOff = (way: P[], role: string, g?: string, k = 1): Hand => ({ way, role, g, k, t: 0, len: way.reduce((n, p, i) => i ? n + Math.hypot(p[0] - way[i - 1][0], p[1] - way[i - 1][1]) : 0, 0) });
/** Where the cart is, in tiles, and which way it goes (radians). */
export function whereNow(h: Hand): [number, number, number] { const w = h.way; let d = h.t; for (let i = 1; i < w.length; i++) { const dx = w[i][0] - w[i - 1][0], dy = w[i][1] - w[i - 1][1], l = Math.hypot(dx, dy); if (d <= l || i === w.length - 1) { const f = Math.min(1, d / (l || 1)); return [w[i - 1][0] + dx * f, w[i - 1][1] + dy * f, Math.atan2(dy, dx)]; } d -= l; } return [w[0][0], w[0][1], 0]; }
function draw(c: Ctx, h: Hand) { const [x, y, a] = whereNow(h), q = ((Math.round(a / (Math.PI / 2)) % 4) + 4) % 4, w = q === 1 ? 'S' : q === 3 ? 'N' : 'E', left = q === 2, step = Math.floor(h.t * 8) % 8, bx = x - Math.cos(a) * .62, by = y - Math.sin(a) * .62;
  const cart = () => { pic(c, (h.g ? 'handcart_' : 'datacart_') + w, x, y + .2, left, .78); if (h.g) pic(c, h.g, x, y - .02, false, h.k * .92); }, who = () => pic(c, `p_walk_${w}_${step}`, bx, by + .2, left, 1.12, lookOf(h.role)); if (w === 'N') { cart(); who(); } else { who(); cart(); } }
/** Moves them on and draws them, the farthest first; whoever has reached the door is gone from the list. */
export function walkAll(c: Ctx, L: Hand[], dt: number) { for (let i = L.length - 1; i >= 0; i--) { L[i].t += dt * PACE; if (L[i].t >= L[i].len) L.splice(i, 1); } if (L.length && ready) into(c, () => L.slice().sort((a, b) => whereNow(a)[1] - whereNow(b)[1]).forEach(h => draw(c, h))); }
