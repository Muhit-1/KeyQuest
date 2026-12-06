import { describe, it, expect } from 'vitest';
import { validatePlayerName, sanitizeText, containsXSS } from './security';

describe('validatePlayerName', () => {
  it('accepts normal names and trims them', () => {
    expect(validatePlayerName('  Ana_01  ')).toEqual({ isValid: true, sanitized: 'Ana_01' });
  });
  it.each(['', '   ', 'a'.repeat(21), '<b>x</b>', 'name;drop', 'emoji😀'])('rejects %j', (name) => {
    expect(validatePlayerName(name).isValid).toBe(false);
  });
  it('rejects non-strings', () => {
    expect(validatePlayerName(null).isValid).toBe(false);
    expect(validatePlayerName(42).isValid).toBe(false);
  });
});

describe('sanitizeText / containsXSS', () => {
  it('escapes markup', () => {
    expect(sanitizeText('<a href="x">&</a>')).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&lt;&#x2F;a&gt;');
  });
  it('detects script-like input', () => {
    expect(containsXSS('<script>alert(1)</script>')).toBe(true);
    expect(containsXSS('javascript:alert(1)')).toBe(true);
    expect(containsXSS('Just a name')).toBe(false);
  });
});
