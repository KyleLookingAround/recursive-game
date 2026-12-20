// Banked time: accrual is capped, a clock moved back banks nothing, and moving the clock forward and back
// gains nothing over real time (exploit E10). Spending uses N−1 banked seconds per real second.
// Run: node --test tests/bank.test.ts
// Covers: src/ui/bank.ts
import test from 'node:test';
import assert from 'node:assert';
import { BANK_CAP, accrue, bankText, newBank, readBank, spend, touch } from '../src/ui/bank.ts';

const H = 3600 * 1000, T0 = Date.UTC(2026, 11, 20, 12);

test('time away is banked, up to the cap', () => {
  const b = newBank(T0);
  assert.strictEqual(accrue(b, T0 + 2 * H), 7200);
  assert.strictEqual(b.bank, 7200);
  accrue(b, T0 + 2 * H + 30 * H);
  assert.strictEqual(b.bank, BANK_CAP);
});

test('a clock moved back banks nothing, and time counts from the latest moment seen', () => {
  const b = newBank(T0);
  assert.strictEqual(accrue(b, T0 - 5 * H), 0);
  assert.strictEqual(b.bank, 0);
  assert.strictEqual(b.lastSeen, T0);
  assert.strictEqual(accrue(b, T0 + 1 * H), 3600);
});

test('clock moved back then forward adds at most the real time away, never above the cap', () => {
  for (const back of [0.5, 3, 8, 30]) {
    for (const realAway of [0.25, 2, 7, 20]) {
      const b = newBank(T0);
      accrue(b, T0 - back * H);            // the player sets the clock back...
      accrue(b, T0 + realAway * H);        // ...then to the right time, realAway hours later
      assert.ok(b.bank <= realAway * 3600 + 1e-6, `back ${back} h, away ${realAway} h: banked ${b.bank}`);
      assert.ok(b.bank <= BANK_CAP);
    }
  }
});

test('farming by moving the clock forward and back gains nothing over real time', () => {
  // Each cycle: close the game, set the clock 8 h ahead, open (bank fills), spend it, set the clock back.
  // Over 10 cycles of one real hour each, the bank may hand out no more than the real time that passed plus one cap.
  const b = newBank(T0);
  let real = T0, gained = 0;
  for (let i = 0; i < 10; i++) {
    real += 1 * H;
    gained += accrue(b, real + 8 * H);
    b.bank = 0;                     // spent
    touch(b, real + 8 * H + 60e3);  // played a minute
    accrue(b, real + 60e3);         // clock set back to the truth
  }
  real += 1 * H;
  gained += accrue(b, real);
  assert.ok(gained <= (real - T0) / 1000 + BANK_CAP, `gained ${gained / 3600} h over ${(real - T0) / H} real hours`);
});

test('a clock moved forward while playing is absorbed', () => {
  const b = newBank(T0);
  touch(b, T0 + 10e3);
  touch(b, T0 + 6 * H);  // jumped six hours while the game was open
  assert.strictEqual(b.bank, 0);
  assert.strictEqual(accrue(b, T0 + 6 * H + 60e3), 60);
});

test('a clock fixed after running ahead banks nothing until real time catches up', () => {
  const b = newBank(T0 + 48 * H);
  accrue(b, T0);
  accrue(b, T0 + 40 * H);
  assert.strictEqual(b.bank, 0);
  accrue(b, T0 + 50 * H);
  assert.strictEqual(b.bank, 7200);
});

test('spending: ×N uses N−1 banked seconds per real second, then ×1', () => {
  const b = newBank(T0);
  b.bank = 10;
  assert.strictEqual(spend(b, 1, 5), 5);
  assert.strictEqual(b.bank, 6);
  assert.strictEqual(spend(b, 1, 20), 7);  // 6 banked seconds left, then ×1
  assert.strictEqual(b.bank, 0);
  assert.strictEqual(spend(b, 1, 20), 1);
  assert.strictEqual(spend(b, 1, 1), 1);
});

test('a bank read from a save is made safe', () => {
  assert.deepStrictEqual(readBank(undefined, T0), { bank: 0, lastSeen: T0 });
  assert.deepStrictEqual(readBank({ bank: 1e12, lastSeen: 'x' }, T0), { bank: BANK_CAP, lastSeen: T0 });
  assert.deepStrictEqual(readBank({ bank: -3, lastSeen: T0 - 5 }, T0), { bank: 0, lastSeen: T0 - 5 });
});

test('bank text', () => {
  assert.strictEqual(bankText(40), '40s');
  assert.strictEqual(bankText(12 * 60 + 5), '12m');
  assert.strictEqual(bankText(3 * 3600 + 4 * 60), '3h 04m');
});
