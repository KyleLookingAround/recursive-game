// The Machine hall's sockets: which rooms still to loop would bring the Machine nearer. Asked of the rules (what would
// they count if this room looped?), never a list of rooms, so a change to what the Machine needs shows by itself.
import { MACHINE_COST, ROOM_DEFS, machineLooping, machineRooms } from '../sim/logic.ts';
import type { State } from '../sim/logic.ts';

/** Whether room k, once it loops, would count towards the Machine: not after the Machine stands or has all it needs,
    nor a room that only opens once it does. */
export function canCount(s: State, k: number): boolean {
  if (s.machine || machineRooms(s) || ROOM_DEFS[k].open?.machine || s.st[k].auto >= 3) return false;
  const t = { ...s, st: s.st.map((x, i) => i === k ? { ...x, built: true, auto: 3 } : x) };
  return machineLooping(t) > machineLooping(s);
}
/** Whether the Machine cannot do without room k: every other room looping would still not be enough. */
export function mustLoop(s: State, k: number): boolean {
  return canCount(s, k) && !machineRooms({ ...s, st: s.st.map((x, i) => i === k ? x : { ...x, built: true, auto: 3 }) });
}
/** Whether the Machine is for sale: its hall stands, its rooms are ready and its beat has said so. `paid`: and there is the money for it. */
export const machineOffered = (s: State, paid = false) => !s.machine && !!s.rooms.hall && machineRooms(s) && !!s.rv.machine && (!paid || s.c.gte(MACHINE_COST));
let key = '', now: number[] = [];
/** Every room's socket: 0 can't bring the Machine nearer now, 1 would, 2 would and must. Worked out again only when a
    room's automation or the Machine changes. */
export function socketsOf(s: State): number[] {
  let q = s.machine + ':'; for (const x of s.st) q += x.built ? x.auto : '-';
  if (q !== key) { key = q; now = s.st.map((_, k) => mustLoop(s, k) ? 2 : canCount(s, k) ? 1 : 0); } return now;
}
