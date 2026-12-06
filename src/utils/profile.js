/**
 * Lifetime stats and the daily-challenge record. Everything lives in
 * localStorage, so it is per browser. Export / import (leaderboard.js) moves it.
 */
import { readJSON, writeJSON } from './storage';
import { getBestScore, setBestScore } from './leaderboard';
import { dayKey, previousDayKey } from '../game/rng';

export const PROFILE_KEY = 'keyquest_profile';
export const DAILY_KEY = 'keyquest_daily';

const EMPTY_PROFILE = { runs: 0, bestWpm: 0, bestStreak: 0, wordsTyped: 0 };
const MAX_DAILY_HISTORY = 60;

const num = (value) => (Number.isFinite(value) && value >= 0 ? value : 0);

export const getProfile = () => {
  const stored = readJSON(PROFILE_KEY, {});
  return {
    runs: num(stored.runs),
    bestWpm: num(stored.bestWpm),
    bestStreak: num(stored.bestStreak),
    wordsTyped: num(stored.wordsTyped),
    bestScore: getBestScore()
  };
};

export const getDaily = (today = dayKey()) => {
  const stored = readJSON(DAILY_KEY, {});
  const results = stored.results && typeof stored.results === 'object' ? stored.results : {};
  const lastDate = typeof stored.lastDate === 'string' ? stored.lastDate : null;
  const alive = lastDate === today || lastDate === previousDayKey(today);
  return {
    date: today,
    lastDate,
    streak: alive ? num(stored.streak) : 0,
    results,
    today: results[today] || null
  };
};

/**
 * Stores the outcome of a finished run.
 * @returns {{isNewBest:boolean,isNewBestWpm:boolean,isNewBestStreak:boolean,daily:object|null}}
 */
export const recordRun = (result, today = dayKey()) => {
  const profile = { ...EMPTY_PROFILE, ...readJSON(PROFILE_KEY, {}) };
  const storedBest = getBestScore();

  const records = {
    isNewBest: result.score > 0 && result.score > storedBest,
    isNewBestWpm: result.wpm > 0 && profile.runs > 0 && result.wpm > num(profile.bestWpm),
    isNewBestStreak: result.bestStreak > 0 && profile.runs > 0 && result.bestStreak > num(profile.bestStreak),
    daily: null
  };

  if (records.isNewBest) setBestScore(result.score);

  writeJSON(PROFILE_KEY, {
    runs: num(profile.runs) + 1,
    bestWpm: Math.max(num(profile.bestWpm), result.wpm),
    bestStreak: Math.max(num(profile.bestStreak), result.bestStreak),
    wordsTyped: num(profile.wordsTyped) + result.wordsCleared
  });

  if (result.mode === 'daily') {
    const daily = readJSON(DAILY_KEY, {});
    const results = daily.results && typeof daily.results === 'object' ? { ...daily.results } : {};
    const firstToday = !results[today];

    let streak = num(daily.streak);
    if (daily.lastDate === today) {
      streak = Math.max(streak, 1);
    } else if (daily.lastDate === previousDayKey(today)) {
      streak += 1;
    } else {
      streak = 1;
    }

    const previous = results[today];
    const entry = {
      score: result.score,
      wpm: result.wpm,
      accuracy: result.accuracy,
      bestStreak: result.bestStreak,
      riddlesSolved: result.riddlesSolved
    };
    if (!previous || entry.score > previous.score) results[today] = entry;

    const kept = Object.keys(results).sort().slice(-MAX_DAILY_HISTORY);
    const trimmed = Object.fromEntries(kept.map((key) => [key, results[key]]));
    writeJSON(DAILY_KEY, { lastDate: today, streak, results: trimmed });

    records.daily = { date: today, streak, firstToday, best: trimmed[today] };
  }

  return records;
};
