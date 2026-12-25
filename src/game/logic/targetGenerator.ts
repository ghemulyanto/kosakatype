import type { KeyCode } from '../types/keys';

export class TargetGenerator {
  readonly #pool: readonly KeyCode[];
  readonly #random: () => number;
  #last: KeyCode | null = null;

  constructor(pool: readonly KeyCode[], random: () => number = Math.random) {
    if (pool.length === 0) throw new Error('TargetGenerator requires a non-empty key pool');
    this.#pool = pool;
    this.#random = random;
  }

  next(): KeyCode {
    const candidates =
      this.#pool.length > 1 && this.#last !== null
        ? this.#pool.filter((code) => code !== this.#last)
        : this.#pool;
    const index = Math.floor(this.#random() * candidates.length);
    const code = candidates[Math.min(index, candidates.length - 1)];
    this.#last = code;
    return code;
  }

  reset(): void {
    this.#last = null;
  }
}
