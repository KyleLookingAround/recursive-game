// The training rooms and the lab's floor plan, from content/rooms.json (checked against types.ts when it loads).
// A training room's index is its place in this list, the one place indices come from: state arrays (s.st, s.grad),
// derive().sd and the plot ids ('s0', 's1'...) all follow it. Ids and order are permanent; a new room goes at the end.
// Pure: no DOM. Tests may add rooms with addRooms() before the rules load (tests/rooms.test.ts, src/ui/testrooms.ts).
import roomsJson from '../../content/rooms.json' with { type: 'json' };
import { FILES, derivedAct, machineRules, roomRules, trainingRoom } from './check.ts';
import type { FacilityPlot, GradKind, MachineDef, Plot, RoomsFile, TrainingRoomDef } from './types.ts';

function load(v: unknown): RoomsFile {
  const out: string[] = []; FILES.rooms(v, 'rooms', out);
  if (!out.length) { const f = v as RoomsFile; out.push(...roomRules(f.rooms, true, f.facilities), ...machineRules(f.machine, f.rooms)); }
  if (out.length) throw new Error('content/rooms.json does not match its type:\n' + out.slice(0, 5).join('\n'));
  return v as RoomsFile;
}
const file = load(roomsJson);
/** Every training room, in build order. */
export const ROOM_DEFS: TrainingRoomDef[] = file.rooms.slice();
/** The plots of the rooms that aren't training rooms, in the order the floor lists them. */
export const FACILITIES: FacilityPlot[] = file.facilities;
/** What the Machine needs (rooms.json, `machine`): looping rooms, rooms after Act III built, and its price. */
export const MACHINE: MachineDef = file.machine;

/** Add rooms after the shipped ones (tests only: call it before anything imports src/sim/logic.ts). Checked like the file. */
export function addRooms(defs: unknown[]): void {
  const out: string[] = [];
  defs.forEach((d, i) => trainingRoom(d, 'added room ' + i, out));
  if (!out.length) out.push(...roomRules([...ROOM_DEFS, ...defs as TrainingRoomDef[]], false, FACILITIES));
  if (out.length) throw new Error('added rooms do not match the room type:\n' + out.slice(0, 5).join('\n'));
  ROOM_DEFS.push(...defs as TrainingRoomDef[]);
}

/** Training room k's act: its own `act`, or the one its place gives it (derivedAct). */
export const roomAct = (k: number) => ROOM_DEFS[k].act ?? derivedAct(k);
/** Training room k's place on the cost curve (BUILD, CS, VAL): its own `rank`, or its index. */
export const roomRank = (k: number) => ROOM_DEFS[k].rank ?? k;
/** A training room's index by id, or -1. */
export const roomIndex = (id: string) => ROOM_DEFS.findIndex(r => r.id === id);
/** The index of the room that graduates into this kind, or -1. */
export const gradIndex = (kind: GradKind) => ROOM_DEFS.findIndex(r => r.grad?.kind === kind);
/** A training room's plot id on the floor ('s0' for the first), and back (-1 for any other plot). */
export const siteId = (k: number) => 's' + k;
export function siteK(id: string): number { const m = /^s(\d+)$/.exec(id); return m ? +m[1] : -1; }

/**
 * The floor plan: every plot by id, in drawing order. Facilities keep their listed order; each training room's plot
 * goes before the first facility that comes after it in reading order (top to bottom, then left to right), so a room
 * added at the end of the list draws where its plot sits.
 */
export function floorPlan(): Record<string, Plot> {
  const out: Record<string, Plot> = {}, after = (a: Plot, b: Plot) => a.y > b.y || (a.y === b.y && a.x > b.x);
  const rooms = ROOM_DEFS.map((r, k) => ({ id: siteId(k), plot: r.plot }));
  for (const f of FACILITIES) {
    for (const r of rooms.filter(r => !(r.id in out) && after(f.plot, r.plot))) out[r.id] = { ...r.plot };
    out[f.id] = { ...f.plot };
  }
  for (const r of rooms) if (!(r.id in out)) out[r.id] = { ...r.plot };
  return out;
}

/** Ground kept clear for rooms to come, so none that stands ever moves: plan their plots here (docs/ART.md, "The campus"). The robot factory
 *  (docs/ideas/ROBOTS.md) stands wide by the freight line, its door north to a path it shares with Robot hand. The station, a platform and a small square, is on the
 *  same line; `stationPath` runs from it to the training block's east door ('be' and 'south' in walks.ts), and so to the first house. */
export const RESERVED: Record<string, { x: number; y: number; w: number; h: number }> = {
  translation: { x: 33.8, y: 1.8, w: 5.6, h: 4.6 }, robotHand: { x: 28.6, y: 41, w: 6.6, h: 5 }, factory: { x: 27, y: 48.4, w: 10.5, h: 4.6 }, labScience: { x: 33.8, y: 8.8, w: 6.2, h: 4.8 },
  redTeam: { x: -17.6, y: 23.8, w: 6.6, h: 4.6 }, interpretability: { x: -10, y: 23.8, w: 5.8, h: 4.4 },
  hedgeMaze: { x: -11.6, y: 29.6, w: 7, h: 7 }, glasshouse: { x: -22.7, y: 1.6, w: 5, h: 4.4 }, goodsYard: { x: 27, y: 53.6, w: 10.5, h: 1.9 },
  station: { x: 19.16, y: 52, w: 4.2, h: 3.5 }, stationPath: { x: 19.16, y: 40, w: 1.6, h: 12 },
  bellTower: { x: -4.2, y: 27.5, w: 2.3, h: 3 }, greatHall: { x: .4, y: 42.6, w: 12, h: 8 } }; // the founder's plan (docs/founder/PLAN.md): a bell tower that robots build, west of the walk; and the great hall where robots wake, on the data halls' old ground, which is lawn and trees until then
