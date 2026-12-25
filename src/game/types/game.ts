import type { VocabularyEntry } from '../vocabulary/types';
import type { KeyCode } from './keys';

export type DifficultyId = 'easy' | 'normal' | 'hard';

export type GameStatus = 'idle' | 'playing' | 'paused' | 'gameover';

export interface GameConfig {
  readonly durationMs: number;
  /** Points awarded per letter when a complete vocabulary word is typed. */
  readonly pointsPerLetter: number;
  readonly vocabulary: readonly VocabularyEntry[];
}

export interface GameResult {
  readonly score: number;
  readonly hits: number;
  readonly misses: number;
  readonly accuracy: number;
  readonly wordsCompleted: number;
  readonly elapsedMs: number;
  readonly durationMs: number;
}

export interface InputResult {
  readonly code: KeyCode;
  readonly expected: KeyCode | null;
  readonly correct: boolean;
  readonly timestamp: number;
}
