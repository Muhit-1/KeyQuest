/**
 * The game store: wraps the pure reducer with the few impure things a game
 * needs (timers, randomness, storage). The UI subscribes with
 * useSyncExternalStore; sound, particles and key flashes subscribe to events.
 *
 * Every dispatch is synchronous, so even 20 keystrokes a second can never lose
 * an event the way batched React state could.
 */
import passagesJson from '../data/passages.json';
import { GAME_CONFIG } from '../constants/texts';
import { reduce, createInitialState, PHASE } from './reducer';
import { createRng, dailySeed } from './rng';
import { preparePassages, createSession } from './rounds';
import { recordRun } from '../utils/profile';

export const ALL_PASSAGES = preparePassages(passagesJson.passages);
export const ERROR_FLASH_MS = 350;

export const clampDuration = (seconds) => {
  const value = Number.parseInt(seconds, 10);
  if (!Number.isFinite(value)) return GAME_CONFIG.INITIAL_TIME;
  return Math.min(Math.max(value, GAME_CONFIG.MIN_CUSTOM_TIME), GAME_CONFIG.MAX_CUSTOM_TIME);
};

export const createGameStore = ({
  passages = ALL_PASSAGES,
  now = () => Date.now(),
  seedFor = dailySeed,
  record = recordRun
} = {}) => {
  let state = createInitialState();
  let session = null;
  let openedAt = 0;
  let errorTimer = null;
  const listeners = new Set();
  const eventListeners = new Set();

  const commit = (action) => {
    const prev = state;
    let next = reduce(prev, action);
    if (next === prev) return prev;

    if (next.phase === PHASE.OVER && prev.phase !== PHASE.OVER) {
      next = { ...next, records: record(next.result) };
    }
    if (next.phase === PHASE.RIDDLE && prev.phase !== PHASE.RIDDLE) openedAt = now();

    state = next;

    if (next.event?.type === 'miss') {
      clearTimeout(errorTimer);
      errorTimer = setTimeout(() => commit({ type: 'CLEAR_ERROR' }), ERROR_FLASH_MS);
    }
    if (next.event && next.event !== prev.event) eventListeners.forEach((fn) => fn(next.event, next));
    listeners.forEach((fn) => fn());
    return next;
  };

  return {
    getState: () => state,
    subscribe: (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    onEvent: (fn) => {
      eventListeners.add(fn);
      return () => eventListeners.delete(fn);
    },

    start({ mode = 'classic', duration = GAME_CONFIG.INITIAL_TIME } = {}) {
      clearTimeout(errorTimer);
      const daily = mode === 'daily';
      const seconds = daily ? GAME_CONFIG.DAILY_DURATION : clampDuration(duration);
      session = createSession(passages, createRng(daily ? seedFor() : null));
      commit({ type: 'START', mode, duration: seconds, runId: now(), round: session.nextRound() });
    },
    key: (key) => commit({ type: 'KEY', key }),
    tick: () => commit({ type: 'TICK' }),
    answer: (index, peeked = false) => commit({ type: 'ANSWER', index, peeked, answerMs: now() - openedAt }),
    next() {
      if (state.phase !== PHASE.RIDDLE || !state.riddleResult) return;
      const done = state.riddleResult.livesLeft <= 0;
      commit({ type: 'CONTINUE', next: done || !session ? null : session.nextRound() });
    },
    pause: () => commit({ type: 'PAUSE' }),
    resume: () => commit({ type: 'RESUME' }),
    menu() {
      clearTimeout(errorTimer);
      commit({ type: 'MENU' });
    },
    dispose() {
      clearTimeout(errorTimer);
      listeners.clear();
      eventListeners.clear();
    }
  };
};
