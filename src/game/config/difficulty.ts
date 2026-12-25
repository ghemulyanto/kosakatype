import type { GameConfig } from '../types/game';
import { KEYBOARD_LAYOUT } from './keyboardLayout';

export type DifficultyId = 'easy' | 'normal' | 'hard';

export interface DifficultyDefinition extends GameConfig {
  readonly id: DifficultyId;
  readonly label: string;
  readonly description: string;
}

const LETTER_CODES = /^Key[A-Z]$/;
const DIGIT_CODES = /^Digit[0-9]$/;
const SYMBOL_CODES = new Set([
  'Minus',
  'Equal',
  'BracketLeft',
  'BracketRight',
  'Backslash',
  'Semicolon',
  'Quote',
  'Comma',
  'Period',
  'Slash',
]);

const layoutCodes = KEYBOARD_LAYOUT.flat().map((key) => key.code);
const letterPool = layoutCodes.filter((code) => LETTER_CODES.test(code));
const digitPool = layoutCodes.filter((code) => DIGIT_CODES.test(code));
const symbolPool = layoutCodes.filter((code) => SYMBOL_CODES.has(code));

export const TARGET_POOLS = {
  letters: letterPool,
  alphanumeric: [...letterPool, ...digitPool],
  all: [...letterPool, ...digitPool, ...symbolPool],
} as const;

export const DIFFICULTY_ORDER: readonly DifficultyId[] = ['easy', 'normal', 'hard'];

export const DEFAULT_DIFFICULTY_ID: DifficultyId = 'normal';

export const DIFFICULTY_DEFINITIONS: Record<DifficultyId, DifficultyDefinition> = {
  easy: {
    id: 'easy',
    label: 'Easy',
    description: '90s · A–Z · 10 pts',
    durationMs: 90_000,
    pointsPerHit: 10,
    keyPool: TARGET_POOLS.letters,
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    description: '60s · A–Z, 0–9 · 15 pts',
    durationMs: 60_000,
    pointsPerHit: 15,
    keyPool: TARGET_POOLS.alphanumeric,
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    description: '45s · all keys · 25 pts',
    durationMs: 45_000,
    pointsPerHit: 25,
    keyPool: TARGET_POOLS.all,
  },
};

export function getDifficultyDefinition(id: DifficultyId): DifficultyDefinition {
  return DIFFICULTY_DEFINITIONS[id];
}

export function createGameConfig(id: DifficultyId): GameConfig {
  const definition = DIFFICULTY_DEFINITIONS[id];
  return {
    durationMs: definition.durationMs,
    pointsPerHit: definition.pointsPerHit,
    keyPool: definition.keyPool,
  };
}
