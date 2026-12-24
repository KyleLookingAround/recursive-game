// The data halls on the river (the founder, 24 Dec 2026: racks past the server room's are paid for, so they are seen). They stand
// east of Circuits and below the works, and fill as on today's map; the drawing is that map's own (src/study/study.ts,
// SOUTH3.hall). One comes up as soon as its first rack is bought, before the line that says so (hwCheck, src/ui/world.ts).
import { HALLS, SOUTH3, hallRacks, hallsOnline } from '../ui/campus.ts';
import { rackSt } from '../ui/racks.ts';
import { powerShort } from '../sim/logic.ts';
import { s } from '../ui/state.ts';
import { RIVER } from './plan.ts';
import type { P } from './plan.ts';
import { LIGHTS, MOVERS, STANDS } from './stands.ts';

const up = () => hallsOnline(s.racks || 0), hot = () => rackSt.coolEff < 1 ? Math.ceil((1 - rackSt.coolEff) * 5) : 0;
/** The ways to them: on from the works' path to the first one's door, down the lane beside it, and to the other two. */
const WAYS: P[][][] = [[[[32.4, 37.4], [34, 37.45], [36.3, 37.5]], [[32.15, 37.4], [32.15, 39], [32.15, 44.6]]], [[[32.15, 44.4], [32.15, 48], [32.2, 50.6], [32.9, 51.45], [35, 51.5], [37.5, 51.5]]], [[[32.15, 44.7], [30.5, 44.7], [28.7, 44.7]]]];
export const hallWays = (): P[][] => WAYS.slice(0, up()).flat();
if (RIVER) { STANDS.push({ key: () => { const n = up(); return n ? 'h' + n + ',' + s.racks + ',' + Math.floor(rackSt.gen || 1) + hot() + (powerShort(rackSt) ? 's' : '') : ''; }, boxes: () => HALLS.slice(0, up()).map(h => [h.x - .6, h.y - 1.4, h.w + 1.2, h.h + 2.2]),
    paint: (c, near) => { const n = up(); for (let i = 0; i < n; i++) { const h = HALLS[i]!; if (near(h.x + h.w / 2, h.y + h.h / 2, 5)) SOUTH3.hall?.(c, i, hallRacks(i, s.racks), rackSt.gen || 1, hot(), powerShort(rackSt)); } },
    lamps: () => [[33, 44.2], [31.2, 51.9]].slice(0, up()) as P[] });
  if ((window as unknown as { __test?: boolean }).__test) Object.assign(window, { __halls: () => ({ up: up(), at: HALLS.map(h => [h.x, h.y, h.w, h.h]), ways: hallWays() }) });
  MOVERS.push(c => { for (let i = 0; i < up(); i++) { const h = HALLS[i]!; LIGHTS.push([h.x + h.w * .3, h.y + h.h * .6], [h.x + h.w * .72, h.y + h.h * .6]); SOUTH3.name?.(c, i); } }); }
