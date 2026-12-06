import { createGameStore } from '../game/store';
import { prepareRiddles } from '../game/rounds';

export const fixtureRiddles = prepareRiddles(
  [1, 2, 3].map((n) => ({
    id: n,
    category: 'Test',
    words: ['alpha', 'bravo', 'cobra', 'delta', 'eagle', 'fable', 'gamma', 'hotel'].map((w) => `${w}${'xyz'[n - 1]}`),
    question: `Question ${n}?`,
    options: ['Right', 'Wrong A', 'Wrong B', 'Wrong C'],
    correctAnswer: 0
  }))
);

export const makeStore = (overrides = {}) =>
  createGameStore({
    riddles: fixtureRiddles,
    seedFor: () => 'test-seed',
    record: () => ({ isNewBest: false, isNewBestWpm: false, isNewBestStreak: false, daily: null }),
    ...overrides
  });

export const currentWord = (store) => {
  const s = store.getState();
  return s.round.words[s.wordIdx];
};

export const typeWord = (store, word = currentWord(store)) => {
  [...word].forEach((ch) => store.key(ch));
};

/** Types the four words of the current round. */
export const typeRound = (store) => {
  const total = store.getState().round.words.length;
  for (let i = 0; i < total; i += 1) typeWord(store);
};

export const correctIndex = (store) => store.getState().round.options.findIndex((o) => o.correct);
export const wrongIndex = (store) => store.getState().round.options.findIndex((o) => !o.correct);
