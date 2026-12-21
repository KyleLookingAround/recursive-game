// Test hook: with window.__test set, a page may add training rooms (window.__rooms, entries shaped like content/rooms.json)
// and wall-screen drawers (window.__screens) before the game loads. It shows a new room is a data entry plus a drawer
// (tests/ui_check.py, `ui rooms`). src/main.ts imports this first, so the rooms are in the list before the rules read it.
// Players never get it.
import { addRooms } from '../data/rooms.ts';
import { addScreen } from './screens.ts';
import type { Screen } from './screens.ts';

const W = window as unknown as { __test?: boolean; __rooms?: unknown[]; __screens?: Record<string, Screen> };
if (W.__test) {
  for (const k in W.__screens || {}) addScreen(k, W.__screens![k]);
  if (W.__rooms) addRooms(W.__rooms);
}
