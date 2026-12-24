// What stands on the river's map besides the lab's rooms: the village's houses, and whatever comes with it (a halt, a stop, a
// jetty). Each is painted into the ground's kept squares (ground.ts), so it costs nothing once it stands; what moves is drawn
// elsewhere. Whoever adds one gives it here, before the first frame.
import type { Ctx } from '../ui/canvas.ts';
import { village } from './townpaint.ts';

/** Paints a house at its door's middle, its foot at y, its roof dyed in tone 0 to 3 (dark: red is a cheat's). */
export type House = (model: number, x: number, y: number, roof: number) => void;
export interface Stand {
  /** What it looks like now, in a few characters: the ground is painted again only when this changes, and the night with it. Asked every frame, so keep it cheap. */
  key: () => string;
  /** The ground it takes, [x, y, w, h] in tiles: no tree grows there. */
  boxes: () => [number, number, number, number][];
  /** Paints it, back to front, in world px (TS a tile). `near(x, y, r)`: whether anything within r tiles of there is on this square: leave out what is not. */
  paint: (c: Ctx, near: (x: number, y: number, r: number) => boolean, night: boolean, house: House) => void;
  /** Its windows at night, [x, y, w, h] in tiles: shown in their day colours, with a little light on the ground before them. */
  lit?: () => [number, number, number, number][];
  /** The lamp posts it brings, [x, y] in tiles. */
  lamps?: () => [number, number][];
}
export const STANDS: Stand[] = [village];
/** What moves on the water or the road, drawn each frame over the ground and under the rooms and the people, in world px. */
/** Drawn over the night: what a lamp of its own keeps bright. `night`: 0 to 1. */
export const GLOWS: ((c: Ctx, night: number) => void)[] = [];
export const LIGHTS: [number, number][] = []; // lamps on what moves, in tiles, this frame: they light the ground round them at night (study.ts)
export const MOVERS: ((c: Ctx, now: number, dt: number) => void)[] = [];
export const standsKey = () => STANDS.map(q => q.key()).join('/');
/** What stands in a room now, as [picture, x, y, size], in tiles from its corner: study.ts says. Asked before and after a buy, it tells where the thing bought will stand (inside.ts). */
export const STOCK: { of: ((id: string) => [string, number, number, number][]) | null } = { of: null };
