// @vitest-environment node
import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  makeStore, typePassage, typeWords, currentChar, wrongKey, correctIndex, wrongIndex
} from '../test/helpers';
import { GAME_CONFIG } from '../constants/texts';
import { PHASE, END } from './reducer';
import { toRunLength } from './store';

afterEach(() => vi.useRealTimers());

describe('starting a run', () => {
  it('starts playing with full lives and time on the first passage', () => {
    const store = makeStore();
    store.start({ duration: 120 });
    const s = store.getState();
    expect(s.phase).toBe(PHASE.PLAYING);
    expect(s.timeLeft).toBe(120);
    expect(s.lives).toBe(GAME_CONFIG.STARTING_LIVES);
    expect(s.pos).toBe(0);
    expect(typeof s.round.passage).toBe('string');
    expect(s.round.wordCount).toBeGreaterThan(5);
  });

  it('only allows the 1, 2 and 5 minute runs', () => {
    expect([60, 120, 300].map(toRunLength)).toEqual([60, 120, 300]);
    [45, 600, 'abc', undefined].forEach((v) => expect(toRunLength(v)).toBe(GAME_CONFIG.INITIAL_TIME));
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
  const started = (duration = 60) => {
    const store = makeStore();
    store.start({ duration });
    store.key(currentChar(store));
    return store;
  };

  it('does not start until the first key', () => {
    const store = makeStore();
    store.start();
    store.advance(10000);
    expect(store.getState().timeLeft).toBe(60);
    store.key(currentChar(store));
    store.advance(10000);
    expect(store.getState().timeLeft).toBe(50);
  });

  it('counts down and ends the run at zero', () => {
    const store = started();
    store.advance(59000);
    expect(store.getState().timeLeft).toBe(1);
    store.advance(1000);
    const s = store.getState();
    expect(s.phase).toBe(PHASE.OVER);
    expect(s.endReason).toBe(END.TIME);
    expect(s.result.activeMs).toBe(60000);
  });

  it('pausing again and again cannot stop it', () => {
    const store = started();
    for (let i = 0; i < 20; i += 1) {
      store.wait(900);
      store.pause();
      store.resume();
    }
    expect(store.getState().timeLeft).toBe(42);
  });

  it('does not charge for time spent paused', () => {
    const store = started();
    store.pause();
    store.advance(30000);
    store.resume();
    store.advance(1000);
    expect(store.getState().timeLeft).toBe(59);
  });

  it('ignores a key typed after time ran out', () => {
    const store = started();
    store.wait(61000);
    store.key(currentChar(store));
    expect(store.getState().phase).toBe(PHASE.OVER);
    expect(store.getState().correctKeys).toBe(1);
  });

  it('stops during the riddle, and waits for the first key of the next passage', () => {
    const store = started();
    typePassage(store);
    store.advance(20000);
    expect(store.getState().timeLeft).toBe(60);
    store.answer(correctIndex(store));
    store.next();
    store.advance(20000);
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

  it('a right answer scores, adds no time and moves to the next round', () => {
    const store = toRiddle();
    const before = store.getState();
    store.answer(correctIndex(store));
    expect(store.getState().riddleResult.correct).toBe(true);
    expect(store.getState().score).toBeGreaterThanOrEqual(before.score + GAME_CONFIG.POINTS_PER_RIDDLE);
    expect(store.getState().timeLeft).toBe(before.timeLeft);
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
    store.start();
    typeWords(store, 1);
    store.key(wrongKey(store));
    store.advance(60000);
    store.advance(1000); // extra ticks after the end must do nothing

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

describe('the daily scored try', () => {
  const recorder = () => vi.fn(() => ({ isNewBest: false, isNewBestWpm: false, isNewBestStreak: false, daily: null }));
  const playDaily = (record, extra) => {
    const store = makeStore({ record, ...extra });
    store.start({ mode: 'daily' });
    return store;
  };

  it('is spent by the first key, and leaving records the score reached', () => {
    const record = recorder();
    const store = playDaily(record);
    typeWords(store, 1);
    store.menu();
    expect(store.getState().phase).toBe(PHASE.OVER);
    expect(store.getState().endReason).toBe(END.LEFT);
    expect(record).toHaveBeenCalledTimes(1);

    store.menu();
    expect(store.getState().phase).toBe(PHASE.MENU);
    store.start({ mode: 'daily' });
    expect(store.getState().practice).toBe(true);
    typePassage(store);
    store.answer(wrongIndex(store));
    store.menu();
    expect(record).toHaveBeenCalledTimes(1);
    expect(store.getState().phase).toBe(PHASE.MENU);
  });

  it('is kept when you leave before typing anything', () => {
    const record = recorder();
    const store = playDaily(record);
    store.menu();
    expect(store.getState().phase).toBe(PHASE.MENU);
    store.start({ mode: 'daily' });
    expect(store.getState().practice).toBe(false);
    expect(record).not.toHaveBeenCalled();
  });

  it('is recorded when the run is restarted or the page closes', () => {
    const record = recorder();
    const restarted = playDaily(record);
    restarted.key(currentChar(restarted));
    restarted.start({ mode: 'daily' });
    expect(record).toHaveBeenCalledTimes(1);
    expect(restarted.getState().practice).toBe(true);

    const closed = playDaily(record);
    closed.key(currentChar(closed));
    closed.leave();
    expect(record).toHaveBeenCalledTimes(2);
  });

  it('turns into practice if another tab spent the try first', () => {
    const record = recorder();
    const store = playDaily(record, { daily: { used: () => false, claim: () => false } });
    store.key(currentChar(store));
    expect(store.getState().practice).toBe(true);
    store.advance(GAME_CONFIG.DAILY_DURATION * 1000);
    expect(store.getState().phase).toBe(PHASE.OVER);
    expect(record).not.toHaveBeenCalled();
  });

  it('leaving a classic run records nothing', () => {
    const record = recorder();
    const store = makeStore({ record });
    store.start();
    typeWords(store, 1);
    store.menu();
    expect(store.getState().phase).toBe(PHASE.MENU);
    expect(record).not.toHaveBeenCalled();
  });
});

describe('Flow mode', () => {
  const startFlow = (extra) => {
    const store = makeStore({ usual: () => ({ chars: 0, ms: 0 }), ...extra });
    store.start({ mode: 'flow' });
    return store;
  };

  it('shows a report after the passage, with no riddle', () => {
    const store = startFlow();
    typePassage(store);
    const s = store.getState();
    expect(s.phase).toBe(PHASE.REPORT);
    expect(s.passagesCleared).toBe(1);
    expect(s.lives).toBe(GAME_CONFIG.STARTING_LIVES);
  });

  it('stops the clock on the report and until the next first key', () => {
    const store = startFlow();
    typePassage(store);
    store.advance(30000);
    store.next();
    store.advance(30000);
    expect(store.getState().timeLeft).toBe(60);
    store.key(currentChar(store));
    store.advance(1000);
    expect(store.getState().timeLeft).toBe(59);
  });

  it('can repeat the same passage', () => {
    const store = startFlow();
    const { passage } = store.getState().round;
    typePassage(store);
    store.repeat();
    expect(store.getState()).toMatchObject({ phase: PHASE.PLAYING, pos: 0, roundNo: 2, report: null });
    expect(store.getState().round.passage).toBe(passage);
    typePassage(store);
    expect(store.getState().passagesCleared).toBe(2);
  });

  it('can move on to a new passage', () => {
    const store = startFlow();
    const first = store.getState().round.passage;
    typePassage(store);
    store.next();
    expect(store.getState()).toMatchObject({ phase: PHASE.PLAYING, pos: 0, roundNo: 2 });
    expect(store.getState().round.passage).not.toBe(first);
  });

  it('can open the next run on the same passage, or leave it out', () => {
    const store = startFlow();
    const first = store.getState().round.passage;
    store.start({ mode: 'flow', repeat: true });
    expect(store.getState().round.passage).toBe(first);
    store.start({ mode: 'flow' });
    expect(store.getState().round.passage).not.toBe(first);
  });

  it('reports the passage just typed: slips, accuracy and speed against usual', () => {
    const store = startFlow({ usual: () => ({ chars: 100, ms: 60000 }) }); // 20 WPM
    const { passage } = store.getState().round;
    store.key(passage[0]);
    store.advance(6000);
    store.key(wrongKey(store));
    typePassage(store);
    const { report } = store.getState();
    expect(report.slips).toEqual([[passage[1], 1]]);
    expect(report.accuracy).toBe(Math.round((passage.length / (passage.length + 1)) * 100));
    expect(report.wpm).toBe(Math.round(passage.length / 5 / 0.1));
    expect(report.delta).toBe(report.wpm - 20);
  });

  it('can be ended from the report', () => {
    const store = startFlow();
    typePassage(store);
    store.end();
    expect(store.getState()).toMatchObject({ phase: PHASE.OVER, endReason: END.LEFT });
  });

  it('ends when every passage has been typed', () => {
    const store = startFlow();
    for (let i = 0; i < 3; i += 1) {
      typePassage(store);
      store.next();
    }
    const s = store.getState();
    expect(s.phase).toBe(PHASE.OVER);
    expect(s.endReason).toBe(END.CLEARED);
    expect(s.result).toMatchObject({ mode: 'flow', passagesCleared: 3, riddlesSolved: 0 });
  });
});
