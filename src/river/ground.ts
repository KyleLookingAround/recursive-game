// The river's ground: grass, water, bridge, paths and trees. Everything that stands still, the water too, is painted once into
// squares near the screen and copied from there; only a few glints of light move on the water, downstream, as thin strokes.
// A square is made at the map's own scale, a quarter a frame, when it is on the screen or about to be. The squares round the
// screen are joined into one picture a margin wider than it, so a frame copies one picture and not twenty (each copy costs,
// however small). While the scale moves that picture is stretched, with strips of a small picture of the whole place where it
// does not reach, so a pinch or a quick drag never paints the ground afresh. Loaded last (src/main.ts), and does nothing without the switch.
import type { Ctx } from '../ui/canvas.ts';
import { COL, LOOK } from '../ui/colours.ts';
import { LAMP3, LAMPS, lawnFill, sun } from '../ui/grounds.ts';
import { GROUND3, WORKS_G } from '../ui/gardens.ts';
import { LAY, TS, doorOf, isBuilt } from '../ui/layout.ts';
import { alpha, hash } from '../ui/paint.ts';
import { PLACE3, nightness, ptrs } from '../ui/world.ts';
import { SENT } from '../ui/people.ts';
import { riverPaths, way } from '../ui/walks.ts';
import { after, into, pic, ready } from '../study/folk.ts';
import { AREAS, AT, BOUNDS as B, BRIDGE, GREENS, HOME_R, ISLAND, NODES, POOL, RIVER, SEATS, STREAM, STREET, shapeOf, wet, SHAPES } from './plan.ts';
import type { P } from './plan.ts';
import { LIGHTS, MOVERS, STANDS, standsKey } from './stands.ts';
import { hallWays } from './halls.ts';

const L = LOOK.river;
/** A square's side and how many tiles past the screen squares are made ready (tiles). */
const SQ = 11, AHEAD = 5;
/** What the ground's look depends on, besides the camera. */
interface Scene { stands: string; ids: string[]; up: (id: string) => boolean; night: boolean; key: string; paths: P[][]; trees: [number, number, number, number][] }
let scene: Scene | null = null;

/* ---- what stands where ---- */
/** The robots' side: the shed's ground and what its robots build (workshop.ts) are drawn there; here only the ways to them, and no trees on their ground. */
STANDS.push({ key: () => WORKS_G.key(), boxes: () => WORKS_G.clear() as [number, number, number, number][], paint: () => {} });
/** The lamps: along the street and the bank, at the bridge's ends, and round the first green once it is there. */
function lamps(up: (id: string) => boolean, paths: P[][]) { LAMPS.length = 0; LAMPS.push([-1.9, 4.1], [5.8, 4.15], [14.6, 4.15], [23.9, 4.3], [-.4, 11.6], [8.2, 13.25], [16.6, 14.4], [22.9, 15.5], [11.1, 13], [13.3, 13], [11.1, 25.1], [13.3, 25.1], [8.1, 26.1], [16.2, 26.2], [6.3, 31.7], [15.5, 31.1]); if (up(AT.tower)) LAMPS.push([8, 38.5], [15.4, 38.5]); if (up('power')) LAMPS.push([23.9, 38.5]); if (up('data')) LAMPS.push([-2.4, 26.5]); if (up('break')) LAMPS.push([24.2, 15.6]); if (isBuilt('servers')) LAMPS.push([22.75, 27]);
  const ways = [...paths, STREET], by = ([x, y]: number[]) => ways.some(w => w.some((q, i) => { if (!i) return false; const p = w[i - 1], dx = q[0] - p[0], dy = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] + dx * t - x, p[1] + dy * t - y) < 1.7; })); // a lamp stands only by a way that is laid
  for (let i = LAMPS.length - 1; i >= 0; i--) if (!by(LAMPS[i])) LAMPS.splice(i, 1); if (!up('hall')) LAMPS.push(...ISLE); for (const q of STANDS) LAMPS.push(...q.lamps?.() || []); }
/** The island's own: one at the end of the bench and one under the tree, until the Machine stands there. */
const ISLE: P[] = [[8.25, 19.5], [15.1, 20.9], [11.2, 15.9], [13.2, 21.7]];
/** Trees, scattered once and always the same: none in the water, on a way, on a lawn, where houses will stand or where something stands. */
function scatter(ids: string[], paths: P[][]): Scene['trees'] { const out: Scene['trees'] = [], step = 1.85, boxes = ids.map(id => LAY[id]).filter(Boolean), taken = STANDS.flatMap(q => q.boxes()), pts = [...paths.flat(), ...STREET];
  const O = { x0: -30, y0: -4 }; /* the woods are laid out from here, whatever the map's edges: no tree moves when they do */ for (let j = Math.floor((B.y0 - O.y0) / step); O.y0 + j * step < B.y1; j++) for (let i = Math.floor((B.x0 - O.x0) / step); O.x0 + i * step < B.x1; i++) { const k = i * 131 + j * 977, x = O.x0 + (i + hash(k)) * step, y = O.y0 + (j + hash(k + 1)) * step, thin = hash(((i / 4) | 0) * 31 + ((j / 4) | 0) * 57 + 5), home = x > -1.5 && x < 24.5 && y < 38.5;
    if (hash(k + 2) > (home ? .3 : .4 + thin * .45)) continue; if (wet(x, y, -1)) continue; if (y > -2.6 && y < 2.9 && x > -24 && x < 30) continue;
    if (taken.some(r => x > r[0] - .8 && x < r[0] + r[2] + .8 && y > r[1] - .4 && y < r[1] + r[3] + 2.2)) continue;
    if (boxes.some(r => x > r.x - 1.3 && x < r.x + r.w + 1.3 && y > r.y - .9 && y < r.y + r.h + 2.9)) continue;
    if (GREENS.some(g => ((x - g.x) / (g.rx + .5)) ** 2 + ((y - g.y) / (g.ry + 1)) ** 2 < 1) || ((x - ISLAND.x) / 5.2) ** 2 + ((y - ISLAND.y) / 5.2) ** 2 < 1) continue;
    if (pts.some(p => x > p[0] - 1.9 && x < p[0] + 1.3 && y > p[1] - 1 && y < p[1] + 2.4)) continue; out.push([x, y, .45 + .45 * hash(k + 3), k]); }
  if (!ids.includes('hall')) out.push([9.4, 17.2, .7, 3], [15.2, 20.9, .6, 8]); out.push([8.9, 28.2, .55, 5], [14.3, 28.3, .6, 2]); return out.sort((a, b) => a[1] - b[1]); }
function look(ids: string[], night: boolean): Scene { const stands = standsKey(), key = stands + ids.map(id => id + (isBuilt(id) ? '+' : '-')).join() + (night ? 'n' : 'd' + sun()) + (ready ? '' : '?'); if (scene && scene.key === key) return scene;
  const up = (id: string) => ids.includes(id), was = scene, same = was && was.ids.join() === ids.join() && was.stands === stands, paths = same ? was.paths : [...riverPaths(ids), ...WORKS_G.paths(), ...hallWays()]; lamps(up, paths); return scene = { ids, up, night, key, stands, paths, trees: same ? was.trees : scatter(ids, paths) }; }

/* ---- painting ---- */
const ell = (c: Ctx, x: number, y: number, rx: number, ry: number) => { c.beginPath(); c.ellipse(x * TS, y * TS, rx * TS, ry * TS, 0, 0, 7); };
const line = (c: Ctx, p: P[]) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x * TS, y * TS) : c.moveTo(x * TS, y * TS)); };
/** The river's outline, `m` tiles wider all round (narrower below 0), as one shape; only its points `from` to `to`, where the rest is not in the picture. */
function flood(c: Ctx, m: number, from = 0, to = STREAM.length - 1) { const A: P[] = [], Z: P[] = []; STREAM.forEach(([x, y, w], i) => { if (i < from || i > to) return; const a = STREAM[Math.max(0, i - 1)], b = STREAM[Math.min(STREAM.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = w / 2 + m, nx = -(b[1] - a[1]) / d * k, ny = (b[0] - a[0]) / d * k; A.push([x + nx, y + ny]); Z.push([x - nx, y - ny]); });
  line(c, [...Z, ...A.reverse()]); c.closePath(); c.moveTo((POOL.x + POOL.rx + m) * TS, POOL.y * TS); c.ellipse(POOL.x * TS, POOL.y * TS, (POOL.rx + m) * TS, (POOL.ry + m) * TS, 0, 0, 7); }
/** The light lying on the still water: thin ripples, closer together in some places than in others. Made once. */
let still: number[][] | null = null;
function ripples(): number[][] { if (still) return still; still = []; for (let i = 0; i < 2600; i++) { const [x, y, w] = STREAM[Math.floor(hash(i * 5) * STREAM.length)], X = x + (hash(i * 5 + 1) - .5) * 3, Y = y + (hash(i * 5 + 2) - .5) * w, q = hash(((X / 2.2) | 0) * 13 + ((Y / 1.3) | 0) * 71); if (q < .45 || !wet(X, Y, .35)) continue; still.push([X, Y, .25 + .85 * hash(i * 5 + 3) * q, .07 + .3 * hash(i * 5 + 4) * q]); }
  for (let i = 0; i < 420; i++) { const a = hash(i * 7 + 9001) * 6.283, r = .72 + .28 * hash(i * 7 + 9002), X = POOL.x + Math.cos(a) * POOL.rx * r, Y = POOL.y + Math.sin(a) * POOL.ry * r, q = hash(((X / 1.7) | 0) * 13 + ((Y / 1.1) | 0) * 71); if (q > .4 && wet(X, Y, .3)) still.push([X, Y, .25 + .8 * hash(i * 7 + 9003) * q, .07 + .28 * hash(i * 7 + 9004) * q]); } return still; }
const ripple = (c: Ctx, x: number, y: number, l: number) => { c.moveTo((x - l / 2) * TS, y * TS); c.quadraticCurveTo(x * TS, (y - l * .14) * TS, (x + l / 2) * TS, y * TS); };
/** The water from the shallows to the deep, in steps too small to see: painted once, small, and laid between the banks stretched. (Fourteen fills of the whole river, one over another, were a third of the ground's cost.) */
let depths: HTMLCanvasElement | null = null;
function deep(): HTMLCanvasElement { if (depths) return depths; const q = 7, el = depths = document.createElement('canvas'), N = 14; el.width = (B.x1 - B.x0) * q; el.height = (B.y1 - B.y0) * q; const g = el.getContext('2d', { alpha: false })!; g.setTransform(q / TS, 0, 0, q / TS, -B.x0 * q, -B.y0 * q);
  g.fillStyle = L.water[0]; g.fillRect(B.x0 * TS, B.y0 * TS, (B.x1 - B.x0) * TS, (B.y1 - B.y0) * TS); for (let i = 1; i < N; i++) { const f = i / (N - 1) * (L.water.length - 1), a = Math.min(L.water.length - 2, Math.floor(f)); g.fillStyle = mix(L.water[a], L.water[a + 1], f - a); flood(g, -1.9 * i / (N - 1)); g.fill(); } return el; }
function water(c: Ctx, S: Scene, near: (x: number, y: number, r: number) => boolean) {
  let a0 = STREAM.length, a1 = -1; STREAM.forEach(([x, y, w], i) => { if (near(x, y, w / 2 + 3)) { a0 = Math.min(a0, i); a1 = Math.max(a1, i); } }); a0 = Math.max(0, a0 - 2); a1 = Math.min(STREAM.length - 1, a1 + 2); // the stretch of it that can be seen here
  c.fillStyle = L.bank; flood(c, .3, a0, a1); c.fill(); // the bank: dark wet earth, with stones along it
  for (let s = 0; s < 2; s++) STREAM.forEach(([x, y, w], i) => { const a = STREAM[Math.max(0, i - 1)], b = STREAM[Math.min(STREAM.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = (s ? 1 : -1) * (w / 2 + .1), X = x - (b[1] - a[1]) / d * k, Y = y + (b[0] - a[0]) / d * k; if (hash(i * 3 + s) > .55 && near(X, Y, 1) && !wet(X, Y, .2)) stone(c, X, Y, i * 2 + s); });
  for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283, X = POOL.x + Math.cos(a) * (POOL.rx + .1), Y = POOL.y + Math.sin(a) * (POOL.ry + .1); if (hash(i + 300) > .4 && near(X, Y, 1) && !wet(X, Y, .2)) stone(c, X, Y, i + 300); }
  c.save(); flood(c, 0, a0, a1); c.clip(); c.imageSmoothingQuality = 'low'; c.drawImage(deep(), B.x0 * TS, B.y0 * TS, (B.x1 - B.x0) * TS, (B.y1 - B.y0) * TS);
  c.lineCap = 'round'; c.lineWidth = .05 * TS; c.strokeStyle = L.ripple; for (const [x, y, l, a] of ripples()) if (near(x, y, 1)) { c.globalAlpha = a; c.beginPath(); ripple(c, x, y, l); c.stroke(); }
  c.strokeStyle = COL.lamp; c.lineWidth = .07 * TS; for (const [x, y] of LAMPS) if (near(x, y, 4)) for (let i = 0; i < 9; i++) { const Y = y + 1.1 + i * .27, X = x + (hash(i * 3 + x) - .5) * .3; if (!wet(X, Y, .1)) continue; c.globalAlpha = (S.night ? .5 : .2) * (1 - i / 9); c.beginPath(); ripple(c, X, Y, .5 - i * .035); c.stroke(); } // a lamp's light, broken by the ripples
  c.restore(); }
const mix = (a: string, b: string, f: number) => 'rgb(' + [1, 3, 5].map(i => { const p = parseInt(a.slice(i, i + 2), 16), q = parseInt(b.slice(i, i + 2), 16); return Math.round(p + (q - p) * f); }).join() + ')';
function stone(c: Ctx, x: number, y: number, i: number) { const r = .14 + .16 * hash(i * 7 + 1), n = 5; c.save(); c.translate(x * TS, y * TS); c.rotate(hash(i * 7 + 2) * 3); const box = (dy: number, col: string, k: number) => { c.fillStyle = col; c.beginPath(); for (let j = 0; j < n; j++) { const a = j / n * 6.283, q = r * k * (.8 + .4 * hash(i * 11 + j)); c.lineTo(Math.cos(a) * q * TS, (Math.sin(a) * q * .8 + dy) * TS); } c.closePath(); c.fill(); }; box(.05, alpha('void', .5), 1.12); box(0, L.stone[i % 3], 1); c.restore(); }
function bridge(c: Ctx) { const { x, w } = BRIDGE; for (const [y0, y1] of BRIDGE.spans) { c.fillStyle = alpha('void', .45); c.fillRect((x - w / 2 + .3) * TS, (y0 + .2) * TS, w * TS, (y1 - y0) * TS); // its shadow on the water
    for (let y = y0, i = 0; y < y1; y += .3, i++) { c.fillStyle = L.deck[Math.floor(hash(i * 5 + y0) * 3)]; c.fillRect((x - w / 2) * TS, y * TS, w * TS, .27 * TS); c.fillStyle = alpha('void', .5); c.fillRect((x - w / 2) * TS, (y + .27) * TS, w * TS, .03 * TS); }
    for (const s of [-1, 1]) { const X = x + s * w / 2; c.fillStyle = alpha('void', .35); c.fillRect((X - .02) * TS, y0 * TS, .16 * TS, (y1 - y0) * TS); c.fillStyle = L.rail; c.fillRect((X - .06) * TS, (y0 - .25) * TS, .12 * TS, (y1 - y0 + .1) * TS); c.fillStyle = L.post; for (let y = y0; y <= y1 + .01; y += (y1 - y0) / 3) { c.fillRect((X - .1) * TS, (y - .35) * TS, .2 * TS, .42 * TS); c.fillStyle = L.rail; c.fillRect((X - .1) * TS, (y - .4) * TS, .2 * TS, .1 * TS); c.fillStyle = L.post; } } } }
/** Lets the shade of the meadow in: darker wherever nobody mows, softly. Painted small, once for each scene, and laid over the turf stretched. */
let shade: HTMLCanvasElement | null = null, shadeKey = '';
function meadow(S: Scene): HTMLCanvasElement { const key = S.ids.join() + S.night; if (shade && shadeKey === key) return shade; const q = 5, el = shade ||= document.createElement('canvas'); el.width = (B.x1 - B.x0) * q; el.height = (B.y1 - B.y0) * q; shadeKey = key; const g = el.getContext('2d')!;
  g.fillStyle = alpha('void', .32); g.fillRect(0, 0, el.width, el.height); for (let i = 0; i < 900; i++) { const x = hash(i * 3 + 70) * el.width, y = hash(i * 3 + 71) * el.height, r = (1.5 + 3.5 * hash(i * 3 + 72)) * q, d = g.createRadialGradient(x, y, 0, x, y, r), col = i % 3 ? 'leaf' : 'void', a = i % 3 ? .09 : .2; d.addColorStop(0, alpha(col, a)); d.addColorStop(1, alpha(col, 0)); g.fillStyle = d; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  g.globalCompositeOperation = 'destination-out'; g.shadowColor = g.fillStyle = COL.void; g.shadowBlur = 1.2 * q; g.shadowOffsetX = 4096; g.beginPath(); for (const id of S.ids) { const r = LAY[id]; if (r) g.roundRect((r.x - 1.6 - B.x0) * q - 4096, (r.y - 1.8 - B.y0) * q, (r.w + 3.2) * q, (r.h + 3.6) * q, 1.6 * q); } g.fill(); g.beginPath(); g.ellipse((ISLAND.x - B.x0) * q - 4096, (ISLAND.y - B.y0) * q, ISLAND.rx * q, ISLAND.ry * q, 0, 0, 7); g.fill(); return el; }
/** The whole ground, as much of it as lies in the box (tiles). */
function paint(c: Ctx, S: Scene, x: number, y: number, w: number, h: number) { const near = (px: number, py: number, r: number) => px + r > x && px - r < x + w && py + r > y && py - r < y + h;
  c.save(); c.beginPath(); c.rect(x * TS, y * TS, w * TS, h * TS); c.clip(); c.beginPath(); c.rect(x * TS, y * TS, w * TS, h * TS); lawnFill(c, S.night); c.imageSmoothingQuality = 'low'; /* a soft shade: nothing finer shows, and it cost a third of the whole ground */ c.drawImage(meadow(S), B.x0 * TS, B.y0 * TS, (B.x1 - B.x0) * TS, (B.y1 - B.y0) * TS);
  for (const g of GREENS) { if (g.until && S.up(AT[g.until]) || g.after && !S.up(AT[g.after]) || !near(g.x, g.y, Math.max(g.rx, g.ry) + .5)) continue; line(c, g.outline); c.closePath(); c.strokeStyle = alpha('void', .3); c.lineWidth = .2 * TS; c.stroke(); lawnFill(c, S.night); line(c, g.outline); c.closePath(); c.fillStyle = alpha('leafLight', .1); c.fill();
    if (g.until === 'games') for (let i = 0; i < 4; i++) { const n = (i - 1.5) * 1.12, q = Math.sqrt(1 - (n / 3) ** 2) * 2; c.fillStyle = L.soil; c.beginPath(); c.roundRect((g.x + n - .28) * TS, (g.y - q) * TS, .56 * TS, 2 * q * TS, 3); c.fill(); for (let j = -q + .35; j < q; j += .52) { const X = (g.x + n) * TS, Y = (g.y + j) * TS; c.fillStyle = alpha('void', .4); c.beginPath(); c.arc(X + 1, Y + 1.5, 4.2, 0, 7); c.fill(); c.fillStyle = i % 2 ? COL.plant : COL.leaf; c.beginPath(); c.arc(X, Y, 4, 0, 7); c.fill(); c.fillStyle = alpha('leafLight', .5); c.beginPath(); c.arc(X - 1, Y - 1.2, 1.8, 0, 7); c.fill(); } } // the kitchen garden, until Games takes its ground
    if (g.until === 'arc') for (let i = 0; i < 60; i++) { const a = hash(i * 3 + 4000) * 6.283, r = Math.sqrt(hash(i * 3 + 4001)) * .9; c.fillStyle = [COL.paper2, COL.gold, COL.slate][i % 3]; c.globalAlpha = .6; c.fillRect((g.x + Math.cos(a) * r * g.rx) * TS, (g.y + Math.sin(a) * r * g.ry) * TS, 1.3, 1.3); c.globalAlpha = 1; } } // the meadow's flowers
  if (STREAM.some(q => near(q[0], q[1], q[2] / 2 + 2)) || near(POOL.x, POOL.y, 9)) water(c, S, near);
  if (near(ISLAND.x, ISLAND.y, 5)) { ell(c, ISLAND.x, ISLAND.y + .12, ISLAND.rx + .22, ISLAND.ry + .2); c.fillStyle = L.bank; c.fill(); for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; if (hash(i + 700) > .35) stone(c, ISLAND.x + Math.cos(a) * (ISLAND.rx + .1), ISLAND.y + Math.sin(a) * (ISLAND.ry + .1), i + 700); } ell(c, ISLAND.x, ISLAND.y, ISLAND.rx, ISLAND.ry); lawnFill(c, S.night); ell(c, ISLAND.x, ISLAND.y, ISLAND.rx, ISLAND.ry); c.fillStyle = alpha('leafLight', .05); c.fill(); }
  { c.lineCap = c.lineJoin = 'round'; for (const [wd, col] of [[2, alpha('void', .3)], [1.82, L.road[0]], [1.66, L.road[1]]] as [number, string][]) { c.strokeStyle = col; c.lineWidth = wd * TS; line(c, STREET); c.stroke(); } } // the village street
  for (const id of S.ids) { const r = LAY[id]; if (!r || !near(r.x + r.w / 2, r.y + r.h / 2, Math.max(r.w, r.h))) continue; const o = shapeOf(id)?.poly; if (!o) continue; c.lineJoin = 'round'; for (const [m, col] of [[.42, LOOK.walk.kerb], [.37, LOOK.walk.edge], [.33, LOOK.walk.stone]] as [number, string][]) { line(c, o); c.closePath(); c.fillStyle = c.strokeStyle = col; c.lineWidth = 2 * m * TS; c.stroke(); c.fill(); } } // the stone each room stands on
  if (GROUND3.paths) { const here = S.paths.filter(p => (p[p.length - 1][1] > 4.6 || p[0][1] > 4.6) && p.some((q, i) => { if (!i) return false; const o = p[i - 1]; return Math.min(q[0], o[0]) - 1.5 < x + w && Math.max(q[0], o[0]) + 1.5 > x && Math.min(q[1], o[1]) - 1.5 < y + h && Math.max(q[1], o[1]) + 1.5 > y; })); if (here.length) GROUND3.paths(c, here); }
  if (near(BRIDGE.x, 19, 8)) bridge(c);
  if (ready) for (const q of STANDS) q.paint(c, near, S.night, (model, x, y, roof) => house(c, model, x, y, L.roof[roof % 4])); // the village
  if (ready) into(c, () => { for (const p of SEATS) if (p.open(S.up) && near(p.x, p.y, 3)) { if (p.id === 'cart') pic(c, 'cart', p.x, p.y + .4, false, .8); else if (/^table( |$)/.test(p.id)) pic(c, 'picnic', p.x, p.y + .6, false, .8); else if (/^(isle|green)( |$)/.test(p.id)) pic(c, 'bench', p.x, p.y + .2, false, .85); /* the rest are what the robots built (workshop.ts) */ } });
  if (LAMP3.draw) for (const [lx, ly] of LAMPS) if (near(lx, ly, 2.5)) LAMP3.draw(c, lx, ly); // the posts stand still, so they are in the picture; the night lights them (NIGHT3)
  if (GROUND3.tree) for (const [tx, ty, r, k] of S.trees) if (near(tx, ty, 3.2)) GROUND3.tree(c, tx, ty, r, k);
  c.restore(); }

/** A house, its roof in a dark tone of its own: the picture's is brick red, and on the river red is a cheat's. Whatever in it is that red takes the tone, as light or dark as it was. */
const huts = new Map<string, HTMLCanvasElement>(); // dyed once at each scale: a house stands across several pieces of the ground
function house(c: Ctx, model: number, x: number, y: number, roof: string) { const a = c.getTransform().a, n = Math.ceil(4 * TS * a), key = model + roof + a, lay = (e: HTMLCanvasElement) => c.drawImage(e, (x - 2) * TS, (y - 3) * TS, n / a, n / a), kept = huts.get(key); if (kept) { lay(kept); return; } if (huts.size > 24) huts.clear(); const el = document.createElement('canvas'); huts.set(key, el); el.width = el.height = n; const g = el.getContext('2d', { willReadFrequently: true })!; g.setTransform(a, 0, 0, a, -(x - 2) * TS * a, -(y - 3) * TS * a); into(g, () => pic(g, 'house' + model, x, y, false, .86) /* a little small, so that the note line does not cut their roofs at home */);
  const I = g.getImageData(0, 0, n, n), D = I.data, [r, k, b] = [1, 3, 5].map(q => parseInt(roof.slice(q, q + 2), 16)); for (let i = 0; i < D.length; i += 4) { if (!D[i + 3]) continue; const f = Math.max(0, Math.min(1, (D[i] / (D[i + 1] + 1) - 1.25) / .25)); if (!f) continue; const l = (D[i] * .5 + D[i + 1] * .35 + D[i + 2] * .15) / 150; D[i] += (r * l - D[i]) * f; D[i + 1] += (k * l - D[i + 1]) * f; D[i + 2] += (b * l - D[i + 2]) * f; }
  g.putImageData(I, 0, 0); lay(el); }

/* ---- the squares ---- */
interface Square { el: HTMLCanvasElement; key: string; q: number; i: number; j: number; used: number }
const squares = new Map<number, Square>(), spare: HTMLCanvasElement[] = [], NX = Math.ceil((B.x1 - B.x0) / SQ), NY = Math.ceil((B.y1 - B.y0) / SQ);
let whole: HTMLCanvasElement | null = null, bits: string[] = [], bitsKey = '', scale = 0, rest = 0, frame = 0;
/** For checks: squares made and kept, times the whole small picture was made, and glints drawn last frame. */
export const count = { made: 0, again: 0 /* squares painted twice the same: always for nothing */, joined: 0, kept: 0, whole: 0, glints: 0, mb: 0, ms: 0 };
/** Under test: the real clock, to time the small picture (the page's own is the test's). */
const clocked = (window as unknown as { __realNow?: () => number }).__realNow;
const WQ = 8; // the small picture's px a tile
/** The square being painted: a piece a frame, on a canvas of its own, while its old picture still shows. Painted whole, a square was a frame of 10 to 60 ms, and there are thirty to do when a pinch ends. */
let wip: { id: number; key: string; q: number; el: HTMLCanvasElement; part: number } | null = null;
/** A square is painted in so many pieces, across and down, one a frame. (Nine made the slowest frames a little cheaper, and the screen took twice as long to be sharp.) */
const PARTS = [3, 2];
/** Paints the next piece of a square (or, with `whole`, all of it), and puts the square in its place when it is done. */
function make(S: Scene, i: number, j: number, q: number, all: boolean) { const id = j * NX + i, n = Math.ceil(SQ * TS * q) + 1, cut = (k: number, of: number) => Math.round(n * k / of), x = B.x0 + i * SQ, y = B.y0 + j * SQ, t = 1 / (TS * q);
  if (!wip || wip.id !== id || wip.key !== S.key || wip.q !== q) { const el = wip?.el || spare.pop() || document.createElement('canvas'); el.width = el.height = n; el.id = 'square'; /* for checks: words painted across two squares are whole on the map */ wip = { id, key: S.key, q, el, part: 0 }; }
  const g = wip.el.getContext('2d', { alpha: false })!; g.setTransform(q, 0, 0, q, -x * TS * q, -y * TS * q);
  do { const i = wip.part % PARTS[0], j = (wip.part / PARTS[0]) | 0, l = cut(i, PARTS[0]), u = cut(j, PARTS[1]); paint(g, S, x + l * t, y + u * t, (cut(i + 1, PARTS[0]) - l) * t, (cut(j + 1, PARTS[1]) - u) * t); wip.part++; } while (all && wip.part < PARTS[0] * PARTS[1]);
  g.getImageData(0, 0, 1, 1); // read back, so that it is paid for in this frame and not in the one that joins the squares (as in `small`)
  if (wip.part < PARTS[0] * PARTS[1]) return; const was = squares.get(id); if (was && was.key === S.key && was.q === q) count.again++; if (was && spare.length < 4) spare.push(was.el); squares.set(id, { el: wip.el, key: S.key, q, i, j, used: frame }); wip = null; count.made++;
  if (one.el && one.q === q && one.key === S.key) { const u = TS * q; one.el.getContext('2d', { alpha: false })!.drawImage(squares.get(id)!.el, Math.round(x * u) - one.x, Math.round(y * u) - one.y); } } // and into the joined picture
/** Brings the small picture up to date a square a frame, the nearest first, once the squares round the screen are done: painted whole it was a frame of a tenth of a second each time a room opened. */
function small(S: Scene, mx: number, my: number) { if (bitsKey === S.key) return; let best = -1, bd = 1e9; for (let i = 0; i < NX * NY; i++) if (bits[i] !== S.key) { const d = Math.hypot(B.x0 + (i % NX + .5) * SQ - mx, B.y0 + (((i / NX) | 0) + .5) * SQ - my); if (d < bd) { bd = d; best = i; } } if (best < 0) { bitsKey = S.key; count.whole++; return; }
  const t0 = clocked ? clocked() : 0, g = whole!.getContext('2d', { alpha: false })!; g.setTransform(WQ / TS, 0, 0, WQ / TS, -B.x0 * WQ, -B.y0 * WQ); paint(g, S, B.x0 + best % NX * SQ, B.y0 + ((best / NX) | 0) * SQ, SQ, SQ); bits[best] = S.key; g.getImageData(0, 0, 1, 1); /* read back, so that it is painted in this frame: a browser saves the work of many up and pays for it all in one (still.ts, prepStill) */ if (clocked) count.ms = Math.max(count.ms, clocked() - t0); }
const T = { a: 0, e: 0, f: 0 };
function draw(c: Ctx, now: number, dt: number, ids: string[]) { const S = look(ids, nightness() > .5), m = c.getTransform(), CW = c.canvas.width, CH = c.canvas.height, u = TS * m.a; frame++;
  T.a = m.a; T.e = m.e; T.f = m.f; rest = Math.abs(m.a - scale) < 1e-6 ? rest + 1 : 0; scale = m.a; const first = !squares.size, move = (rest < 6 || ptrs.size > 1) && !first; /* with two fingers down the scale may change again at any moment: nothing is painted sharp until they have lifted */
  if (!whole) { whole = document.createElement('canvas'); whole.width = (B.x1 - B.x0) * WQ; whole.height = (B.y1 - B.y0) * WQ; const g = whole.getContext('2d', { alpha: false })!; g.fillStyle = COL.grass; g.fillRect(0, 0, whole.width, whole.height); }
  const x0 = (0 - m.e) / u, y0 = (0 - m.f) / u, x1 = (CW - m.e) / u, y1 = (CH - m.f) / u, on = (i: number, j: number, a: number) => { const x = B.x0 + i * SQ, y = B.y0 + j * SQ; return x < x1 + a && x + SQ > x0 - a && y < y1 + a && y + SQ > y0 - a; };
  // a piece of a square a frame, the ones on the screen first and the nearest to its middle first of those; the first frame makes all it shows
  if (!move) { let left = first ? 99 : 1; const mx = (x0 + x1) / 2, my = (y0 + y1) / 2; while (left-- > 0) { let best = -1, bd = 1e9; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = on(i, j, 0) ? 0 : 1; if (a && (first || !on(i, j, AHEAD))) continue; const q = squares.get(j * NX + i); if (q && q.q === m.a && q.key === S.key) continue; const d = Math.hypot(B.x0 + (i + .5) * SQ - mx, B.y0 + (j + .5) * SQ - my) + a * 1e3 + (q ? 500 : 0) - (wip && wip.id === j * NX + i && wip.q === m.a && wip.key === S.key ? 1e6 : 0) /* the one begun is finished first */; if (d < bd) { bd = d; best = j * NX + i; } } if (best < 0) { if (!first) small(S, mx, my); break; } make(S, best % NX, (best / NX) | 0, m.a, first); } }
  if (!(move && stretch(c, m))) join(c, S, m.a, m.e, m.f, u);
  if (frame % 30 === 0) drop(on);
  glints(c, now, x0, y0, x1, y1); LIGHTS.length = 0; for (const f of MOVERS) f(c, now, dt); }
/** Lets go of the squares nobody has been near for a while. */
function drop(on: (i: number, j: number, a: number) => boolean) { let px = one.el ? one.el.width * one.el.height : 0; for (const [id, q] of squares) if (q.used < frame - 240 && !on(q.i, q.j, AHEAD)) { squares.delete(id); if (spare.length < 4) spare.push(q.el); } else px += q.el.width * q.el.height; count.kept = squares.size; count.mb = px * 4 / 1e6; }
/** The squares round the screen as one picture: where its corner is from the world's (canvas px at scale q). */
const one: { el: HTMLCanvasElement | null; key: string; q: number; x: number; y: number } = { el: null, key: '', q: 0, x: 0, y: 0 }, MARGIN = 160;
/** Copies the joined picture. It is joined first when it is of another scale or place, or no longer reaches the screen's edges: from the squares there are, old ones stretched, and the small picture where there is none; each square goes into it as it is done (`make`), so a frame copies one picture and not twenty. */
function join(c: Ctx, S: Scene, a: number, e: number, f: number, u: number) { const CW = c.canvas.width, CH = c.canvas.height, W = CW + 2 * MARGIN, H = CH + 2 * MARGIN, E = Math.round(e), F = Math.round(f);
  let dx = one.x + E, dy = one.y + F; const ok = !!one.el && one.key === S.key && one.q === a && one.el.width === W && one.el.height === H && dx <= 0 && dy <= 0 && dx + W >= CW && dy + H >= CH;
  if (!ok) { const X = (t: number) => Math.round(t * u) + E + MARGIN, Y = (t: number) => Math.round(t * u) + F + MARGIN, el = one.el ||= document.createElement('canvas'); if (el.width !== W || el.height !== H) { el.width = W; el.height = H; }
    const g = el.getContext('2d', { alpha: false })!; g.imageSmoothingEnabled = false; if (X(B.x0) > 0 || Y(B.y0) > 0 || X(B.x1) < W || Y(B.y1) < H) { g.fillStyle = COL.edgeDark; g.fillRect(0, 0, W, H); }
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const ax = B.x0 + i * SQ, ay = B.y0 + j * SQ, x = X(ax), y = Y(ay), w = X(ax + SQ) - x, h = Y(ay + SQ) - y; if (x >= W || y >= H || x + w <= 0 || y + h <= 0) continue; const q = squares.get(j * NX + i);
      if (!q) g.drawImage(whole!, i * SQ * WQ, j * SQ * WQ, SQ * WQ, SQ * WQ, x, y, w, h); else { q.used = frame; if (q.q === a) g.drawImage(q.el, x, y); else g.drawImage(q.el, 0, 0, q.el.width - 1, q.el.height - 1, x, y, w, h); } }
    one.key = S.key; one.q = a; one.x = -MARGIN - E; one.y = -MARGIN - F; dx = dy = -MARGIN; count.joined++; }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(one.el!, dx, dy); c.restore(); }
/** While the scale moves: the joined picture, stretched, over the small one where it does not reach. */
function stretch(c: Ctx, m: DOMMatrix): boolean { if (!one.el || !one.q) return false; const k = m.a / one.q, w = Math.round(m.e), h = Math.round(m.f), x = one.x * k + w, y = one.y * k + h, W = one.el.width * k, H = one.el.height * k; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false;
  // only the strips it does not reach, and only the part of it that shows: laid whole under it, the small picture and a fill were two screens more to paint in every frame of a pinch
  const CW = c.canvas.width, CH = c.canvas.height, u = TS * m.a, X0 = Math.max(0, Math.ceil(x)), Y0 = Math.max(0, Math.ceil(y)), X1 = Math.min(CW, Math.floor(x + W)), Y1 = Math.min(CH, Math.floor(y + H)), f = WQ / u;
  const strip = (l: number, t: number, r: number, b: number) => { if (r <= l || b <= t) return; const sx = (l - w) * f - B.x0 * WQ, sy = (t - h) * f - B.y0 * WQ, sw = (r - l) * f, sh = (b - t) * f; if (sx < 0 || sy < 0 || sx + sw > whole!.width || sy + sh > whole!.height) { c.fillStyle = COL.edgeDark; c.fillRect(l, t, r - l, b - t); } c.drawImage(whole!, sx, sy, sw, sh, l, t, r - l, b - t); };
  if (X1 <= X0 || Y1 <= Y0) strip(0, 0, CW, CH); else { strip(0, 0, CW, Y0); strip(0, Y1, CW, CH); strip(0, Y0, X0, Y1); strip(X1, Y0, CW, Y1); c.drawImage(one.el, (X0 - x) / k, (Y0 - y) / k, (X1 - X0) / k, (Y1 - Y0) / k, X0, Y0, X1 - X0, Y1 - Y0); }
  c.restore(); return true; }

/* ---- what moves: light on the water, carried downstream ---- */
const GL = 36, LIFE = 3.4, calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** `?river&still`: the water lies still (for measuring what the glints cost, and if they cost too much). */
const LIE = calm || new URLSearchParams((globalThis as { __q?: string }).__q ?? (typeof location !== 'undefined' ? location.search : '')).has('still');
function glints(c: Ctx, now: number, x0: number, y0: number, x1: number, y1: number) { count.glints = 0; if (LIE) return; const t = now / 1000, R = ripples(); c.save(); c.lineCap = 'round'; c.lineWidth = .055 * TS; c.strokeStyle = L.ripple;
  for (let b = 0; b < 3; b++) { c.beginPath(); let any = 0; for (let i = 0; i < GL; i++) { const p = t / LIFE + hash(i + 50) * 9, n = Math.floor(p), f = p - n, a = Math.sin(f * Math.PI); if (Math.min(2, Math.floor(a * 3)) !== b) continue;
      const k = i * 17 + n * 101, [rx, ry] = R[Math.floor(hash(k) * R.length)], X = rx + f * .9, Y = ry + f * .25; if (X < x0 || X > x1 || Y < y0 || Y > y1 || !wet(X, Y, .3) || Math.abs(X - BRIDGE.x) < 1.5) continue; ripple(c, X, Y, .35 + .5 * hash(k + 2)); any++; } if (any) { c.globalAlpha = [.12, .3, .5][b]; c.stroke(); count.glints += any; } }
  c.restore(); }

if (RIVER) { PLACE3.draw = (c, now, dt, _G, ids) => draw(c, now, dt, ids); after.push(() => { if (scene) scene.key = ''; });
  if ((window as unknown as { __test?: boolean }).__test) Object.assign(window, { __river: () => ({ ...count, trees: scene?.trees.length, treesAt: () => scene?.trees || [], shapes: SHAPES, parts: AREAS.map(q => ({ name: q.name, rooms: q.rooms.map(id => AT[id] || id) })), quay: NODES.jetty, wet, bridge: BRIDGE, home: HOME_R, bounds: B, sent: [...SENT], lamps: LAMPS.map(l => [l[0], l[1]]), isle: ISLE, street: STREET, paths: scene?.paths || [], way: (id: string) => { const w = way(null, id), d = doorOf(id), z = w[w.length - 1]; return w.length > 1 ? Math.hypot(z[0] - d.xOut, z[1] - d.yCor) : null; } }) }); }
