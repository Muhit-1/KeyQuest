// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { prepareRiddle, prepareRiddles, pickWords, buildRound, createSession, minWordLength } from './rounds';
import { createRng } from './rng';

const raw = {
  id: 1,
  words: ['Eleven', 'Will', 'Hopper', 'Demogorgon', 'Mike', 'Dustin', 'Lucas', 'Max', 'Steve', 'Nancy', 'Joyce'],
  question: 'Which girl has powers?',
  options: ['Eleven', 'Max', 'Mike', 'Dustin'],
  correctAnswer: 0
};

describe('prepareRiddle', () => {
  it('removes the answer from the word list so typing never gives it away', () => {
    expect(prepareRiddle(raw).words).not.toContain('Eleven');
  });

  it('removes words that are a token of a multi-word answer', () => {
    const r = prepareRiddle({ ...raw, options: ['Will Byers', 'Mike', 'Max', 'Lucas'], correctAnswer: 0 });
    expect(r.words).not.toContain('Will');
    expect(r.words).toContain('Mike');
  });

  it('drops words that cannot be typed with letters only', () => {
    const r = prepareRiddle({ ...raw, words: ['Good', 'two words', 'num8er', 'Fine', 'Okay', 'Yes'] });
    expect(r.words).toEqual(['Good', 'Fine', 'Okay', 'Yes']);
  });

  it('removes duplicates ignoring case', () => {
    expect(prepareRiddle({ ...raw, words: ['Mike', 'mike', 'Lucas', 'Max', 'Steve'] }).words).toEqual(['Mike', 'Lucas', 'Max', 'Steve']);
  });
});

describe('prepareRiddles', () => {
  it('filters out riddles that cannot fill a round or have a bad answer index', () => {
    const list = prepareRiddles([raw, { ...raw, id: 2, words: ['One', 'Two'] }, { ...raw, id: 3, correctAnswer: 9 }]);
    expect(list.map((r) => r.id)).toEqual([1]);
  });
});

describe('pickWords', () => {
  const words = ['an', 'cat', 'door', 'house', 'planet', 'journey', 'elephant', 'mountain'];

  it('returns the requested number of words, shortest first', () => {
    const picked = pickWords(words, 1, createRng('p'));
    expect(picked).toHaveLength(4);
    expect([...picked].sort((a, b) => a.length - b.length)).toEqual(picked);
  });

  it('gets harder: the minimum length grows with the round', () => {
    expect([1, 2, 3, 5, 7, 20].map(minWordLength)).toEqual([3, 3, 4, 5, 6, 6]);
    for (let seed = 0; seed < 20; seed += 1) {
      pickWords(words, 7, createRng(`s${seed}`)).forEach((w) => expect(w.length).toBeGreaterThanOrEqual(6));
    }
  });

  it('relaxes the minimum rather than returning too few words', () => {
    expect(pickWords(['aa', 'bb', 'cc', 'dd', 'ee'], 9, createRng('r'))).toHaveLength(4);
  });
});

describe('buildRound', () => {
  const riddle = prepareRiddle(raw);

  it('marks exactly one option correct', () => {
    const round = buildRound(riddle, 1, createRng('b'));
    expect(round.options.filter((o) => o.correct)).toHaveLength(1);
    expect(round.options.find((o) => o.correct).text).toBe('Eleven');
  });

  it('does not always put the answer first', () => {
    const positions = new Set();
    for (let i = 0; i < 40; i += 1) {
      positions.add(buildRound(riddle, 1, createRng(`pos${i}`)).options.findIndex((o) => o.correct));
    }
    expect(positions.size).toBeGreaterThan(1);
  });

  it('is identical for the same seed (daily challenge fairness)', () => {
    expect(buildRound(riddle, 1, createRng('daily'))).toEqual(buildRound(riddle, 1, createRng('daily')));
  });
});

describe('createSession', () => {
  it('hands out each riddle once, then returns null', () => {
    const riddles = prepareRiddles([1, 2, 3].map((id) => ({ ...raw, id })));
    const session = createSession(riddles, createRng('s'));
    const ids = [session.nextRound(), session.nextRound(), session.nextRound()].map((r) => r.riddleId);
    expect([...ids].sort()).toEqual([1, 2, 3]);
    expect(session.nextRound()).toBeNull();
  });
});
