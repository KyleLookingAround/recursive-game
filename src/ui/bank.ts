// Banked time (architecture decision 8; rules in docs/balance/banked-time.md). Time away is not simulated: it
// fills a bank, and the player spends it later as fast-forward. Pure: no DOM, so the Node tests load it.
// Covers: src/ui/bank.ts, tests/bank.test.ts

/** The most a bank holds, in seconds (8 h; lesson nodes may raise it later). */
export const BANK_CAP = 8 * 3600;
/** Fast-forward speeds, cycled by one tap. */
export const SPEEDS = [1, 2, 5, 20] as const;
/** How long a shortage holds fast-forward at ×1, in real seconds. */
export const SHORTAGE_HOLD = 5;

/**
 * The bank as it is saved (in the save's ui part).
 * bank: seconds banked. lastSeen: the latest wall clock (ms) the game has seen while open. It never moves
 * backwards: time away counts only from the latest moment ever seen, so setting the clock forward to farm time
 * and back again gains nothing in the end (exploit E10): the time handed out early is not banked again later.
 * The price is paid by someone whose clock was wrong in the future and then fixed: they bank nothing until real
 * time catches up. That is rare, and it never loses progress, only fast-forward.
 */
export interface Bank { bank: number; lastSeen: number; }

export function newBank(now: number): Bank { return { bank: 0, lastSeen: now }; }

/** A bank read from a save, with anything missing or broken made safe. `fallbackSeen` is used when lastSeen is missing. */
export function readBank(o: unknown, fallbackSeen: number): Bank {
  const b = (o && typeof o === 'object' ? o : {}) as Partial<Bank>;
  const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
  return { bank: Math.min(BANK_CAP, Math.max(0, num(b.bank, 0))), lastSeen: num(b.lastSeen, fallbackSeen) };
}

/**
 * The game comes back (opened, or shown again after being hidden): bank the time away since lastSeen.
 * Returns the seconds added. A clock behind lastSeen banks nothing. Never above the cap.
 */
export function accrue(b: Bank, now: number): number {
  if (!Number.isFinite(now) || now <= b.lastSeen) return 0;
  const away = (now - b.lastSeen) / 1000;
  b.lastSeen = now;
  const add = Math.max(0, Math.min(away, BANK_CAP - b.bank));
  b.bank += add;
  return add;
}

/** The game is open and running: lastSeen follows the clock without banking (the player is here, playing live). */
export function touch(b: Bank, now: number): void {
  if (Number.isFinite(now) && now > b.lastSeen) b.lastSeen = now;
}

/**
 * Game seconds for `dt` real seconds at `speed`, spending the bank: each real second at ×N uses N−1 banked
 * seconds. When the bank runs out mid-frame the rest plays at ×1.
 */
export function spend(b: Bank, dt: number, speed: number): number {
  const extra = Math.min(b.bank, dt * Math.max(0, speed - 1));
  b.bank -= extra;
  return dt + extra;
}

/** "3h 12m", "12m", "40s": how a bank reads in the HUD and the welcome-back line. */
export function bankText(sec: number): string {
  const t = Math.floor(sec), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60);
  return h ? h + 'h ' + String(m).padStart(2, '0') + 'm' : m ? m + 'm' : t + 's';
}
