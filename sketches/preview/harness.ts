/* Preview harness: one card per demo, a 390 css px wide canvas at DPR 2 (the phone the game is
   designed for), sliders for the demo's state and buttons for its presets.
   ?shot=<demo>&preset=<name>&t=<ms> renders just that card, stepped on a fixed clock from 0 to t,
   then sets document.body.dataset.ready = '1' for the screenshot script. */
import { COL } from '../palette.js';

export type St = Record<string, number>;
export interface Control { k: string; label: string; min: number; max: number; step: number; names?: string[] }
export interface View { x: number; y: number; w: number; h: number; scale: number; caption: string; arg?: number }
export interface Demo {
  id: string; title: string; note: string;
  state: St; controls: Control[]; presets: Record<string, St>;
  views(st: St): View[];
  reset?(st: St): void;                       // called when a preset is applied
  step?(st: St, dt: number, t: number): void; // fixed-step simulation (particles, cars)
  draw(c: CanvasRenderingContext2D, st: St, t: number, v: View): void;
}

const WIDTH = 390, DPR = 2, GAP = 6, CAP = 14;

interface Placed { v: View; x: number; y: number; w: number; h: number }
function layout(views: View[]): { placed: Placed[]; h: number } {
  const placed: Placed[] = []; let x = 0, y = 0, rowH = 0;
  for (const v of views) {
    const w = v.w * v.scale, h = v.h * v.scale + CAP;
    if (x > 0 && x + w > WIDTH + 0.5) { x = 0; y += rowH + GAP; rowH = 0; }
    placed.push({ v, x, y, w, h: h - CAP }); x += w + GAP; rowH = Math.max(rowH, h);
  }
  return { placed, h: y + rowH };
}

function render(cv: HTMLCanvasElement, d: Demo, st: St, t: number): void {
  const { placed, h } = layout(d.views(st));
  const H = Math.ceil(h);
  if (cv.height !== H * DPR) { cv.width = WIDTH * DPR; cv.height = H * DPR; cv.style.width = WIDTH + 'px'; cv.style.height = H + 'px'; }
  const c = cv.getContext('2d')!;
  c.setTransform(DPR, 0, 0, DPR, 0, 0); c.fillStyle = COL.bg; c.fillRect(0, 0, WIDTH, H);
  for (const p of placed) {
    c.save(); c.translate(p.x, p.y); c.fillStyle = COL.void; c.fillRect(0, 0, p.w, p.h);
    c.beginPath(); c.rect(0, 0, p.w, p.h); c.clip();
    c.scale(p.v.scale, p.v.scale); c.translate(-p.v.x, -p.v.y);
    d.draw(c, st, t, p.v);
    c.restore();
    c.font = '500 10px "JetBrains Mono",monospace'; c.fillStyle = COL.mu; c.textAlign = 'left';
    c.fillText(p.v.caption, p.x + 1, p.y + p.h + 11);
  }
}

export function mount(demos: Demo[]): void {
  const q = new URLSearchParams(location.search), shot = q.get('shot');
  const root = document.getElementById('cards')!;
  if (shot) {
    const d = demos.find(x => x.id === shot)!; const st = { ...d.state, ...(d.presets[q.get('preset') || ''] || {}) };
    d.reset?.(st);
    const T = +(q.get('t') || 3000), dt = 1 / 30; let t = 0;
    while (t < T) { d.step?.(st, dt, t); t += dt * 1000; }
    const card = document.createElement('div'); card.className = 'card shot'; card.id = 'shot';
    const cv = document.createElement('canvas'); card.appendChild(cv); root.appendChild(card);
    document.fonts.ready.then(() => { render(cv, d, st, T); document.body.dataset.ready = '1'; });
    return;
  }
  const live: Array<() => void> = [];
  for (const d of demos) {
    const st: St = { ...d.state }; d.reset?.(st);
    const card = document.createElement('section'); card.className = 'card';
    card.innerHTML = '<h2></h2><p></p>'; card.querySelector('h2')!.textContent = d.title; card.querySelector('p')!.textContent = d.note;
    const cv = document.createElement('canvas'); card.appendChild(cv);
    const pre = document.createElement('div'); pre.className = 'presets';
    const ctl = document.createElement('div'); ctl.className = 'controls';
    const inputs: Array<[Control, HTMLInputElement, HTMLElement]> = [];
    const sync = () => { for (const [k, inp, out] of inputs) { inp.value = String(st[k.k]); out.textContent = k.names ? k.names[st[k.k]] : String(+st[k.k].toFixed(2)); } };
    for (const name in d.presets) {
      const b = document.createElement('button'); b.textContent = name;
      b.onclick = () => { Object.assign(st, d.state, d.presets[name]); d.reset?.(st); sync(); }; pre.appendChild(b);
    }
    for (const k of d.controls) {
      const row = document.createElement('label'); const inp = document.createElement('input'); const out = document.createElement('b');
      inp.type = 'range'; inp.min = String(k.min); inp.max = String(k.max); inp.step = String(k.step);
      inp.oninput = () => { st[k.k] = +inp.value; sync(); };
      row.append(k.label, inp, out); ctl.appendChild(row); inputs.push([k, inp, out]);
    }
    card.append(pre, ctl); root.appendChild(card); sync();
    let last = performance.now(), t0 = last, acc = 0;
    live.push(() => {
      const now = performance.now(); acc += Math.min(0.25, (now - last) / 1000); last = now;
      while (acc >= 1 / 30) { d.step?.(st, 1 / 30, now - t0); acc -= 1 / 30; }
      render(cv, d, st, now - t0);
    });
  }
  const loop = () => { for (const f of live) f(); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
