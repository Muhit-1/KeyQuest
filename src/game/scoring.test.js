// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { multiplierFor, calcWpm, calcAccuracy, MAX_MULTIPLIER } from './scoring';

describe('multiplierFor', () => {
  it('steps up every five flawless words and caps at x4', () => {
    expect([0, 4, 5, 9, 10, 14, 15, 19, 60].map(multiplierFor)).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 4]);
    expect(MAX_MULTIPLIER).toBe(4);
  });
});

describe('calcWpm', () => {
  it('uses five characters per word', () => {
    expect(calcWpm(50, 60000)).toBe(10);
    expect(calcWpm(300, 60000)).toBe(60);
  });
  it('is 0 without input', () => {
    expect(calcWpm(0, 60000)).toBe(0);
    expect(calcWpm(10, 0)).toBe(0);
  });
  it('never divides by less than a second', () => {
    expect(calcWpm(5, 10)).toBe(calcWpm(5, 1000));
  });
});

describe('calcAccuracy', () => {
  it('is a rounded percentage', () => {
    expect(calcAccuracy(9, 1)).toBe(90);
    expect(calcAccuracy(2, 1)).toBe(67);
  });
  it('is 100 with no keystrokes', () => {
    expect(calcAccuracy(0, 0)).toBe(100);
  });
});
