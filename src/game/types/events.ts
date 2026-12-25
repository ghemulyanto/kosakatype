import type { GameResult, GameStatus, InputResult } from './game';
import type { KeyCode } from './keys';

export type GameEventMap = {
  'game:start': { durationMs: number };
  'state:change': { status: GameStatus; previous: GameStatus };
  'key:down': { code: KeyCode; timestamp: number };
  'key:up': { code: KeyCode; timestamp: number };
  'target:change': { code: KeyCode | null; previous: KeyCode | null };
  'input:result': InputResult;
  'score:change': {
    score: number;
    delta: number;
    hits: number;
    misses: number;
    accuracy: number;
  };
  'time:update': { elapsedMs: number; remainingMs: number; durationMs: number };
  'game:over': GameResult;
};
