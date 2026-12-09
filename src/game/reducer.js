/**
 * Pure game logic. `reduce(state, action)` never touches the DOM, timers,
 * storage or randomness: the store feeds it everything it needs, which is what
 * makes the whole game unit-testable.
 *
 * A round is one passage to type, then one question about it.
 */
import { GAME_CONFIG } from '../constants/texts';
import { multiplierFor, calcWpm, calcAccuracy } from './scoring';
import { isTypeable, keyId } from './charset';

export const PHASE = { MENU: 'menu', PLAYING: 'playing', RIDDLE: 'riddle', OVER: 'over' };
export const END = { TIME: 'time', LIVES: 'lives', CLEARED: 'cleared', LEFT: 'left' };

export const createInitialState = () => ({
  phase: PHASE.MENU,
  mode: 'classic',
  runId: 0,
  duration: GAME_CONFIG.INITIAL_TIME,
  msLeft: GAME_CONFIG.INITIAL_TIME * 1000,
  timeLeft: GAME_CONFIG.INITIAL_TIME, // msLeft rounded up to whole seconds, for display
  clockOn: false, // starts with the first key of each passage
  paused: false,
  day: '',
  practice: false, // a daily replay: nothing is recorded

  score: 0,
  lives: GAME_CONFIG.STARTING_LIVES,
  streak: 0,
  bestStreak: 0,

  round: null,
  roundNo: 0,
  pos: 0,
  hasError: false,
  wordClean: true,
  passageClean: true,

  wordsCleared: 0,
  charsCleared: 0,
  correctKeys: 0,
  wrongKeys: 0,
  activeMs: 0,
  perfectPassages: 0,
  riddlesSolved: 0,
  riddlesMissed: 0,
  riddleResult: null,

  endReason: null,
  result: null,
  records: null,

  event: null,
  eventSeq: 0
});

const emit = (state, type, payload = {}) => {
  const id = state.eventSeq + 1;
  return { ...state, eventSeq: id, event: { id, type, ...payload } };
};

const finish = (state, reason) => {
  const activeMs = state.activeMs;
  const result = {
    mode: state.mode,
    duration: state.duration,
    day: state.day,
    practice: state.practice,
    reason,
    score: state.score,
    wordsCleared: state.wordsCleared,
    wpm: calcWpm(state.charsCleared, activeMs),
    accuracy: calcAccuracy(state.correctKeys, state.wrongKeys),
    bestStreak: state.bestStreak,
    perfectPassages: state.perfectPassages,
    riddlesSolved: state.riddlesSolved,
    riddlesMissed: state.riddlesMissed,
    rounds: state.roundNo,
    activeMs
  };
  return emit({ ...state, phase: PHASE.OVER, paused: false, endReason: reason, result }, 'over', { reason });
};

/** Called for the last character of a word (a space, or the end of the passage). */
const completeWord = (state, pos, key) => {
  const mult = multiplierFor(state.streak);
  const flawless = state.wordClean;
  const streak = flawless ? state.streak + 1 : 0;
  const roundDone = pos >= state.round.passage.length;
  const perfect = roundDone && state.passageClean;
  const wordPoints = GAME_CONFIG.POINTS_PER_WORD * mult;
  const bonus = perfect ? GAME_CONFIG.POINTS_PERFECT_PASSAGE : 0;

  const next = {
    ...state,
    pos,
    score: state.score + wordPoints + bonus,
    streak,
    bestStreak: Math.max(state.bestStreak, streak),
    wordsCleared: state.wordsCleared + 1,
    charsCleared: state.charsCleared + 1,
    correctKeys: state.correctKeys + 1,
    hasError: false,
    wordClean: true,
    perfectPassages: state.perfectPassages + (perfect ? 1 : 0),
    phase: roundDone ? PHASE.RIDDLE : PHASE.PLAYING,
    riddleResult: null
  };

  return emit(next, 'word', {
    key,
    points: wordPoints,
    bonus,
    mult,
    flawless,
    streak,
    levelUp: multiplierFor(streak) > mult,
    roundDone,
    perfect
  });
};

const handleKey = (state, rawKey) => {
  if (state.phase !== PHASE.PLAYING || state.paused || !state.round) return state;
  const text = state.round.passage;
  const target = text[state.pos];
  if (target === undefined || !isTypeable(rawKey)) return state;
  const key = keyId(rawKey);
  const live = state.clockOn ? state : { ...state, clockOn: true };

  // Case matters: "a" and "A" are different keys (the on-screen deck has a Shift key)
  if (rawKey === target) {
    const pos = live.pos + 1;
    if (target === ' ' || pos >= text.length) return completeWord(live, pos, key);
    return emit(
      { ...live, pos, hasError: false, charsCleared: live.charsCleared + 1, correctKeys: live.correctKeys + 1 },
      'hit',
      { key, progress: pos }
    );
  }

  return emit(
    {
      ...live,
      score: Math.max(0, state.score - GAME_CONFIG.POINTS_PENALTY_WRONG_KEY),
      wrongKeys: state.wrongKeys + 1,
      streak: 0,
      wordClean: false,
      passageClean: false,
      hasError: true
    },
    'miss',
    { key, hadCombo: state.streak > 1 }
  );
};

const handleAnswer = (state, { index, answerMs, peeked }) => {
  if (state.phase !== PHASE.RIDDLE || state.riddleResult || !state.round) return state;
  const option = state.round.options[index];
  if (!option) return state;

  const correctIndex = state.round.options.findIndex((o) => o.correct);

  if (option.correct) {
    // Looking back at the passage is allowed, but it is worth less
    const quick = !peeked && answerMs <= GAME_CONFIG.QUICK_RIDDLE_MS;
    const base = peeked ? GAME_CONFIG.POINTS_PEEKED_RIDDLE : GAME_CONFIG.POINTS_PER_RIDDLE;
    const points = base + (quick ? GAME_CONFIG.POINTS_QUICK_RIDDLE : 0);
    const riddleResult = {
      index, correctIndex, correct: true, quick, peeked: Boolean(peeked), points, answerMs, livesLeft: state.lives
    };
    return emit(
      { ...state, score: state.score + points, riddlesSolved: state.riddlesSolved + 1, riddleResult },
      'riddle_result',
      { correct: true, quick, points }
    );
  }

  const lives = state.lives - 1;
  const riddleResult = {
    index, correctIndex, correct: false, quick: false, peeked: Boolean(peeked), points: 0, answerMs, livesLeft: lives
  };
  return emit(
    { ...state, lives, streak: 0, riddlesMissed: state.riddlesMissed + 1, riddleResult },
    'riddle_result',
    { correct: false, livesLeft: lives }
  );
};

const handleContinue = (state, next) => {
  if (state.phase !== PHASE.RIDDLE || !state.riddleResult) return state;
  if (state.riddleResult.livesLeft <= 0) return finish(state, END.LIVES);
  if (!next) return finish(state, END.CLEARED);

  return emit(
    {
      ...state,
      phase: PHASE.PLAYING,
      round: next,
      roundNo: state.roundNo + 1,
      pos: 0,
      clockOn: false,
      hasError: false,
      wordClean: true,
      passageClean: true,
      riddleResult: null
    },
    'round',
    { roundNo: state.roundNo + 1 }
  );
};

export const reduce = (state, action) => {
  switch (action.type) {
    case 'START':
      return emit(
        {
          ...createInitialState(),
          phase: PHASE.PLAYING,
          mode: action.mode,
          runId: action.runId,
          duration: action.duration,
          msLeft: action.duration * 1000,
          timeLeft: action.duration,
          day: action.day,
          practice: Boolean(action.practice),
          round: action.round,
          roundNo: 1
        },
        'start',
        { mode: action.mode }
      );

    case 'KEY':
      return handleKey(state, action.key);

    case 'TICK': {
      // `ms` is the real time that passed, so pausing can never skip part of a second
      if (state.phase !== PHASE.PLAYING || state.paused || !state.clockOn || !(action.ms > 0)) return state;
      const msLeft = Math.max(0, state.msLeft - action.ms);
      const timeLeft = Math.ceil(msLeft / 1000);
      const next = { ...state, msLeft, timeLeft, activeMs: state.activeMs + (state.msLeft - msLeft) };
      if (msLeft === 0) return finish(next, END.TIME);
      return timeLeft === state.timeLeft ? next : emit(next, 'tick', { timeLeft });
    }

    case 'PRACTICE':
      return { ...state, practice: true };

    case 'END':
      return state.phase === PHASE.PLAYING || state.phase === PHASE.RIDDLE ? finish(state, action.reason) : state;

    case 'CLEAR_ERROR':
      return state.hasError ? { ...state, hasError: false } : state;

    case 'ANSWER':
      return handleAnswer(state, action);

    case 'CONTINUE':
      return handleContinue(state, action.next);

    case 'PAUSE':
      return state.phase === PHASE.PLAYING && !state.paused ? emit({ ...state, paused: true }, 'pause') : state;

    case 'RESUME':
      return state.paused ? emit({ ...state, paused: false }, 'resume') : state;

    case 'MENU':
      return { ...createInitialState(), eventSeq: state.eventSeq };

    default:
      return state;
  }
};
