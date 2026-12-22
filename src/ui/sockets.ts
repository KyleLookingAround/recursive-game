// The Machine hall's sockets: which rooms still to loop would bring the Machine nearer. Asked of the rules (what would
// they count if this room looped?), never a list of rooms, so a change to what the Machine needs shows by itself.
import { ROOM_DEFS, machineLooping, machineRooms } from '../sim/logic.ts';
import type { State } from '../sim/logic.ts';

/** Whether room k, once it loops, would count towards the Machine: not after the Machine stands or has all it needs,
    nor a room that only opens once it does. */
export function canCount(s: State, k: number): boolean {
  if (s.machine || machineRooms(s) || ROOM_DEFS[k].open?.machine || s.st[k].auto >= 3) return false;
  const t = { ...s, st: s.st.map((x, i) => i === k ? { ...x, built: true, auto: 3 } : x) };
  return machineLooping(t) > machineLooping(s);
}
let key = '', now: boolean[] = [];
/** canCount for every room, worked out again only when a room's automation or the Machine changes. */
export function countable(s: State): boolean[] {
  let q = s.machine + ':'; for (const x of s.st) q += x.built ? x.auto : '-';
  if (q !== key) { key = q; now = s.st.map((_, k) => canCount(s, k)); } return now;
}
