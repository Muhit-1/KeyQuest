// @vitest-environment node
import { describe, it, expect } from 'vitest';
import data from './riddles.json';

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const riddles = data.riddles;

describe('riddles.json', () => {
  it('has plenty of riddles', () => {
    expect(riddles.length).toBeGreaterThanOrEqual(60);
  });

  it('has unique, positive ids', () => {
    const ids = riddles.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    ids.forEach((id) => expect(id).toBeGreaterThan(0));
  });

  it('has no duplicate questions', () => {
    const questions = riddles.map((r) => r.question.trim().toLowerCase());
    expect(new Set(questions).size).toBe(questions.length);
  });

  it.each(riddles.map((r) => [r.id, r]))('riddle %i is well formed', (_id, r) => {
    expect(r.question.length).toBeGreaterThan(10);
    expect(r.options).toHaveLength(4);
    expect(new Set(r.options.map(norm)).size).toBe(4);
    expect(Number.isInteger(r.correctAnswer)).toBe(true);
    expect(r.options[r.correctAnswer]).toBeTruthy();
    expect(r.words.length).toBeGreaterThanOrEqual(8);
    r.words.forEach((w) => expect(w).toMatch(/^[A-Za-z]+$/));
    expect(new Set(r.words.map(norm)).size).toBe(r.words.length);
  });

  it('never lists the answer, or a token of it, among the clue words', () => {
    riddles.forEach((r) => {
      const answer = r.options[r.correctAnswer];
      const tokens = answer.split(/[^A-Za-z0-9]+/).filter((t) => t.length >= 3).map(norm);
      r.words.forEach((w) => {
        expect(norm(w), `riddle ${r.id}: "${w}" gives away "${answer}"`).not.toBe(norm(answer));
        expect(tokens, `riddle ${r.id}: "${w}" gives away "${answer}"`).not.toContain(norm(w));
      });
    });
  });

  it('has readable answer labels (no run-together camel case)', () => {
    riddles.forEach((r) => r.options.forEach((o) => expect(o, `riddle ${r.id}`).not.toMatch(/[a-z][A-Z]/)));
  });
});
