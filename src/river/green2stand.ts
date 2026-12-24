// Puts the second green's seats and lamps (green2.ts) on the map, each once its room stands. Loaded once, before the first frame.
import { isBuilt } from '../ui/layout.ts';
import { BENCH, COMES, FOOT, TABLE } from './green2.ts';
import { AT, RIVER, SEATS } from './plan.ts';
import { STANDS } from './stands.ts';

const up = (room: string) => isBuilt(AT[room]);

if (RIVER) {
  SEATS.push(...COMES.map(q => ({ id: (q.table ? 'table' : 'green') + ' ' + q.room, x: q.at[0], y: q.at[1], box: (q.table ? [-1.1, -.9, 1.1, .9] : [-.9, -.5, .9, .5]) as [number, number, number, number], seats: q.table ? TABLE : BENCH, open: () => up(q.room) })));
  STANDS.push({ key: () => COMES.map(q => up(q.room) ? 1 : 0).join(''), boxes: () => [], paint: () => {}, lamps: () => [...COMES.flatMap(q => up(q.room) ? q.lamps : []), ...(up('kernel') && up('code') ? [FOOT] : [])] });
}
