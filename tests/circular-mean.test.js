import { describe, it, expect } from 'vitest';
import { circularMean } from '../src/utils/circular-mean.js';

describe('circularMean', () => {
  // Arrow sectors start at 22.5° + n · 45°, so a rounding residue below
  // the edge would show the neighbouring arrow.
  it.each(Array.from({ length: 16 }, (_, i) => i * 22.5))('a steady %s° stays exactly that', (deg) => {
    for (let hours = 1; hours <= 24; hours++) {
      expect(circularMean(Array(hours).fill(deg))).toBe(deg);
    }
  });

  it('wraps around north and stays below 360', () => {
    expect(circularMean([350, 10])).toBe(0);
    expect(circularMean([340, 350])).toBe(345);
    expect(circularMean([359.9999999])).toBe(0);
  });

  it('gives no value for opposing directions or no input', () => {
    expect(circularMean([0, 180])).toBeNull();
    expect(circularMean([])).toBeNull();
  });
});
