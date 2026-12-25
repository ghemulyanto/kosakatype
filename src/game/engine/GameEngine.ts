import { GAME_CONFIG } from '../config/gameConfig';
import { InputManager } from '../input/InputManager';
import type { GameConfig } from '../types/game';
import { GameController } from './GameController';

const TICK_INTERVAL_MS = 100;

export class GameEngine {
  readonly controller: GameController;
  readonly input: InputManager;
  #tickTimer: ReturnType<typeof setInterval> | null = null;
  #lastTick = 0;
  readonly #unsubscribers: (() => void)[] = [];

  constructor(config: GameConfig = GAME_CONFIG) {
    this.controller = new GameController(config);
    this.input = new InputManager();

    this.#unsubscribers.push(
      this.input.onKeyDown((code) => this.controller.handleKeyDown(code)),
      this.input.onKeyUp((code) => this.controller.handleKeyUp(code)),
      this.controller.on('state:change', ({ status }) => {
        if (status === 'playing') this.#lastTick = performance.now();
      }),
    );
  }

  start(): void {
    if (this.#tickTimer !== null) return;
    this.input.attach();
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.#handleVisibilityChange);
    }
    this.#lastTick = performance.now();
    this.#tickTimer = setInterval(() => {
      const now = performance.now();
      this.controller.tick(now - this.#lastTick);
      this.#lastTick = now;
    }, TICK_INTERVAL_MS);
  }

  stop(): void {
    if (this.#tickTimer !== null) {
      clearInterval(this.#tickTimer);
      this.#tickTimer = null;
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.#handleVisibilityChange);
    }
    this.input.detach();
  }

  destroy(): void {
    this.stop();
    for (const unsubscribe of this.#unsubscribers) unsubscribe();
    this.#unsubscribers.length = 0;
    this.input.dispose();
    this.controller.destroy();
  }

  readonly #handleVisibilityChange = (): void => {
    if (document.visibilityState === 'hidden') this.controller.pause();
  };
}
