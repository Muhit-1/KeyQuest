/**
 * Pure game logic. `reduce(state, action)` never touches the DOM, timers,
 * storage or randomness: the store feeds it everything it needs, which is what
 * makes the whole game unit-testable.
 */
import { GAME_CONFIG } from '../constants/texts';
import { multiplierFor, calcWpm, calcAccuracy } from './scoring';

export const PHASE = { MENU: 'menu', PLAYING: 'playing', RIDDLE: 'riddle', OVER: 'over' };
export const END = { TIME: 'time', LIVES: 'lives', CLEARED: 'cleared' };

export const createInitialState = () => ({
  phase: PHASE.MENU,
  mode: 'classic',
  runId: 0,
  duration: GAME_CONFIG.INITIAL_TIME,
  timeLeft: GAME_CONFIG.INITIAL_TIME,
  paused: false,

  score: 0,
  lives: GAME_CONFIG.STARTING_LIVES,
  streak: 0,
  bestStreak: 0,

  round: null,
  roundNo: 0,
  riddlesTotal: 0,
  wordIdx: 0,
  typed: '',
  hasError: false,
  wordClean: true,

  wordsCleared: 0,
  charsCleared: 0,
  correctKeys: 0,
  wrongKeys: 0,
  activeMs: 0,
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
    reason,
    score: state.score,
    wordsCleared: state.wordsCleared,
    wpm: calcWpm(state.charsCleared, activeMs),
    accuracy: calcAccuracy(state.correctKeys, state.wrongKeys),
    bestStreak: state.bestStreak,
    riddlesSolved: state.riddlesSolved,
    riddlesMissed: state.riddlesMissed,
    rounds: state.roundNo,
    activeMs
  };
  return emit({ ...state, phase: PHASE.OVER, paused: false, endReason: reason, result }, 'over', { reason });
};

const completeWord = (state, typed) => {
  const word = state.round.words[state.wordIdx];
  const mult = multiplierFor(state.streak);
  const flawless = state.wordClean;
  const points = GAME_CONFIG.POINTS_PER_WORD * mult;
  const streak = flawless ? state.streak + 1 : 0;
  const roundDone = state.wordIdx + 1 >= state.round.words.length;

  const base = {
    ...state,
    score: state.score + points,
    streak,
    bestStreak: Math.max(state.bestStreak, streak),
    wordsCleared: state.wordsCleared + 1,
    charsCleared: state.charsCleared + word.length,
    correctKeys: state.correctKeys + 1,
    typed: roundDone ? typed : '',
    hasError: false,
    wordClean: true,
    wordIdx: roundDone ? state.wordIdx : state.wordIdx + 1,
    phase: roundDone ? PHASE.RIDDLE : PHASE.PLAYING,
    riddleResult: null
  };

  return emit(base, 'word', {
    key: typed.slice(-1).toUpperCase(),
    points,
    mult,
    flawless,
    streak,
    levelUp: multiplierFor(streak) > mult,
    roundDone
  });
};

const handleKey = (state, rawKey) => {
  if (state.phase !== PHASE.PLAYING || state.paused || !state.round) return state;
  const word = state.round.words[state.wordIdx];
  if (!word) return state;

  if (rawKey === 'BACKSPACE') {
    if (!state.typed) return state;
    return emit({ ...state, typed: state.typed.slice(0, -1), hasError: false }, 'back', { key: 'BACKSPACE' });
  }

  const target = word[state.typed.length];
  if (!target || typeof rawKey !== 'string' || !/^[A-Za-z]$/.test(rawKey)) return state;
  const key = rawKey.toUpperCase();

  // Case-insensitive on purpose: the on-screen deck has no Shift key
  if (rawKey.toLowerCase() === target.toLowerCase()) {
    const typed = state.typed + target;
    if (typed === word) return completeWord({ ...state, typed }, typed);
    return emit(
      { ...state, typed, hasError: false, correctKeys: state.correctKeys + 1 },
      'hit',
      { key, progress: typed.length }
    );
  }

  return emit(
    {
      ...state,
      score: Math.max(0, state.score - GAME_CONFIG.POINTS_PENALTY_WRONG_KEY),
      wrongKeys: state.wrongKeys + 1,
      streak: 0,
      wordClean: false,
      hasError: true
    },
    'miss',
    { key, hadCombo: state.streak > 1 }
  );
};

const handleAnswer = (state, { index, answerMs }) => {
  if (state.phase !== PHASE.RIDDLE || state.riddleResult || !state.round) return state;
  const option = state.round.options[index];
  if (!option) return state;

  const correctIndex = state.round.options.findIndex((o) => o.correct);

  if (option.correct) {
    const quick = answerMs <= GAME_CONFIG.QUICK_RIDDLE_MS;
    const points = GAME_CONFIG.POINTS_PER_RIDDLE + (quick ? GAME_CONFIG.POINTS_QUICK_RIDDLE : 0);
    const cap = Math.max(state.duration, GAME_CONFIG.MAX_TIME);
    const timeLeft = Math.min(state.timeLeft + GAME_CONFIG.BONUS_TIME, Math.max(cap, state.timeLeft));
    const riddleResult = {
      index, correctIndex, correct: true, quick, points, answerMs,
      timeGained: timeLeft - state.timeLeft, livesLeft: state.lives
    };
    return emit(
      { ...state, score: state.score + points, timeLeft, riddlesSolved: state.riddlesSolved + 1, riddleResult },
      'riddle_result',
      { correct: true, quick, points }
    );
  }

  const lives = state.lives - 1;
  const riddleResult = {
    index, correctIndex, correct: false, quick: false, points: 0, answerMs, timeGained: 0, livesLeft: lives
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
      wordIdx: 0,
      typed: '',
      hasError: false,
      wordClean: true,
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
          timeLeft: action.duration,
          round: action.round,
          roundNo: 1,
          riddlesTotal: action.total
        },
        'start',
        { mode: action.mode }
      );

    case 'KEY':
      return handleKey(state, action.key);

    case 'TICK': {
      if (state.phase !== PHASE.PLAYING || state.paused) return state;
      const timeLeft = Math.max(0, state.timeLeft - 1);
      const next = { ...state, timeLeft, activeMs: state.activeMs + 1000 };
      return timeLeft === 0 ? finish(next, END.TIME) : emit(next, 'tick', { timeLeft });
    }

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
