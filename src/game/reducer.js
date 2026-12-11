/**
 * Pure game logic. `reduce(state, action)` never touches the DOM, timers,
 * storage or randomness: the store feeds it everything it needs, which is what
 * makes the whole game unit-testable.
 *
 * A round is one passage to type. In Quest and Daily a question follows it; in
 * Flow a short report follows, and the player repeats it or takes a new one.
 */
import { GAME_CONFIG } from '../constants/texts';
import { multiplierFor, calcWpm, calcAccuracy } from './scoring';
import { isTypeable, keyId } from './charset';

export const PHASE = { MENU: 'menu', PLAYING: 'playing', RIDDLE: 'riddle', REPORT: 'report', OVER: 'over' };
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

  passagesCleared: 0,
  usual: { chars: 0, ms: 0 }, // typing from earlier runs, for "faster than usual"
  mark: { chars: 0, correct: 0, wrong: 0, ms: 0 }, // totals when this passage began
  slips: {}, // wrong keys on this passage, by the character that was expected
  report: null, // Flow: how the last passage went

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
    charsCleared: state.charsCleared,
    passagesCleared: state.passagesCleared,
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

/** How the passage just typed went, compared with how this player usually types. */
const reportOn = (state) => {
  const { mark, usual } = state;
  const wpm = calcWpm(state.charsCleared - mark.chars, state.activeMs - mark.ms);
  const usualWpm = calcWpm(usual.chars + mark.chars, usual.ms + mark.ms);
  return {
    wpm,
    accuracy: calcAccuracy(state.correctKeys - mark.correct, state.wrongKeys - mark.wrong),
    delta: wpm && usualWpm ? wpm - usualWpm : null,
    bonus: state.passageClean ? GAME_CONFIG.POINTS_PERFECT_PASSAGE : 0,
    slips: Object.entries(state.slips).sort((a, b) => b[1] - a[1]).slice(0, 3)
  };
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
    passagesCleared: state.passagesCleared + (roundDone ? 1 : 0),
    phase: !roundDone ? PHASE.PLAYING : state.mode === 'flow' ? PHASE.REPORT : PHASE.RIDDLE,
    riddleResult: null
  };

  return emit(next.phase === PHASE.REPORT ? { ...next, report: reportOn(next) } : next, 'word', {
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
  // A space typed out of habit after the last passage must not count against the next
  if (rawKey === ' ' && state.pos === 0 && !state.clockOn && target !== ' ') return state;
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
      hasError: true,
      slips: { ...state.slips, [target]: (state.slips[target] || 0) + 1 }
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

const startPassage = (state, next) =>
  emit(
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
      riddleResult: null,
      mark: { chars: state.charsCleared, correct: state.correctKeys, wrong: state.wrongKeys, ms: state.activeMs },
      slips: {},
      report: null
    },
    'round',
    { roundNo: state.roundNo + 1 }
  );

const handleContinue = (state, next) => {
  if (state.phase !== PHASE.RIDDLE || !state.riddleResult) return state;
  if (state.riddleResult.livesLeft <= 0) return finish(state, END.LIVES);
  if (!next) return finish(state, END.CLEARED);
  return startPassage(state, next);
};

/** Flow: on from the report to a new passage. */
const handleAdvance = (state, next) => {
  if (state.phase !== PHASE.REPORT) return state;
  return next ? startPassage(state, next) : finish(state, END.CLEARED);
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
          usual: action.usual || { chars: 0, ms: 0 },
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
      return [PHASE.PLAYING, PHASE.RIDDLE, PHASE.REPORT].includes(state.phase) ? finish(state, action.reason) : state;

    case 'CLEAR_ERROR':
      return state.hasError ? { ...state, hasError: false } : state;

    case 'ANSWER':
      return handleAnswer(state, action);

    case 'CONTINUE':
      return handleContinue(state, action.next);

    case 'ADVANCE':
      return handleAdvance(state, action.next);

    case 'REPEAT':
      return state.phase === PHASE.REPORT ? startPassage(state, state.round) : state;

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
