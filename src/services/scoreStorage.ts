import { DIFFICULTY_ORDER } from '../game/config/difficulty';
import type { DifficultyId } from '../game/types/game';

export type BestScores = Record<DifficultyId, number>;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface StoredScoresPayload {
  version: number;
  bestScores: BestScores;
}

export interface ScoreUpdate {
  readonly best: number;
  readonly isNewBest: boolean;
}

export const SCORE_STORAGE_KEY = 'kosakatype:scores';
export const SCORE_SCHEMA_VERSION = 1;

export function createEmptyBestScores(): BestScores {
  return { easy: 0, normal: 0, hard: 0 };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function defaultStorage(): StorageLike | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function parseStoredScores(raw: string | null): BestScores {
  const scores = createEmptyBestScores();
  if (!raw) return scores;

  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return scores;
  }

  if (
    !isRecord(data) ||
    data.version !== SCORE_SCHEMA_VERSION ||
    !isRecord(data.bestScores)
  ) {
    return scores;
  }

  for (const difficulty of DIFFICULTY_ORDER) {
    const value = data.bestScores[difficulty];
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
      scores[difficulty] = Math.floor(value);
    }
  }
  return scores;
}

export class ScoreStorage {
  readonly #storage: StorageLike | null;
  #scores: BestScores;

  constructor(storage: StorageLike | null = defaultStorage()) {
    this.#storage = storage;
    this.#scores = this.#load();
  }

  getBestScores(): BestScores {
    return { ...this.#scores };
  }

  recordScore(difficulty: DifficultyId, rawScore: number): ScoreUpdate {
    const score = Number.isFinite(rawScore) && rawScore > 0 ? Math.floor(rawScore) : 0;
    const current = this.#scores[difficulty];
    if (score <= current) return { best: current, isNewBest: false };

    this.#scores = { ...this.#scores, [difficulty]: score };
    this.#persist();
    return { best: score, isNewBest: true };
  }

  #load(): BestScores {
    if (!this.#storage) return createEmptyBestScores();
    try {
      return parseStoredScores(this.#storage.getItem(SCORE_STORAGE_KEY));
    } catch {
      return createEmptyBestScores();
    }
  }

  #persist(): void {
    if (!this.#storage) return;
    try {
      const payload: StoredScoresPayload = {
        version: SCORE_SCHEMA_VERSION,
        bestScores: this.#scores,
      };
      this.#storage.setItem(SCORE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Storage can be unavailable in private browsing contexts.
    }
  }
}
