// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { CATEGORY_IDS, categoryOf, categoryLabel, modeOfCategory, lengthOfCategory } from './categories';

describe('categories', () => {
  it('keeps Quest, Flow and the daily apart, and Quest keeps its old ids', () => {
    expect(categoryOf({ mode: 'classic', duration: 60 })).toBe('60');
    expect(categoryOf({ mode: 'flow', duration: 60 })).toBe('flow-60');
    expect(categoryOf({ mode: 'daily', duration: 120 })).toBe('daily');
    expect(new Set(CATEGORY_IDS).size).toBe(7);
  });

  it('can be read back', () => {
    expect([modeOfCategory('120'), modeOfCategory('flow-120'), modeOfCategory('daily')]).toEqual(['classic', 'flow', 'daily']);
    expect(lengthOfCategory('flow-300')).toBe(300);
    expect([categoryLabel('60'), categoryLabel('flow-60'), categoryLabel('older')]).toEqual(['1 min', 'Flow 1 min', 'Older']);
  });
});
