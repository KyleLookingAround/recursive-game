/* Priority 2c: the car park in front of the building, one car per person at work.
   It sits between the pavement and the front wall, right of the sign. Bays fill nearest the door
   first (with a little shuffle), each bay keeps its own car colour, and cars drive in and out along
   the road rather than popping. Past the last bay a staff shuttle waits at the kerb.
   In era 1 (whisper w.fewer) the count simply drops, and the lot thins on its own. */
import { COL } from './colours.ts';
import type { Colour } from './colours.ts';
import { alpha, hash } from './paint.ts';
import { TS } from './layout.ts';
const ROAD_Y = -3.6 * TS;

export const LOT = { x: 74, y: -2.9 * TS + 4, w: 330, h: 0 }; // world px; h set below
LOT.h = (-TS - 2) - LOT.y - 2;
export const BAY_W = 11, BAYS = Math.floor(LOT.w / BAY_W);
const CAR_W = 7.5, CAR_L = 14;
const LANE_Y = ROAD_Y + TS * 0.35; // the near lane of the road

const PAINT: Colour[] = ['steel', 'slate', 'walnut', 'marker', 'plant', 'suit', 'gate', 'auburn', 'black', 'ring', 'chillerEdge', 'tan'];

/* Fill order: bay index for the k-th car. */
const ORDER = new Int16Array(BAYS);
{ const keys: number[] = []; for (let i = 0; i < BAYS; i++) keys.push(i + hash(i + 50) * 5);
  const idx = keys.map((_, i) => i).sort((a, b) => keys[a] - keys[b]); for (let k = 0; k < BAYS; k++) ORDER[k] = idx[k]; }
const RANK = new Int16Array(BAYS); for (let k = 0; k < BAYS; k++) RANK[ORDER[k]] = k;

export class CarPark {
  /* p[b]: 0 = away, 1 = parked; values between are a car on its way in or out. */
  readonly p = new Float32Array(BAYS);
  private dir = new Int8Array(BAYS);   // +1 arriving, -1 leaving, 0 still
  private wait = new Float32Array(BAYS); // stagger so a shift change is a trickle, not a wave
  bus = 0;                                // 0..1 shuttle presence

  /* Snap to a count without animation (on load). */
  set(present: number): void { const n = Math.min(BAYS, present); for (let b = 0; b < BAYS; b++) { this.p[b] = RANK[b] < n ? 1 : 0; this.dir[b] = 0; } this.bus = present > BAYS ? 1 : 0; }

  step(present: number, dt: number): void {
    const n = Math.min(BAYS, present);
    for (let b = 0; b < BAYS; b++) {
      const want = RANK[b] < n ? 1 : 0;
      if (this.dir[b] === 0 && this.p[b] !== want) { this.dir[b] = want ? 1 : -1; this.wait[b] = hash(b + 9) * 2.5; }
      if (this.dir[b] !== 0) {
        if (this.wait[b] > 0) { this.wait[b] -= dt; continue; }
        this.p[b] += this.dir[b] * dt / 2.2;
        if (this.p[b] >= 1) { this.p[b] = 1; this.dir[b] = want === 1 ? 0 : -1; }
        else if (this.p[b] <= 0) { this.p[b] = 0; this.dir[b] = want === 0 ? 0 : 1; }
      }
    }
    this.bus += ((present > BAYS ? 1 : 0) - this.bus) * Math.min(1, dt * 0.8);
  }

  /* Static part: tarmac and bay lines (cacheable with the outside layer). */
  static drawLot(c: CanvasRenderingContext2D): void {
    c.fillStyle = COL.road; c.fillRect(LOT.x, LOT.y, LOT.w, LOT.h);
    c.fillStyle = COL.rule;
    for (let b = 0; b <= BAYS; b++) c.fillRect(LOT.x + b * BAY_W, LOT.y + LOT.h - 17, 0.8, 15);
    c.fillRect(LOT.x, LOT.y + LOT.h - 2, BAYS * BAY_W + 0.8, 0.8);
  }

  /* Cars, the shuttle and headlights. night 0..1, snow 0..1 (settled cover, for white roofs). */
  draw(c: CanvasRenderingContext2D, night: number, snow: number, t: number): void {
    for (let b = 0; b < BAYS; b++) {
      const p = this.p[b]; if (p <= 0) continue;
      const bx = LOT.x + b * BAY_W + BAY_W / 2, by = LOT.y + LOT.h - 3 - CAR_L / 2; // parked centre
      let x = bx, y = by, a = 3.1416; // parked nose in, towards the building
      if (p < 1) { // arrive from the left along the lane and turn in nose first; leave by backing out and driving off left
        const q = p < 0.5 ? 0 : (p - 0.5) * 2, r = p < 0.5 ? p * 2 : 1;
        x = bx - (1 - r) * 60 - (1 - q) * 4; y = LANE_Y + (by - LANE_Y) * q; a = 3.1416 + (1 - q) * (this.dir[b] < 0 ? 1.5708 : -1.5708);
      }
      drawCar(c, x, y, a, COL[PAINT[(hash(b + 21) * PAINT.length) | 0]], p < 1 && night > 0.3, p >= 1 ? snow : 0);
    }
    if (this.bus > 0.02) {
      const x = LOT.x + LOT.w - 46 + (1 - this.bus) * 120, y = LANE_Y - 1;
      c.globalAlpha = Math.min(1, this.bus * 2);
      c.fillStyle = alpha('black', .3); c.fillRect(x + 1, y - 4, 40, 11);
      c.fillStyle = COL.data; c.fillRect(x, y - 5, 40, 10);
      c.fillStyle = COL.dataDark; c.fillRect(x + 2, y - 3.5, 36, 2.2);
      c.fillStyle = COL.screen; c.fillRect(x + 34, y - 4, 5, 8);
      c.globalAlpha = 1;
    }
    void t;
  }
}

/* One car from above. With a = 0 its nose points up; a rotates it (parked cars use a = pi, nose in). */
export function drawCar(c: CanvasRenderingContext2D, x: number, y: number, a: number, paint: string, lights: boolean, snow: number): void {
  c.save(); c.translate(x, y); c.rotate(a);
  c.fillStyle = alpha('black', .35); c.fillRect(-CAR_W / 2 + 1, -CAR_L / 2 + 1.5, CAR_W, CAR_L);
  c.fillStyle = paint; c.beginPath(); c.roundRect(-CAR_W / 2, -CAR_L / 2, CAR_W, CAR_L, 2); c.fill();
  c.fillStyle = alpha('ink', 0.6); c.fillRect(-CAR_W / 2 + 1, -CAR_L / 2 + 3, CAR_W - 2, 2.5); // windscreen
  c.fillRect(-CAR_W / 2 + 1, CAR_L / 2 - 3.5, CAR_W - 2, 1.6);                                    // rear window
  if (snow > 0.05) { c.fillStyle = alpha('white', 0.7 * snow); c.fillRect(-CAR_W / 2 + 1, -CAR_L / 2 + 5.5, CAR_W - 2, 5); }
  if (lights) { c.fillStyle = alpha('lamp', 0.28); c.beginPath(); c.moveTo(-3, -CAR_L / 2); c.lineTo(-8, -CAR_L / 2 - 16); c.lineTo(8, -CAR_L / 2 - 16); c.lineTo(3, -CAR_L / 2); c.fill(); }
  c.restore();
}
