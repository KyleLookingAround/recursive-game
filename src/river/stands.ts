// What stands on the river's map besides the lab's rooms: the village's houses, and whatever comes with it (a halt, a stop, a
// jetty). Each is painted into the ground's kept squares (ground.ts), so it costs nothing once it stands; what moves is drawn
// elsewhere. Whoever adds one gives it here, before the first frame.
import type { Ctx } from '../ui/canvas.ts';
import { HOUSES } from './plan.ts';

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
}
/** The front row, along the top of home: eight houses, always there, everybody in. */
const frontRow: Stand = {
  key: () => '', boxes: () => [],
  paint: (_c, near, _night, house) => HOUSES.forEach((h, i) => { if (near(h.x, h.y, 3)) house(h.model, h.x, h.y + .8, i % 4); }),
  lit: () => HOUSES.map(h => [h.x - 1, h.y + (h.model === 2 ? .1 : .9), 2, h.model === 2 ? 1.5 : .7]),
};
export const STANDS: Stand[] = [frontRow];
/** What on the map answers a tap with one line: given the place (tiles), the line, or null. Asked before the rooms, so claim only what you cover. */
export const TAPS: ((x: number, y: number) => string | null)[] = [];
/** What moves on the water or the road, drawn each frame over the ground and under the rooms and the people, in world px. */
export const LIGHTS: [number, number][] = []; // lamps on what moves, in tiles, this frame: they light the ground round them at night (study.ts)
export const MOVERS: ((c: Ctx, now: number, dt: number) => void)[] = [];
export const standsKey = () => STANDS.map(q => q.key()).join('/');
