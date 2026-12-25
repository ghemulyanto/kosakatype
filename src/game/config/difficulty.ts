import type { DifficultyId, GameConfig } from '../types/game';
import { getVocabularyByDifficulty } from '../vocabulary/words';

export type { DifficultyId } from '../types/game';

export interface DifficultyDefinition extends GameConfig {
  readonly id: DifficultyId;
  readonly label: string;
  readonly description: string;
}

export const DIFFICULTY_ORDER: readonly DifficultyId[] = ['easy', 'normal', 'hard'];

export const DEFAULT_DIFFICULTY_ID: DifficultyId = 'normal';

export const DIFFICULTY_DEFINITIONS: Record<DifficultyId, DifficultyDefinition> = {
  easy: {
    id: 'easy',
    label: 'Easy',
    description: '90s · 3–5 letters · 10 pts/letter',
    durationMs: 90_000,
    pointsPerLetter: 10,
    vocabulary: getVocabularyByDifficulty('easy'),
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    description: '60s · 6–7 letters · 15 pts/letter',
    durationMs: 60_000,
    pointsPerLetter: 15,
    vocabulary: getVocabularyByDifficulty('normal'),
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    description: '45s · 8+ letters · 25 pts/letter',
    durationMs: 45_000,
    pointsPerLetter: 25,
    vocabulary: getVocabularyByDifficulty('hard'),
  },
};

export function getDifficultyDefinition(id: DifficultyId): DifficultyDefinition {
  return DIFFICULTY_DEFINITIONS[id];
}

export function createGameConfig(id: DifficultyId): GameConfig {
  const definition = DIFFICULTY_DEFINITIONS[id];
  return {
    durationMs: definition.durationMs,
    pointsPerLetter: definition.pointsPerLetter,
    vocabulary: definition.vocabulary,
  };
}
