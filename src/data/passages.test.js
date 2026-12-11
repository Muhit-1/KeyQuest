// @vitest-environment node
import { describe, it, expect } from 'vitest';
import passagesJson from './passages.json';
import flowJson from './flow.json';
import { preparePassages, prepareFlowPassages } from '../game/rounds';
import { PASSAGE_RE } from '../game/charset';

const { passages } = passagesJson;
const CATEGORIES = ['Dialogue', 'Fact', 'Puzzle', 'Story', 'Quote', 'Movie'];

describe('passages.json', () => {
  it('has enough passages for a long run', () => {
    expect(passages.length).toBeGreaterThanOrEqual(40);
  });

  it('every passage survives preparation (nothing is silently dropped)', () => {
    expect(preparePassages(passages)).toHaveLength(passages.length);
  });

  it('has unique ids', () => {
    expect(new Set(passages.map((p) => p.id)).size).toBe(passages.length);
  });

  it('every passage can be typed with the on-screen keyboard, with single spaces', () => {
    passages.forEach((p) => {
      expect(PASSAGE_RE.test(p.passage), `#${p.id} has an untypeable character`).toBe(true);
      expect(p.passage, `#${p.id} has odd spacing`).toBe(p.passage.replace(/ {2,}/g, ' ').trim());
    });
  });

  it('every passage has a sensible length', () => {
    passages.forEach((p) => {
      expect(p.passage.length, `#${p.id}`).toBeGreaterThanOrEqual(30);
      expect(p.passage.length, `#${p.id}`).toBeLessThanOrEqual(400);
    });
  });

  it('has a good supply of short passages to open a run with', () => {
    expect(passages.filter((p) => p.passage.length <= 140).length).toBeGreaterThanOrEqual(10);
  });

  it('uses only known categories and has several of each kind', () => {
    passages.forEach((p) => expect(CATEGORIES, `#${p.id}`).toContain(p.category));
    CATEGORIES.forEach((c) => expect(passages.filter((p) => p.category === c).length).toBeGreaterThanOrEqual(3));
  });

  it('every question has four distinct options and a valid answer', () => {
    passages.forEach((p) => {
      expect(p.question.trim().endsWith('?'), `#${p.id} question`).toBe(true);
      expect(p.options, `#${p.id}`).toHaveLength(4);
      expect(new Set(p.options.map((o) => o.toLowerCase())).size, `#${p.id} duplicates`).toBe(4);
      expect(p.options[p.correctAnswer], `#${p.id}`).toBeTruthy();
      expect(p.why.length, `#${p.id} why`).toBeGreaterThan(5);
    });
  });
});

describe('flow.json', () => {
  const flow = flowJson.passages;

  it('has enough passages for a five minute run, none dropped', () => {
    expect(flow.length).toBeGreaterThanOrEqual(20);
    expect(prepareFlowPassages(flow)).toHaveLength(flow.length);
    expect(new Set(flow.map((p) => p.id)).size).toBe(flow.length);
  });

  it('every passage is long enough to take about half a minute', () => {
    flow.forEach((p) => {
      expect(p.passage.length, `#${p.id}`).toBeGreaterThanOrEqual(250);
      expect(p.passage.length, `#${p.id}`).toBeLessThanOrEqual(400);
    });
  });

  it('shares no passage with Quest', () => {
    const quest = new Set(passages.map((p) => p.passage));
    expect(flow.filter((p) => quest.has(p.passage))).toEqual([]);
  });
});
