import { PASSAGE_RE } from './charset';

const MIN_PASSAGE_LENGTH = 12;

/**
 * Cleans one raw entry from passages.json. A passage that cannot be typed with
 * the on-screen keyboard, or whose question has no valid answer, is dropped.
 */
export const preparePassage = (raw) => {
  const passage = String(raw.passage ?? '').replace(/\s+/g, ' ').trim();
  const options = (raw.options || []).map(String);
  return {
    id: raw.id,
    category: raw.category || 'General',
    passage,
    question: String(raw.question ?? ''),
    options,
    correctIndex: raw.correctAnswer,
    why: raw.why || ''
  };
};

const isUsable = (p) =>
  p.passage.length >= MIN_PASSAGE_LENGTH &&
  PASSAGE_RE.test(p.passage) &&
  p.question !== '' &&
  p.options.length >= 2 &&
  p.options[p.correctIndex] !== undefined;

export const preparePassages = (rawList) => rawList.map(preparePassage).filter(isUsable);

/** Flow passages are only typed, so they need no question. */
export const prepareFlowPassages = (rawList) =>
  rawList.map(preparePassage).filter((p) => p.passage.length >= MIN_PASSAGE_LENGTH && PASSAGE_RE.test(p.passage));

/**
 * Passages get longer as a run goes on: short ones first, anything after round
 * four. A one-minute run stays on short ones, so its questions can be reached.
 */
export const maxLengthFor = (roundNo, duration = Infinity) => {
  if (duration <= 60 || roundNo <= 2) return 140;
  if (roundNo <= 4) return 230;
  return Infinity;
};

/** Builds everything a round needs. Options are shuffled so the answer moves around. */
export const buildRound = (passage, rng) => ({
  passageId: passage.id,
  category: passage.category,
  passage: passage.passage,
  wordCount: passage.passage.split(' ').length,
  question: passage.question,
  options: rng.shuffle(passage.options.map((text, index) => ({ text, correct: index === passage.correctIndex }))),
  why: passage.why
});

/** Hands out each passage at most once per run. Returns null when they are all used. */
export const createSession = (passages, rng, duration) => {
  const used = new Set();
  let roundNo = 0;
  return {
    /** Leaves one passage out of this run: the player has just typed it, or is repeating it. */
    skip(id) {
      passages.forEach((p, index) => { if (p.id === id) used.add(index); });
    },
    nextRound() {
      const open = passages.map((_, index) => index).filter((index) => !used.has(index));
      if (open.length === 0) return null;
      roundNo += 1;
      const max = maxLengthFor(roundNo, duration);
      const fitting = open.filter((index) => passages[index].passage.length <= max);
      const pool = fitting.length > 0 ? fitting : open;
      const index = pool[rng.int(pool.length)];
      used.add(index);
      return buildRound(passages[index], rng);
    }
  };
};
