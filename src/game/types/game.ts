import type { KeyCode } from './keys';

export type GameStatus = 'idle' | 'playing' | 'paused' | 'gameover';

export interface GameConfig {
  readonly durationMs: number;
  readonly pointsPerHit: number;
  readonly keyPool: readonly KeyCode[];
}

export interface GameResult {
  readonly score: number;
  readonly hits: number;
  readonly misses: number;
  readonly accuracy: number;
  readonly elapsedMs: number;
  readonly durationMs: number;
}

export interface InputResult {
  readonly code: KeyCode;
  readonly expected: KeyCode | null;
  readonly correct: boolean;
  readonly timestamp: number;
}
