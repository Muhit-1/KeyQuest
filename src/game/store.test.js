// @vitest-environment node
import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  makeStore, typePassage, typeWords, currentChar, wrongKey, correctIndex, wrongIndex
} from '../test/helpers';
import { GAME_CONFIG } from '../constants/texts';
import { PHASE, END } from './reducer';
import { clampDuration } from './store';

afterEach(() => vi.useRealTimers());

describe('starting a run', () => {
  it('starts playing with full lives and time on the first passage', () => {
    const store = makeStore();
    store.start({ duration: 45 });
    const s = store.getState();
    expect(s.phase).toBe(PHASE.PLAYING);
    expect(s.timeLeft).toBe(45);
    expect(s.lives).toBe(GAME_CONFIG.STARTING_LIVES);
    expect(s.pos).toBe(0);
    expect(typeof s.round.passage).toBe('string');
    expect(s.round.wordCount).toBeGreaterThan(5);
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

describe('typing a passage', () => {
  it('scores a finished word', () => {
    const store = makeStore();
    store.start();
    const { passage } = store.getState().round;
    const firstWord = passage.slice(0, passage.indexOf(' ') + 1);
    [...firstWord].forEach((ch) => store.key(ch));
    const s = store.getState();
    expect(s.score).toBe(GAME_CONFIG.POINTS_PER_WORD);
    expect(s.wordsCleared).toBe(1);
    expect(s.pos).toBe(firstWord.length);
  });

  it('capital and small letters are different keys', () => {
    const store = makeStore();
    store.start();
    // every fixture passage starts with a capital letter
    const first = store.getState().round.passage[0];
    expect(first).toBe(first.toUpperCase());
    store.key(first.toLowerCase());
    let s = store.getState();
    expect(s.wrongKeys).toBe(1);
    expect(s.hasError).toBe(true);
    expect(s.pos).toBe(0);
    store.key(first);
    s = store.getState();
    expect(s.pos).toBe(1);
    expect(s.correctKeys).toBe(1);

    // and the other way round: a capital where a small letter is expected
    const next = s.round.passage[1];
    store.key(next.toUpperCase());
    expect(store.getState().wrongKeys).toBe(2);
    expect(store.getState().pos).toBe(1);
  });

  it('a wrong-case letter breaks the combo and the perfect bonus', () => {
    const store = makeStore();
    store.start();
    const first = store.getState().round.passage[0];
    store.key(first.toLowerCase());
    typePassage(store);
    expect(store.getState().perfectPassages).toBe(0);
  });

  it('types spaces and punctuation, and finishing the passage opens the riddle', () => {
    const store = makeStore();
    store.start();
    typePassage(store);
    const s = store.getState();
    expect(s.phase).toBe(PHASE.RIDDLE);
    expect(s.wrongKeys).toBe(0);
    expect(s.wordsCleared).toBe(s.round.wordCount);
    expect(s.pos).toBe(s.round.passage.length);
  });

  it('a wrong key costs points, flags an error and never advances', () => {
    const store = makeStore();
    store.start();
    typeWords(store, 1);
    const before = store.getState();
    store.key(wrongKey(store));
    const s = store.getState();
    expect(s.score).toBe(Math.max(0, before.score - GAME_CONFIG.POINTS_PENALTY_WRONG_KEY));
    expect(s.hasError).toBe(true);
    expect(s.pos).toBe(before.pos);
  });

  it('the wrong key on a space is a mistake too', () => {
    const store = makeStore();
    store.start();
    while (currentChar(store) !== ' ') store.key(currentChar(store));
    store.key('a');
    expect(store.getState().wrongKeys).toBe(1);
    store.key(' ');
    expect(store.getState().wordsCleared).toBe(1);
  });

  it('score never goes below zero', () => {
    const store = makeStore();
    store.start();
    for (let i = 0; i < 5; i += 1) store.key(wrongKey(store));
    expect(store.getState().score).toBe(0);
  });

  it('clears the error flash by itself', () => {
    vi.useFakeTimers();
    const store = makeStore();
    store.start();
    store.key(wrongKey(store));
    expect(store.getState().hasError).toBe(true);
    vi.advanceTimersByTime(400);
    expect(store.getState().hasError).toBe(false);
  });

  it('ignores keys that are not on the keyboard', () => {
    const store = makeStore();
    store.start();
    ['1', 'Enter', 'Backspace', 'BACKSPACE', '"', '@', 'Shift', ''].forEach((key) => store.key(key));
    expect(store.getState().wrongKeys).toBe(0);
    expect(store.getState().pos).toBe(0);
  });

  it('a perfect passage earns a bonus, one wrong key forfeits it', () => {
    // daily mode is seeded, so both runs get the same passage
    const clean = makeStore();
    clean.start({ mode: 'daily' });
    typePassage(clean);
    expect(clean.getState().perfectPassages).toBe(1);

    const messy = makeStore();
    messy.start({ mode: 'daily' });
    messy.key(wrongKey(messy));
    typePassage(messy);
    expect(messy.getState().perfectPassages).toBe(0);
    expect(clean.getState().score - messy.getState().score).toBeGreaterThanOrEqual(GAME_CONFIG.POINTS_PERFECT_PASSAGE);
  });
});

describe('combo', () => {
  it('multiplies points after five flawless words and resets on a mistake', () => {
    const store = makeStore();
    store.start();
    typeWords(store, GAME_CONFIG.COMBO_STEP);
    expect(store.getState().streak).toBe(GAME_CONFIG.COMBO_STEP);
    expect(store.getState().score).toBe(GAME_CONFIG.COMBO_STEP * GAME_CONFIG.POINTS_PER_WORD);

    const before = store.getState().score;
    typeWords(store, 1); // x2
    expect(store.getState().score - before).toBe(GAME_CONFIG.POINTS_PER_WORD * 2);

    store.key(wrongKey(store));
    expect(store.getState().streak).toBe(0);
  });

  it('a word typed with a mistake does not extend the streak', () => {
    const store = makeStore();
    store.start();
    store.key(wrongKey(store));
    typeWords(store, 1);
    expect(store.getState().streak).toBe(0);
    expect(store.getState().bestStreak).toBe(0);
  });

  it('tracks the best streak', () => {
    const store = makeStore();
    store.start();
    typeWords(store, 3);
    store.key(wrongKey(store));
    expect(store.getState().bestStreak).toBe(3);
  });
});

describe('events', () => {
  it('emits every keystroke synchronously, in order', () => {
    const store = makeStore();
    const seen = [];
    store.onEvent((e) => seen.push(e.type));
    store.start();
    store.key(currentChar(store));
    store.key(wrongKey(store));
    expect(seen).toEqual(['start', 'hit', 'miss']);
  });

  it('a finished word reports the SPACE key and its points', () => {
    const store = makeStore();
    const words = [];
    store.onEvent((e) => { if (e.type === 'word') words.push(e); });
    store.start();
    typeWords(store, 1);
    expect(words).toHaveLength(1);
    expect(words[0].key).toBe('SPACE');
    expect(words[0].points).toBe(GAME_CONFIG.POINTS_PER_WORD);
    expect(words[0].roundDone).toBe(false);
  });

  it('the last word of the passage says the round is done', () => {
    const store = makeStore();
    const words = [];
    store.onEvent((e) => { if (e.type === 'word') words.push(e); });
    store.start();
    typePassage(store);
    expect(words.at(-1).roundDone).toBe(true);
    expect(words.at(-1).perfect).toBe(true);
  });
});

describe('the clock', () => {
  it('ticks down and ends the run at zero', () => {
    const store = makeStore();
    store.start({ duration: 30 });
    for (let i = 0; i < 30; i += 1) store.tick();
    const s = store.getState();
    expect(s.phase).toBe(PHASE.OVER);
    expect(s.endReason).toBe(END.TIME);
  });

  it('does not tick while paused or during a riddle', () => {
    const store = makeStore();
    store.start({ duration: 60 });
    store.pause();
    store.tick();
    expect(store.getState().timeLeft).toBe(60);
    store.resume();
    typePassage(store);
    store.tick();
    expect(store.getState().timeLeft).toBe(60);
  });

  it('ignores keys while paused', () => {
    const store = makeStore();
    store.start();
    store.pause();
    store.key(currentChar(store));
    expect(store.getState().pos).toBe(0);
  });
});

describe('riddles', () => {
  const toRiddle = (duration = 60) => {
    const store = makeStore();
    store.start({ duration });
    typePassage(store);
    return store;
  };

  it('a right answer scores, adds time and moves to the next round', () => {
    const store = toRiddle();
    const before = store.getState();
    store.answer(correctIndex(store));
    expect(store.getState().riddleResult.correct).toBe(true);
    expect(store.getState().score).toBeGreaterThanOrEqual(before.score + GAME_CONFIG.POINTS_PER_RIDDLE);
    expect(store.getState().timeLeft).toBe(before.timeLeft + GAME_CONFIG.BONUS_TIME);
    store.next();
    expect(store.getState().phase).toBe(PHASE.PLAYING);
    expect(store.getState().roundNo).toBe(2);
    expect(store.getState().pos).toBe(0);
  });

  it('a quick right answer earns the speed bonus, a slow one does not', () => {
    let t = 1000;
    const fast = makeStore({ now: () => t });
    fast.start();
    typePassage(fast);
    t += 2000;
    fast.answer(correctIndex(fast));
    expect(fast.getState().riddleResult.points).toBe(GAME_CONFIG.POINTS_PER_RIDDLE + GAME_CONFIG.POINTS_QUICK_RIDDLE);

    t = 1000;
    const slow = makeStore({ now: () => t });
    slow.start();
    typePassage(slow);
    t += GAME_CONFIG.QUICK_RIDDLE_MS + 1000;
    slow.answer(correctIndex(slow));
    expect(slow.getState().riddleResult.points).toBe(GAME_CONFIG.POINTS_PER_RIDDLE);
  });

  it('peeking at the passage halves the points and skips the quick bonus', () => {
    let t = 1000;
    const store = makeStore({ now: () => t });
    store.start();
    typePassage(store);
    t += 1000;
    store.answer(correctIndex(store), true);
    const r = store.getState().riddleResult;
    expect(r.peeked).toBe(true);
    expect(r.quick).toBe(false);
    expect(r.points).toBe(GAME_CONFIG.POINTS_PEEKED_RIDDLE);
  });

  it('bonus time is capped', () => {
    const store = toRiddle(GAME_CONFIG.MAX_TIME);
    store.answer(correctIndex(store));
    expect(store.getState().timeLeft).toBe(GAME_CONFIG.MAX_TIME);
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
      typePassage(store);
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

  it('clearing every passage ends the run', () => {
    const store = makeStore();
    store.start();
    for (let i = 0; i < 3; i += 1) {
      typePassage(store);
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
    store.start({ duration: 30 });
    typeWords(store, 1);
    store.key(wrongKey(store));
    for (let i = 0; i < 30; i += 1) store.tick();
    store.tick(); // extra ticks after the end must do nothing

    const { result, records } = store.getState();
    expect(record).toHaveBeenCalledTimes(1);
    expect(records.isNewBest).toBe(true);
    expect(result.wordsCleared).toBe(1);
    expect(result.accuracy).toBeLessThan(100);
    expect(result.wpm).toBeGreaterThan(0);
    expect(result.mode).toBe('classic');
    expect(result.perfectPassages).toBe(0);
  });

  it('menu() resets everything', () => {
    const store = makeStore();
    store.start();
    typeWords(store, 1);
    store.menu();
    const s = store.getState();
    expect(s.phase).toBe(PHASE.MENU);
    expect(s.score).toBe(0);
    expect(s.round).toBeNull();
  });
});
