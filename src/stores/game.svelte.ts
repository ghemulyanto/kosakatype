import {
  DEFAULT_DIFFICULTY_ID,
  getDifficultyDefinition,
  type DifficultyId,
} from '../game/config/difficulty';
import { GAME_CONFIG } from '../game/config/gameConfig';
import { getKeyLabel } from '../game/config/keyboardLayout';
import type { GameController } from '../game/engine/GameController';
import { calculateAccuracy } from '../game/logic/scoring';
import type { GameResult, GameStatus } from '../game/types/game';
import type { KeyCode } from '../game/types/keys';

export class GameStore {
  status = $state<GameStatus>('idle');
  difficulty = $state<DifficultyId>(DEFAULT_DIFFICULTY_ID);
  roundId = $state(0);
  feedbackId = $state(0);
  score = $state(0);
  hits = $state(0);
  misses = $state(0);
  targetKey = $state<KeyCode | null>(null);
  pressedKey = $state<KeyCode | null>(null);
  lastPressedKey = $state<KeyCode | null>(null);
  lastInputCorrect = $state<boolean | null>(null);
  elapsedMs = $state(0);
  durationMs = $state<number>(GAME_CONFIG.durationMs);
  result = $state<GameResult | null>(null);

  #unsubscribers: (() => void)[] = [];

  get remainingMs(): number {
    return Math.max(0, this.durationMs - this.elapsedMs);
  }

  get hasAttempts(): boolean {
    return this.hits + this.misses > 0;
  }

  get targetLabel(): string | null {
    return this.targetKey ? getKeyLabel(this.targetKey) : null;
  }

  get lastPressedLabel(): string | null {
    return this.lastPressedKey ? getKeyLabel(this.lastPressedKey) : null;
  }

  get difficultyLabel(): string {
    return getDifficultyDefinition(this.difficulty).label;
  }

  get accuracy(): number {
    return calculateAccuracy(this.hits, this.misses);
  }

  setDifficulty(difficulty: DifficultyId): void {
    this.difficulty = difficulty;
  }

  connect(controller: GameController): void {
    this.disconnect();

    this.status = controller.status;
    this.score = controller.score;
    this.hits = controller.hits;
    this.misses = controller.misses;
    this.targetKey = controller.target;
    this.pressedKey = null;
    this.lastPressedKey = null;
    this.lastInputCorrect = null;
    this.elapsedMs = controller.elapsedMs;
    this.durationMs = controller.durationMs;
    this.result = controller.status === 'gameover' ? controller.getResult() : null;

    this.#unsubscribers = [
      controller.on('game:start', () => {
        this.roundId += 1;
        this.pressedKey = null;
        this.lastPressedKey = null;
        this.lastInputCorrect = null;
        this.result = null;
      }),
      controller.on('state:change', ({ status }) => {
        this.status = status;
      }),
      controller.on('score:change', ({ score, hits, misses }) => {
        this.score = score;
        this.hits = hits;
        this.misses = misses;
      }),
      controller.on('time:update', ({ elapsedMs, durationMs }) => {
        this.elapsedMs = elapsedMs;
        this.durationMs = durationMs;
      }),
      controller.on('target:change', ({ code }) => {
        this.targetKey = code;
      }),
      controller.on('key:down', ({ code }) => {
        this.pressedKey = code;
        this.lastPressedKey = code;
      }),
      controller.on('key:up', ({ code }) => {
        if (this.pressedKey === code) this.pressedKey = null;
      }),
      controller.on('input:result', ({ correct }) => {
        this.lastInputCorrect = correct;
        this.feedbackId += 1;
      }),
      controller.on('game:over', (result) => {
        this.result = result;
      }),
    ];
  }

  disconnect(): void {
    for (const unsubscribe of this.#unsubscribers) unsubscribe();
    this.#unsubscribers = [];
  }
}
