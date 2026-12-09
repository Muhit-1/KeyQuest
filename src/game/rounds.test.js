// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { preparePassage, preparePassages, buildRound, createSession, maxLengthFor } from './rounds';
import { createRng } from './rng';

const raw = {
  id: 1,
  category: 'Dialogue',
  passage: 'Mia: Did you bring the umbrella? Leo: No, I brought sunglasses.',
  question: 'What did Leo bring?',
  options: ['Sunglasses', 'An umbrella', 'A hat', 'A coat'],
  correctAnswer: 0,
  why: 'He brought sunglasses.'
};

describe('preparePassage', () => {
  it('keeps the fields the game needs', () => {
    const p = preparePassage(raw);
    expect(p.passage).toBe(raw.passage);
    expect(p.correctIndex).toBe(0);
    expect(p.category).toBe('Dialogue');
  });

  it('collapses line breaks and repeated spaces into single spaces', () => {
    expect(preparePassage({ ...raw, passage: '  One   two\nthree.  ' }).passage).toBe('One two three.');
  });
});

describe('preparePassages', () => {
  it('drops passages that cannot be typed with the on-screen keyboard', () => {
    const list = preparePassages([raw, { ...raw, id: 2, passage: 'Café “quotes” are not on the deck.' }, { ...raw, id: 3, passage: 'Digits 123 are not either.' }]);
    expect(list.map((p) => p.id)).toEqual([1]);
  });

  it('drops passages with a bad answer index, too few options, no question or almost no text', () => {
    const list = preparePassages([
      raw,
      { ...raw, id: 2, correctAnswer: 9 },
      { ...raw, id: 3, options: ['Only one'] },
      { ...raw, id: 4, question: '' },
      { ...raw, id: 5, passage: 'Hi.' }
    ]);
    expect(list.map((p) => p.id)).toEqual([1]);
  });
});

describe('maxLengthFor', () => {
  it('starts short and unlocks longer passages as rounds go by', () => {
    expect([1, 2, 3, 4, 5, 9].map((n) => maxLengthFor(n))).toEqual([140, 140, 230, 230, Infinity, Infinity]);
  });

  it('keeps a one minute run on short passages', () => {
    expect([1, 5, 9].map((n) => maxLengthFor(n, 60))).toEqual([140, 140, 140]);
    expect(maxLengthFor(5, 300)).toBe(Infinity);
  });
});

describe('buildRound', () => {
  const passage = preparePassage(raw);

  it('carries the passage and counts its words', () => {
    const round = buildRound(passage, createRng('b'));
    expect(round.passage).toBe(raw.passage);
    expect(round.wordCount).toBe(raw.passage.split(' ').length);
  });

  it('marks exactly one option correct', () => {
    const round = buildRound(passage, createRng('b'));
    expect(round.options.filter((o) => o.correct)).toHaveLength(1);
    expect(round.options.find((o) => o.correct).text).toBe('Sunglasses');
  });

  it('does not always put the answer first', () => {
    const positions = new Set();
    for (let i = 0; i < 40; i += 1) {
      positions.add(buildRound(passage, createRng(`pos${i}`)).options.findIndex((o) => o.correct));
    }
    expect(positions.size).toBeGreaterThan(1);
  });

  it('is identical for the same seed (daily challenge fairness)', () => {
    expect(buildRound(passage, createRng('daily'))).toEqual(buildRound(passage, createRng('daily')));
  });
});

describe('createSession', () => {
  const pad = (n) => `${'word '.repeat(n).trim()}.`;

  it('hands out each passage once, then returns null', () => {
    const passages = preparePassages([1, 2, 3].map((id) => ({ ...raw, id })));
    const session = createSession(passages, createRng('s'));
    const ids = [session.nextRound(), session.nextRound(), session.nextRound()].map((r) => r.passageId);
    expect([...ids].sort()).toEqual([1, 2, 3]);
    expect(session.nextRound()).toBeNull();
  });

  it('opens a run with a short passage when one exists', () => {
    const passages = preparePassages([
      { ...raw, id: 1, passage: pad(60) },
      { ...raw, id: 2, passage: pad(10) },
      { ...raw, id: 3, passage: pad(55) }
    ]);
    for (let seed = 0; seed < 20; seed += 1) {
      const first = createSession(passages, createRng(`o${seed}`)).nextRound();
      expect(first.passageId).toBe(2);
    }
  });

  it('falls back to a longer passage rather than ending the run early', () => {
    const passages = preparePassages([{ ...raw, id: 1, passage: pad(60) }]);
    expect(createSession(passages, createRng('f')).nextRound().passageId).toBe(1);
  });
});
