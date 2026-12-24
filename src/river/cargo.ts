// The boat's trips, as rules (docs/ideas/WAYS.md): it sets out when racks, generators or chillers have been bought, one boat
// at a time; what is bought while it is out waits for the next trip, and more at once is a bigger boat. It decides nothing in
// the lab: what was bought works at once. Pure: no DOM, no drawing. boat.ts draws it.

export type Goods = 'rack' | 'generator' | 'chiller';
export type Load = Record<Goods, number>;
export const KINDS: Goods[] = ['rack', 'generator', 'chiller'];
/** Each boat: how many things it is for at most, how long it is (tiles), and where its cargo stands along the deck, from its middle towards the stern. */
export const BOATS = [{ most: 3, long: 3.2, at: [-.95, -.35, .25] }, { most: 8, long: 4.1, at: [-1.3, -.7, -.1, .5] }, { most: Infinity, long: 5, at: [-1.7, -1.1, -.5, .1, .7] }];
/** Seconds: from out of sight to the jetty, tied up before the first thing is ashore, between two things, before it casts off, and away. */
export const TIME = { come: 11, tie: 1.6, each: 1.7, off: 1.4, go: 13 };
export interface Trip { st: 'come' | 'lie' | 'go'; t: number; size: number; load: Load; cargo: Goods[]; ashore: number }
export interface Port { wait: Load; trip: Trip | null }
const none = (): Load => ({ rack: 0, generator: 0, chiller: 0 });
export const count = (l: Load) => KINDS.reduce((n, k) => n + l[k], 0);
export const newPort = (): Port => ({ wait: none(), trip: null });
/** Bought: it comes with the next boat. */
export function order(p: Port, add: Partial<Load>) { for (const k of KINDS) p.wait[k] += Math.max(0, add[k] || 0); }
/** What stands on the deck for a load: one of each kind at least, the rest by their share, so that the deck says what was bought. */
export function onDeck(l: Load, room: number): Goods[] { const have = KINDS.filter(k => l[k] > 0), n = Math.min(room, count(l)), out: Load = none(); for (const k of have) out[k] = 1;
  for (let i = have.length; i < n; i++) { const k = have.reduce((a, b) => l[b] / (out[b] + 1) > l[a] / (out[a] + 1) ? b : a); out[k]++; } return KINDS.flatMap(k => Array(out[k]).fill(k) as Goods[]); }
/** One step of `dt` seconds. `may`: whether a vehicle may set out now (vehicles.ts); asked only when there is something to bring. Returns what happened: it set out, it tied up, a thing came ashore, or it was gone. */
export function step(p: Port, dt: number, may: () => boolean): 'out' | 'tied' | 'ashore' | 'gone' | null { const T = p.trip;
  if (!T) { const n = count(p.wait); if (!n || !may()) return null; const size = BOATS.findIndex(b => n <= b.most); p.trip = { st: 'come', t: 0, size, load: p.wait, cargo: onDeck(p.wait, BOATS[size].at.length), ashore: 0 }; p.wait = none(); return 'out'; }
  T.t += dt;
  if (T.st === 'come') { if (T.t < TIME.come) return null; T.st = 'lie'; T.t = 0; return 'tied'; }
  if (T.st === 'lie') { if (T.ashore < T.cargo.length) { if (T.t < TIME.tie + T.ashore * TIME.each) return null; T.ashore++; return 'ashore'; } if (T.t < TIME.tie + (T.cargo.length - 1) * TIME.each + TIME.off) return null; T.st = 'go'; T.t = 0; return null; }
  if (T.t < TIME.go) return null; p.trip = null; return 'gone'; }
/** How far along its way it is, 0 out of sight to 1 at the jetty: it slows as it comes in, and gathers way as it leaves. */
export const along = (T: Trip) => { const e = (f: number) => 1 - (1 - f) ** 2, f = Math.max(0, Math.min(1, T.t / (T.st === 'come' ? TIME.come : TIME.go))); return T.st === 'lie' ? 1 : T.st === 'come' ? e(f) : 1 - f * f; };
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], WHERE: Record<Goods, string> = { rack: 'the server room', generator: 'the works', chiller: 'the works' };
/** What a tap on it says, in the founder's words: "Four racks for the server room." */
export function says(T: Trip): string { if (T.st === 'go') return 'Empty now. It\'ll be back when you buy something heavy.'; const have = KINDS.filter(k => T.load[k] > 0), some = (k: Goods) => T.load[k] === 1 ? 'a ' + k : (NUM[T.load[k]] || String(T.load[k])) + ' ' + k + 's', L = have.map(some);
  const t = L.length === 1 ? L[0] + ' for ' + WHERE[have[0]] + '.' : L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1] + ', just off the river.'; return t[0].toUpperCase() + t.slice(1); }
