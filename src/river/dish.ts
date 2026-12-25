// The crawlers' dishes on the river (the founder, 24 Dec 2026: crawlers are bought again and again and make more cards cheat, so
// they are seen): today's own (src/ui/crawler.ts), on the grass south of the data archive. They turn while crawlers run.
import { DISHES, dishes, drawCrawler, stepCrawler } from '../ui/crawler.ts';
import { s } from '../ui/state.ts';
import { RIVER } from './plan.ts';
import { MOVERS, STANDS } from './stands.ts';
import { TAPS } from './vehicles.ts';

if (RIVER) { STANDS.push({ key: () => dishes() ? 'd' + dishes() : '', boxes: () => dishes() ? [[DISHES[0]![0] - .7, DISHES[0]![1] - 1.7, 3.6, 2.4]] : [], paint: () => { /* they turn, so they are drawn each frame */ } });
  MOVERS.push((c, _now, dt) => { stepCrawler(dt); drawCrawler(c); });
  TAPS.push((a, b) => DISHES.slice(0, dishes()).some(([x, y]) => Math.hypot(a - x, b - y) < .6) ? (s.crawlers === 1 ? 'A web crawler: cheap data, but messy.' : s.crawlers + ' web crawlers: cheap data, but messy.') : null); }
