// Big numbers (architecture decision 4). The quantities that grow without limit (capability T, proxy score P, money,
// fake progress, growing costs and the rates that multiply them) are break_infinity.js Decimals, which reach about
// 1e9e15. Counts, levels, shares and small rates stay plain numbers. The rules and the page reach the library only
// through this file, so it can be swapped (break_eternity.js) in one place.
import Decimal from 'break_infinity.js';

export { Decimal };
/** Anything a Decimal can be made from: a Decimal, a plain number, or the string a save stores. */
export type Num = Decimal | number | string;
/** A Decimal from a number, a saved string, or a Decimal (returned as is: Decimals are never changed in place). */
export function D(v: Num): Decimal { return v instanceof Decimal ? v : new Decimal(v); }
export const ZERO = D(0);
/** base^n as a Decimal: costs that rise ×base per purchase. */
export const pow = (base: number, n: number) => Decimal.pow(base, n);
export const gte = (a: Num, b: Num) => D(a).gte(b);
export const gt = (a: Num, b: Num) => D(a).gt(b);
export const lt = (a: Num, b: Num) => D(a).lt(b);
export const lte = (a: Num, b: Num) => D(a).lte(b);
/** log10 of a value, as a plain number (finite for every value break_infinity holds). */
export const log10 = (v: Num) => D(v).log10();
/** The value as a plain number: Infinity past about 1.8e308. */
export const toNum = (v: Num) => typeof v === 'number' ? v : D(v).toNumber();
/** Finite: neither NaN nor ±Infinity (break_infinity keeps both as values). */
export function isFiniteNum(v: Num): boolean { if (typeof v === 'number') return Number.isFinite(v); const d = D(v); return Number.isFinite(d.mantissa) && Number.isFinite(d.exponent); }
/** A value read from a save: a string (or, before saves stored Decimals, a number). Missing reads as 0; damaged
 *  stays non-finite, so the loader can refuse it. */
export function revive(v: unknown): Decimal { return v instanceof Decimal ? v : typeof v === 'number' || typeof v === 'string' ? new Decimal(v) : v == null ? ZERO : new Decimal(NaN); }
