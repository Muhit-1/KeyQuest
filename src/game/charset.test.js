// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { isTypeable, keyId, wordsOf, PASSAGE_RE } from './charset';

describe('isTypeable', () => {
  it('accepts letters, space and the punctuation on the deck', () => {
    [...'aZ .,\'?!:-'].forEach((ch) => expect(isTypeable(ch)).toBe(true));
  });

  it('rejects everything else', () => {
    ['1', '"', '@', 'Enter', 'Shift', '', 'ab', null, undefined, 5].forEach((key) => expect(isTypeable(key)).toBe(false));
  });
});

describe('keyId', () => {
  it('upper-cases letters, names the space key and keeps punctuation', () => {
    expect(keyId('a')).toBe('A');
    expect(keyId(' ')).toBe('SPACE');
    expect(keyId('?')).toBe('?');
    expect(keyId("'")).toBe("'");
  });
});

describe('wordsOf', () => {
  it('gives each word with the position of its first character', () => {
    expect(wordsOf('Hi there, you.')).toEqual([
      { text: 'Hi', start: 0 },
      { text: 'there,', start: 3 },
      { text: 'you.', start: 10 }
    ]);
  });
});

describe('PASSAGE_RE', () => {
  it('matches only typeable text', () => {
    expect(PASSAGE_RE.test("It's fine: really!")).toBe(true);
    expect(PASSAGE_RE.test('Price: 5 dollars')).toBe(false);
  });
});
