// The two canvases (lab and bench), sizing them for the device pixel ratio, and the rounded-rectangle helper.
import { $ } from './state.ts';
export type Ctx = CanvasRenderingContext2D;
export const lc=$<HTMLCanvasElement>('lc'),lx=lc.getContext('2d')!,bc=$<HTMLCanvasElement>('bc'),bx=bc.getContext('2d')!;
/** Each canvas's CSS size and pixel ratio: [width, height, dpr], keyed 'l' (lab) and 'b' (bench). */
export const dims: Record<string, [number, number, number]>={};
/** Sizes a canvas, which clears it: only when its size has changed, as this also runs between a drawn frame and its showing
 *  (the observer below), where clearing it is a black flash. */
export function fit(c: HTMLCanvasElement,ctx: Ctx,k: string){const d=Math.min(2,devicePixelRatio||1);const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;const o=dims[k];if(o&&o[0]===w&&o[1]===h&&o[2]===d)return;c.width=w*d;c.height=h*d;ctx.setTransform(d,0,0,d,0,0);dims[k]=[w,h,d];}
export function resizeAll(){fit(lc,lx,'l');fit(bc,bx,'b');}
export const ro=new ResizeObserver(resizeAll);[lc,bc].forEach(c=>ro.observe(c));
export function rr(c: Ctx,x: number,y: number,w: number,h: number,r: number){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}

// The canvases draw symbols from src/fonts/symbols.woff2: load it up front (document.fonts.ready then covers it).
try{for(const f of ['10px "JetBrains Mono"','600 10px Inter'])void document.fonts.load(f,'\u2192\u221E\u2264\u2265\u258D\u25B4\u25BE\u2713\u2715\u2922');}catch(e){}
