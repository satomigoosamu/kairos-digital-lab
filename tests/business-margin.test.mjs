import test from 'node:test';
import assert from 'node:assert/strict';
import { parseAmount, calculateMargin, calculateBreakEven } from '../src/modules/business/margin.mjs';

test('amounts convert exactly to cents and reject invalid or oversized values', () => {
  for (const [input, amount] of [['0', 0n], ['0.05', 5n], [' １２３．４ ', 12340n], ['999999999999.99', 99999999999999n]]) {
    assert.equal(parseAmount(input), amount);
  }
  for (const input of ['', ' ', '.', '-2', '+1', '2.001', '1,000', 'Infinity', '1e3', '1000000000000', '1'.repeat(500), 3, null]) {
    assert.equal(parseAmount(input), null);
  }
});

test('margin uses selling price and markup uses cost, including negative margins', () => {
  assert.deepEqual(calculateMargin(15000n, 10000n), { profit: '50.00', margin: '33.33%', markup: '50.00%' });
  assert.deepEqual(calculateMargin(8000n, 10000n), { profit: '−20.00', margin: '−25.00%', markup: '−20.00%' });
  assert.deepEqual(calculateMargin(32n, 31n), { profit: '0.01', margin: '3.13%', markup: '3.23%' });
  assert.deepEqual(calculateMargin(32n, 33n), { profit: '−0.01', margin: '−3.13%', markup: '−3.03%' });
});

test('zero denominator is never treated as zero percent', () => {
  assert.deepEqual(calculateMargin(0n, 0n), { profit: '0.00', margin: null, markup: null });
  assert.deepEqual(calculateMargin(100n, 0n), { profit: '1.00', margin: '100.00%', markup: null });
  assert.deepEqual(calculateMargin(0n, 100n), { profit: '−1.00', margin: null, markup: '−100.00%' });
});

test('break-even uses exact cents before integer ceiling, including decimal boundaries', () => {
  assert.deepEqual(calculateBreakEven(parseAmount('0.30'), parseAmount('0.20'), parseAmount('0.30')), { contribution: '0.10', units: '3' });
  assert.deepEqual(calculateBreakEven(30n, 20n, 31n), { contribution: '0.10', units: '4' });
  assert.deepEqual(calculateBreakEven(30n, 20n, 0n), { contribution: '0.10', units: '0' });
  assert.equal(calculateBreakEven(1n, 0n, 99999999999999n).units, '99,999,999,999,999');
});

test('break-even cannot be reached through additional sales with nonpositive contribution', () => {
  assert.deepEqual(calculateBreakEven(100n, 100n, 1n), { contribution: '0.00', units: null });
  assert.deepEqual(calculateBreakEven(99n, 100n, 1n), { contribution: '−0.01', units: null });
});

test('zero fixed costs have distinct equal-cost and below-cost outcomes', () => {
  assert.deepEqual(calculateBreakEven(100n, 100n, 0n), { contribution: '0.00', units: '0', scenario: 'any-volume' });
  assert.deepEqual(calculateBreakEven(99n, 100n, 0n), { contribution: '−0.01', units: '0', scenario: 'zero-only' });
});
