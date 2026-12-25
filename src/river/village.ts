// The village: who lives in which house, and who found none (docs/ideas/WAYS.md). One rule, in this file alone. The staff fill
// the houses in the order they were hired, PER to a house: the first row first, then the rest, each house going up when its
// first person moves in. Whoever moves in past the first row came by train; whoever comes when every house is full lives out of
// the village and takes the bus. It all follows from how many staff there are: nothing is saved, and the rules never read it.
// Looks only. No DOM, no drawing: townpaint.ts paints it.
import json from '../../docs/design/river.json' with { type: 'json' };
import { NODES, PLOTS, STREET, smooth, wet } from './plan.ts';
import type { P } from './plan.ts';

export interface House { x: number; y: number; model: number; row?: string | null }
/** How many staff share a house. */
export const PER = 2;
const D = json as unknown as { houses: (House & { minute: number })[]; buildings: { name: string; x: number; y: number }[] };
/** Houses a little off the plan's place, [from x, y, to x, y]: one stood with its step in the river, and the bus's road needs room among the others, and one stood behind the lounge's wall: it is the last to go up, out along that road. */
const MOVED = [[31.72, 6.69, 31.6, 6.6], [-27.54, 6.53, -27.54, 6.25], [38.67, 5.43, 38.9, 4.2], [40.88, 8.54, 40.88, 9.6], [41.39, 12.01, 41.39, 12.75], [40.84, 15.2, 40.84, 15.6], [34.24, 7.5, 43.4, 4.6]];
/** Every house of the village, in the order they fill: the first row, then the plan's order. */
export const HOMES: House[] = D.houses.map((h, i) => ({ h, i })).sort((a, b) => +(a.h.x === 34.24) - +(b.h.x === 34.24) || +(b.h.row === 'first') - +(a.h.row === 'first') || a.h.minute - b.h.minute || a.i - b.i).map(({ h }) => { const to = MOVED.find(m => m[0] === h.x && m[1] === h.y); return to ? { ...h, x: to[2], y: to[3] } : h; });
/** The first row: it stands from the first minute, with people of the village in it before the lab has staff. */
export const FIRST = HOMES.filter(h => h.row === 'first').length;
/** What a tap on a house says, before anybody of the lab lives in it. */
export const VILLAGERS = 'Village people. They were here before the lab.';
/** The house at (x, y), in tiles, of those that stand. */
export const houseUnder = (x: number, y: number) => standing().find(h => Math.abs(x - h.x) < 1.25 && y > h.y - 1.7 && y < h.y + 1.7) || null;
/** The church, there from the start at the street's right end. */
export const CHURCH = D.buildings.find(b => b.name === 'church')!;
/** How many people all the houses hold. */
export const FULL = HOMES.length * PER;

let staff = 0;
/** How many houses stand for so many staff. */
export const standFor = (n: number) => Math.max(FIRST, Math.min(HOMES.length, Math.ceil(n / PER)));
/** The houses that stand now. */
export const standing = (): House[] => HOMES.slice(0, standFor(staff));
/** The rule for the windows (the founder's): at night a house is lit while somebody lives in it, at work or not. A dark window means one
 *  thing, that the last of them has left for good. Never dim one for any other reason: not for the hour, not for a shift, not to save light. */
export const lit = standing;
/** What the village's look depends on. */
export const villageKey = () => 'v' + Math.min(FULLEST, Math.floor(staff / PER)) + '.' + standFor(staff) + (staff > FULL ? 'b' : '');
/** How much stands round the `i`-th house, 0 nothing to 4 the fullest: it grows as others move in after them. The first row was lived in before there was a lab. */
export const lived = (i: number) => { const n = Math.floor(staff / PER) - i + (i < FIRST ? 5 : 0); return GROWN.filter(g => n >= g).length; };
const GROWN = [1, 4, 8, 13], FULLEST = HOMES.length + 13;
/** Whether anybody lives out of the village: the bus stop stands, and its road is laid. */
export const busRuns = () => staff > FULL;
/** How the n-th to be hired (0 the first) comes on the first day. */
export const comesBy = (n: number): 'foot' | 'train' | 'bus' => n < FIRST * PER ? 'foot' : n < FULL ? 'train' : 'bus';

/** Each desk's place in the order of hiring, for the desks somebody is drawn at. */
const place = new Map<number, number>();
/** The lab has `n` staff, and is drawn with people at these desks. Whoever is new takes the newest place that nobody drawn has; a lab just
 *  loaded, drawn with fewer than it has, spreads them over all its places. A desk keeps its place as long as somebody sits at it. */
export function settle(desks: number[], n: number): void {
  const fresh = !place.size, here = new Set(desks); staff = n;
  for (const d of place.keys()) if (!here.has(d) || place.get(d)! >= n + own.size) place.delete(d);
  for (const d of desks) if (own.has(d)) place.set(d, own.get(d)!);
  const taken = new Set([...place.values(), ...own.values()]), some = desks.filter(d => d && !place.has(d));
  some.forEach((d, i) => { let k = fresh ? Math.floor((i + .5) * n / some.length) : Math.max(0, n - 1) /* a new lab draws somebody at the first desk before anybody is hired: they live in the first house */; while (k > 0 && taken.has(k)) k--; if (taken.has(k)) while (taken.has(k)) k++; place.set(d, k); taken.add(k); });
}
/** Desks whose place is their own whenever they are taken (who.ts). Nobody else is given one of these, hired yet or not. */
const own = new Map<number, number>();
export function keep(desk: number, n: number): void { own.set(desk, n); }
export const isKept = (n: number) => { for (const k of own.values()) if (k === n) return true; return false; };
/** A lab loaded afresh, and for checks: nobody has a place yet. */
export function empty(): void { place.clear(); staff = 0; }
/** The house of the one at this desk; null: none, they live out of the village. */
export function houseOf(desk: number): House | null { const k = place.get(desk); return k == null ? HOMES[0] : houseAt(k); }
/** The place in the order of hiring of the one at this desk. */
export const placeOf = (desk: number) => place.get(desk);

/** The nearest point of the street. */
export const kerb = (x: number, y: number): P => STREET.reduce((a, b) => Math.hypot(b[0] - x, b[1] - y) < Math.hypot(a[0] - x, a[1] - y) ? b : a);
/** The street's height beside the houses at x: the street runs north to south at its right end, so only the part before that. */
const roadAt = (x: number) => STREET.reduce((a, b) => b[0] < 38 && b[1] < 8 && Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a)[1];
/** From a house's door to the street. A house on the street's far side has its door away from it: the way goes round the house's side. */
export function doorWay(h: House): P[] { const door: P = [h.x, h.y + .95], r = roadAt(h.x);
  if (h.x > 42) return [door, [h.x, 6.7], [38.3, 6.7]]; if (h.x < 37 && r < h.y) return [door, [h.x + 1.33, h.y + .95], [h.x + 1.33, r]]; return [door, h.x < 37 ? [h.x, r] : kerb(h.x, h.y + .95)]; }
/** Where the bus stops: on the street's near side by grading, at the right edge of the home view. Whoever has no house waits here. */
export const STOP: P = [22.6, 4.75];
/** The road the bus takes, from the right: over the meadow into the village, and the length of its street. It drives on the street's far side, where no roof stands over the road, and pulls over at the stop; who walks there keeps to the near side (`verge`). */
const EAST: P[] = smooth<P>([[82, 4.6], [70, 5.8], [58, 6.7], [48, 7.2], [42, 7.15], [38.2, 6.95], [34.1, 5.42]]);
export const COUNTRY = EAST.filter(p => p[0] > 37.6);
const over = (x: number) => { const f = Math.max(0, Math.min(1, (2.9 - Math.abs(x - STOP[0])) / 1.9)); return -.38 + .8 * f * f * (3 - 2 * f); };
export const ROAD: P[] = [...EAST.map((p): P => [p[0], p[1] - .3]), ...STREET.filter(p => p[0] < 34 && p[1] < 6).reverse().map((p): P => [p[0], p[1] + over(p[0])])];
/** Moves whoever walks along the street to its near side. */
export const verge = (l: P[]): P[] => l.map(q => q[0] < 36 && q[1] < 6 && STREET.some(p => Math.abs(p[0] - q[0]) < .4 && Math.abs(p[1] - q[1]) < .25) ? [q[0], q[1] + .5] : q);
/** From where the one at this desk lives, or where the bus sets them down, to the street. */
export function outOf(desk: number): P[] { const h = houseOf(desk); return h ? doorWay(h) : [STOP, [STOP[0] - 1.2, STOP[1] - .3], [STOP[0] - 1.2, roadAt(STOP[0] - 1.2)]]; }

/** The ground beside a house for its garden, x, y, w, h: behind it, between the house and the railway; to the right of it on the street's bend; before it on the street's near side. No two as wide or as deep. null: there is no room. */
export function yardOf(h: House): [number, number, number, number] | null { const vary = (i: number) => { const q = Math.sin(h.x * 12.9 + h.y * 78.2 + i * 37.7) * 43758.5; return q - Math.floor(q); }, wide = 1.75 + .75 * vary(0), off = .24 * vary(1) - .12;
  const out: [number, number, number, number] = h.x > 40 ? [h.x + 1.45, h.y - .5, 1.9, 1.9] : roadAt(h.x) > h.y || h.x > 37 ? [h.x - wide / 2 + off, Math.max(RAIL.y + .8, h.y - 3.35 + .55 * vary(2)), wide, 0] : [h.x - 1.05, h.y + 1.95, 2.1, 1.3]; if (!out[3]) out[3] = Math.min(1.45, h.y - 1.95 - out[1]); const [x, y, w, d] = out;
  if (d < .7 || x < RAIL.to + .3 && x + w > RAIL.from - .3 && y < RAIL.y + 1.9 /* the halt's platform */ || [[x, y], [x + w, y], [x, y + d], [x + w, y + d]].some(q => wet(q[0], q[1], -.45)) || Object.values(PLOTS).some(r => x + w > r.x - .5 && x < r.x + r.w + .5 && y + d > r.y - 1.4 && y < r.y + r.h + .5)) return null; return out; }

/* ---- the halt ---- */
/** The railway runs behind the houses, east to west, right across the map; the halt is where the first new houses will stand. */
export const RAIL = { y: -3.1, halt: -8.4, from: -11.6, to: -5.2 };
/** From the halt's platform to the street: down between two houses. */
export const HALTWAY: P[] = [[RAIL.halt, RAIL.y + 1], [RAIL.halt, 1], [RAIL.halt, NODES.west[1]]];
/** From the halt's platform to a house's door: down to the street, along it, and in. */
export function wayIn(h: House): P[] { const out = doorWay(h).reverse(), near = (q: P) => STREET.indexOf(kerb(q[0], q[1])), a = near(HALTWAY[HALTWAY.length - 1]), b = near(out[0]), l = a < b ? STREET.slice(a + 1, b) : STREET.slice(b + 1, a).reverse(); return [...HALTWAY, ...l, ...out]; }
/** The house of the n-th to be hired; null: there was none left. */
export const houseAt = (n: number): House | null => HOMES[Math.floor(n / PER)] || null;
/** How many staff the lab had when it was last looked at. */
export const staffNow = () => staff;
/** The ground the village keeps clear of trees: every house's, standing yet or not, the railway and the way to it, the church, the bus stop. Boxes: x, y, w, h. */
export const CLEAR: [number, number, number, number][] = [...HOMES.map(h => [h.x - 1.1, h.y - 1.4, 2.6, 2.6] as [number, number, number, number]), [-60, RAIL.y - .9, 150, 1.8], [RAIL.from, RAIL.y, RAIL.to - RAIL.from, 1.6], [RAIL.halt - .3, RAIL.y, .6, 4], ...HOMES.flatMap(h => { const y = yardOf(h); return y ? [y] : []; }), [CHURCH.x - .5, CHURCH.y - 2.4, 1, 3.2], [STOP[0] - 1, STOP[1] - 1, 2, 1], ...COUNTRY.map(p => [p[0] - .5, p[1] - 1.7, 1, 2.3] as [number, number, number, number])];
