const digits = new Intl.NumberFormat('zh-TW');

export function parseAmount(input) {
  if (typeof input !== 'string' || input.length > 32) return null;
  const match = /^(\d{1,12})(?:\.(\d{1,2}))?$/.exec(input.normalize('NFKC').trim());
  if (!match) return null;
  return BigInt(match[1]) * 100n + BigInt((match[2] ?? '').padEnd(2, '0'));
}

function formatHundredths(value) {
  const magnitude = value < 0n ? -value : value;
  return `${value < 0n ? '−' : ''}${digits.format(magnitude / 100n)}.${String(magnitude % 100n).padStart(2, '0')}`;
}

function rate(numerator, denominator) {
  if (denominator === 0n) return null;
  const magnitude = numerator < 0n ? -numerator : numerator;
  // Round the displayed percentage to two decimals, half away from zero.
  const hundredths = (2n * magnitude * 10000n + denominator) / (2n * denominator);
  return `${formatHundredths(numerator < 0n ? -hundredths : hundredths)}%`;
}

export function calculateMargin(price, cost) {
  const profit = price - cost;
  return { profit: formatHundredths(profit), margin: rate(profit, price), markup: rate(profit, cost) };
}

export function calculateBreakEven(price, variableCost, fixedCost) {
  const contribution = price - variableCost;
  if (fixedCost === 0n && contribution <= 0n) return {
    contribution: formatHundredths(contribution),
    units: '0',
    scenario: contribution === 0n ? 'any-volume' : 'zero-only',
  };
  return {
    contribution: formatHundredths(contribution),
    units: contribution > 0n ? digits.format((fixedCost + contribution - 1n) / contribution) : null,
  };
}
