import { describe, expect, it } from 'vitest';
import {
  createEmptyBestScores,
  parseStoredScores,
  SCORE_SCHEMA_VERSION,
  SCORE_STORAGE_KEY,
  ScoreStorage,
  type StorageLike,
} from './scoreStorage';

interface FakeStorageOptions {
  readonly failGet?: boolean;
  readonly failSet?: boolean;
}

function createFakeStorage(initial: Record<string, string> = {}, options: FakeStorageOptions = {}) {
  const data = new Map(Object.entries(initial));
  const storage: StorageLike = {
    getItem(key: string): string | null {
      if (options.failGet) throw new Error('read failed');
      return data.get(key) ?? null;
    },
    setItem(key: string, value: string): void {
      if (options.failSet) throw new Error('write failed');
      data.set(key, value);
    },
  };
  return { storage, data };
}

describe('ScoreStorage', () => {
  it('returns zeroed best scores when storage is empty', () => {
    const { storage } = createFakeStorage();
    const scores = new ScoreStorage(storage);
    expect(scores.getBestScores()).toEqual(createEmptyBestScores());
  });

  it('records a best score with a versioned payload and restores it', () => {
    const { storage, data } = createFakeStorage();
    const first = new ScoreStorage(storage);

    expect(first.recordScore('normal', 120)).toEqual({ best: 120, isNewBest: true });

    const raw = data.get(SCORE_STORAGE_KEY);
    expect(raw).toBeTruthy();
    expect(JSON.parse(raw ?? '')).toEqual({
      version: SCORE_SCHEMA_VERSION,
      bestScores: { easy: 0, normal: 120, hard: 0 },
    });

    const restored = new ScoreStorage(storage);
    expect(restored.getBestScores()).toEqual({ easy: 0, normal: 120, hard: 0 });
  });

  it('only updates when a strictly higher score is achieved, per difficulty', () => {
    const { storage } = createFakeStorage();
    const scores = new ScoreStorage(storage);

    expect(scores.recordScore('easy', 50).isNewBest).toBe(true);
    expect(scores.recordScore('easy', 50)).toEqual({ best: 50, isNewBest: false });
    expect(scores.recordScore('easy', 40)).toEqual({ best: 50, isNewBest: false });
    expect(scores.recordScore('hard', 80)).toEqual({ best: 80, isNewBest: true });
    expect(scores.getBestScores()).toEqual({ easy: 50, normal: 0, hard: 80 });

    const restored = new ScoreStorage(storage);
    expect(restored.getBestScores()).toEqual({ easy: 50, normal: 0, hard: 80 });
  });

  it('handles missing, malformed, outdated and invalid stored data safely', () => {
    const empty = createEmptyBestScores();

    expect(parseStoredScores(null)).toEqual(empty);
    expect(parseStoredScores('{not json')).toEqual(empty);
    expect(parseStoredScores('[]')).toEqual(empty);
    expect(parseStoredScores(JSON.stringify({ version: 0, bestScores: { easy: 10 } }))).toEqual(
      empty,
    );
    expect(parseStoredScores(JSON.stringify({ version: 2, bestScores: { easy: 10 } }))).toEqual(
      empty,
    );
    expect(
      parseStoredScores(
        JSON.stringify({
          version: SCORE_SCHEMA_VERSION,
          bestScores: { easy: -5, normal: 'abc', hard: 70 },
        }),
      ),
    ).toEqual({ easy: 0, normal: 0, hard: 70 });

    const { storage } = createFakeStorage({ [SCORE_STORAGE_KEY]: 'not-json' });
    expect(new ScoreStorage(storage).getBestScores()).toEqual(empty);
  });

  it('keeps working in memory when storage throws or is unavailable', () => {
    const failingRead = createFakeStorage({}, { failGet: true });
    expect(new ScoreStorage(failingRead.storage).getBestScores()).toEqual(createEmptyBestScores());

    const failingWrite = createFakeStorage({}, { failSet: true });
    const scores = new ScoreStorage(failingWrite.storage);
    expect(scores.recordScore('easy', 90)).toEqual({ best: 90, isNewBest: true });
    expect(scores.recordScore('easy', 60)).toEqual({ best: 90, isNewBest: false });

    const noStorage = new ScoreStorage(null);
    expect(noStorage.getBestScores()).toEqual(createEmptyBestScores());
    expect(noStorage.recordScore('normal', 30)).toEqual({ best: 30, isNewBest: true });
  });

  it('sanitizes invalid score input', () => {
    const { storage } = createFakeStorage();
    const scores = new ScoreStorage(storage);

    expect(scores.recordScore('easy', -10)).toEqual({ best: 0, isNewBest: false });
    expect(scores.recordScore('easy', Number.NaN)).toEqual({ best: 0, isNewBest: false });
    expect(scores.recordScore('easy', 12.9)).toEqual({ best: 12, isNewBest: true });
  });
});
