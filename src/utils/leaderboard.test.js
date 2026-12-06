import { describe, it, expect } from 'vitest';
import {
  saveScore, getTopScores, getBestScore, setBestScore, getPlayerName, getPlayerHighScore, exportData, importData
} from './leaderboard';

describe('saveScore / getTopScores', () => {
  it('saves and sorts best first', () => {
    saveScore('Ana', 50);
    saveScore('Bo', 120);
    saveScore('Cy', 80);
    expect(getTopScores().data.map((e) => e.score)).toEqual([120, 80, 50]);
  });

  it('remembers the player name', () => {
    saveScore('Ana', 10);
    expect(getPlayerName()).toBe('Ana');
  });

  it('stores optional stats', () => {
    saveScore('Ana', 10, { wpm: 55, accuracy: 97, mode: 'daily' });
    expect(getTopScores().data[0]).toMatchObject({ wpm: 55, accuracy: 97, mode: 'daily' });
  });

  it('rejects bad names and scores', () => {
    expect(saveScore('', 10).success).toBe(false);
    expect(saveScore('<script>', 10).success).toBe(false);
    expect(saveScore('Ana', -1).success).toBe(false);
    expect(saveScore('Ana', 1.5).success).toBe(false);
    expect(saveScore('Ana', 1e9).success).toBe(false);
  });

  it('keeps the older entry first on a tie', () => {
    saveScore('First', 40);
    saveScore('Second', 40);
    expect(getTopScores().data.map((e) => e.name)).toEqual(['First', 'Second']);
  });

  it('survives corrupted storage', () => {
    localStorage.setItem('keyquest_leaderboard', '{not json');
    expect(getTopScores().data).toEqual([]);
    localStorage.setItem('keyquest_leaderboard', JSON.stringify([{ name: 5 }, null, { name: 'ok', score: 3, time: 'x' }]));
    expect(getTopScores().data).toHaveLength(1);
  });

  it('finds a players high score', () => {
    saveScore('Ana', 10);
    saveScore('Ana', 90);
    saveScore('Bo', 200);
    expect(getPlayerHighScore('Ana')).toBe(90);
  });
});

describe('best score', () => {
  it('defaults to 0 and stores a new best', () => {
    expect(getBestScore()).toBe(0);
    setBestScore(77);
    expect(getBestScore()).toBe(77);
  });
});

describe('export / import', () => {
  it('round-trips scores into a clean browser', () => {
    saveScore('Ana', 150, { wpm: 60, accuracy: 95 });
    setBestScore(150);
    const file = exportData();

    localStorage.clear();
    const result = importData(file);
    expect(result).toEqual({ success: true, added: 1 });
    expect(getTopScores().data[0]).toMatchObject({ name: 'Ana', score: 150, wpm: 60 });
    expect(getBestScore()).toBe(150);
  });

  it('does not duplicate scores when imported twice', () => {
    saveScore('Ana', 150);
    const file = exportData();
    expect(importData(file).added).toBe(0);
    expect(getTopScores().data).toHaveLength(1);
  });

  it('rejects files that are not KeyQuest exports', () => {
    expect(importData('nope').success).toBe(false);
    expect(importData('{"app":"other"}').success).toBe(false);
    expect(importData('{"app":"keyquest","leaderboard":"x"}').success).toBe(false);
  });

  it('rejects oversized files', () => {
    expect(importData('x'.repeat(600 * 1024)).success).toBe(false);
  });

  it('drops malicious or invalid entries', () => {
    const file = JSON.stringify({
      app: 'keyquest',
      leaderboard: [
        { id: 'a', name: '<img onerror=x>', score: 10, time: new Date().toISOString() },
        { id: 'b', name: 'Fine', score: -5, time: new Date().toISOString() },
        { id: 'c', name: 'Good', score: 25, time: new Date().toISOString() }
      ]
    });
    expect(importData(file)).toEqual({ success: true, added: 1 });
    expect(getTopScores().data.map((e) => e.name)).toEqual(['Good']);
  });
});
