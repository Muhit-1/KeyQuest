/**
 * Small deterministic random toolkit. A seed gives everyone the same sequence,
 * which is what makes the daily challenge identical for every player.
 */

const hashSeed = (text) => {
  let h = 1779033703 ^ text.length;
  for (let i = 0; i < text.length; i += 1) {
    h = Math.imul(h ^ text.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
};

const mulberry32 = (seed) => {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** @param {string|number|null} [seed] omit for ordinary randomness */
export const createRng = (seed = null) => {
  const next = seed === null || seed === undefined ? Math.random : mulberry32(hashSeed(String(seed)));
  const int = (max) => Math.floor(next() * max);
  const shuffle = (items) => {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = int(i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };
  return { next, int, shuffle };
};

/** UTC calendar day, e.g. "2026-12-07". Everyone on Earth shares the same daily. */
export const dayKey = (date = new Date()) => date.toISOString().slice(0, 10);

export const previousDayKey = (key) => {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return dayKey(d);
};

export const dailySeed = (date = new Date()) => `keyquest-daily-${dayKey(date)}`;
