import type { DifficultyId } from '../game/types/game';
import {
  createEmptyBestScores,
  ScoreStorage,
  type BestScores,
} from '../services/scoreStorage';

export class ScoreStore {
  bestScores = $state<BestScores>(createEmptyBestScores());
  isNewBest = $state(false);
  readonly #storage: ScoreStorage;

  constructor(storage: ScoreStorage = new ScoreStorage()) {
    this.#storage = storage;
    this.bestScores = storage.getBestScores();
  }

  recordResult(difficulty: DifficultyId, score: number): void {
    const update = this.#storage.recordScore(difficulty, score);
    this.bestScores = { ...this.bestScores, [difficulty]: update.best };
    this.isNewBest = update.isNewBest;
  }

  clearNewBest(): void {
    this.isNewBest = false;
  }
}
