import { describe, it, expect } from 'vitest';
import { recordRun, getProfile, getDaily } from './profile';
import { getBestScore } from './leaderboard';

const run = (over = {}) => ({
  mode: 'classic', score: 100, wpm: 40, accuracy: 95, bestStreak: 4, wordsCleared: 12, riddlesSolved: 2, ...over
});

describe('recordRun', () => {
  it('flags and stores a new best score', () => {
    expect(recordRun(run({ score: 100 })).isNewBest).toBe(true);
    expect(getBestScore()).toBe(100);
    expect(recordRun(run({ score: 90 })).isNewBest).toBe(false);
    expect(recordRun(run({ score: 130 })).isNewBest).toBe(true);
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

  it('keeps the best score of the day', () => {
    daily('2026-12-01', 100);
    daily('2026-12-01', 60);
    expect(getDaily('2026-12-01').today.score).toBe(100);
    daily('2026-12-01', 180);
    expect(getDaily('2026-12-01').today.score).toBe(180);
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
