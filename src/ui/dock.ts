// The small dock (docs/design/PANELS.md, "The dock"), on the river only: what a tap on the orange tag opens. The buy's name, what it
// does, and "Buy it" at the right, always in the same place. After a buy it stays and turns to the next one the lab needs, a plot too, if that can be paid for, so a run of
// buys is one tap each (the founder, 25 Dec 2026); it closes when nothing can be paid for, at its cross, or at a tap on the map. The map is never dimmed: it
// slides up just enough to show the buy's room, and back when the dock closes.
import { RIVER } from '../river/plan.ts';
import { TAG } from '../river/boards.ts';
import type { Derived } from '../sim/logic.ts';
import { derive } from '../sim/logic.ts';
import { closeBench } from './bench.ts';
import { roomName, siteK } from './layout.ts';
import { evCur } from './events.ts';
import { buzz } from './modals.ts';
import { HUSH, MANY, closeSheet, openRoom, openStation, pressStep, stepCost, stepSays, tagStep } from './panels.ts';
import type { Step } from './panels.ts';
import { $, s, ui } from './state.ts';
import { inTime, signOf, tagOf, under, wordsAt } from './tag.ts';
import type { Sign, Tag } from './tag.ts';
import { AFTER, lookRoom, restAt, seenRoom, setDockCover } from './world.ts';
import { fmt } from '../sim/logic.ts';

/** How long "Buy it" takes no tap after its words change (ms), so that a drumming thumb buys nothing unread. */
const LOCK = 500;
/** How long the view stays with a room just built before it goes to the next buy (ms). */
const BUILT = 1200;
/** How long the view rests on the plot a run of buys comes to (seconds). */
const REST = 8;
/** How often the tag's buy is worked out again (ms): it is asked for every frame. */
const EVERY = 250;
/** `sign`: the same step for the screen's edge, a plot too. `plot`: the dock is about a plot. `paid`: it has named something that could be paid for, so it closes once nothing can. */
let sign: Sign | null = null, plot = false, paid = false, hold = 0;
let tag: Tag | null = null, step: Step | null = null, asked = -1, whose: unknown = null, open = false, words = '', changed = 0, slid = '', bought = 0;
let el: HTMLElement | null = null;
/** The dock is open: no event card opens over it (main.ts). */
export const docked = () => open;
function ask(G: Derived, now: number, at = false) { if (!at && whose === s && now - asked < EVERY && now >= asked) return; asked = now; whose = s; step = tagStep(G); const cost = step && stepCost(step, G); sign = signOf(step, cost); tag = tagOf(step, cost, G);
  plot = !tag && open && step?.btn === 'siteBtn' && step.need == null && !!cost; if (plot && cost && step) tag = { id: step.at, text: '', ok: s.c.gte(cost), share: 1, btn: step.btn! }; if (!tag && !sign) step = null; }
function make(): HTMLElement { const d = document.createElement('div'); d.id = 'dock'; d.innerHTML = '<div class="dkh"><h3 id="dkN"></h3><span id="dkR"></span><button id="dkX" aria-label="Close">✕</button></div><p id="dkT"></p><div class="dkb"><button id="dkG">Go in</button><button id="dkB"></button></div>';
  $('app').appendChild(d); d.addEventListener('click', e => { const id = (e.target as HTMLElement).closest('button')?.id; if (id === 'dkX') { buzz(8); shut(); } else if (id === 'dkG') goIn(); else if (id === 'dkB') buy(); }); return d; }
function shut() { if (!open) return; open = false; plot = paid = false; hold = 0; words = slid = ''; el?.classList.remove('on'); setDockCover(0); }
function goIn() { const id = step?.at; if (!id) return; shut(); if (siteK(id) >= 0) openStation(siteK(id)); else openRoom(id); }
function buy() { if (!step || !tag?.ok || performance.now() - changed < LOCK) return; const G = derive(s); if (!pressStep(step, G)) return; bought++; if (plot) hold = performance.now() + BUILT; ask(derive(s), performance.now(), true); draw(derive(s)); }
const set = (id: string, t: string) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };
/** The dock's words, or its end: with nothing left that can be paid for it closes, and a run that comes to a plot still being saved for rests there, the view on it a while. */
function draw(G: Derived) { if (!open) return; if (tag?.ok) paid = true; if (!tag || !step || paid && !tag.ok) { const n = tagStep(G); shut(); if (n?.btn === 'siteBtn') restAt(n.at, REST); return; } const [name, does] = stepSays(step, G), cost = stepCost(step, G)!, key = tag.id + '|' + tag.btn + '|' + name + '|' + fmt(cost) + '|' + tag.ok;
  if (key !== words) { words = key; changed = performance.now(); } // other words under the thumb: no tap for half a second
  set('dkN', name); set('dkR', plot ? '' : roomName(tag.id).toLowerCase()); $('dkG').style.visibility = plot ? 'hidden' : ''; /* nothing to go into yet, and the other button keeps its place */ set('dkT', does); const b = $<HTMLButtonElement>('dkB'); set('dkB', tag.ok ? 'Buy it $' + fmt(cost) : '$' + fmt(cost) + inTime(cost.sub(s.c).div(G.income.max(1e-9)).toNumber())); b.classList.toggle('dark', !tag.ok); b.setAttribute('aria-disabled', String(!tag.ok)); }
/** Opens it on the tag's buy. The bench and any sheet close: one thing under the thumb at a time. */
function openDock() { if (evCur) return; /* an event card is up, over where the dock would be: it is answered first */ const was = open; open = true; paid = false; ask(derive(s), performance.now(), true); if (!tag) { open = was; return; } closeSheet(); closeBench(true); el ||= make(); words = slid = ''; el.classList.add('on'); draw(derive(s)); setDockCover(el.offsetHeight); }
let drawn = 0;
/** Once a frame, after the map: it closes for a sheet or the bench, keeps its words true, and keeps the buy's room in sight. */
function frame(G: Derived) { if (!open) return; if (ui.open || $('modal').classList.contains('show')) { shut(); return; }
  const now = performance.now(); if (now - drawn > 200 || now < drawn) { drawn = now; draw(G); if (!open) return; }
  if (now < hold) return; if (tag && (slid === tag.id || !seenRoom(tag.id))) { slid = tag.id; lookRoom(tag.id, .5); } else if (tag && slid !== tag.id) slid = ''; } // once the map has slid to a room it stays there until the buy is another room's

if (RIVER) { HUSH.now = docked; TAG.now = G => { ask(G, performance.now()); return tag; }; TAG.tap = openDock; TAG.sign = G => { if (open) return null; ask(G, performance.now()); return sign; }; TAG.open = openDock; AFTER.push(frame);
  $('lab').addEventListener('pointerdown', e => { if (open && !(e.target as HTMLElement).closest('.otag,.esign')) shut(); }, true);
  if ((window as unknown as { __test?: boolean }).__test) Object.assign(window, { __spent: () => bought, __signSays: (n: number) => Object.fromEntries(Object.entries(MANY).map(([u, f]) => [u, under(f(n))])), __signAs: (q: Sign | null) => { TAG.sign = () => q; }, __wordsAt: wordsAt, __dock: () => ({ open, tag, sign, step, slid, locked: performance.now() - changed < LOCK }) }); }
