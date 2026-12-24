// Numbers on screen: the suffix table can't be misread, and e-notation takes over past it.
// Run: node --test tests/fmt.test.ts   (npm test and test.py run every tests/*.test.ts)
// Covers: src/sim/logic.ts (SUF, SUF_END, fmt, fmtBeside)
import test from 'node:test';
import assert from 'node:assert';
import { SUF, SUF_END, fmt, fmtBeside } from '../src/sim/logic.ts';
import { D as big } from '../src/sim/num.ts';

test('no suffix reads as cents or as a digit', () => {
  for (const x of SUF.slice(1)) {
    assert.ok(!/c$/.test(x), x + ' ends in a lowercase c, so "$52.1' + x + '" reads as cents');
    assert.ok(!/[OoIl]/.test(x), x + ' holds a letter that reads as a digit');
    assert.ok(/^[A-Z][a-z]?$/.test(x), x + ' is one capital, maybe one lowercase letter');
  }
});

test('every number reads as digits, then one suffix or e-notation', () => {
  for (let p = 0; p <= 40; p++) for (const m of [1, 1.005, 2.5, 52.1, 447, 999.9]) {
    const n = m * Math.pow(10, p), t = fmt(n);
    assert.ok(/^\d+(\.\d+)?([A-Z][a-z]?|e\d+)?$/.test(t), n + ' reads ' + t);
    assert.ok(!/c$/.test(t), n + ' reads ' + t + ', like cents');
    if (n >= SUF_END) assert.ok(/e\d+$/.test(t), n + ' is past the suffixes but reads ' + t);
  }
});

test('the octillions read in e-notation', () => {
  assert.strictEqual(fmt(5.21e28), '5.21e28');
  assert.strictEqual(fmt(4.47e30), '4.47e30');
  assert.strictEqual(fmt(4.56e26), '456Sp');
  assert.strictEqual(fmt(big('1.71e28')), '1.71e28');
  assert.strictEqual(fmt(big('4.56e1234')), '4.56e1234');
});

test('a rate is written as its total is: with letters while the total has them, in e-notation once it has none', () => {
  assert.strictEqual(fmtBeside(7.08e25, 3.63e27), '7.08e25'); assert.strictEqual(fmtBeside(big('7.08e25'), big('3.63e27')), '7.08e25');
  assert.strictEqual(fmtBeside(7.08e25, 9.99e26), '70.8Sp', 'the total still has letters'); assert.strictEqual(fmtBeside(2.5e6, 1e9), fmt(2.5e6));
  assert.strictEqual(fmtBeside(-2.5e24, 1e28), '-2.50e24', 'money that runs out'); assert.strictEqual(fmtBeside(9.999e25, 1e28), '1.00e26');
  assert.strictEqual(fmtBeside(12, 1e28), '12', 'a few a second stay a few'); assert.strictEqual(fmtBeside(big('4.56e1200'), big('1e1234')), '4.56e1200');
});
