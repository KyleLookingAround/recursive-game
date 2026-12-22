// The map's buy dots and the sheets agree (owner, 22 Dec 2026): in every room, on labs from fresh to past the ending and with
// money just under and just over every price, offers() names exactly the buttons the real sheet (panels.ts, on a stand-in
// page) enables, each of them really buys when pressed, and nothing else in the sheet does. And the dot holds still:
// it follows a change only once it has lasted.
// Run: node --test tests/dots.test.ts   Covers: src/sim/offers.ts, src/ui/dots.ts (stepDots), src/ui/panels.ts (openRoom, openStation, updSheet)
import test from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import * as L from '../src/sim/logic.ts';
import type { State } from '../src/sim/logic.ts';
import { D } from '../src/sim/num.ts';
import { run } from '../src/sim/sim.ts';
import { MATTERS, look, offers, sells } from '../src/sim/offers.ts';

/* A stand-in page: the ids of src/index.html always exist; the sheet's exist while its markup holds them. */
const html = readFileSync(new URL('../src/index.html', import.meta.url).pathname, 'utf8'), els = new Map<string, any>();
const el = (id = ''): any => { const cls = new Set<string>(), extra: any = { id, textContent: '', innerHTML: '', disabled: false, dataset: {}, style: { setProperty() {} }, offsetHeight: 0,
  classList: { add: (c: string) => cls.add(c), remove: (c: string) => cls.delete(c), contains: (c: string) => cls.has(c), toggle: (c: string, on = !cls.has(c)) => { if (on) cls.add(c); else cls.delete(c); return on; } },
  addEventListener() {}, appendChild() {}, querySelector: () => el(), querySelectorAll: () => [], getBoundingClientRect: () => ({ left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }),
  getContext: () => new Proxy({}, { get: (_, k) => () => (k === 'measureText' ? { width: 1 } : { addColorStop() {} }), set: () => true }) }; return extra; };
const g = globalThis as any;
g.setTimeout = () => 0; // no hint waits its turn
g.window = g; g.addEventListener = () => {}; g.ResizeObserver = class { observe() {} }; g.requestAnimationFrame = () => 0; g.innerHeight = 844;
g.document = { documentElement: el(), body: el(), addEventListener() {}, createElement: () => el(), querySelector: () => el(), querySelectorAll: () => [],
  getElementById: (id: string) => { const sheetHas = id !== 'sheet' && (els.get('sheet')?.innerHTML || '').includes('id="' + id + '"');
    if (!sheetHas && !html.includes('id="' + id + '"')) return null; if (!els.has(id)) els.set(id, el(id)); return els.get(id); } };
const { setS } = await import('../src/ui/state.ts');
const P = await import('../src/ui/panels.ts');
const { LAY, isBuilt, siteK } = await import('../src/ui/layout.ts');
const { DOT_EVERY, DOT_HOLD, dotOf, stepDots } = await import('../src/ui/dots.ts');

const copy = (s: State): State => L.upgrade(JSON.parse(JSON.stringify(s)));
/** Presses a button of room id's sheet on a copy of the lab: whether it bought anything (late on, a price can be too small to change the money's last digit). */
function buys(s0: State, id: string, b: string): boolean {
  const s = copy(s0), k = siteK(id), [u, at] = b.slice(2).split('@');
  return b === 'aBtn' ? L.doAuto(s, k) : b === 'gBtn' ? L.graduate(s, k) : b === 'mBtn' ? L.buildMachine(s) : L.buy(s, u!, at == null ? undefined : +at);
}
/** The buy buttons in the open sheet: every one it shows, and the ones it enables. */
function sheetButtons() { const h: string = els.get('sheet').innerHTML, all = [...h.matchAll(/<button[^>]* id="(u_[^"]+|aBtn|gBtn|mBtn)"/g)].map(m => m[1]!);
  return { all, on: all.filter(b => !g.document.getElementById(b).disabled) }; }

function agree(s: State, what: string): number {
  setS(s); P.updReveals(L.derive(s)); let n = 0; const at = look(s), eased = L.shortages(s, at.G).map(h => h.buy); // the page reveals upgrade rows five times a second
  for (const id in LAY) {
    if (!isBuilt(id)) { assert.strictEqual(sells(s, id), '', what + ', ' + id + ': an offer in a room that is not built'); continue; }
    const list = [...offers(s, id, at)], got = list.map(o => o.button).sort(), where = what + ', ' + id;
    assert.strictEqual(sells(s, id, at), !got.length ? '' : list.some(o => o.matters) ? 'matters' : 'some', where);
    for (const o of list) { const [u, k] = o.button.slice(2).split('@');
      assert.strictEqual(o.matters, !o.button.startsWith('u_') || eased.includes(u) || L.costOf(s, u!, k == null ? undefined : +k).gte(s.c.mul(MATTERS)), where + ': does ' + o.button + ' matter'); }
    P.openRoom(id); const { all, on } = sheetButtons();
    assert.deepStrictEqual(got, all.filter(b => buys(s, id, b)).sort(), where + ': what a press buys');
    for (const b of got) assert.ok(on.includes(b), where + ': ' + b + ' is offered and the sheet does not enable it');
    // an enabled button that buys nothing is one of the graduation row's two free ones: to the evals office, or into the sub-lab
    for (const b of on) if (!got.includes(b)) assert.ok(b === 'gBtn' && (L.graduation(s)[siteK(id)]!.leakOnly || s.grad?.[siteK(id)]), where + ': the sheet enables ' + b + ' and no offer names it');
    P.closeSheet(); n += got.length;
  }
  return n;
}
/** Every price in the lab now, whatever is held back. */
function prices(s: State): any[] { const out: any[] = [D(L.gradCost(s)), D(L.MACHINE_COST)];
  for (const u in L.BUY) for (const k of L.BUY[u]!.st ? L.built(s).map(x => x.k) : [undefined]) out.push(L.costOf(s, u, k));
  for (const x of L.built(s)) if (x.auto < 3) out.push(D(L.autoCost(x)));
  return out.filter(p => p.lt(1e300)); }

/** A casual player's lab at 12, 90, 200 and 240 minutes, from one run. */
const MIN = [12, 90, 200, 240], simmed = new Map<number, string>();
run('casual', 4.1, { seed: 1, watch: s => { const m = Math.round(s.t / 6) / 10; if (MIN.includes(m) && !simmed.has(m)) simmed.set(m, JSON.stringify({ ...s, events: [] })); } });
const saves: [string, () => State][] = [['fresh', () => L.newState(0, 1)],
  ...MIN.map(m => [m + ' min', () => L.upgrade(JSON.parse(simmed.get(m)!))] as [string, () => State]),
  ...['v16-265m-ended', 'v16-600m-keepgoing'].map(f => [f, () => L.upgrade(JSON.parse(readFileSync(new URL('./saves/' + f + '.json', import.meta.url).pathname, 'utf8')).s)] as [string, () => State])];
for (const [name, load] of saves) test('the dot and the sheet agree in every room: ' + name, () => {
  const s0 = load(); agree(copy(s0), name + ', as saved');
  let some = 0;
  for (const p of [D(0), ...prices(s0)]) for (const x of [.999, 1.001]) { const s = copy(s0); s.c = p.mul(x); some += agree(s, name + ' with $' + L.fmt(s.c)); }
  if (name !== 'fresh') assert.ok(some > 100, 'only ' + some + ' offers met');
  const s = copy(s0); s.rv = { ...s.rv, auto: false, search: false, loop: false, machine: false }; s.c = D(1e200); agree(s, name + ', the beats held back');
});
test('nothing is on sale in the office, the break room or the evals office', () => {
  const s = saves[4]![1](); s.c = D(1e200); setS(s); P.updReveals(L.derive(s));
  for (const id of ['office', 'break', 'evals']) { assert.ok(isBuilt(id), id); assert.strictEqual(sells(s, id), '', id); }
});

test('a small buy is faint until the money makes it matter, and what a shortage\'s hint names is bright', () => {
  const s = L.upgrade(JSON.parse(simmed.get(90)!)); setS(s); s.gens = L.cap.gens(s) - 1; s.c = D(1e200); P.updReveals(L.derive(s));
  const cost = L.costOf(s, 'gens'), only = (c: number) => { s.c = cost.mul(c); return [...offers(s, 'power')].find(o => o.button === 'u_gens')!; };
  assert.ok(only(0.98 / MATTERS).matters, 'just over MATTERS of the money'); assert.ok(!only(1.02 / MATTERS).matters, 'just under it');
  s.racks = 40; s.engineers = 5; s.gens = 0; s.c = D(1e200); const short = L.shortages(s, L.derive(s)).find(h => h.kind === 'energy')?.buy;
  assert.ok(short, 'short of power, and the hint names a purchase');
  assert.ok([...offers(s, 'power')].some(o => o.button === 'u_' + short && o.matters), 'cheap, and it ends the shortage');
  assert.strictEqual(sells(s, 'power'), 'matters');
});

test('the dot follows a change only once it has lasted', () => {
  const s = L.newState(0, 1); let want: '' | 'some' | 'matters' = '', t = 1000, asks = 0;
  const dot = () => dotOf('s0'), run = (ms: number) => { let flips = 0; for (const end = t + ms; t < end; t += 16) { const was = dot(); stepDots(s, ['s0'], t, () => { asks++; return () => want; }); if (dot() !== was) flips++; } return flips; };
  run(1000); assert.strictEqual(dot(), ''); assert.ok(asks <= 1000 / DOT_EVERY + 1, asks + ' asks in a second');
  for (const [from, to] of [['', 'some'], ['some', 'matters'], ['matters', 'some'], ['some', '']] as const) { // on, between the strengths both ways, and off
    want = to; run(DOT_HOLD - 100); assert.strictEqual(dot(), from, to + ' too soon'); run(2 * DOT_EVERY + 100); assert.strictEqual(dot(), to, to + ' once it has lasted');
    let flips = 0; for (let i = 0; i < 20; i++) { want = i % 2 ? to : from; flips += run(400); } want = to; run(400); assert.strictEqual(flips, 0, 'money wavering about a price flickers it (' + (from || 'none') + ', ' + (to || 'none') + ')');
  }
  want = 'some'; stepDots(L.newState(0, 2), ['s0'], t, () => () => 'some'); assert.strictEqual(dot(), 'some', 'a lab just loaded is right at once');
});
