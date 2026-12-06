// @vitest-environment node
import { describe, it, expect, vi, afterEach } from 'vitest';
import { makeStore, typeWord, typeRound, currentWord, correctIndex, wrongIndex } from '../test/helpers';
import { GAME_CONFIG } from '../constants/texts';
import { PHASE, END } from './reducer';
import { clampDuration } from './store';

afterEach(() => vi.useRealTimers());

describe('starting a run', () => {
  it('starts playing with full lives and time', () => {
    const store = makeStore();
    store.start({ duration: 45 });
    const s = store.getState();
    expect(s.phase).toBe(PHASE.PLAYING);
    expect(s.timeLeft).toBe(45);
    expect(s.lives).toBe(GAME_CONFIG.STARTING_LIVES);
    expect(s.round.words).toHaveLength(4);
  });

  it('clamps custom durations into the allowed range', () => {
    expect(clampDuration(5)).toBe(GAME_CONFIG.MIN_CUSTOM_TIME);
    expect(clampDuration(9999)).toBe(GAME_CONFIG.MAX_CUSTOM_TIME);
    expect(clampDuration('abc')).toBe(GAME_CONFIG.INITIAL_TIME);
  });

  it('daily mode ignores the chosen duration', () => {
    const store = makeStore();
    store.start({ mode: 'daily', duration: 600 });
    expect(store.getState().timeLeft).toBe(GAME_CONFIG.DAILY_DURATION);
  });

  it('daily mode produces the same first round for the same seed', () => {
    const a = makeStore();
    const b = makeStore();
    a.start({ mode: 'daily' });
    b.start({ mode: 'daily' });
    expect(a.getState().round).toEqual(b.getState().round);
  });
});

describe('typing', () => {
  it('accepts letters case-insensitively and scores a finished word', () => {
    const store = makeStore();
    store.start();
    const word = currentWord(store);
    [...word.toUpperCase()].forEach((ch) => store.key(ch));
    const s = store.getState();
    expect(s.score).toBe(GAME_CONFIG.POINTS_PER_WORD);
    expect(s.wordsCleared).toBe(1);
    expect(s.wordIdx).toBe(1);
    expect(s.typed).toBe('');
  });

  it('a wrong key costs points, flags an error and never advances', () => {
    const store = makeStore();
    store.start();
    typeWord(store);
    const before = store.getState().score;
    const word = currentWord(store);
    store.key(word[0] === 'q' ? 'w' : 'q');
    const s = store.getState();
    expect(s.score).toBe(Math.max(0, before - GAME_CONFIG.POINTS_PENALTY_WRONG_KEY));
    expect(s.hasError).toBe(true);
    expect(s.typed).toBe('');
  });

  it('score never goes below zero', () => {
    const store = makeStore();
    store.start();
    const wrong = currentWord(store)[0] === 'q' ? 'w' : 'q';
    for (let i = 0; i < 5; i += 1) store.key(wrong);
    expect(store.getState().score).toBe(0);
  });

  it('clears the error flash by itself', () => {
    vi.useFakeTimers();
    const store = makeStore();
    store.start();
    store.key(currentWord(store)[0] === 'q' ? 'w' : 'q');
    expect(store.getState().hasError).toBe(true);
    vi.advanceTimersByTime(400);
    expect(store.getState().hasError).toBe(false);
  });

  it('backspace removes the last typed letter', () => {
    const store = makeStore();
    store.start();
    const word = currentWord(store);
    store.key(word[0]);
    store.key(word[1]);
    store.key('BACKSPACE');
    expect(store.getState().typed).toBe(word[0]);
  });

  it('ignores non-letters', () => {
    const store = makeStore();
    store.start();
    store.key('1');
    store.key('Enter');
    store.key(' ');
    expect(store.getState().wrongKeys).toBe(0);
  });

  it('opens the riddle after the last word of the round', () => {
    const store = makeStore();
    store.start();
    typeRound(store);
    expect(store.getState().phase).toBe(PHASE.RIDDLE);
  });
});

describe('combo', () => {
  it('multiplies points after flawless words and resets on a mistake', () => {
    const store = makeStore();
    store.start();
    typeWord(store); // +5, streak 1
    typeWord(store); // +5, streak 2
    expect(store.getState().score).toBe(10);
    typeWord(store); // x2 -> +10
    expect(store.getState().score).toBe(20);
    expect(store.getState().streak).toBe(3);

    store.key(currentWord(store)[0] === 'q' ? 'w' : 'q');
    expect(store.getState().streak).toBe(0);
  });

  it('a word typed with a mistake does not extend the streak', () => {
    const store = makeStore();
    store.start();
    store.key(currentWord(store)[0] === 'q' ? 'w' : 'q');
    typeWord(store);
    expect(store.getState().streak).toBe(0);
    expect(store.getState().bestStreak).toBe(0);
  });

  it('tracks the best streak', () => {
    const store = makeStore();
    store.start();
    typeWord(store);
    typeWord(store);
    typeWord(store);
    expect(store.getState().bestStreak).toBe(3);
  });
});

describe('events', () => {
  it('emits every keystroke synchronously, in order', () => {
    const store = makeStore();
    const seen = [];
    store.onEvent((e) => seen.push(e.type));
    store.start();
    const word = currentWord(store);
    store.key(word[0]);
    store.key(word[0] === 'q' ? 'w' : 'q');
    expect(seen).toEqual(['start', 'hit', 'miss']);
  });
});

describe('the clock', () => {
  it('ticks down and ends the run at zero', () => {
    const store = makeStore();
    store.start({ duration: 10 });
    for (let i = 0; i < 10; i += 1) store.tick();
    const s = store.getState();
    expect(s.phase).toBe(PHASE.OVER);
    expect(s.endReason).toBe(END.TIME);
  });

  it('does not tick while paused or during a riddle', () => {
    const store = makeStore();
    store.start({ duration: 30 });
    store.pause();
    store.tick();
    expect(store.getState().timeLeft).toBe(30);
    store.resume();
    typeRound(store);
    store.tick();
    expect(store.getState().timeLeft).toBe(30);
  });

  it('ignores keys while paused', () => {
    const store = makeStore();
    store.start();
    store.pause();
    store.key(currentWord(store)[0]);
    expect(store.getState().typed).toBe('');
  });
});

describe('riddles', () => {
  const toRiddle = () => {
    const store = makeStore();
    store.start({ duration: 30 });
    typeRound(store);
    return store;
  };

  it('a right answer scores, adds time and moves to the next round', () => {
    const store = toRiddle();
    const before = store.getState();
    store.answer(correctIndex(store));
    expect(store.getState().riddleResult.correct).toBe(true);
    expect(store.getState().score).toBeGreaterThanOrEqual(before.score + GAME_CONFIG.POINTS_PER_RIDDLE);
    expect(store.getState().timeLeft).toBe(Math.min(before.timeLeft + GAME_CONFIG.BONUS_TIME, 60));
    store.next();
    expect(store.getState().phase).toBe(PHASE.PLAYING);
    expect(store.getState().roundNo).toBe(2);
    expect(store.getState().wordIdx).toBe(0);
  });

  it('a quick right answer earns the speed bonus, a slow one does not', () => {
    let t = 1000;
    const fast = makeStore({ now: () => t });
    fast.start();
    typeRound(fast);
    t += 2000;
    fast.answer(correctIndex(fast));
    expect(fast.getState().riddleResult.points).toBe(GAME_CONFIG.POINTS_PER_RIDDLE + GAME_CONFIG.POINTS_QUICK_RIDDLE);

    t = 1000;
    const slow = makeStore({ now: () => t });
    slow.start();
    typeRound(slow);
    t += GAME_CONFIG.QUICK_RIDDLE_MS + 1000;
    slow.answer(correctIndex(slow));
    expect(slow.getState().riddleResult.points).toBe(GAME_CONFIG.POINTS_PER_RIDDLE);
  });

  it('bonus time is capped', () => {
    const store = makeStore();
    store.start({ duration: 30 });
    typeRound(store);
    store.answer(correctIndex(store));
    store.next();
    typeRound(store);
    store.answer(correctIndex(store));
    store.next();
    expect(store.getState().timeLeft).toBeLessThanOrEqual(60);
  });

  it('a wrong answer costs a life but the run goes on', () => {
    const store = toRiddle();
    store.answer(wrongIndex(store));
    const r = store.getState().riddleResult;
    expect(r.correct).toBe(false);
    expect(r.livesLeft).toBe(GAME_CONFIG.STARTING_LIVES - 1);
    store.next();
    expect(store.getState().phase).toBe(PHASE.PLAYING);
    expect(store.getState().streak).toBe(0);
  });

  it('losing the last life ends the run', () => {
    const store = makeStore();
    store.start();
    for (let i = 0; i < GAME_CONFIG.STARTING_LIVES; i += 1) {
      typeRound(store);
      store.answer(wrongIndex(store));
      store.next();
    }
    expect(store.getState().phase).toBe(PHASE.OVER);
    expect(store.getState().endReason).toBe(END.LIVES);
  });

  it('answering twice is ignored', () => {
    const store = toRiddle();
    store.answer(correctIndex(store));
    const score = store.getState().score;
    store.answer(correctIndex(store));
    expect(store.getState().score).toBe(score);
  });

  it('continuing is ignored before an answer', () => {
    const store = toRiddle();
    store.next();
    expect(store.getState().phase).toBe(PHASE.RIDDLE);
  });

  it('clearing every riddle ends the run', () => {
    const store = makeStore();
    store.start();
    for (let i = 0; i < 3; i += 1) {
      typeRound(store);
      store.answer(correctIndex(store));
      store.next();
    }
    expect(store.getState().phase).toBe(PHASE.OVER);
    expect(store.getState().endReason).toBe(END.CLEARED);
  });
});

describe('the result', () => {
  it('reports stats and records the run exactly once', () => {
    const record = vi.fn(() => ({ isNewBest: true, isNewBestWpm: false, isNewBestStreak: false, daily: null }));
    const store = makeStore({ record });
    store.start({ duration: 10 });
    typeWord(store);
    store.key(currentWord(store)[0] === 'q' ? 'w' : 'q');
    for (let i = 0; i < 10; i += 1) store.tick();
    store.tick(); // extra ticks after the end must do nothing

    const { result, records } = store.getState();
    expect(record).toHaveBeenCalledTimes(1);
    expect(records.isNewBest).toBe(true);
    expect(result.wordsCleared).toBe(1);
    expect(result.accuracy).toBeLessThan(100);
    expect(result.wpm).toBeGreaterThan(0);
    expect(result.mode).toBe('classic');
  });

  it('menu() resets everything', () => {
    const store = makeStore();
    store.start();
    typeWord(store);
    store.menu();
    const s = store.getState();
    expect(s.phase).toBe(PHASE.MENU);
    expect(s.score).toBe(0);
    expect(s.round).toBeNull();
  });
});
