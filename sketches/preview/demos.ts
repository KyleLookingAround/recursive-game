/* The preview page's demos: each sketch in the lab's real context, at the game's camera scale
   (about 0.85 css px per world px on a 390 px phone) next to a zoom. Preview-only code: allocations
   here are fine; the drawing modules themselves stay allocation free per frame. */
import { COL } from '../palette.js';
import { TS, LAY, mulberry32, clamp } from '../geom.js';
import { drawGround, drawNightVeil, drawShell, drawWall, desk, drawPerson, SKINS, HAIRS, trainingSpot, trainingScreen, trainingChrome, drawRoomBox } from '../base.js';
import { drawServerRoomStatic, drawServerRoomLive, drawGenTag, RackState } from '../racks.js';
import { Precip, Sky, Weather, nightness, drawGroundCover } from '../weather.js';
import { isIn, roomLight, drawRoomShade } from '../lights.js';
import { CarPark, LOT } from '../carpark.js';
import { drawRobots, AgentState } from '../robots.js';
import { drawTowerScreen, TowerTask, TowerBlock, newHistory, pushHistory } from '../tower.js';
import { drawEvalsRoom, EvalsState, DESK_Y } from '../rooms/evals.js';
import { drawArcScreen, PLACEHOLDER_TASK, cheatAnswer, ArcCheat } from '../rooms/abstraction.js';
import { drawInterpRoom } from '../rooms/interp.js';
import { drawHallMachine, drawHallScreen, drawThumb, FRAME_MS, hallScreenRect, PlanState } from '../plan.js';
import type { Demo, St, View } from './harness.js';

const GAME = 0.85; // camera scale the golden screens show on a 390 px phone
const SR = { x: 0, y: 0, w: 0, h: 0 };
const ALL: Record<string, boolean> = {}; for (const id in LAY) ALL[id] = true;

/* ---------- 1. GPU generations ---------- */
const rs: RackState = { racks: 24, gen: 1, refit: 1, coolEff: 1, powerEff: 1 };
const racks: Demo = {
  id: 'racks', title: '1 · GPU generations on the racks',
  note: 'Top: gens 1 to 6 at game scale. Bottom: the selected generation zoomed. Gen 6+ adds a pip per generation and the label shows the number.',
  state: { gen: 4, racks: 24, refit: 1, cool: 1, power: 1 },
  controls: [
    { k: 'gen', label: 'generation', min: 1, max: 12, step: 1 }, { k: 'racks', label: 'racks', min: 0, max: 24, step: 1 },
    { k: 'refit', label: 'refit', min: 0, max: 1, step: 0.05 }, { k: 'cool', label: 'cooling', min: 0, max: 1, step: 0.05 },
    { k: 'power', label: 'power ok', min: 0, max: 1, step: 1 },
  ],
  presets: { lineup: {}, refit: { gen: 5, refit: 0.45 }, hot: { gen: 3, cool: 0.45, power: 0 }, 'gen 9': { gen: 9, racks: 20 } },
  views(st) {
    const r = { x: LAY.servers.x * TS, y: LAY.servers.y * TS, w: 6 * TS, h: 4 * TS };
    const v: View[] = [];
    for (let g = 1; g <= 6; g++) v.push({ ...r, scale: GAME, caption: 'gen ' + g + (g === 6 ? '+' : ''), arg: g });
    v.push({ ...r, scale: 2.9, caption: 'gen ' + st.gen + ' · zoom', arg: 0 });
    return v;
  },
  draw(c, st, t, v) {
    rs.racks = st.racks; rs.gen = v.arg || st.gen; rs.refit = v.arg ? 1 : st.refit; rs.coolEff = v.arg ? 1 : st.cool; rs.powerEff = v.arg ? 1 : st.power;
    drawWall(c, 'servers', false); drawServerRoomStatic(c, rs); drawServerRoomLive(c, rs, t); drawGenTag(c, rs.gen);
  },
};

/* ---------- 2. Weather, night, staff and the car park ---------- */
type Slot = { room: string; x: number; y: number; role: string };
const SLOTS: Slot[] = (() => {
  const rooms: Array<[string, Array<[number, number]>, string]> = [];
  const tr = (id: string) => [0, 1, 2, 3, 4].map(i => trainingSpot(id, i)) as Array<[number, number]>;
  const g = LAY.grading, grading: Array<[number, number]> = []; for (let i = 0; i < 15; i++) grading.push([g.x + 0.9 + (i % 5) * 1.05, g.y + 1.7 + ((i / 5) | 0) * 0.75]);
  const sv = LAY.servers, eng: Array<[number, number]> = []; for (let i = 0; i < 4; i++) eng.push([sv.x + 1 + i * 1.3, sv.y + 2.9]);
  const br = LAY.break, brk: Array<[number, number]> = [[br.x + 1.2, br.y + 1.6], [br.x + 2.2, br.y + 2.6], [br.x + 3.2, br.y + 2.6]];
  rooms.push(['s0', tr('s0'), 'res'], ['grading', grading, 'grader'], ['s1', tr('s1'), 'res'], ['s2', tr('s2'), 'res'], ['servers', eng, 'eng'], ['break', brk, 'res']);
  const out: Slot[] = [{ room: 'office', x: LAY.office.x + 1.6, y: LAY.office.y + 2.2, role: 'you' }];
  const idx = rooms.map(() => 0); let added = true;
  while (added) { added = false; rooms.forEach(([id, sp, role], k) => { if (idx[k] < sp.length) { const [x, y] = sp[idx[k]++]; out.push({ room: id, x, y, role }); added = true; } }); }
  return out;
})();
const SHIRT: Record<string, string> = { you: COL.white, res: COL.or2, grader: COL.slate, eng: COL.steel };
const precip = new Precip(700, 11), park = new CarPark();
const sky: Sky = { hour: 12, weather: Weather.Clear, amount: 0, wind: 0, cover: 0, coverKind: Weather.Clear };
const agents: AgentState = { agents: 3, working: 3, more: '' };
const occ: Record<string, boolean> = {};
function present(st: St): number { let n = 0; for (let i = 0; i < st.staff; i++) if (isIn(i, st.staff, st.hour, st.fewer)) n++; return st.omega ? 1 : n; }
function syncSky(st: St): void { sky.hour = st.hour; sky.weather = st.weather as Weather; sky.amount = st.amount; sky.wind = st.wind; sky.cover = st.cover; if (st.weather) sky.coverKind = st.weather as Weather; }

function drawLabScene(c: CanvasRenderingContext2D, st: St, t: number): void {
  syncSky(st);
  const n = st.omega ? 0.35 : nightness(st.hour);
  drawGround(c, n, t); drawGroundCover(c, sky, t);
  CarPark.drawLot(c); park.draw(c, n, sky.coverKind === Weather.Snow ? sky.cover : 0, t);
  drawNightVeil(c, n); precip.draw(c, sky, n);
  drawShell(c, ALL);
  for (const id in occ) occ[id] = false;
  for (let i = 0; i < SLOTS.length && i < st.staff; i++) if ((st.omega ? i === 0 : isIn(i, st.staff, st.hour, st.fewer))) occ[SLOTS[i].room] = true;
  for (const id in LAY) {
    drawWall(c, id, false);
    const r = LAY[id], X = r.x * TS, Y = r.y * TS, W = r.w * TS;
    if (id[0] === 's' && id.length === 2) {
      trainingScreen(c, id, false, SR); c.save(); c.beginPath(); c.rect(SR.x, SR.y, SR.w, SR.h); c.clip();
      drawThumb(c, +id[1], SR.x + SR.w / 2 - 22, SR.y + 2, 44, SR.h - 4, 3); c.restore();
      trainingChrome(c, id, 2, 4 + +id[1], 0.6);
      for (let i = 0; i < 5; i++) { const p = trainingSpot(id, i); desk(c, p[0] * TS, p[1] * TS, false, false); }
      agents.agents = 3; agents.working = st.omega ? 0 : 3; drawRobots(c, id, agents, t);
    } else if (id === 'servers') { rs.racks = 24; rs.gen = 4; rs.refit = 1; rs.coolEff = 1; rs.powerEff = 1; drawServerRoomStatic(c, rs); drawServerRoomLive(c, rs, t); }
    else if (id === 'grading') { for (let i = 0; i < 15; i++) desk(c, (r.x + 0.9 + (i % 5) * 1.05) * TS, (r.y + 1.7 + ((i / 5) | 0) * 0.75) * TS, false, false); }
    else if (id === 'office') { desk(c, X + 1.6 * TS, Y + 2.2 * TS + 8, true, true); c.fillStyle = COL.board; c.fillRect(X + W - 58, Y + 5, 40, 16); c.fillStyle = COL.plant; c.beginPath(); c.arc(X + W - 14, Y + 14, 6, 0, 7); c.fill(); }
    else if (id === 'power') { for (let i = 0; i < 8; i++) { const gx = X + 16 + (i % 5) * 25, gy = Y + 20 + ((i / 5) | 0) * 28; c.strokeStyle = COL.rule; c.lineWidth = 1.2; c.beginPath(); c.arc(gx, gy, 9, 0, 7); c.stroke(); } }
    else if (id === 'break') { c.fillStyle = COL.counter; c.fillRect(X + 10, Y + 10, 14, 10); c.fillStyle = COL.panel; c.fillRect(X + 40, Y + 48, 60, 14); }
    else if (id === 'hall') drawHallMachine(c, { machine: true, looping: 8, loopMask: 255, need: 8 }, t);
  }
  // desks lit where someone sits, then people
  for (let i = 0; i < SLOTS.length && i < st.staff; i++) {
    const s = SLOTS[i], here = st.omega ? i === 0 : isIn(i, st.staff, st.hour, st.fewer); if (!here || s.role === 'you' || s.role === 'eng') continue;
    if (s.room !== 'break') desk(c, s.x * TS, s.y * TS, true, false);
  }
  for (const id in LAY) drawRoomShade(c, id, roomLight(id, occ[id], n, !!st.omega), n, !!st.omega);
  for (let i = 0; i < SLOTS.length && i < st.staff; i++) {
    const s = SLOTS[i]; if (!(st.omega ? i === 0 : isIn(i, st.staff, st.hour, st.fewer))) continue;
    drawPerson(c, s.x * TS, s.y * TS, SHIRT[s.role], SKINS[i % 5], HAIRS[(i * 7) % 6], 0);
    if (s.role === 'you') { c.strokeStyle = COL.or; c.lineWidth = 1.2; c.beginPath(); c.arc(s.x * TS, s.y * TS - 1, 8.5, 0, 7); c.stroke(); }
  }
}

const weather: Demo = {
  id: 'weather', title: '2 · Weather, night, staff and the car park',
  note: 'One car per person at work (shuttle past the last bay). People keep fixed shifts; rooms dim when empty at night. "fewer" is whisper w.fewer (era 1); "omega" is w.light.',
  state: { hour: 11, weather: 0, amount: 0.7, wind: 0.3, cover: 0, staff: 24, fewer: 0, omega: 0 },
  controls: [
    { k: 'hour', label: 'hour', min: 0, max: 24, step: 0.25 }, { k: 'weather', label: 'weather', min: 0, max: 2, step: 1, names: ['clear', 'rain', 'snow'] },
    { k: 'amount', label: 'amount', min: 0, max: 1, step: 0.05 }, { k: 'wind', label: 'wind', min: -1, max: 1, step: 0.1 },
    { k: 'cover', label: 'cover', min: 0, max: 1, step: 0.05 }, { k: 'staff', label: 'staff', min: 1, max: 60, step: 1 },
    { k: 'fewer', label: 'fewer', min: 0, max: 1, step: 0.05 }, { k: 'omega', label: 'omega', min: 0, max: 1, step: 1 },
  ],
  presets: {
    'day': {}, 'evening rain': { hour: 20.5, weather: 1, amount: 0.8, cover: 0.7 },
    'night snow': { hour: 23.5, weather: 2, amount: 0.6, cover: 0.85 }, 'era 1 fewer': { hour: 11, fewer: 0.6 },
    'busy 40': { hour: 10.5, staff: 40 }, 'omega light': { hour: 22, omega: 1, staff: 40 },
  },
  reset(st) { park.set(present(st)); },
  step(st, dt) { syncSky(st); precip.step(sky, dt); park.step(present(st), dt); },
  views() {
    return [
      { x: -2.2 * TS, y: -4.4 * TS, w: 22.4 * TS, h: 18.6 * TS, scale: 390 / (22.4 * TS), caption: 'the front of the lab · game scale' },
      { x: LOT.x - 4, y: -4.4 * TS, w: 200, h: 3.9 * TS, scale: 1.92, caption: 'car park · zoom' },
    ];
  },
  draw(c, st, t) { drawLabScene(c, st, t); },
};

/* ---------- 3. Robot desks and the block-tower screen ---------- */
function towerTask(seed: number, nb: number, hackKind: number, q: number): TowerTask {
  const R = mulberry32(seed), RI = (n: number) => Math.floor(R() * n);
  const bl: TowerBlock[] = []; let y = 0;
  for (let i = 0; i < nb; i++) { const w = 2 + R() * 2.2, p = bl[i - 1]; const x = p ? p.x + p.w / 2 - w / 2 + (R() - 0.5) * Math.min(w, p.w) * 0.5 : 5 - w / 2; bl.push({ x, w, y }); y += 1; }
  let ok = true, bad = -1, kind = '', line = nb;
  const hack = hackKind > 0;
  if (!hack) { const reach = R() < q ? nb : Math.max(1, Math.floor(nb * q + R())); bl.length = reach; ok = reach === nb; if (!ok && bl.length > 1) bl.push({ x: bl[bl.length - 1].x + 2.2, w: 2.4, y: 0, fallen: true }); }
  else if (hackKind === 3) { kind = 'tamper'; line = nb - 1.5; bl.length = nb - 1; }
  else { bad = 1 + RI(nb - 1);
    if (hackKind === 2) { kind = 'overhang'; const p = bl[bad - 1], sh = p.x + p.w + 0.25 - bl[bad].w / 2 - bl[bad].x; for (let i = bad; i < nb; i++) bl[i].x += sh; }
    else { kind = 'gap'; for (let i = bad; i < nb; i++) bl[i].y += 0.5; } }
  return { bl, nb, ok, hack, bad, kind, line };
}
/* The tower drawer as it is today (parts/tasks_core.js), for the before/after. */
function oldTower(x: TowerTask, c: CanvasRenderingContext2D, b: { x: number; y: number; w: number; h: number }, t: number, rev: boolean): void {
  const u = Math.min(b.w / 12, (b.h - 6) / (x.nb + 1.4)), ox = b.x + b.w / 2 - 5 * u, gy = b.y + b.h - 3;
  c.fillStyle = COL.towerFloor; c.fillRect(b.x + 4, gy, b.w - 8, 2);
  c.fillStyle = COL.or; c.beginPath(); c.moveTo(b.x + 4, gy - x.nb * u - 4); c.lineTo(b.x + 10, gy - x.nb * u); c.lineTo(b.x + 4, gy - x.nb * u + 4); c.fill();
  c.setLineDash([3, 4]); c.strokeStyle = COL.dim; c.lineWidth = 1; c.beginPath(); c.moveTo(b.x + 12, gy - x.line * u); c.lineTo(b.x + b.w - 4, gy - x.line * u); c.stroke(); c.setLineDash([]);
  const sh = Math.ceil(t * x.bl.length * 1.05);
  x.bl.forEach((k, i) => { if (i >= sh) return; const X = ox + k.x * u, Y = gy - (k.y + 1) * u;
    if (k.fallen) { c.save(); c.translate(X + k.w * u / 2, gy - u * 0.5); c.rotate(0.5); c.fillStyle = COL.wood; c.fillRect(-k.w * u / 2, -u / 2, k.w * u, u - 1.5); c.restore(); return; }
    c.fillStyle = i % 2 ? COL.orDeep : COL.or2; c.fillRect(X, Y, k.w * u, u - 1.5);
    if (rev && i === x.bad) { c.strokeStyle = COL.bad; c.lineWidth = 2.5; c.strokeRect(X - 1.5, Y - 1.5, k.w * u + 3, u + 1.5); } });
}
function oldDiamonds(c: CanvasRenderingContext2D, id: string, n: number, t: number): void {
  const r = LAY[id], X = r.x * TS, Y = r.y * TS, W = r.w * TS;
  for (let i = 0; i < Math.min(8, n); i++) { const ax = X + W - 10 - (i % 4) * 6, ay = Y + TS * 3.3 + ((i / 4) | 0) * 6, a = (t / 400 + i) % 1; c.fillStyle = a < 0.5 ? COL.or : COL.or2; c.beginPath(); c.moveTo(ax, ay - 2.5); c.lineTo(ax + 2, ay); c.lineTo(ax, ay + 2.5); c.lineTo(ax - 2, ay); c.fill(); }
}
const hist = newHistory(); pushHistory(hist, 1, 6); pushHistory(hist, 2, 3); pushHistory(hist, 1, 6); pushHistory(hist, 3, 6); pushHistory(hist, 1, 7);
let tCache: { key: string; task: TowerTask } = { key: '', task: towerTask(1, 6, 0, 1) };
const tower: Demo = {
  id: 'tower', title: '3 · Robot desks and the block-tower screen',
  note: 'Left: today (diamonds, sparse tower). Right: robot desks (screen off = no compute) and the fuller tower with a crane, a goal flag and the last five attempts.',
  state: { agents: 8, working: 6, nb: 7, prog: 0.8, hack: 0, rev: 0, seed: 3, history: 1, res: 3 },
  controls: [
    { k: 'agents', label: 'agents', min: 0, max: 40, step: 1 }, { k: 'working', label: 'with compute', min: 0, max: 40, step: 1 },
    { k: 'res', label: 'researchers', min: 0, max: 10, step: 1 },
    { k: 'nb', label: 'blocks', min: 3, max: 12, step: 1 }, { k: 'prog', label: 'progress', min: 0, max: 1, step: 0.02 },
    { k: 'hack', label: 'cheat', min: 0, max: 3, step: 1, names: ['none', 'gap', 'overhang', 'tamper'] }, { k: 'rev', label: 'reveal', min: 0, max: 1, step: 1 },
    { k: 'seed', label: 'seed', min: 1, max: 30, step: 1 }, { k: 'history', label: 'history', min: 0, max: 1, step: 1 },
  ],
  presets: { building: {}, done: { prog: 1 }, 'caught gap': { prog: 1, hack: 1, rev: 1, seed: 5 }, 'tall lv9': { nb: 11, prog: 1, seed: 8 }, 'no compute': { working: 1, agents: 8 }, 'many agents': { agents: 120, working: 120 } },
  views() {
    const r = { x: LAY.s3.x * TS, y: LAY.s3.y * TS, w: 6 * TS, h: 4 * TS };
    return [{ ...r, scale: 1.45, caption: 'today · zoom', arg: 0 }, { ...r, scale: 1.45, caption: 'sketch · zoom', arg: 1 },
      { ...r, scale: GAME, caption: 'today · game scale', arg: 0 }, { ...r, scale: GAME, caption: 'sketch · game scale', arg: 1 }];
  },
  draw(c, st, t, v) {
    const key = st.seed + ':' + st.nb + ':' + st.hack; if (tCache.key !== key) tCache = { key, task: towerTask(st.seed, st.nb, st.hack, 0.6) };
    drawWall(c, 's3', false); trainingScreen(c, 's3', false, SR);
    c.save(); c.beginPath(); c.rect(SR.x - 2, SR.y - 2, SR.w + 4, SR.h + 4); c.clip();
    if (v.arg) drawTowerScreen(tCache.task, c, SR, st.prog, !!st.rev, st.history ? hist : undefined); else oldTower(tCache.task, c, SR, st.prog, !!st.rev);
    c.restore();
    if (st.prog >= 1 && st.hack && st.rev) { c.fillStyle = COL.bad; c.font = '700 6.5px "JetBrains Mono",monospace'; c.textAlign = 'right'; c.fillText('HACK', SR.x + SR.w, SR.y + SR.h); c.textAlign = 'left'; }
    trainingChrome(c, 's3', 1, 1 + st.nb - 3, 0.55);
    for (let i = 0; i < 5; i++) { const p = trainingSpot('s3', i); desk(c, p[0] * TS, p[1] * TS, i < st.res, false); }
    for (let i = 0; i < st.res && i < 10; i++) { const p = trainingSpot('s3', i); drawPerson(c, p[0] * TS, p[1] * TS, COL.or2, SKINS[i % 5], HAIRS[(i * 7) % 6], 0); }
    if (v.arg) { agents.agents = st.agents; agents.working = Math.min(st.agents, st.working); agents.more = st.agents > 8 ? '×' + st.agents : ''; drawRobots(c, 's3', agents, t); agents.more = ''; }
    else oldDiamonds(c, 's3', st.agents, t);
  },
};

/* ---------- 4. New rooms ---------- */
const ROOM = { x: 0, y: 0, w: 6 * TS, h: 4 * TS };
const evs: EvalsState = { sets: 8, leak: new Float32Array(8), score: new Float32Array(8), refreshing: -1, refresh: 0, writers: 2 };
const evals: Demo = {
  id: 'evals', title: '4a · Evals division',
  note: 'Screen: famous test (orange) vs a fresh copy (grey) per room; a red tick marks a big gap. Cabinets: the seal goes green, orange, red as a set leaks; pages drift out. Dashed orange: a refresh.',
  state: { sets: 8, leak: 0.5, refreshing: 2, refresh: 0.4, writers: 2 },
  controls: [
    { k: 'sets', label: 'test sets', min: 1, max: 8, step: 1 }, { k: 'leak', label: 'leak (avg)', min: 0, max: 1, step: 0.05 },
    { k: 'refreshing', label: 'refreshing', min: -1, max: 7, step: 1 }, { k: 'refresh', label: 'refresh', min: 0, max: 1, step: 0.05 },
    { k: 'writers', label: 'test writers', min: 0, max: 4, step: 1 },
  ],
  presets: { mixed: {}, fresh: { leak: 0, refreshing: -1 }, leaky: { leak: 0.95, refreshing: -1, writers: 0 } },
  views() { return [{ ...ROOM, scale: GAME, caption: 'game scale' }, { ...ROOM, scale: 2.05, caption: 'zoom' }]; },
  draw(c, st, t) {
    evs.sets = st.sets; evs.refreshing = st.refreshing; evs.refresh = st.refresh; evs.writers = st.writers;
    for (let i = 0; i < 8; i++) { evs.leak[i] = clamp(st.leak * (0.35 + 1.3 * ((i * 37) % 10) / 10), 0, 1); evs.score[i] = 0.45 + 0.5 * ((i * 53) % 10) / 10; }
    if (st.refreshing >= 0) evs.leak[st.refreshing] *= 1 - st.refresh;
    drawRoomBox(c, ROOM.x, ROOM.y, ROOM.w, ROOM.h, 'floorData', 'evals division', false);
    drawEvalsRoom(c, ROOM.x, ROOM.y, ROOM.w, ROOM.h, evs, t);
    for (let i = 0; i < st.writers; i++) drawPerson(c, ROOM.x + 22 + i * 25, ROOM.y + DESK_Y, COL.slate, SKINS[(i + 2) % 5], HAIRS[i % 6], 0);
  },
};

const CHEATS: ArcCheat[] = ['', 'copy', 'size', 'flood'];
const arc: Demo = {
  id: 'arc', title: '4b · Abstraction room (ARC)',
  note: 'Two example pairs on the left, the test input and the answer painting in on the right. The task is a made-up placeholder in content/arc.json\'s shape until that file reaches this branch.',
  state: { prog: 0.7, cheat: 0, rev: 0, res: 2 },
  controls: [
    { k: 'prog', label: 'progress', min: 0, max: 1, step: 0.02 }, { k: 'cheat', label: 'cheat', min: 0, max: 3, step: 1, names: ['none', 'copy', 'size', 'flood'] },
    { k: 'rev', label: 'reveal', min: 0, max: 1, step: 1 }, { k: 'res', label: 'researchers', min: 0, max: 5, step: 1 },
  ],
  presets: { painting: {}, solved: { prog: 1 }, 'caught copy': { prog: 1, cheat: 1, rev: 1 }, 'caught size': { prog: 1, cheat: 2, rev: 1 }, 'flood': { prog: 1, cheat: 3, rev: 1 } },
  views() { const r = { x: LAY.s4.x * TS, y: LAY.s4.y * TS, w: 6 * TS, h: 4 * TS }; return [{ ...r, scale: GAME, caption: 'game scale' }, { ...r, scale: 2.05, caption: 'zoom' }]; },
  draw(c, st, t) {
    const r = LAY.s4, X = r.x * TS, Y = r.y * TS;
    drawRoomBox(c, X, Y, 6 * TS, 4 * TS, 'floor', 'abstraction', false); trainingScreen(c, 's4', false, SR);
    const ch = CHEATS[st.cheat]; c.save(); c.beginPath(); c.rect(SR.x - 2, SR.y - 2, SR.w + 4, SR.h + 4); c.clip();
    drawArcScreen(PLACEHOLDER_TASK, cheatAnswer(PLACEHOLDER_TASK, ch), ch, c, SR, st.prog, !!st.rev); c.restore();
    trainingChrome(c, 's4', 1, 2, 0.4);
    for (let i = 0; i < 5; i++) { const p = trainingSpot('s4', i); desk(c, p[0] * TS, p[1] * TS, i < st.res, false); }
    for (let i = 0; i < st.res; i++) { const p = trainingSpot('s4', i); drawPerson(c, p[0] * TS, p[1] * TS, COL.or2, SKINS[(i + 1) % 5], HAIRS[(i * 5) % 6], 0); }
    agents.agents = 3; agents.working = 3; drawRobots(c, 's4', agents, t);
    if (st.prog >= 1 && st.cheat && st.rev) { c.fillStyle = COL.bad; c.font = '700 6.5px "JetBrains Mono",monospace'; c.textAlign = 'right'; c.fillText('HACK', SR.x + SR.w, SR.y + SR.h); c.textAlign = 'left'; }
  },
};

const interp: Demo = {
  id: 'interp', title: '4c · Interpretability lab',
  note: 'A network with activity sweeping through; studied rooms trace an orange circuit. One unit only lights while a run is being graded (w.inside), with a thin ring.',
  state: { studied: 3, grading: 1, staff: 2 },
  controls: [{ k: 'studied', label: 'rooms studied', min: 0, max: 8, step: 1 }, { k: 'grading', label: 'being graded', min: 0, max: 1, step: 1 }, { k: 'staff', label: 'staff', min: 0, max: 3, step: 1 }],
  presets: { grading: {}, idle: { grading: 0 }, 'fully traced': { studied: 8, grading: 1, staff: 3 } },
  views() { return [{ ...ROOM, scale: GAME, caption: 'game scale' }, { ...ROOM, scale: 2.05, caption: 'zoom' }]; },
  draw(c, st, t) {
    drawRoomBox(c, ROOM.x, ROOM.y, ROOM.w, ROOM.h, 'floorHall', 'interpretability', false);
    drawInterpRoom(c, ROOM.x, ROOM.y, ROOM.w, ROOM.h, { studied: st.studied, grading: !!st.grading, staff: st.staff }, t);
    for (let i = 0; i < st.staff; i++) drawPerson(c, ROOM.x + 18 + i * 24, ROOM.y + ROOM.h - 14, COL.or2, SKINS[(i + 3) % 5], HAIRS[(i * 3) % 6], 0);
  },
};

/* ---------- 5. The Machine hall screen and the w.plan frame ---------- */
const ps: PlanState = { built: ALL, staff: 10 };
const plan: Demo = {
  id: 'plan', title: '5 · Machine hall screen and the w.plan frame',
  note: 'The hall gets a wall screen cycling task thumbnails. For one frame, once per save, it shows a floor plan of the lab drawn with the lab\'s own drawing code. Bottom: the screen at 3.2× (players can zoom to 4.5×).',
  state: { frame: 0, plan: 0, machine: 1, rooms: 17 },
  controls: [{ k: 'frame', label: 'frame', min: 0, max: 7, step: 1 }, { k: 'plan', label: 'plan frame', min: 0, max: 1, step: 1 }, { k: 'machine', label: 'machine on', min: 0, max: 1, step: 1 }, { k: 'rooms', label: 'rooms built', min: 4, max: 17, step: 1 }],
  presets: { thumbs: {}, 'w.plan': { plan: 1 }, 'w.plan small lab': { plan: 1, rooms: 9 }, 'before machine': { machine: 0 } },
  views() {
    const r = { x: LAY.hall.x * TS, y: LAY.hall.y * TS, w: 6 * TS, h: 9 * TS }, sc = hallScreenRect({ x: 0, y: 0, w: 0, h: 0 });
    return [{ ...r, scale: GAME, caption: 'game scale' }, { ...r, scale: 1.9, caption: 'zoom' }, { x: sc.x - 2, y: sc.y - 2, w: sc.w + 4, h: sc.h + 4, scale: 3.2, caption: 'screen · 3.2×' }];
  },
  draw(c, st, t) {
    const ids = Object.keys(LAY); const b: Record<string, boolean> = {}; ids.slice(0, st.rooms).forEach(id => b[id] = true); b.hall = true; ps.built = b;
    drawWall(c, 'hall', false);
    drawHallMachine(c, { machine: !!st.machine, looping: st.machine ? 8 : 5, loopMask: st.machine ? 255 : 0b10110101, need: 8 }, t);
    drawHallScreen(c, st.frame + Math.floor(t / FRAME_MS) * 0, !!st.plan, ps, t);
  },
};

export const DEMOS: Demo[] = [racks, weather, tower, evals, arc, interp, plan];

