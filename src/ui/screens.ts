// Wall-screen drawers, by key. Each training room's `screen` in content/rooms.json names one; rooms.ts adds a drawer for
// every bench task (the task's own drawing) and the Block towers screen (attempts plus a history strip), and checks
// at start-up that every room's screen exists. A new room needs a data entry and, if no drawer fits, one here.
// Type-only imports: this module runs nothing else when it loads, so src/ui/testrooms.ts can register a drawer early.
import type { Ctx } from './canvas.ts';
import type { Box } from './tasks/util.ts';

/** A wall screen: draws the room's current attempt (t = 0..1 progress, rev = show the verdict); done() hears each finished one. */
export interface Screen { draw(x: any, c: Ctx, b: Box, t: number, rev: boolean, wall?: boolean): void; done?(x: any): void; tag?(x: any): string; }
export const SCREENS: Record<string, Screen> = {};
/** Register a drawer under a key (an existing key keeps its drawer). */
export function addScreen(key: string, sc: Screen): void { if (!SCREENS[key]) SCREENS[key] = sc; }
