import type { VocabularyEntry } from './types';

export class VocabularySelector {
  readonly #entries: readonly VocabularyEntry[];
  readonly #random: () => number;
  #lastId: string | null = null;

  constructor(entries: readonly VocabularyEntry[], random: () => number = Math.random) {
    if (entries.length === 0) {
      throw new Error('VocabularySelector requires a non-empty vocabulary pool');
    }
    this.#entries = entries;
    this.#random = random;
  }

  next(): VocabularyEntry {
    const candidates =
      this.#entries.length > 1 && this.#lastId !== null
        ? this.#entries.filter((entry) => entry.id !== this.#lastId)
        : this.#entries;
    const index = Math.min(Math.floor(this.#random() * candidates.length), candidates.length - 1);
    const entry = candidates[index];
    this.#lastId = entry.id;
    return entry;
  }

  reset(): void {
    this.#lastId = null;
  }
}
