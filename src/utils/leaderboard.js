/**
 * Local leaderboard for KeyQuest.
 *
 * The game is a static site: every score lives in this browser's localStorage.
 * All functions are synchronous and never throw. If storage is unavailable
 * (private mode, quota, corrupted JSON) they fall back to sensible defaults.
 *
 * Export / import is the "sync": move a JSON file between devices by hand.
 */

import { validatePlayerName } from './security';
import { GAME_CONFIG } from '../constants/texts';
import { readJSON, writeJSON, readString, writeString } from './storage';

const LEADERBOARD_KEY = 'keyquest_leaderboard';
const PLAYER_NAME_KEY = 'keyquest_player_name';
const BEST_SCORE_KEY = 'keyquest_best_score';
const PROFILE_KEY = 'keyquest_profile';
const DAILY_KEY = 'keyquest_daily';

const MAX_STORED_ENTRIES = 100;
const MAX_SCORE = 100000;
const EXPORT_APP = 'keyquest';
const MAX_IMPORT_BYTES = 512 * 1024;

const isValidEntry = (entry) =>
  entry &&
  typeof entry === 'object' &&
  typeof entry.name === 'string' &&
  typeof entry.score === 'number' &&
  Number.isFinite(entry.score);

const byScoreThenTime = (a, b) => {
  if (b.score !== a.score) return b.score - a.score;
  return new Date(a.time).getTime() - new Date(b.time).getTime(); // older entries win ties
};

const readEntries = () => {
  const parsed = readJSON(LEADERBOARD_KEY, []);
  return Array.isArray(parsed) ? parsed.filter(isValidEntry) : [];
};

const optionalNumber = (value, max) =>
  Number.isFinite(value) && value >= 0 && value <= max ? Math.round(value) : undefined;

/**
 * Saves a score to the local leaderboard.
 * @param {string} name   Player name (validated and sanitized)
 * @param {number} score  Final score
 * @param {object} [extra] { wpm, accuracy, mode }
 * @returns {object} { success, data } or { success: false, error }
 */
export const saveScore = (name, score, extra = {}) => {
  const nameValidation = validatePlayerName(name);
  if (!nameValidation.isValid) return { success: false, error: nameValidation.error };

  if (typeof score !== 'number' || !Number.isInteger(score) || score < 0 || score > MAX_SCORE) {
    return { success: false, error: 'Invalid score value' };
  }

  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: nameValidation.sanitized,
    score,
    time: new Date().toISOString(),
    wpm: optionalNumber(extra.wpm, 400),
    accuracy: optionalNumber(extra.accuracy, 100),
    mode: extra.mode === 'daily' ? 'daily' : 'classic'
  };

  const entries = [...readEntries(), entry].sort(byScoreThenTime).slice(0, MAX_STORED_ENTRIES);
  if (!writeJSON(LEADERBOARD_KEY, entries)) {
    return { success: false, error: 'Could not save your score on this device.' };
  }

  setPlayerName(entry.name);
  return { success: true, data: entry };
};

/** Highest scores, best first. */
export const getTopScores = (limit = GAME_CONFIG.LEADERBOARD_LIMIT) => ({
  success: true,
  data: readEntries().sort(byScoreThenTime).slice(0, limit)
});

/** Best score stored for a given player name (0 when none). */
export const getPlayerHighScore = (name) => {
  const nameValidation = validatePlayerName(name);
  if (!nameValidation.isValid) return 0;
  return readEntries()
    .filter((entry) => entry.name === nameValidation.sanitized)
    .reduce((best, entry) => Math.max(best, entry.score), 0);
};

/** Personal best across every session on this device. */
export const getBestScore = () => {
  const stored = parseInt(readString(BEST_SCORE_KEY, '0'), 10);
  return Number.isFinite(stored) && stored > 0 ? stored : 0;
};

export const setBestScore = (score) => {
  writeString(BEST_SCORE_KEY, score);
};

export const getPlayerName = () => readString(PLAYER_NAME_KEY, '');

export const setPlayerName = (name) => {
  writeString(PLAYER_NAME_KEY, name);
};

/* ─── export / import ───────────────────────────────────── */

/** Everything worth keeping, as a JSON string. */
export const exportData = () =>
  JSON.stringify(
    {
      app: EXPORT_APP,
      version: 2,
      exportedAt: new Date().toISOString(),
      leaderboard: readEntries(),
      bestScore: getBestScore(),
      playerName: getPlayerName(),
      profile: readJSON(PROFILE_KEY, {}),
      daily: readJSON(DAILY_KEY, {})
    },
    null,
    2
  );

const cleanEntry = (entry) => {
  if (!isValidEntry(entry)) return null;
  const nameCheck = validatePlayerName(entry.name);
  if (!nameCheck.isValid) return null;
  if (!Number.isInteger(entry.score) || entry.score < 0 || entry.score > MAX_SCORE) return null;
  const time = new Date(entry.time);
  return {
    id: typeof entry.id === 'string' && entry.id.length <= 40 ? entry.id : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: nameCheck.sanitized,
    score: entry.score,
    time: Number.isNaN(time.getTime()) ? new Date().toISOString() : time.toISOString(),
    wpm: optionalNumber(entry.wpm, 400),
    accuracy: optionalNumber(entry.accuracy, 100),
    mode: entry.mode === 'daily' ? 'daily' : 'classic'
  };
};

const maxNumber = (a, b) => Math.max(Number.isFinite(a) ? a : 0, Number.isFinite(b) ? b : 0);

/**
 * Merges an exported file into this browser. Nothing is overwritten: scores are
 * added (duplicates skipped) and records keep the higher value.
 * @returns {{success:boolean, added?:number, error?:string}}
 */
export const importData = (text) => {
  if (typeof text !== 'string' || text.length > MAX_IMPORT_BYTES) {
    return { success: false, error: 'That file is too large to be a KeyQuest export.' };
  }
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return { success: false, error: 'That file is not valid JSON.' };
  }
  if (!data || data.app !== EXPORT_APP || !Array.isArray(data.leaderboard)) {
    return { success: false, error: 'That does not look like a KeyQuest export.' };
  }

  const current = readEntries();
  const ids = new Set(current.map((e) => e.id));
  const incoming = data.leaderboard.map(cleanEntry).filter((e) => e && !ids.has(e.id));
  const merged = [...current, ...incoming].sort(byScoreThenTime).slice(0, MAX_STORED_ENTRIES);
  if (!writeJSON(LEADERBOARD_KEY, merged)) return { success: false, error: 'Could not store the imported scores.' };

  setBestScore(maxNumber(getBestScore(), data.bestScore));

  const profile = readJSON(PROFILE_KEY, {});
  const theirs = data.profile && typeof data.profile === 'object' ? data.profile : {};
  writeJSON(PROFILE_KEY, {
    runs: maxNumber(profile.runs, theirs.runs),
    bestWpm: maxNumber(profile.bestWpm, theirs.bestWpm),
    bestStreak: maxNumber(profile.bestStreak, theirs.bestStreak),
    wordsTyped: maxNumber(profile.wordsTyped, theirs.wordsTyped)
  });

  const daily = readJSON(DAILY_KEY, {});
  const theirDaily = data.daily && typeof data.daily === 'object' ? data.daily : {};
  const results = { ...(theirDaily.results || {}), ...(daily.results || {}) };
  Object.entries(theirDaily.results || {}).forEach(([day, entry]) => {
    if (!results[day] || (entry?.score || 0) > (results[day]?.score || 0)) results[day] = entry;
  });
  const newer = (theirDaily.lastDate || '') > (daily.lastDate || '') ? theirDaily : daily;
  writeJSON(DAILY_KEY, { lastDate: newer.lastDate || null, streak: maxNumber(newer.streak, 0), results });

  return { success: true, added: incoming.length };
};
