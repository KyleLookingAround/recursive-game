/* Priority 2a: weather and time of day outside the building.
   Rain and snow fall on the grounds only: the port draws them at the end of drawOutside, before the
   building, so the building hides them (the roof). A fixed pool of particles lives in typed arrays;
   step() and draw() allocate nothing. */
import { COL, alpha } from './palette.js';
import { TS, WORLD, ROAD_Y, clamp, mulberry32 } from './geom.js';
import { TREES } from './base.js';

export const enum Weather { Clear = 0, Rain = 1, Snow = 2 }

export interface Sky {
  hour: number;     // local hour, 0..24 (the game uses the device clock)
  weather: Weather;
  amount: number;   // 0..1, how hard it falls
  wind: number;     // -1..1
  cover: number;    // 0..1, settled snow or wet ground; stepCover() eases it toward amount, back to 0 after
  coverKind: Weather; // what the cover is (the last thing that fell); stepCover() keeps it
}

/* ui.html nightness(), with the hour passed in so it can be tested and previewed. */
export function nightness(hour: number): number {
  return clamp(Math.max(0, Math.cos((hour - 1) / 24 * Math.PI * 2)) * 1.3 - 0.15, 0, 1);
}

/* How settled cover follows the weather: call once per frame. */
export function stepCover(sky: Sky, dt: number): void {
  if (sky.weather !== Weather.Clear) sky.coverKind = sky.weather;
  const target = sky.weather === Weather.Clear ? 0 : sky.amount;
  const rate = target > sky.cover ? (sky.coverKind === Weather.Snow ? 1 / 90 : 1 / 20) : 1 / 60; // snow settles slowly, rain wets fast
  sky.cover += clamp(target - sky.cover, -rate * dt, rate * dt);
}

const FALL = 120; // px a raindrop is visible before it lands
const AREA = { x0: WORLD.x0 - 40, y0: WORLD.y0 - 40, x1: WORLD.x1 + 40, y1: WORLD.y1 + 40 };

export class Precip {
  readonly cap: number;
  private x: Float32Array; private y: Float32Array; private v: Float32Array; private ph: Float32Array;
  private land: Float32Array;                         // rain: the y where this drop hits the ground
  private sx: Float32Array; private sy: Float32Array; // rain: where the last splash ring is
  private splash: Float32Array;                       // rain: time left on that ring
  private seed: number;
  constructor(cap = 700, seed = 7) {
    this.cap = cap; this.seed = seed >>> 0 || 1;
    this.x = new Float32Array(cap); this.y = new Float32Array(cap); this.v = new Float32Array(cap); this.ph = new Float32Array(cap);
    this.land = new Float32Array(cap); this.sx = new Float32Array(cap); this.sy = new Float32Array(cap); this.splash = new Float32Array(cap);
    const r = mulberry32(seed);
    for (let i = 0; i < cap; i++) {
      this.x[i] = AREA.x0 + r() * (AREA.x1 - AREA.x0); this.y[i] = AREA.y0 + r() * (AREA.y1 - AREA.y0);
      this.v[i] = 0.75 + r() * 0.5; this.ph[i] = r() * 6.283; this.land[i] = this.y[i] + r() * FALL;
    }
  }
  /* A tiny xorshift, so respawning drops allocates nothing (looks only). */
  private rnd(): number { let x = this.seed; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; this.seed = x >>> 0; return this.seed / 4294967296; }
  /* Active particles for the current weather. */
  count(sky: Sky): number { return sky.weather === Weather.Clear ? 0 : Math.round(this.cap * clamp(sky.amount, 0, 1)); }

  step(sky: Sky, dt: number): void {
    const n = this.count(sky), H = AREA.y1 - AREA.y0, W = AREA.x1 - AREA.x0;
    const snow = sky.weather === Weather.Snow;
    const vy = snow ? 16 : 260, vx = sky.wind * (snow ? 14 : 70);
    for (let i = 0; i < n; i++) {
      const v = this.v[i];
      this.y[i] += vy * v * dt;
      this.x[i] += (vx + (snow ? Math.sin(this.ph[i] + this.y[i] * 0.05) * 6 : 0)) * v * dt;
      if (snow) { if (this.y[i] > AREA.y1) this.y[i] -= H; }
      else {
        if (this.splash[i] > 0) this.splash[i] -= dt;
        if (this.y[i] >= this.land[i]) { // hit the ground: leave a ring, start again a fixed fall above a new spot
          this.sx[i] = this.x[i]; this.sy[i] = this.land[i]; this.splash[i] = 0.25;
          this.land[i] = AREA.y0 + this.rnd() * H; this.y[i] = this.land[i] - FALL; this.x[i] = AREA.x0 + this.rnd() * W;
        }
      }
      if (this.x[i] < AREA.x0) this.x[i] += W; else if (this.x[i] > AREA.x1) this.x[i] -= W;
    }
  }

  draw(c: CanvasRenderingContext2D, sky: Sky, night: number): void {
    const n = this.count(sky); if (!n) return;
    if (sky.weather === Weather.Rain) {
      const dx = -sky.wind * 3, len = 7;
      c.strokeStyle = alpha('slate', 0.32 + 0.1 * night); c.lineWidth = 0.7; c.beginPath();
      for (let i = 0; i < n; i++) { const x = this.x[i], y = this.y[i]; c.moveTo(x, y); c.lineTo(x + dx, y - len * this.v[i]); }
      c.stroke();
      c.strokeStyle = alpha('slate', 0.22); c.lineWidth = 0.5; c.beginPath();
      for (let i = 0; i < n; i++) {
        const s = this.splash[i]; if (s <= 0) continue;
        const r = 0.5 + (0.25 - s) * 5; c.moveTo(this.sx[i] + r, this.sy[i]); c.arc(this.sx[i], this.sy[i], r, 0, 6.283);
      }
      c.stroke();
    } else {
      c.fillStyle = alpha('white', 0.85); c.beginPath();
      for (let i = 0; i < n; i++) { const s = this.v[i] > 1 ? 2 : 1.4; c.rect(this.x[i], this.y[i], s, s); }
      c.fill();
    }
  }
}

/* Settled snow or wet ground: drawn after drawGround (grass, road, trees) and before the night veil. */
export function drawGroundCover(c: CanvasRenderingContext2D, sky: Sky, now: number): void {
  const k = sky.cover; if (k <= 0.01) return;
  const X0 = WORLD.x0 - 200, Y0 = WORLD.y0 - 200, WW = WORLD.x1 - WORLD.x0 + 400, WH = WORLD.y1 - WORLD.y0 + 400;
  if (sky.coverKind === Weather.Snow) {
    c.fillStyle = alpha('soft', 0.26 * k); c.fillRect(X0, Y0, WW, WH);
    // the road is cleared: put it back, a little lighter for the slush
    c.fillStyle = COL.road; c.fillRect(X0, ROAD_Y - TS * 0.7, WW, TS * 1.4);
    c.fillStyle = alpha('soft', 0.05 * k); c.fillRect(X0, ROAD_Y - TS * 0.7, WW, TS * 1.4);
    // snow on the tree tops
    c.fillStyle = alpha('white', 0.55 * k);
    for (let i = 0; i < TREES.length; i++) {
      const t = TREES[i], x = t.x * TS + Math.sin(now / 1400 + i) * 1.2, y = t.y * TS, r = t.r * TS;
      c.beginPath(); c.arc(x - r * 0.3, y - r * 0.3, r * 0.42, 0, 6.283); c.fill();
    }
  } else {
    // wet tarmac shines; a few puddles on the road
    c.fillStyle = alpha('slate', 0.06 * k); c.fillRect(X0, ROAD_Y - TS * 0.7, WW, TS * 1.4);
    c.fillStyle = alpha('slate', 0.10 * k);
    for (let i = 0; i < 9; i++) { const px = WORLD.x0 + 30 + i * 61 + (i % 3) * 13, py = ROAD_Y + ((i * 5) % 3 - 1) * 7; c.beginPath(); c.ellipse(px, py, 7 + (i % 4) * 2, 2.2, 0, 0, 6.283); c.fill(); }
  }
}
