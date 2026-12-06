/**
 * The characters a passage may contain. Every one of them has a key on the
 * on-screen keyboard, so a passage can always be typed with a phone or a mouse.
 * Matching is case-sensitive: capitals come from the Shift key.
 */
export const PASSAGE_RE = /^[A-Za-z .,'?!:-]+$/;
const TYPEABLE_RE = /^[A-Za-z .,'?!:-]$/;

export const isTypeable = (key) => typeof key === 'string' && TYPEABLE_RE.test(key);

/** The id of the on-screen key for a character: letters upper-cased, space is SPACE. */
export const keyId = (char) => {
  if (char === ' ') return 'SPACE';
  return /^[A-Za-z]$/.test(char) ? char.toUpperCase() : char;
};

/** Splits a passage into words, keeping the position of each word's first character. */
export const wordsOf = (passage) => {
  const words = [];
  let start = 0;
  passage.split(' ').forEach((text) => {
    words.push({ text, start });
    start += text.length + 1;
  });
  return words;
};
