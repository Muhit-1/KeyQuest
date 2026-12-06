import { GAME_CONFIG } from '../constants/texts';

const norm = (text) => String(text).toLowerCase().replace(/[^a-z0-9]/g, '');

/**
 * Cleans one raw riddle from riddles.json.
 * - keeps only typeable words (letters only)
 * - removes any word that is the answer (or a token of it), so typing never gives it away
 */
export const prepareRiddle = (raw) => {
  const options = (raw.options || []).map(String);
  const answer = options[raw.correctAnswer] ?? '';
  const tokens = answer.split(/[^A-Za-z0-9]+/).filter((t) => t.length >= 3).map(norm);

  const seen = new Set();
  const words = [];
  (raw.words || []).forEach((word) => {
    const key = norm(word);
    const typeable = /^[A-Za-z]+$/.test(word);
    if (!typeable || seen.has(key) || key === norm(answer) || tokens.includes(key)) return;
    seen.add(key);
    words.push(word);
  });

  return {
    id: raw.id,
    category: raw.category || 'General',
    words,
    question: raw.question,
    options,
    correctIndex: raw.correctAnswer,
    why: raw.why || ''
  };
};

export const prepareRiddles = (rawList) =>
  rawList
    .map(prepareRiddle)
    .filter((r) => r.options.length >= 2 && r.options[r.correctIndex] !== undefined && r.words.length >= GAME_CONFIG.WORDS_PER_ROUND);

/** Rounds get gradually harder: the shortest allowed word grows from 3 to 6 letters. */
export const minWordLength = (roundNo) => Math.min(3 + Math.floor((Math.max(roundNo, 1) - 1) / 2), 6);

/** Picks the words for a round, shortest first so each round warms up. */
export const pickWords = (words, roundNo, rng, count = GAME_CONFIG.WORDS_PER_ROUND) => {
  let min = minWordLength(roundNo);
  let eligible = words.filter((w) => w.length >= min);
  while (eligible.length < count && min > 1) {
    min -= 1;
    eligible = words.filter((w) => w.length >= min);
  }
  const chosen = rng.shuffle(eligible).slice(0, count);
  return chosen.sort((a, b) => a.length - b.length);
};

/** Builds everything a round needs. Options are shuffled so the answer moves around. */
export const buildRound = (riddle, roundNo, rng) => {
  const words = pickWords(riddle.words, roundNo, rng);
  const options = rng
    .shuffle(riddle.options.map((text, index) => ({ text, correct: index === riddle.correctIndex })));
  return {
    riddleId: riddle.id,
    category: riddle.category,
    words,
    question: riddle.question,
    options,
    why: riddle.why
  };
};

/** Hands out each riddle at most once per run. Returns null when they are all used. */
export const createSession = (riddles, rng) => {
  const used = new Set();
  let roundNo = 0;
  return {
    total: riddles.length,
    nextRound() {
      const available = riddles.map((_, index) => index).filter((index) => !used.has(index));
      if (available.length === 0) return null;
      const index = available[rng.int(available.length)];
      used.add(index);
      roundNo += 1;
      return buildRound(riddles[index], roundNo, rng);
    }
  };
};
