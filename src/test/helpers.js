import { createGameStore } from '../game/store';
import { preparePassages } from '../game/rounds';

const make = (id, passage) => ({
  id,
  category: 'Test',
  passage,
  question: `Question ${id}?`,
  options: ['Right', 'Wrong A', 'Wrong B', 'Wrong C'],
  correctAnswer: 0
});

// Every fixture has plenty of words, spaces and punctuation, and stays under the first-round length band
export const fixturePassages = preparePassages([
  make(1, 'The cat sat on the mat. It was a very nice mat, and the cat loved it.'),
  make(2, 'Hello there, my old friend! How are you doing today? I hope you are well.'),
  make(3, "It's a fine day: sunny, warm and bright. Let's go for a long walk outside.")
]);

/** A store on a fake clock: `wait` moves time on, `advance` also lets the store notice. */
export const makeStore = (overrides = {}) => {
  let time = 1000000;
  let spent = false;
  const store = createGameStore({
    passages: fixturePassages,
    flowPassages: fixturePassages,
    seedFor: () => 'test-seed',
    today: () => '2026-12-10',
    now: () => time,
    daily: {
      used: () => spent,
      claim: () => {
        if (spent) return false;
        spent = true;
        return true;
      }
    },
    record: () => ({ isNewBest: false, isNewBestWpm: false, isNewBestStreak: false, daily: null }),
    ...overrides
  });
  store.wait = (ms) => { time += ms; };
  store.advance = (ms) => {
    time += ms;
    store.tick();
  };
  return store;
};

export const currentChar = (store) => {
  const s = store.getState();
  return s.round.passage[s.pos];
};

/** A key that is guaranteed to be wrong for the next character. */
export const wrongKey = (store) => (currentChar(store).toLowerCase() === 'q' ? 'w' : 'q');

/** Types the rest of the current passage. */
export const typePassage = (store) => {
  const s = store.getState();
  [...s.round.passage.slice(s.pos)].forEach((ch) => store.key(ch));
};

/** Types until `count` more words are finished (a word ends with its space). */
export const typeWords = (store, count) => {
  const target = store.getState().wordsCleared + count;
  while (store.getState().wordsCleared < target && store.getState().phase === 'playing') {
    store.key(currentChar(store));
  }
};

export const correctIndex = (store) => store.getState().round.options.findIndex((o) => o.correct);
export const wrongIndex = (store) => store.getState().round.options.findIndex((o) => !o.correct);
