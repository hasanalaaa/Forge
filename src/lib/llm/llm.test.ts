import { describe, it, expect } from 'vitest';
import { calculateCost } from './types';

describe('calculateCost', () => {
  it('correctly calculates cost for gpt-4o', () => {
    // Input: $2.50 / M, Output: $10.00 / M
    // 100,000 input, 50,000 output
    // input = (100k / 1M) * 2.50 = 0.25
    // output = (50k / 1M) * 10.00 = 0.50
    // total = 0.75
    const cost = calculateCost('gpt-4o', 100000, 50000);
    expect(cost).toBe(0.75);
  });

  it('correctly calculates cost for gpt-4o-mini', () => {
    // Input: $0.150 / M, Output: $0.600 / M
    // 2,000,000 input, 1,000,000 output
    // input = (2M / 1M) * 0.15 = 0.30
    // output = (1M / 1M) * 0.60 = 0.60
    // total = 0.90
    const cost = calculateCost('gpt-4o-mini', 2000000, 1000000);
    expect(cost).toBe(0.90);
  });

  it('falls back to default cost rate if model is unknown', () => {
    // Default rate: $1.00 / M input, $1.00 / M output
    // 1,000,000 input, 1,000,000 output
    // total = 1.00 + 1.00 = 2.00
    const cost = calculateCost('unknown-model-spec', 1000000, 1000000);
    expect(cost).toBe(2.00);
  });
});
