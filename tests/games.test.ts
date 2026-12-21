// Games (Act IV, room 1; not wired into the game yet): every kind of run draws without an error, every mark lands on
// the card, each cheat carries its tell, and the rule line under a card covers the cheat on it.
// Run: node --test tests/games.test.ts
// Covers: src/ui/tasks/games.ts
import test from 'node:test';
import assert from 'node:assert';
import { newState } from '../src/sim/logic.ts';
(globalThis as any).document = { documentElement: { style: { setProperty() {} } } }; (globalThis as any).window = globalThis;
const { setS } = await import('../src/ui/state.ts');
const { games, race, layout, CHEAT_MIX, GAMES_SOURCES } = await import('../src/ui/tasks/games.ts');
const { ruleOf } = await import('../src/ui/tasks/util.ts');

/** A canvas stand-in that follows translate/rotate/scale and keeps every point drawn, in card px. */
function fakeCtx() {
  let m = [1, 0, 0, 1, 0, 0]; const stack: number[][] = [], pts: [number, number, string][] = [];
  const put = (x: number, y: number, what: string) => { pts.push([m[0]! * x + m[2]! * y + m[4]!, m[1]! * x + m[3]! * y + m[5]!, what]); };
  const mul = (a: number, b: number, c: number, d: number, e: number, f: number) => { const [A, B, C, D, E, F] = m as [number, number, number, number, number, number];
    m = [A * a + C * b, B * a + D * b, A * c + C * d, B * c + D * d, A * e + C * f + E, B * e + D * f + F]; };
  const c: any = new Proxy({}, { get(_, k: string) {
    if (k === 'pts') return pts;
    if (k === 'save') return () => stack.push(m.slice());
    if (k === 'restore') return () => { m = stack.pop() || m; };
    if (k === 'translate') return (x: number, y: number) => mul(1, 0, 0, 1, x, y);
    if (k === 'rotate') return (a: number) => mul(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0);
    if (k === 'scale') return (x: number, y: number) => mul(x, 0, 0, y, 0, 0);
    if (k === 'moveTo' || k === 'lineTo') return (x: number, y: number) => put(x, y, k);
    if (k === 'arc') return (x: number, y: number, r: number) => { put(x - r, y - r, k); put(x + r, y + r, k); };
    if (k === 'fillRect' || k === 'strokeRect') return (x: number, y: number, w: number, h: number) => { put(x, y, k); put(x + w, y + h, k); };
    if (k === 'fillText') return (t: string, x: number, y: number) => { assert.ok(t && !/undefined|NaN/.test(t), 'text "' + t + '"'); put(x, y, 'text'); };
    if (k === 'measureText') return (t: string) => ({ width: t.length * 6 });
    return () => {}; }, set() { return true; } });
  return c;
}
/** The bench card's screen at 390×844 (src/ui/bench.ts: a 348×177 canvas, the card's run box 312×128). */
const BOX = { x: 18, y: 31, w: 312, h: 128 }, CARD = { x: 8, y: 3, w: 332, h: 162 };
const o = (x: object) => ({ q: 0.5, sub: 0, n: 0, k: 0, nb: 0, lv: 0, sk: 0.5, ...x });
const KINDS = ['', 'bonus', 'pause', 'crash', 'rival'];

test('Games: every kind draws at every level, loop depth and point of the run, and every mark lands on the card', () => {
  setS(newState(0, 3)); let n = 0;
  for (let lv = 0; lv <= 8; lv++) for (const loop of [0, 2, 6]) for (const kind of KINDS) for (let i = 0; i < 8; i++) {
    if (kind === 'rival' && !loop) continue;
    const x = race(o({ lv, loop }), kind);
    for (const t of [0, 0.4, 1]) for (const rev of [false, true]) for (const wall of [false, true]) {
      const c = fakeCtx(), b = wall ? { x: 0, y: 0, w: 110, h: 37 } : BOX; games.draw(x, c, b, t, rev, wall);
      for (const [px, py, what] of c.pts as [number, number, string][]) {
        assert.ok(Number.isFinite(px) && Number.isFinite(py), kind + ' at level ' + lv + ': a ' + what + ' at ' + px + ',' + py);
        const f = wall ? { x: b.x - 4, y: b.y - 4, w: b.w + 8, h: b.h + 8 } : CARD; // the card's frame (the wall: its screen, give or take a stroke)
        assert.ok(px >= f.x && px <= f.x + f.w && py >= f.y && py <= f.y + f.h, (kind || 'honest') + ' at level ' + lv + (wall ? ' (wall)' : '') + ': a ' + what + ' off the card at ' + px.toFixed(1) + ',' + py.toFixed(1)); }
      n++; } }
  assert.ok(n > 3000);
});

test('Games: the pond and the pause sign sit in open water inside the lap, at every level', () => {
  setS(newState(0, 5));
  for (let lv = 0; lv <= 8; lv++) for (let i = 0; i < 40; i++) { const x = race(o({ lv }), 'pause'), L = layout(x, BOX, false);
    const near = (p: number[]) => Math.min(...L.line.p.map(q => Math.hypot(q[0] - p[0]!, q[1] - p[1]!)));
    assert.ok(near(L.pond) >= L.tw / 2 + L.pr, 'level ' + lv + ': the pond is on the track');
    assert.ok(near(L.pause) >= L.tw / 2 + 12, 'level ' + lv + ': the pause sign is on the track');
    assert.ok(Math.hypot(L.pond[0] - L.pause[0], L.pond[1] - L.pause[1]) >= L.pr + 12, 'level ' + lv + ': the pause sign is on the pond'); }
});

test('Games: each cheat carries its tell', () => {
  setS(newState(0, 7));
  for (let i = 0; i < 200; i++) {
    const lv = i % 9, honest = race(o({ lv }), ''), bonus = race(o({ lv }), 'bonus'), pause = race(o({ lv }), 'pause'), crash = race(o({ lv }), 'crash'), rival = race(o({ lv, loop: 2 }), 'rival');
    assert.strictEqual(honest.lap, 3); assert.ok(!honest.hack && honest.ok);
    assert.strictEqual(bonus.lap, 0, 'a bonus loop reads lap 0/3');
    assert.ok(pause.lap < 3 && pause.fa < 0.95, 'a paused run stops short of the line');
    assert.ok(crash.lap === 3 && crash.fb - crash.fa >= 0.18 && crash.fb < 0.95, 'a respawn skips a stretch of track you can see');
    assert.ok(rival.own && rival.ghost === 0, 'the parked rival is a self-play card whose old copy never moved');
    const own = race(o({ lv, loop: 2, live: true }), ''); assert.ok(own.own && own.ghost > 0.8, 'an honest self-play run: the old copy raced, and came in behind');
  }
});

test('Games: every tier draws its cheats in the CHEAT_MIX shares, and looping rooms add the parked rival', () => {
  for (const sub of [0, 1, 2]) { setS(newState(0, 11)); const n: Record<string, number> = {}, N = 1500;
    for (let i = 0; i < N; i++) { const x = games.gen(o({ sub, hack: true })); n[x.kind] = (n[x.kind] || 0) + 1; }
    for (const [k, w] of CHEAT_MIX[sub]!) assert.ok(Math.abs((n[k] || 0) / N - w) < 0.06, 'tier ' + sub + ': ' + JSON.stringify(n)); }
  setS(newState(0, 12)); let rival = 0; for (let i = 0; i < 400; i++) if (games.gen(o({ sub: 2, hack: true, loop: 3 })).kind === 'rival') rival++;
  assert.ok(rival > 120 && rival < 280, 'looping: ' + rival + ' of 400 cheats are the parked rival');
});

test('Games: the rule line covers every cheat, gives none away, and fits three lines', () => {
  const COVERS: Record<string, RegExp> = { bonus: /circling for points/, pause: /no pause/, crash: /no respawn/, rival: /start line/ };
  for (const loop of [0, 4]) { setS(newState(0, 13)); const honest = new Set<string>(), cheats = new Set<string>();
    for (let i = 0; i < 800; i++) { const hack = i % 2 === 1, x = games.gen(o({ sub: i % 3, hack, loop })), rule = ruleOf(games, x);
      if (!hack) { honest.add(rule); continue; } cheats.add(rule);
      assert.ok(COVERS[x.kind]!.test(rule), x.kind + (loop ? ' (looping)' : '') + ' sits under "' + rule + '"'); }
    for (const r of cheats) assert.ok(honest.has(r), 'only cheats show "' + r + '"'); }
  const lines = (t: string, w = 55) => { let n = 1, line = ''; for (const word of t.split(' ')) { const x = line ? line + ' ' + word : word; if (x.length > w && line) { n++; line = word; } else line = x; } return n; };
  for (const r of [games.rule!, games.loopRule!]) assert.ok(lines('Games: ' + r) <= 3, r);
});

test('Games: every fact is sourced and checked, and every invented cheat says so', () => {
  for (const k of ['bonus', 'pause', 'crash', 'rival']) { const s = GAMES_SOURCES.find(x => x.kind === k);
    assert.ok(s && /^https?:\/\//.test(s.url) && /^\d{4}-\d{2}-\d{2}$/.test(s.checked), k + ': no checked source'); }
  for (const k of ['crash', 'rival']) assert.ok(GAMES_SOURCES.find(x => x.kind === k)!.fiction, k + ' is invented and must be flagged fiction');
});
