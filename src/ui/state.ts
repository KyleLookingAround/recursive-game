// Shared UI state: the save (s, ui), loading and saving it, the element lookup $, the colour shorthands,
// seeded game draws (R, RI, pick) and looks-only draws (CR, CRI, cpick, cosmetic).
import { SAVE_VER, derive, newState, rand, upgrade } from '../sim/logic.ts';
import type { State, StationDerived } from '../sim/logic.ts';
import { COL } from './colours.ts';
/** The element with this id. The page's elements always exist, so this is typed non-null; pick the element type with T. */
export const $=<T extends HTMLElement = HTMLElement>(id: string)=>document.getElementById(id) as T;
export const KEY='recursive-v5';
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
export interface UiState { open: boolean; notes: SeenNote[]; }
/** The game state. Assigned below on load, and replaced by setS() on a reset or a new universe. */
export let s=null as unknown as State,ui: UiState={open:true,notes:[]};
export function setS(v: State){s=v;}
try{const hd=window.claude&&window.claude.hot&&window.claude.hot.data;if(hd&&hd.s&&hd.s.ver>=7&&hd.s.ver<=SAVE_VER){s=upgrade(Object.assign(newState(hd.s.gen),hd.s));ui=Object.assign(ui,hd.ui||{});}}catch(e){}
try{if(!s){const raw=localStorage.getItem(KEY);if(raw){const o=JSON.parse(raw);if(o&&o.s&&o.s.ver>=7&&o.s.ver<=SAVE_VER){s=upgrade(Object.assign(newState(o.s.gen),o.s));ui=Object.assign(ui,o.ui||{});}}}}catch(e){}
export const fresh=!s;if(!s)s=newState(0);if(window.__seed!=null)s.rng=window.__seed>>>0; // tests seed the page before load
s.events=[];s.rv=s.rv||{ups:{}};s.rv.ups=s.rv.ups||{};ui.notes=ui.notes||[];
export function save(){try{localStorage.setItem(KEY,JSON.stringify({s:Object.assign({},s,{events:[]}),ui}));localStorage.setItem(KEY+'-t',String(Date.now()));}catch(e){}}
try{window.claude&&window.claude.hot&&window.claude.hot.snapshot(()=>({s:Object.assign({},s,{events:[]}),ui}));}catch(e){}
export function sd(k: number): StationDerived | null {return derive(s).sd[k];}
