import { LOOK } from '../ui/colours.ts';
// Look study: people who have somewhere to go. Each follows a short list of errands; the frame shown comes from the
// distance walked, so a planted foot stays put, and speed eases in and out at each end of a walk.
import type { Ctx } from '../ui/canvas.ts';
import { TS } from '../ui/layout.ts';
import { tick } from '../ui/still.ts';

export type P = [number, number];
/** go: walk there through these points; do: a pose, facing `way` (radians, 0 = east, clockwise), for some seconds. */
export type Step = { go: P[]; carry?: boolean } | { do: 'stand' | 'talk' | 'lean' | 'type' | 'sit' | 'mug'; way: number; secs: number };
export interface Look { id?: string; jacket: string; skin: string; hair: string; rest: string; /** a cap's colour: it covers the top of the hair, with a brim under it */ cap?: string }
export interface Actor { look: Look | null; steps: Step[]; i: number; t: number; x: number; y: number; a: number; v: number; d: number; len: number; line: P[]; run: number; tall?: number }
export const TOP = 1.25; const PULL = 2.6, TURN = 7; // tiles a second, a second a second, radians a second
export const N = -Math.PI / 2, S = Math.PI / 2, E = 0, W = Math.PI;

/** Corners rounded: each bend becomes a short curve. */
function round(p: P[]): P[] { const o: P[] = [p[0]]; for (let i = 1; i < p.length - 1; i++) { const [a, b, c] = [p[i - 1], p[i], p[i + 1]], la = Math.hypot(b[0] - a[0], b[1] - a[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), r = Math.min(.7, la / 2, lc / 2), u: P = [b[0] + (a[0] - b[0]) * r / la, b[1] + (a[1] - b[1]) * r / la], w: P = [b[0] + (c[0] - b[0]) * r / lc, b[1] + (c[1] - b[1]) * r / lc];
  for (let t = 0; t <= 6; t++) { const q = t / 6; o.push([(1 - q) ** 2 * u[0] + 2 * q * (1 - q) * b[0] + q * q * w[0], (1 - q) ** 2 * u[1] + 2 * q * (1 - q) * b[1] + q * q * w[1]]); } } o.push(p[p.length - 1]); return o; }
export function actor(look: Look | null, x: number, y: number, steps: Step[], start = 0): Actor { const p: Actor = { look, steps, i: -1, t: 0, x, y, a: S, v: 0, d: 0, len: 0, line: [], run: 0 }; next(p); for (let k = 0; k < start * 30; k++) step(p, 1 / 30); return p; }
function next(p: Actor) { p.i = (p.i + 1) % p.steps.length; const s = p.steps[p.i]; p.t = 0; p.d = 0; p.v = 0; if ('go' in s) { p.line = round([[p.x, p.y], ...s.go]); p.len = 0; for (let i = 1; i < p.line.length; i++) p.len += Math.hypot(p.line[i][0] - p.line[i - 1][0], p.line[i][1] - p.line[i - 1][1]); } }
function along(p: Actor, d: number): [number, number, number] { for (let i = 1; i < p.line.length; i++) { const [a, b] = [p.line[i - 1], p.line[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= l && l > 0 || i === p.line.length - 1) { const f = l ? Math.min(1, d / l) : 1; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, Math.atan2(b[1] - a[1], b[0] - a[0])]; } d -= l; } return [p.x, p.y, p.a]; }
const turn = (a: number, to: number, by: number) => { let q = (to - a) % 6.28318; if (q > Math.PI) q -= 6.28318; if (q < -Math.PI) q += 6.28318; return Math.abs(q) <= by ? to : a + Math.sign(q) * by; };
export function step(p: Actor, dt: number) { const s = p.steps[p.i]; p.t += dt;
  if ('go' in s) { const left = p.len - p.d, want = along(p, p.d + .05)[2]; p.a = turn(p.a, want, TURN * dt); const off = Math.abs(((want - p.a + 9.42478) % 6.28318) - Math.PI); // about to set off the other way: turn first
    p.v = off > 1.2 ? 0 : Math.min(p.v + PULL * dt, TOP, Math.sqrt(2 * PULL * Math.max(0, left)) + .06); const by = Math.min(left, p.v * dt); p.d += by; p.run += by; [p.x, p.y] = along(p, p.d); if (left < .012) next(p); }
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
import siteTable from './atlas-site.json' with { type: 'json' };
import worksTable from './atlas-works.json' with { type: 'json' };
import worksUrl from './atlas-works.webp?no-inline';
import siteUrl from './atlas-site.webp';
import lateTable from './atlas-late.json' with { type: 'json' };
import lateUrl from './atlas-late.webp?no-inline';
import riverTable from './atlas-river.json' with { type: 'json' };
import riverUrl from './atlas-river.webp?no-inline';
import { RIVER } from '../river/plan.ts';
interface Table { px: number; at: Record<string, number[]> } // [anchor x, anchor y, w, h, x, y] in atlas px, then the picture's own scale where it is kept smaller than the rest
const A = json as unknown as Table;
const load = (u: string) => { const i = new Image(); i.src = u; return i; }, props = load(propsUrl), folk = load(folkUrl), mask = load(maskUrl), site = load(siteUrl);
export let ready = false; export const cost = { looks: 0, load: 0, dyed: 0 };
/** Called once pictures can be drawn, and again if a sheet that comes after the page brings some that were asked for before it came: whatever was painted without them is painted again. */
export const after: (() => void)[] = [];
const T0 = performance.now();
{ const slow = (window as unknown as { __slowPics?: number }).__slowPics; /* for the check that nothing is painted before the pictures are there: decoding takes this many ms longer */ void Promise.all([props, folk, mask, site].map(i => i.decode())).then(() => slow ? new Promise(r => setTimeout(r, slow)) : 0).then(() => { ready = true; cost.load = performance.now() - T0; for (const f of after) f(); }); }

/* ---- the other sheets ----
   Each has a name and a table of its own, and its pictures are drawn by name like any other. The site sheet is in the page.
   What a new game does not show is not: each late sheet is a file beside the page, asked for when one of its pictures is
   first wanted, or as the page starts if this player's last visit wanted it (docs/ART.md, "Pictures that come after the
   page"). The tables are in the page, so nothing moves when a sheet comes; until then its pictures are not drawn. */
interface Sheet { name: string; url: string; img: HTMLImageElement | null; wanted: boolean; asked: boolean; gone: boolean; missed: boolean; tries: number; timer: number } // wanted: one of its pictures was drawn, or would have been; missed: before it came; gone: not found, so not asked for again
const sheets: Sheet[] = [], on: Record<string, Sheet> = {}; // the sheet each picture lies on, if not the first
function place(name: string, table: unknown, url: string): Sheet { const T = table as Table, sh: Sheet = { name, url, img: null, wanted: false, asked: false, gone: false, missed: false, tries: 0, timer: 0 }; sheets.push(sh);
  for (const k in T.at) { const q = T.at[k].slice(); if (T.px !== A.px) q[6] = (q[6] || 1) * T.px / A.px; A.at[k] = q; on[k] = sh; } return sh; }
place('site', siteTable, siteUrl).img = site; // in the page
place('late', lateTable, lateUrl); // a sheet more: a line like this one, and its two imports
const riverSheet = RIVER ? place('river', riverTable, riverUrl) : null; // the river's centrepieces: nothing asks for them without the switch
place('works', worksTable, worksUrl); // the workshop's (`w_`, tools/art/pack_works.py): asked for when its plot opens
/** Whether a picture can be drawn yet; the first time one is wanted, its sheet is asked for. */
export const here = (name: string) => { const sh = on[name]; if (!sh) return true; if (!sh.wanted) { sh.wanted = true; order(sh); keepUsed([...used() || [], sh.name]); } if (sh.img) return true; sh.missed = true; tick.lacks++; return false; };
function order(sh: Sheet) { if (sh.img || sh.asked) return; sh.asked = true; ask(sh); }
/* The sheets this player's lab has wanted, by name, kept from visit to visit. */
const USED = 'recursive-sheets', used = (): string[] | null => { try { return JSON.parse(localStorage.getItem(USED)!); } catch (e) { return null; } };
function keepUsed(names: string[]) { try { localStorage.setItem(USED, JSON.stringify([...new Set(names)].filter(n => sheets.some(sh => sh.name === n)))); } catch (e) { /* storage may be refused */ } }
/** As the page starts. Somebody coming back (`back`): asks for the sheets their lab has wanted before, or for all if that is not known. */
export function expectSheets(back: boolean) { const u = used(); keepUsed(u || []); if (riverSheet) order(riverSheet); /* Sorting stands at six minutes: with the switch on it is asked for at once */ if (back) for (const sh of sheets) if (!u || u.includes(sh.name)) order(sh); }
/** For tools and checks, which judge a whole picture: asks for every sheet. */
export function wantAll() { sheets.forEach(order); }
/** Asks for a sheet's file. No answer: again after 5 s, then twice as long each time (each failure is a line in the browser's log), and at once when the browser is back online. Not found (an old page, after a release): never again; the next load brings a page and its own sheets. */
function ask(sh: Sheet) { sh.timer = 0; const file = !/^https?:/.test(location.protocol); /* a page opened from disk (the checks) cannot fetch, but shows a picture beside it */
  const show = async (u: string) => { const i = load(u); await i.decode(); sh.img = i; if (ready && sh.missed) for (const f of after) f(); };
  const get = async () => { if (file) return show(sh.url); const r = await fetch(sh.url); if (r.status === 404 || r.status === 410) { sh.gone = true; return; } if (!r.ok) throw new Error(sh.url + ': ' + r.status); return show(URL.createObjectURL(await r.blob())); };
  get().catch(() => { sh.timer = window.setTimeout(() => ask(sh), 5000 * 2 ** sh.tries++); }); }
addEventListener('online', () => { for (const sh of sheets) if (sh.timer) { clearTimeout(sh.timer); ask(sh); } });
/** Every sheet asked for has come, or will not (not found). */
export const settled = () => sheets.every(sh => sh.img || sh.gone || !sh.asked);
/** Whether the first paint for somebody coming back still waits for the late pictures: until each sheet asked for has come or failed once, and for the first half second of the page at most. */
export const worthWaiting = () => performance.now() - T0 < 500 && sheets.some(sh => sh.asked && !sh.img && !sh.gone && !sh.tries);
/** For the checks: the late sheets by name, and what became of each. */
export const sheetStates = () => Object.fromEntries(sheets.filter(sh => sh.img !== site).map(sh => [sh.name, { asked: sh.asked, here: !!sh.img, gone: sh.gone, missed: sh.missed, tries: sh.tries }]));
let light: Uint8ClampedArray | null = null, parts: Uint8ClampedArray | null = null;
const rgb = (h: string) => { if (h[0] !== '#') { const m = h.match(/\d+/g)!; return m.slice(0, 3).map(Number); } if (h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3]; return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); };
/* Every picture in use, in its colours, mirrored if need be and at the map's own scale, made once and copied after that:
   the copy needs no resampling (still.ts does the same for rooms). Each has a small canvas of its own. One big sheet is
   the wrong shape: a browser holds the whole source of every copy until it has painted, so forty people from one 2048 px
   sheet held 640 MB and made it paint several times a frame. While the scale moves the old pictures are stretched; once
   it rests they are made again, a few a frame. */
interface Slot { el: HTMLCanvasElement; q: number; ax: number; ay: number; used: number }
let seen = -1; const A_FRAME = 12; let tmp: HTMLCanvasElement | null = null, tg: CanvasRenderingContext2D | null = null;
let run = false, want = 0, rest = 0, spare = 0, frame = 0, bytes = 0, dyedBytes = 0; const slots = new Map<string, Slot>(), T = { a: 1, e: 0, f: 0 };
export const cacheMB = () => (bytes + dyedBytes) / 1e6;
/* Both stores have a ceiling (24 Dec 2026). The dyed people had none: a big lab left alone at home went from 5 MB of them to 73 in
   eight minutes and was still rising, and a phone closes a page that takes too much. Over its ceiling a store lets go of what was
   used longest ago; for the pictures at the map's scale, only of what has not been on the screen for ten seconds. */
export const KEEP = { dyed: 16e6, slots: 32e6 }; export const kept = () => ({ dyed: dyedBytes, slots: bytes, looks: dyed.size, made: cost.dyed });
/** The pictures made so far, by name (for the checks). */
export const madeNames = () => [...new Set([...slots.keys()].map(k => k.slice(0, k.search(/[<>]/))))];
/** Once a frame, before any picture: the transform the map is drawn with. */
export function begin(c: Ctx) { if (run) return; const m = c.getTransform(); T.a = m.a; T.e = m.e; T.f = m.f; if (!tmp) { tmp = document.createElement('canvas'); tmp.width = tmp.height = 256; tg = tmp.getContext('2d')!; }
  if (tick.n === seen && Math.abs(m.a - want) < 1e-6) return; /* each room and the crowd call this: counted once a frame. Counted at every call, a scale that moved every frame had "rested" six calls later, and every picture was made anew each frame of a zoom */
  seen = tick.n; rest = Math.abs(m.a - want) < 1e-6 ? rest + 1 : 0; want = m.a; spare = A_FRAME; frame++;
  if (bytes > KEEP.slots && frame % 30 === 0) for (const [k, v] of slots) if (v.used < frame - 600) { bytes -= v.el.width * v.el.height * 4; slots.delete(k); } }
/** A person's picture in their own colours, at the atlas's size: made once for each look, so a new scale only copies it. */
const dyed = new Map<string, HTMLCanvasElement>();
function tint(key: string, q: number[], l: Look): HTMLCanvasElement { let el = dyed.get(key); if (el) { dyed.delete(key); dyed.set(key, el); return el; } // to the end of the line: the front is what was used longest ago
  if (!light) { const e = document.createElement('canvas'); e.width = folk.naturalWidth; e.height = folk.naturalHeight; const k = e.getContext('2d', { willReadFrequently: true })!; k.drawImage(folk, 0, 0); light = k.getImageData(0, 0, e.width, e.height).data; k.clearRect(0, 0, e.width, e.height); k.drawImage(mask, 0, 0); parts = k.getImageData(0, 0, e.width, e.height).data; }
  el = document.createElement('canvas'); const w = el.width = q[2], h = el.height = q[3], g = el.getContext('2d')!, W = folk.naturalWidth, out = g.createImageData(w, h), o = out.data, L = light, M = parts!, [J, K, H, R] = [l.jacket, l.skin, l.hair, l.rest].map(rgb), B = rgb(LOOK.folk.box);
  let cut = -1, brim = -1; const C = rgb(l.cap || l.hair), D = C.map(v => v * .55); // a cap: the upper part of whatever hair the picture shows, and a darker brim under it, over hair and brow alike
  if (l.cap) { let a = 1e9, b = -1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (M[((q[5] + y) * W + q[4] + x) * 4 + 2] > 128 && L[((q[5] + y) * W + q[4] + x) * 4 + 3]) { a = Math.min(a, y); b = Math.max(b, y); } cut = a + (b - a) * .5; brim = cut + (b - a) * .14; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((q[5] + y) * W + q[4] + x) * 4, n = (y * w + x) * 4, a = L[i + 3]; if (!a) continue; let r = M[i] / 255, e = M[i + 1] / 255; const b = M[i + 2] / 255, both = Math.min(r, e); r -= both; e -= both; const z = Math.max(0, 1 - r - e - b - both);
    const head = y < cut ? C : y < brim ? D : H; if (y >= cut && y < brim && e > .5) { for (let c = 0; c < 3; c++) o[n + c] = L[i + c] * 1.13 * D[c] / 255; o[n + 3] = a; continue; }
    for (let c = 0; c < 3; c++) o[n + c] = L[i + c] * 1.13 * (J[c] * r + K[c] * e + head[c] * b + R[c] * z + B[c] * both) / 255; o[n + 3] = a; }
  g.putImageData(out, 0, 0); dyed.set(key, el); dyedBytes += w * h * 4; cost.dyed++;
  for (const [k, e] of dyed) { if (dyedBytes <= KEEP.dyed) break; dyedBytes -= e.width * e.height * 4; dyed.delete(k); } return el; }
/** On the river a shadow begins where the thing stands (three cold viewers saw trees and benches float, 25 Dec 2026): the pictures' own fall far to the south-east, the crown's alone. So the shadow in the picture, its near-black, is taken
 *  apart from the thing once, and laid back drawn in about the foot: `k` its size, `up` how far towards the thing (the picture's px), `dark` how strong. */
const SHADOW: Record<string, [k: number, up: number, dark: number]> = { tree1: [.62, 5, .8], tree2: [.62, 5, .8], tree3: [.62, 5, .8], tree4: [.62, 5, .8], bench: [1, 5, .85], picnic: [1, 4, .85] }, apart: Record<string, [HTMLCanvasElement, HTMLCanvasElement]> = {};
function split(name: string, src: CanvasImageSource, q: number[]): [HTMLCanvasElement, HTMLCanvasElement] { const had = apart[name]; if (had) return had; const w = q[2]!, h = q[3]!, two = [0, 1].map(() => { const e = document.createElement('canvas'); e.width = w; e.height = h; return e; }) as [HTMLCanvasElement, HTMLCanvasElement];
  const g = two[0].getContext('2d', { willReadFrequently: true })!, o = two[1].getContext('2d')!; g.drawImage(src, q[4]!, q[5]!, w, h, 0, 0, w, h); const a = g.getImageData(0, 0, w, h), b = o.createImageData(w, h);
  for (let i = 0; i < a.data.length; i += 4) if (Math.max(a.data[i]!, a.data[i + 1]!, a.data[i + 2]!) >= 30 || a.data[i + 3]! >= 250) { for (let c = 0; c < 4; c++) { b.data[i + c] = a.data[i + c]!; } a.data[i + 3] = 0; }
  g.putImageData(a, 0, 0); o.putImageData(b, 0, 0); return apart[name] = two; }
function make(key: string, q: number[], flip: boolean, k: number, look: Look | null | undefined, old?: Slot): Slot { const u = want * TS / (A.px * (q[6] || 1)) * k, el = old?.el || document.createElement('canvas'), w = Math.ceil(q[2] * u) + 2, h = Math.ceil(q[3] * u) + 2; bytes -= old ? el.width * el.height * 4 : 0;
  const g = el.getContext('2d')!; if (el.width !== w || el.height !== h) { el.width = w; el.height = h; } else { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); } bytes += w * h * 4;
  const src = look ? tint(name0(key), q, look) : on[key.slice(0, key.search(/[<>]/))]?.img || props; g.imageSmoothingQuality = 'high'; g.setTransform(flip ? -1 : 1, 0, 0, 1, 1 + (flip ? q[2] * u : 0), 1); const name = name0(key).split('|')[0]!, S = RIVER && !look && SHADOW[name];
  if (S) { const [dark, thing] = split(name, src, q), [z, up, how] = S, X = q[0]! * u, Y = (q[1]! + 4) * u; g.globalAlpha = how; g.drawImage(dark, X - X * z, Y - Y * z - up * u, q[2]! * u * z, q[3]! * u * z); g.globalAlpha = 1; g.drawImage(thing, 0, 0, q[2]! * u, q[3]! * u); }
  else g.drawImage(src, look ? 0 : q[4], look ? 0 : q[5], q[2], q[3], 0, 0, q[2] * u, q[3] * u);
  const r = { el, q: want, ax: 1 + (flip ? q[2] - q[0] : q[0]) * u, ay: 1 + q[1] * u, used: frame }; slots.set(key, r); cost.looks++; return r; }
const name0 = (key: string) => key.replace(/[<>][\d.]+/, '|'); // the same picture mirrored or at another size is dyed once
/* A run of pictures is set down in canvas px. `pics` opens a run and `done` ends it; between them nothing else may draw. Outside a run each picture
   sets the transform and puts it back, which costs a tenth of a millisecond for sixty of them. */
export function pics(c: Ctx) { run = true; c.setTransform(1, 0, 0, 1, 0, 0); }
export function done(c: Ctx) { run = false; c.setTransform(T.a, 0, 0, T.a, T.e, T.f); }
/** Between pics() and done(): draws in the map's own px, over what is there. */
export function world(c: Ctx, f: (c: Ctx) => void) { c.save(); c.setTransform(T.a, 0, 0, T.a, T.e, T.f); f(c); c.restore(); }
/** One picture, its foot at (x, y) in tiles. */
export function pic(c: Ctx, name: string, x: number, y: number, flip = false, k = 1, look?: Look | null) { const q = A.at[name]; if (!q || !here(name)) return; const key = name + (flip ? '<' : '>') + k + (look ? look.id ??= look.jacket + look.skin + look.hair + look.rest + (look.cap || '') : ''); let r = slots.get(key);
  if (!r || r.q !== want && rest >= 6 && spare-- > 0) r = make(key, q, flip, k, look, r); r.used = frame;
  if (!run) c.setTransform(1, 0, 0, 1, 0, 0); const X = x * TS * T.a + T.e, Y = y * TS * T.a + T.f; if (r.q === want) c.drawImage(r.el, Math.round(X - r.ax), Math.round(Y - r.ay)); else { const z = want / r.q; c.imageSmoothingEnabled = false; c.drawImage(r.el, X - r.ax * z, Y - r.ay * z, r.el.width * z, r.el.height * z); c.imageSmoothingEnabled = true; } if (!run) c.setTransform(T.a, 0, 0, T.a, T.e, T.f); }
/** One picture stretched by (sx, sy) about the point (px, py), in tiles: a board folding over, a table settling. Inside `into` only. */
export function picFit(c: Ctx, name: string, x: number, y: number, k: number, sx: number, sy: number, px = x, py = y) { const q = A.at[name]; if (!q || !here(name)) return; const key = name + '>' + k; let r = slots.get(key); if (!r || r.q !== want && rest >= 6 && spare-- > 0) r = make(key, q, false, k, null, r); r.used = frame;
  const z = want / r.q, X = x * TS * T.a + T.e - r.ax * z, Y = y * TS * T.a + T.f - r.ay * z, PX = px * TS * T.a + T.e, PY = py * TS * T.a + T.f; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(r.el, PX + (X - PX) * sx, PY + (Y - PY) * sy, r.el.width * z * sx, r.el.height * z * sy); c.restore(); }
/** Has a picture ready at the map's scale, making it if this frame can still afford one: whether it is ready. */
export function prepPic(name: string, flip = false, k = 1): boolean { const q = A.at[name]; if (!q || !here(name)) return true; const key = name + (flip ? '<' : '>') + k, r = slots.get(key); if (r && r.q === want) return true; if (spare-- > 0) { make(key, q, flip, k, null, r); return true; } return false; }
/** Draws into another canvas (a building's standing picture) at the map's scale: what `f` sets down lands on the same pixels as on the map. */
export function into(c: Ctx, f: () => void) { const m = c.getTransform(), k = { ...T }, b = spare; if (!tmp || Math.abs(m.a - want) > 1e-6) begin(c); T.a = m.a; T.e = m.e; T.f = m.f;
  if (!c.canvas.isConnected) { spare = 1e9; rest = Math.max(rest, 6); } /* a standing picture takes every picture at its own scale. Drawn straight onto the map while its scale moves (a pinch that leaves no standing picture to stretch), the pictures there are are stretched: making each anew every frame cost more than the frame */
  f(); spare = b; Object.assign(T, k); }
/** How far a picture reaches from its foot (tiles): left, up, right, down. */
export function reach(name: string): number[] { const q = A.at[name] || [0, 0, 0, 0], u = 1 / (A.px * (q[6] || 1)); return [q[0] * u, q[1] * u, (q[2] - q[0]) * u, (q[3] - q[1]) * u]; }
const COLS = LOOK.folk.job, SK = LOOK.folk.skin, HR = LOOK.folk.hair, TR = LOOK.folk.rest;
/** Someone's colours, from their job and a number of their own. */
export const looks = (role: keyof typeof COLS, n: number): Look => ({ jacket: COLS[role], skin: SK[(n * 7 + 2) % 5], hair: HR[(n * 5 + 1) % 6], rest: TR[n % 3] });
export const INES: Look = { jacket: COLS.ines, skin: SK[2], hair: HR[3], rest: LOOK.folk.inesRest };
/** Ines, Otto and Bisi (src/river/who.ts). Nobody else wears their colours. */
export const THREE: Record<'ines' | 'otto' | 'bisi', Look> = { ines: INES, otto: { jacket: COLS.otto, skin: SK[0], hair: LOOK.folk.white, rest: TR[0] }, bisi: { jacket: COLS.eng, skin: SK[4], hair: HR[0], rest: TR[0], cap: LOOK.folk.cap } };
const TOWN = LOOK.folk.town;
export const townLook = (n: number): Look => ({ jacket: TOWN[n % 6], skin: SK[(n * 3) % 5], hair: HR[(n * 5 + 3) % 6], rest: LOOK.folk.townRest[n % 3] });
