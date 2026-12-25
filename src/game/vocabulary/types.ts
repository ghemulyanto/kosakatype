import type { DifficultyId } from '../types/game';

export interface VocabularyEntry {
  readonly id: string;
  readonly word: string;
  readonly meaning: string;
  readonly category?: string;
  readonly difficulty?: DifficultyId;
}
