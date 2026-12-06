// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { createRng, dayKey, previousDayKey, dailySeed } from './rng';

describe('createRng', () => {
  it('gives the same sequence for the same seed', () => {
    const a = createRng('seed-1');
    const b = createRng('seed-1');
    expect([a.next(), a.next(), a.next()]).toEqual([b.next(), b.next(), b.next()]);
  });

  it('gives different sequences for different seeds', () => {
    expect(createRng('a').next()).not.toBe(createRng('b').next());
  });

  it('int stays inside the range', () => {
    const rng = createRng('range');
    for (let i = 0; i < 500; i += 1) {
      const n = rng.int(7);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(7);
    }
  });

  it('shuffle keeps every item and does not mutate the input', () => {
    const input = [1, 2, 3, 4, 5, 6, 7, 8];
    const out = createRng('shuffle').shuffle(input);
    expect([...out].sort()).toEqual(input);
    expect(input).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('shuffle is deterministic for a seed', () => {
    const items = ['a', 'b', 'c', 'd', 'e', 'f'];
    expect(createRng('x').shuffle(items)).toEqual(createRng('x').shuffle(items));
  });
});

describe('daily keys', () => {
  it('formats a UTC day', () => {
    expect(dayKey(new Date('2026-12-07T23:59:59Z'))).toBe('2026-12-07');
  });

  it('finds the previous day across month and year boundaries', () => {
    expect(previousDayKey('2026-03-01')).toBe('2026-02-28');
    expect(previousDayKey('2027-01-01')).toBe('2026-12-31');
  });

  it('seeds by day', () => {
    expect(dailySeed(new Date('2026-12-07T00:00:00Z'))).toBe('keyquest-daily-2026-12-07');
  });
});
