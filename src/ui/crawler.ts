// The crawler dishes behind the data archive, on the strip between the lab's south wall and the campus. Web crawlers
// scrape the web into the archive: one dish with the first crawler, a second at 8, a third at 30. They turn while
// the crawlers run, faster the more they scrape (log scale), and a cable takes what they pull into the archive.
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { LAY, TS } from './layout.ts';
import { alpha } from './paint.ts';
import { s } from './state.ts';
import { RIVER } from '../river/plan.ts';

const E = LAY.data.x + LAY.data.w, DX = RIVER ? [E - 3.3, E - 2.2, E - 1.1] : [E + 1.2, E + 2.1, E + 3], DY = LAY.data.y + (RIVER ? LAY.data.h + 1.75 : 3.2), R = RIVER ? 0.42 : 0.37; // dish centres and radius (tiles)
const ang = new Float32Array(3).map((_, i) => i * 2.1);

export function dishes() { const n = s.rooms.data ? s.crawlers || 0 : 0; return n >= 30 ? 3 : n >= 8 ? 2 : n >= 1 ? 1 : 0; }
/** Turn the dishes: a sweep a few seconds long at one crawler, quicker with more. */
export function stepCrawler(dt: number) {
  const n = dishes(); if (!n) return;
  const w = 0.35 + 0.25 * Math.log2(1 + (s.crawlers || 0));
  for (let i = 0; i < n; i++) ang[i] += dt * w * (i % 2 ? -0.8 : 1);
}
export function drawCrawler(c: Ctx) {
  const n = dishes(); if (!n) return;
  const ay = (DY - (RIVER ? .85 : 1.4)) * TS; // up to a line along the lawn, and in through the archive's east wall
  c.strokeStyle = alpha('data', 0.35); c.lineWidth = 1; c.beginPath();
  for (let i = 0; i < n; i++) { c.moveTo(DX[i] * TS, (DY - R) * TS); c.lineTo(DX[i] * TS, ay); } if (RIVER) { c.moveTo(DX[0] * TS, ay); c.lineTo(DX[2] * TS, ay); c.moveTo(DX[2] * TS, ay); c.lineTo(DX[2] * TS, (DY - 1.75) * TS); } /* there they stand on the grass south of it, clear of its name */ else { c.moveTo(DX[n - 1] * TS, ay); c.lineTo(E * TS, ay); } c.stroke(); // cables into the archive
  for (let i = 0; i < n; i++) {
    const x = DX[i] * TS, y = DY * TS, r = R * TS, a = ang[i], ca = Math.cos(a), sa = Math.sin(a);
    c.fillStyle = alpha('void', 0.45); c.beginPath(); c.ellipse(x + 2, y + 2.5, r, r * 0.6, a, 0, 7); c.fill();
    c.fillStyle = COL.gate; c.fillRect(x - 2.5, y - 2.5, 5, 5); // the mount
    c.fillStyle = COL.paper2; c.beginPath(); c.ellipse(x - ca * 1.5, y - sa * 1.5, r * 0.55, r, a, 0, 7); c.fill(); // the dish, tilted toward its aim
    c.fillStyle = alpha('steel', 0.6); c.beginPath(); c.ellipse(x - ca * 1.5, y - sa * 1.5, r * 0.3, r * 0.6, a, 0, 7); c.fill();
    c.strokeStyle = COL.metal; c.lineWidth = 1; c.beginPath(); c.moveTo(x - ca * 1.5, y - sa * 1.5); c.lineTo(x + ca * r * 0.9, y + sa * r * 0.9); c.stroke(); // the feed arm
    c.fillStyle = COL.data; c.fillRect(x + ca * r * 0.9 - 1, y + sa * r * 0.9 - 1, 2, 2);
  }
}
/** Where they stand, [x, y] in tiles. */
export const DISHES = DX.map((x): [number, number] => [x, DY]);
/** For checks: how many dishes stand and the first one's angle. */
export function crawlerState() { return { dishes: dishes(), angle: ang[0] }; }
