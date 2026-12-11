import { describe, it, expect } from 'vitest';
import {
  recordRun, getProfile, getDaily, getBest, claimDailyAttempt, hasDailyAttempt, getTypingTotals
} from './profile';

const run = (over = {}) => ({
  mode: 'classic', duration: 60, score: 100, wpm: 40, accuracy: 95, bestStreak: 4, wordsCleared: 12, riddlesSolved: 2, ...over
});

describe('recordRun', () => {
  it('flags and stores a new best score', () => {
    expect(recordRun(run({ score: 100 })).isNewBest).toBe(true);
    expect(getBest('60')).toBe(100);
    expect(recordRun(run({ score: 90 })).isNewBest).toBe(false);
    expect(recordRun(run({ score: 130 })).isNewBest).toBe(true);
  });

  it('keeps a separate best for each run length and for the daily', () => {
    recordRun(run({ duration: 300, score: 900 }));
    expect(recordRun(run({ duration: 60, score: 100 })).isNewBest).toBe(true);
    recordRun(run({ mode: 'daily', duration: 120, score: 250 }), '2026-12-01');
    expect(getProfile().bests).toMatchObject({ 60: 100, 120: 0, 300: 900, daily: 250 });
  });

  it('keeps Flow bests apart from Quest bests', () => {
    recordRun(run({ score: 200 }));
    expect(recordRun(run({ mode: 'flow', score: 80 })).isNewBest).toBe(true);
    expect([getBest('60'), getBest('flow-60')]).toEqual([200, 80]);
  });

  it('adds up everything typed, for the "vs usual" figure', () => {
    recordRun(run({ charsCleared: 100, activeMs: 30000 }));
    recordRun(run({ charsCleared: 50, activeMs: 15000 }));
    expect(getTypingTotals()).toEqual({ chars: 150, ms: 45000 });
  });

  it('a score of zero is never a best', () => {
    expect(recordRun(run({ score: 0 })).isNewBest).toBe(false);
  });

  it('accumulates lifetime stats', () => {
    recordRun(run({ wpm: 40, bestStreak: 4, wordsCleared: 10 }));
    recordRun(run({ wpm: 55, bestStreak: 2, wordsCleared: 5 }));
    expect(getProfile()).toMatchObject({ runs: 2, bestWpm: 55, bestStreak: 4, wordsTyped: 15 });
  });

  it('flags a faster run only after the first one', () => {
    expect(recordRun(run({ wpm: 40 })).isNewBestWpm).toBe(false);
    expect(recordRun(run({ wpm: 50 })).isNewBestWpm).toBe(true);
    expect(recordRun(run({ wpm: 45 })).isNewBestWpm).toBe(false);
  });
});

describe('daily streak', () => {
  const daily = (day, score = 100) => recordRun(run({ mode: 'daily', score }), day).daily;

  it('starts at 1 and grows on consecutive days', () => {
    expect(daily('2026-12-01').streak).toBe(1);
    expect(daily('2026-12-02').streak).toBe(2);
    expect(daily('2026-12-03').streak).toBe(3);
  });

  it('does not grow when played twice on the same day', () => {
    daily('2026-12-01');
    expect(daily('2026-12-01').streak).toBe(1);
    expect(daily('2026-12-01').firstToday).toBe(false);
  });

  it('resets after a missed day', () => {
    daily('2026-12-01');
    daily('2026-12-02');
    expect(daily('2026-12-05').streak).toBe(1);
  });

  it('only the first finished run of a day counts', () => {
    daily('2026-12-01', 100);
    daily('2026-12-01', 180);
    expect(getDaily('2026-12-01').today.score).toBe(100);
  });

  it('the scored try can be claimed once a day', () => {
    expect(hasDailyAttempt('2026-12-01')).toBe(false);
    expect(claimDailyAttempt('2026-12-01')).toBe(true);
    expect(claimDailyAttempt('2026-12-01')).toBe(false);
    expect(getDaily('2026-12-01').used).toBe(true);
    expect(claimDailyAttempt('2026-12-02')).toBe(true);
  });

  it('getDaily shows a dead streak as 0', () => {
    daily('2026-12-01');
    expect(getDaily('2026-12-02').streak).toBe(1);
    expect(getDaily('2026-12-09').streak).toBe(0);
  });

  it('classic runs never touch the daily record', () => {
    recordRun(run({ mode: 'classic' }), '2026-12-01');
    expect(getDaily('2026-12-01').today).toBeNull();
  });
});
