import type { VocabularyEntry } from '../vocabulary/types';
import type { GameResult, GameStatus, InputResult } from './game';
import type { KeyCode } from './keys';

export type GameEventMap = {
  'game:start': { durationMs: number };
  'state:change': { status: GameStatus; previous: GameStatus };
  'key:down': { code: KeyCode; timestamp: number };
  'key:up': { code: KeyCode; timestamp: number };
  'challenge:change': {
    challenge: VocabularyEntry | null;
    previous: VocabularyEntry | null;
  };
  'challenge:progress': { typedLength: number; wordLength: number };
  'word:complete': {
    challenge: VocabularyEntry;
    points: number;
    score: number;
    wordsCompleted: number;
  };
  'target:change': { code: KeyCode | null; previous: KeyCode | null };
  'input:result': InputResult;
  'score:change': {
    score: number;
    delta: number;
    hits: number;
    misses: number;
    accuracy: number;
    wordsCompleted: number;
  };
  'time:update': { elapsedMs: number; remainingMs: number; durationMs: number };
  'game:over': GameResult;
};
