import { SoundEngine } from '../audio/SoundEngine';
import type { GameController } from '../game/engine/GameController';

const STORAGE_KEY = 'kosakatype:muted';
const LEGACY_STORAGE_KEY = 'hotkeys:muted';

function readMuted(): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    const current = localStorage.getItem(STORAGE_KEY);
    if (current !== null) return current === '1';
    return localStorage.getItem(LEGACY_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function persistMuted(muted: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEY, muted ? '1' : '0');
    localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // Storage can be unavailable in private browsing contexts.
  }
}

export class SoundStore {
  muted = $state<boolean>(readMuted());
  readonly #engine = new SoundEngine();
  #unsubscribers: (() => void)[] = [];

  constructor() {
    this.#engine.setMuted(this.muted);
  }

  toggle(): void {
    this.setMuted(!this.muted);
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.#engine.setMuted(muted);
    persistMuted(muted);
    if (!muted) this.#engine.unlock();
  }

  unlock(): void {
    this.#engine.unlock();
  }

  connect(controller: GameController): void {
    this.disconnect();
    this.#unsubscribers = [
      controller.on('key:down', () => this.#engine.playKeyDown()),
      controller.on('input:result', ({ correct }) => {
        if (correct) this.#engine.playCorrect();
        else this.#engine.playMiss();
      }),
      controller.on('game:start', () => this.#engine.playGameStart()),
      controller.on('game:over', () => this.#engine.playGameOver()),
    ];
  }

  disconnect(): void {
    for (const unsubscribe of this.#unsubscribers) unsubscribe();
    this.#unsubscribers = [];
  }

  destroy(): void {
    this.disconnect();
    this.#engine.dispose();
  }
}
