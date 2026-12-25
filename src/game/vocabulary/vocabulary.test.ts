import { describe, expect, it } from 'vitest';
import { VocabularySelector } from './VocabularySelector';
import { getVocabularyByDifficulty, VOCABULARY } from './words';

describe('vocabulary dataset', () => {
  it('has curated entries with unique ids, lowercase words and meanings', () => {
    expect(VOCABULARY.length).toBeGreaterThanOrEqual(60);

    const ids = new Set(VOCABULARY.map((entry) => entry.id));
    expect(ids.size).toBe(VOCABULARY.length);

    for (const entry of VOCABULARY) {
      expect(entry.id).toMatch(/^en-[a-z]+$/);
      expect(entry.word).toMatch(/^[a-z]+$/);
      expect(entry.word.length).toBeGreaterThanOrEqual(3);
      expect(entry.meaning.trim().length).toBeGreaterThan(0);
      expect(['easy', 'normal', 'hard']).toContain(entry.difficulty);
    }
  });

  it('matches word length bands to each difficulty pool', () => {
    const easy = getVocabularyByDifficulty('easy');
    const normal = getVocabularyByDifficulty('normal');
    const hard = getVocabularyByDifficulty('hard');

    expect(easy.length).toBeGreaterThanOrEqual(20);
    expect(normal.length).toBeGreaterThanOrEqual(20);
    expect(hard.length).toBeGreaterThanOrEqual(20);

    expect(easy.every((entry) => entry.difficulty === 'easy')).toBe(true);
    expect(normal.every((entry) => entry.difficulty === 'normal')).toBe(true);
    expect(hard.every((entry) => entry.difficulty === 'hard')).toBe(true);

    expect(easy.every((entry) => entry.word.length >= 3 && entry.word.length <= 5)).toBe(true);
    expect(normal.every((entry) => entry.word.length >= 6 && entry.word.length <= 7)).toBe(true);
    expect(hard.every((entry) => entry.word.length >= 8)).toBe(true);
  });
});

describe('VocabularySelector', () => {
  it('throws for an empty vocabulary pool', () => {
    expect(() => new VocabularySelector([])).toThrow(/non-empty/);
  });

  it('never repeats the previous entry and visits every entry', () => {
    const pool = getVocabularyByDifficulty('easy').slice(0, 4);
    let cursor = 0;
    const random = (): number => {
      cursor = (cursor + 0.29) % 1;
      return cursor;
    };
    const selector = new VocabularySelector(pool, random);

    let previousId: string | null = null;
    const seen = new Set<string>();
    for (let i = 0; i < 40; i += 1) {
      const entry = selector.next();
      expect(pool).toContain(entry);
      expect(entry.id).not.toBe(previousId);
      seen.add(entry.id);
      previousId = entry.id;
    }
    expect(seen.size).toBe(pool.length);
  });

  it('resets so any entry can be selected again', () => {
    const pool = getVocabularyByDifficulty('easy').slice(0, 2);
    const selector = new VocabularySelector(pool, () => 0);

    expect(selector.next().id).toBe(pool[0].id);
    expect(selector.next().id).toBe(pool[1].id);

    selector.reset();
    expect(selector.next().id).toBe(pool[0].id);
  });
});
