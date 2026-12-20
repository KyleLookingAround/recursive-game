import { mount } from './harness.js';
import { DEMOS } from './demos.js';
mount(DEMOS);
(window as unknown as { __demos: unknown }).__demos = DEMOS.map(d => ({ id: d.id, presets: Object.keys(d.presets) }));
