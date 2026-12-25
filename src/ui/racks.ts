/* Priority 1: GPU generations on the racks.
   Each generation changes the rack's body colour and shape so an upgrade can be seen from the
   whole-lab view (a rack is about 9×13 css px at the usual camera scale):
     gen 1  dark box, one column of three lights (today's rack, unchanged)
     gen 2  lighter top cap, two columns of lights
     gen 3  slate body with a steel faceplate stripe, teal lights, four rows
     gen 4  liquid cooled: blue-grey body, blue lights, a water line along the row tops
     gen 5  dense blades with gold trim, gold lights
     gen 6+ the pod: near-black body with an orange core bar, racks joined along the bottom;
            each generation past 6 adds a pip on top (up to four), and the room label says the number.
   The rack grid is ui.html's: up to 24 racks, 8 per row, 15 px apart, 20 px rows, 11×16 px each. */
import { powerShort } from '../sim/logic.ts';
import { COL } from './colours.ts';
import { FONT, LABEL, alpha } from './paint.ts';
import { LAY, TS } from './layout.ts';
import { RIVER, short } from '../river/plan.ts';

export interface RackState {
  racks: number;      // s.racks
  gen: number;        // GPU generation shown to the player: (s.gpu || 0) + 1
  refit: number;      // 0..1 while new racks are being swapped in after a purchase; 1 when done
  coolEff: number;    // G.coolEff (below 1 = overheating halo)
  powerEff: number;   // G.powerEff (below 1 = top light red)
}

const RW = 11, RH = 16;
export const MAX_RACKS = 24;

/* Rack top-left corner in world px (eight across, centred in the room, three rows deep). */
export function rackX(i: number): number { return (LAY.servers.x + LAY.servers.w / 2) * TS - 58 + (i % 8) * 15; }
export function rackY(i: number): number { return LAY.servers.y * TS + 11 + ((i / 8) | 0) * 26; }

/* The tier a generation draws as (1..6). */
export function tierOf(gen: number): number { return gen < 1 ? 1 : gen > 6 ? 6 : gen | 0; }

/* Body of one rack: static, so the port can draw it into the cached room layer. */
export function drawRackBody(c: CanvasRenderingContext2D, x: number, y: number, gen: number): void {
  const g = tierOf(gen);
  if (g === 1) { c.fillStyle = COL.rack; c.fillRect(x, y, RW, RH); return; }
  if (g === 2) {
    c.fillStyle = COL.rack; c.fillRect(x, y, RW, RH);
    c.fillStyle = COL.line; c.fillRect(x, y, RW, 2.5);
    return;
  }
  if (g === 3) {
    c.fillStyle = COL.suit; c.fillRect(x, y, RW, RH);
    c.fillStyle = COL.steel; c.fillRect(x, y, 1.6, RH);
    c.fillStyle = COL.rule; c.fillRect(x + 1.6, y + RH - 2, RW - 1.6, 2);
    return;
  }
  if (g === 4) {
    c.fillStyle = COL.chiller; c.fillRect(x, y, RW, RH);
    c.strokeStyle = COL.chillerEdge; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, RW - 1, RH - 1);
    c.fillStyle = COL.water; c.fillRect(x + RW / 2 - 1, y - 2, 2, 3); // coolant inlet
    return;
  }
  if (g === 5) {
    c.fillStyle = COL.panel; c.fillRect(x, y, RW, RH);
    c.fillStyle = COL.rule; for (let j = 4; j < RH - 2; j += 2) c.fillRect(x + 6, y + j, RW - 7.5, 0.7); // blades
    c.fillStyle = COL.gold; c.fillRect(x, y, RW, 1.2);
    c.fillStyle = alpha('gold', 0.45); c.fillRect(x, y + RH - 1, RW, 1);
    return;
  }
  // 6+: the pod
  c.fillStyle = COL.onOr; c.fillRect(x, y, RW, RH);
  c.strokeStyle = COL.hotEdge; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, RW - 1, RH - 1);
  const pips = Math.min(4, (gen | 0) - 6);
  c.fillStyle = COL.or2; for (let p = 0; p < pips; p++) c.fillRect(x + 1.5 + p * 2.3, y - 2.2, 1.5, 1.5);
}

/* Per-row decoration that joins racks (gen 4 water line, gen 6+ interconnect). Static. */
export function drawRowLinks(c: CanvasRenderingContext2D, n: number, gen: number): void {
  const g = tierOf(gen); if (g !== 4 && g !== 6) return;
  for (let row = 0; row * 8 < n; row++) {
    const k = Math.min(8, n - row * 8); if (k < 2) continue;
    const x0 = rackX(row * 8) + RW / 2, x1 = rackX(row * 8 + k - 1) + RW / 2, y = rackY(row * 8);
    if (g === 4) { c.fillStyle = COL.water; c.fillRect(x0, y - 2.5, x1 - x0, 1); }
    else { c.fillStyle = COL.or; c.fillRect(x0, y + RH + 1, x1 - x0, 1); }
  }
}

/* Blinking lights of one rack: per frame. i varies the blink phase like ui.html. */
export function drawRackLights(c: CanvasRenderingContext2D, x: number, y: number, gen: number, i: number, t: number, powerLow: boolean): void {
  const g = tierOf(gen);
  if (g === 6) { // a core bar that breathes, plus one status light
    const a = 0.55 + 0.35 * Math.sin(t / 420 + i * 0.7);
    c.fillStyle = alpha('or', a); c.fillRect(x + 4.5, y + 3, 2, RH - 6);
    c.fillStyle = powerLow ? COL.bad : COL.good; c.fillRect(x + 8, y + 3, 1.5, 1.5);
    return;
  }
  const rows = g >= 3 ? 4 : 3, cols = g === 2 || g === 5 ? 2 : 1, pitch = g >= 3 ? 3 : 4;
  const lx = g === 3 ? x + 3.5 : x + 2;
  const on = g === 3 ? COL.data : g === 4 ? COL.water : g === 5 ? COL.gold : COL.or2;
  for (let cI = 0; cI < cols; cI++) for (let l = 0; l < rows; l++) {
    const blink = (t / 300 + i * 7 + l * 3 + cI * 5) % 9 < 1;
    c.fillStyle = powerLow && l === 0 ? COL.bad : blink ? COL.card2 : (l === 1 ? COL.good : on);
    c.fillRect(lx + cI * 3, y + 3 + l * pitch, 2, 1.5);
  }
}

/* The whole server-room interior (inside the walls ui.html's wall() draws).
   Split into static() and live() so the port can cache the bodies. */
export function drawServerRoomStatic(c: CanvasRenderingContext2D, st: RackState): void {
  const n = Math.min(MAX_RACKS, st.racks), newCount = Math.floor(n * st.refit), oldGen = Math.max(1, st.gen - 1);
  for (let i = 0; i < n; i++) drawRackBody(c, rackX(i), rackY(i), i < newCount || st.refit >= 1 ? st.gen : oldGen);
  if (st.refit >= 1) drawRowLinks(c, n, st.gen);
  if (!n) { const r = LAY.servers; c.font = FONT.small; c.fillStyle = COL.dim; c.fillText('no racks yet', r.x * TS + 8, r.y * TS + 20); }
}

export function drawServerRoomLive(c: CanvasRenderingContext2D, st: RackState, t: number): void {
  const n = Math.min(MAX_RACKS, st.racks), hot = 1 - st.coolEff, newCount = Math.floor(n * st.refit), oldGen = Math.max(1, st.gen - 1);
  for (let i = 0; i < n; i++) {
    const x = rackX(i), y = rackY(i), g = i < newCount || st.refit >= 1 ? st.gen : oldGen;
    if (hot > 0 && (i * 7) % 10 < hot * 14) { c.fillStyle = alpha('bad', 0.18 + 0.12 * Math.sin(t / 200 + i)); c.fillRect(x - 2, y - 2, 15, 20); }
    drawRackLights(c, x, y, g, i, t, powerShort(st));
  }
  if (st.refit < 1 && n) { // the rack being swapped right now
    const i = Math.min(n - 1, newCount), a = 0.5 + 0.5 * Math.sin(t / 120);
    c.strokeStyle = alpha('or', a); c.lineWidth = 1.2; c.strokeRect(rackX(i) - 1.5, rackY(i) - 1.5, RW + 3, RH + 3);
  }
}

/* Generation tag after the room name ("server room · gen 4"), on the name's dark tag (rooms.ts drawNames); `room` is
   the width left after the name, and the tag shrinks to fit in it, down to its base size, then drops its dot. */
export function drawGenTag(c: CanvasRenderingContext2D, gen: number, room: number, under = 0): void {
  const r = LAY.servers, X = r.x * TS, Y = r.y * TS + under, H = r.h * TS, k = LABEL.k, h = 11 * k;
  c.font = LABEL.name; const x = X + 4 + c.measureText('server room').width + 4 * k;
  let t = '· gen ' + (gen | 0); c.font = LABEL.tag;
  const full = c.measureText(t).width, px = Math.floor(7 * k * room / full * 4) / 4; // too wide: only as much smaller as it must be
  if (full > room) { c.font = px > 7 ? '500 ' + px + 'px "JetBrains Mono",monospace' : FONT.small; if (c.measureText(t).width > room) t = 'gen ' + (gen | 0); }
  const w = c.measureText(t).width; if (RIVER && short() && w > room) return; // it lay on the power room's name: the server room's sheet says it
  c.fillStyle = alpha('void', 0.75); c.fillRect(x - 4 * k + 1, Y + H - 1.5 - h, w + 4 * k + 2, h);
  c.fillStyle = tierOf(gen) === 6 ? COL.or2 : COL.dim; c.fillText(t, x, Y + H - 4);
}

/* The racks as the lab shows them. gen lags the purchase: newer GPUs arrive by truck, and the refit sweeps
   across the racks over about four seconds once it has stopped at the door (world.ts calls startRefit). */
export const rackSt: RackState = { racks: 0, gen: 0, refit: 1, coolEff: 1, powerEff: 1 };
export function startRefit(gen: number): void { if (gen > rackSt.gen) { rackSt.gen = gen; rackSt.refit = 0; } }
/** A save was loaded in place: the racks take the loaded lab's generation at the next draw, as after a reload. */
export function forgetRacks(): void { rackSt.gen = 0; rackSt.refit = 1; }
export function syncRacks(racks: number, gen: number, coolEff: number, powerEff: number, dt: number): void {
  if (!rackSt.gen) rackSt.gen = gen; // on load: no animation
  if (gen < rackSt.gen) { rackSt.gen = gen; rackSt.refit = 1; } // a reset
  rackSt.racks = racks; rackSt.coolEff = coolEff; rackSt.powerEff = powerEff;
  if (rackSt.refit < 1) rackSt.refit = Math.min(1, rackSt.refit + dt / 4);
}
