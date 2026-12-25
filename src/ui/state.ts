// Shared UI state: the save (s, ui), loading and saving it, the element lookup $, the colour shorthands,
// seeded game draws (R, RI, pick) and looks-only draws (CR, CRI, cpick, cosmetic).
import { derive, newState, rand } from '../sim/logic.ts';
import type { State, StationDerived } from '../sim/logic.ts';
import { COL } from './colours.ts';
import { RIVER } from '../river/plan.ts';
import { newBank, readBank, touch } from './bank.ts';
import type { Bank } from './bank.ts';
import { loadSave } from './savecode.ts';
import { reportErr } from './report.ts';
/** The element with this id. The page's elements always exist, so this is typed non-null; pick the element type with T. */
export const $=<T extends HTMLElement = HTMLElement>(id: string)=>document.getElementById(id) as T;
export const KEY='recursive-v5';
/** Where room i of n stands around the Machine, as an angle (anticlockwise from east; screen y runs down). The map's hall and the
 *  hall's sheet both place their pillars by it, so a pillar is the same room in both. */
export const pylonAngle=(i: number,n: number)=>i/n*6.283+1.5708+3.1416/n;
/** What trouble that is not a cheat is drawn in on the map: a rack that failed, a supply that is short. On the river red is a cheat's alone. */
export const WRONG=RIVER?COL.cream:COL.bad;
export const OR=COL.or,OR2=COL.or2,BAD=COL.bad,GOOD=COL.good,MU=COL.mu,DIM=COL.dim,WALL=COL.edge;
// R, RI and pick are game draws from the save's seed (bench items, events). CR, CRI and cpick are for looks only,
// as is anything run inside cosmetic(f) (the wall screens reuse the task generators that way).
export const CR=()=>Math.random(); // cosmetic
export let cosmeticDraws=false;
export const R=()=>cosmeticDraws?CR():rand(s),RI=(n: number)=>Math.floor(R()*n),pick=<T>(a: readonly T[]): T=>a[RI(a.length)];
export const CRI=(n: number)=>Math.floor(CR()*n),cpick=<T>(a: readonly T[]): T=>a[CRI(a.length)];
export function cosmetic<T>(f: () => T): T {const o=cosmeticDraws;cosmeticDraws=true;try{return f();}finally{cosmeticDraws=o;}}

/* ============ state, save ============ */
/** A lab note the player has seen: its key and when (s.t). */
export interface SeenNote { k: string; t: number; }
/** The UI's part of the save: bench open, lab notes seen, the bank of time away (bank.ts), and an ending reached but
 *  not shown yet (`due`: the Omega sheet is still up, or the page was closed on it), and the Machine's and the eras' sheets that wait
 *  for the round on the bench (`next`: 'machine', 'era1'... in the order they came; main.ts). `map`: 'river' once the lab has been
 *  opened there, for good; without it the lab has only ever stood on the old map. */
export interface UiState { open: boolean; notes: SeenNote[]; bank: Bank; due?: string; next?: string[]; map?: string; }
/** The game state. Assigned below on load, and replaced by setS() on a reset or a new universe. */
export let s=null as unknown as State,ui: UiState={open:true,notes:[],bank:newBank(Date.now())};
export function setS(v: State){s=v;}
// The same loader as import (savecode.ts): any released version up to the current one, through upgrade().
{let raw: string | null=null;try{raw=localStorage.getItem(KEY);}catch(e){/* storage may be refused */}
  if(raw){try{const r=loadSave(JSON.parse(raw));if(r.ok){s=r.save.s;ui=Object.assign(ui,r.save.ui);}else if(r.err)reportErr(r.err);}catch(err){reportErr(err);}}}
export const fresh=!s;if(!s)s=newState(0);if(window.__seed!=null)s.rng=window.__seed>>>0; // tests seed the page before load
/** A lab from the old map, opened on the river for the first time: its log says so, once (main.ts). */
export const moved=RIVER&&!fresh&&ui.map!=='river';
s.events=[];s.rv=s.rv||{ups:{}};s.rv.ups=s.rv.ups||{};ui.notes=ui.notes||[];
// Saves from before banked time have no bank: time away counts from their last save time.
{let t0=Date.now();try{const v=+(localStorage.getItem(KEY+'-t') as string);if(v>0&&!fresh)t0=v;}catch(e){}ui.bank=readBank(ui.bank,t0);}
/** What has to happen before a save marks this moment as seen (main.ts, slept()). */
export const BEFORE={save:()=>{}};
export function save(){BEFORE.save();touch(ui.bank,Date.now());if(RIVER)ui.map='river';const data=JSON.stringify({s:Object.assign({},s,{events:[]}),ui});try{localStorage.setItem(KEY,data);localStorage.setItem(KEY+'-t',String(Date.now()));}catch(e){/* storage may be full or refused */}}
export function sd(k: number): StationDerived | null {return derive(s).sd[k];}
