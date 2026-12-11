/**
 * The game store: wraps the pure reducer with the few impure things a game
 * needs (timers, randomness, storage). The UI subscribes with
 * useSyncExternalStore; sound, particles and key flashes subscribe to events.
 *
 * Every dispatch is synchronous, so even 20 keystrokes a second can never lose
 * an event the way batched React state could.
 */
import passagesJson from '../data/passages.json';
import flowJson from '../data/flow.json';
import { GAME_CONFIG } from '../constants/texts';
import { reduce, createInitialState, PHASE, END } from './reducer';
import { createRng, dailySeed, dayKey } from './rng';
import { preparePassages, prepareFlowPassages, createSession } from './rounds';
import { recordRun, hasDailyAttempt, claimDailyAttempt, getTypingTotals } from '../utils/profile';

export const ALL_PASSAGES = preparePassages(passagesJson.passages);
export const ALL_FLOW_PASSAGES = prepareFlowPassages(flowJson.passages);
export const ERROR_FLASH_MS = 350;

const PRACTICE_RECORDS = { isNewBest: false, isNewBestWpm: false, isNewBestStreak: false, daily: null };

export const toRunLength = (seconds) => {
  const value = Number(seconds);
  return GAME_CONFIG.TIME_PRESETS.includes(value) ? value : GAME_CONFIG.INITIAL_TIME;
};

const isTicking = (s) => s.phase === PHASE.PLAYING && !s.paused && s.clockOn;
const inRun = (s) => s.phase === PHASE.PLAYING || s.phase === PHASE.RIDDLE || s.phase === PHASE.REPORT;
const hasTyped = (s) => s.correctKeys + s.wrongKeys > 0;

export const createGameStore = ({
  passages = ALL_PASSAGES, // Quest and Daily
  flowPassages = ALL_FLOW_PASSAGES,
  now = () => Date.now(),
  today = dayKey,
  seedFor = dailySeed,
  record = recordRun,
  usual = getTypingTotals,
  daily: dailyTry = { used: hasDailyAttempt, claim: claimDailyAttempt }
} = {}) => {
  let state = createInitialState();
  let session = null;
  let openedAt = 0;
  let lastTickAt = 0;
  let errorTimer = null;
  const listeners = new Set();
  const eventListeners = new Set();

  const commit = (action) => {
    const prev = state;
    let next = reduce(prev, action);
    if (next === prev) return prev;

    if (next.phase === PHASE.OVER && prev.phase !== PHASE.OVER) {
      next = { ...next, records: next.result.practice ? PRACTICE_RECORDS : record(next.result) };
    }
    if (next.phase === PHASE.RIDDLE && prev.phase !== PHASE.RIDDLE) openedAt = now();
    if (isTicking(next) && !isTicking(prev)) lastTickAt = now();

    state = next;

    if (next.event?.type === 'miss' && next.event !== prev.event) {
      clearTimeout(errorTimer);
      errorTimer = setTimeout(() => commit({ type: 'CLEAR_ERROR' }), ERROR_FLASH_MS);
    }
    if (next.event && next.event !== prev.event) eventListeners.forEach((fn) => fn(next.event, next));
    listeners.forEach((fn) => fn());
    return next;
  };

  /** Charges the clock for the real time since it was last looked at. */
  const syncClock = () => {
    if (!isTicking(state)) return;
    const at = now();
    const ms = at - lastTickAt;
    lastTickAt = at;
    commit({ type: 'TICK', ms });
  };

  /** The one scored daily try, once started, always ends with a recorded score. */
  const isScoredDaily = (s) => s.mode === 'daily' && !s.practice && inRun(s) && hasTyped(s);
  const settle = () => {
    if (!isScoredDaily(state)) return false;
    commit({ type: 'END', reason: END.LEFT });
    return true;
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

    /** `repeat` opens a Flow run on the passage that was just on screen. */
    start({ mode = 'classic', duration = GAME_CONFIG.INITIAL_TIME, repeat = false } = {}) {
      settle();
      clearTimeout(errorTimer);
      const daily = mode === 'daily';
      const seconds = daily ? GAME_CONFIG.DAILY_DURATION : toRunLength(duration);
      const day = today();
      const flow = mode === 'flow';
      const previous = flow && state.mode === 'flow' ? state.round : null;
      session = createSession(flow ? flowPassages : passages, createRng(daily ? seedFor() : null), seconds);
      if (previous) session.skip(previous.passageId);
      commit({
        type: 'START', mode, duration: seconds, runId: now(), round: repeat && previous ? previous : session.nextRound(),
        day, practice: daily && dailyTry.used(day), usual: usual()
      });
    },
    key(key) {
      syncClock();
      const before = state;
      commit({ type: 'KEY', key });
      // The first key of a daily run spends today's scored try
      if (state.mode === 'daily' && !state.practice && !hasTyped(before) && hasTyped(state) && !dailyTry.claim(state.day)) {
        commit({ type: 'PRACTICE' });
      }
    },
    tick: syncClock,
    answer: (index, peeked = false) => commit({ type: 'ANSWER', index, peeked, answerMs: now() - openedAt }),
    /** Flow: type the same passage again. */
    repeat: () => commit({ type: 'REPEAT' }),
    end: () => commit({ type: 'END', reason: END.LEFT }),
    next() {
      if (state.phase === PHASE.REPORT) {
        commit({ type: 'ADVANCE', next: session ? session.nextRound() : null });
        return;
      }
      if (state.phase !== PHASE.RIDDLE || !state.riddleResult) return;
      const done = state.riddleResult.livesLeft <= 0;
      commit({ type: 'CONTINUE', next: done || !session ? null : session.nextRound() });
    },
    pause() {
      syncClock();
      commit({ type: 'PAUSE' });
    },
    resume: () => commit({ type: 'RESUME' }),
    /** Leaving a scored daily run shows its result first; otherwise straight to the menu. */
    menu() {
      clearTimeout(errorTimer);
      syncClock();
      if (settle()) return;
      commit({ type: 'MENU' });
    },
    /** The page is closing: keep the scored daily result. */
    leave() {
      syncClock();
      settle();
    },
    dispose() {
      clearTimeout(errorTimer);
      listeners.clear();
      eventListeners.clear();
    }
  };
};
