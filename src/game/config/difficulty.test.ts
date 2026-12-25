import { describe, expect, it } from 'vitest';
import { calculateAccuracy, calculateWordScore } from '../logic/scoring';
import {
  createGameConfig,
  DEFAULT_DIFFICULTY_ID,
  DIFFICULTY_DEFINITIONS,
  DIFFICULTY_ORDER,
} from './difficulty';

describe('difficulty configuration', () => {
  it('exposes the three presets with the established durations and per-letter scoring', () => {
    expect(DIFFICULTY_ORDER).toEqual(['easy', 'normal', 'hard']);
    expect(DEFAULT_DIFFICULTY_ID).toBe('normal');

    const expected = {
      easy: { durationMs: 90_000, pointsPerLetter: 10 },
      normal: { durationMs: 60_000, pointsPerLetter: 15 },
      hard: { durationMs: 45_000, pointsPerLetter: 25 },
    } as const;

    for (const id of DIFFICULTY_ORDER) {
      const config = createGameConfig(id);
      expect(config.durationMs).toBe(expected[id].durationMs);
      expect(config.pointsPerLetter).toBe(expected[id].pointsPerLetter);
      expect(config.vocabulary).toBe(DIFFICULTY_DEFINITIONS[id].vocabulary);
      expect(config.vocabulary.length).toBeGreaterThanOrEqual(20);
      expect(config.vocabulary.every((entry) => entry.difficulty === id)).toBe(true);
    }
  });

  it('scores words per letter and calculates character-level accuracy', () => {
    expect(calculateWordScore(3, 10)).toBe(30);
    expect(calculateWordScore(8, 25)).toBe(200);
    expect(calculateWordScore(0, 25)).toBe(0);

    expect(calculateAccuracy(0, 0)).toBe(1);
    expect(calculateAccuracy(3, 1)).toBe(0.75);
    expect(calculateAccuracy(0, 2)).toBe(0);
  });
});
