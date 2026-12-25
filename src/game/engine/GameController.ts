import { GAME_CONFIG } from '../config/gameConfig';
import { calculateAccuracy } from '../logic/scoring';
import { TargetGenerator } from '../logic/targetGenerator';
import type { GameEventMap } from '../types/events';
import type { GameConfig, GameResult, GameStatus } from '../types/game';
import type { KeyCode } from '../types/keys';
import { Emitter, type Listener } from '../../utils/emitter';

export class GameController {
  readonly #events = new Emitter<GameEventMap>();
  readonly #random: () => number;
  readonly #pressed = new Set<KeyCode>();
  #config: GameConfig;
  #targetGenerator: TargetGenerator;

  #status: GameStatus = 'idle';
  #score = 0;
  #hits = 0;
  #misses = 0;
  #elapsedMs = 0;
  #target: KeyCode | null = null;

  constructor(config: GameConfig = GAME_CONFIG, random: () => number = Math.random) {
    this.#config = config;
    this.#random = random;
    this.#targetGenerator = new TargetGenerator(config.keyPool, random);
  }

  get status(): GameStatus {
    return this.#status;
  }

  get score(): number {
    return this.#score;
  }

  get hits(): number {
    return this.#hits;
  }

  get misses(): number {
    return this.#misses;
  }

  get elapsedMs(): number {
    return this.#elapsedMs;
  }

  get durationMs(): number {
    return this.#config.durationMs;
  }

  get target(): KeyCode | null {
    return this.#target;
  }

  on<K extends keyof GameEventMap>(event: K, listener: Listener<GameEventMap[K]>): () => void {
    return this.#events.on(event, listener);
  }

  start(config: GameConfig = this.#config): void {
    if (this.#status === 'playing') return;

    if (config !== this.#config) {
      this.#config = config;
      this.#targetGenerator = new TargetGenerator(config.keyPool, this.#random);
    } else {
      this.#targetGenerator.reset();
    }

    this.#score = 0;
    this.#hits = 0;
    this.#misses = 0;
    this.#elapsedMs = 0;

    this.#events.emit('game:start', { durationMs: this.#config.durationMs });
    this.#emitScore(0);
    this.#emitTime();
    this.#setStatus('playing');
    this.#setTarget(this.#targetGenerator.next());
  }

  pause(): void {
    if (this.#status !== 'playing') return;
    this.#setStatus('paused');
  }

  resume(): void {
    if (this.#status !== 'paused') return;
    this.#setStatus('playing');
  }

  togglePause(): void {
    if (this.#status === 'playing') this.pause();
    else if (this.#status === 'paused') this.resume();
  }

  reset(): void {
    if (this.#status === 'idle') return;
    this.#elapsedMs = 0;
    this.#setTarget(null);
    this.#setStatus('idle');
    this.#emitTime();
  }

  handleKeyDown(code: KeyCode): void {
    if (this.#pressed.has(code)) return;
    this.#pressed.add(code);

    const timestamp = performance.now();
    this.#events.emit('key:down', { code, timestamp });

    if (code === 'Escape') {
      this.togglePause();
      return;
    }

    if (this.#status === 'playing') this.#evaluate(code, timestamp);
  }

  handleKeyUp(code: KeyCode): void {
    if (!this.#pressed.has(code)) return;
    this.#pressed.delete(code);
    this.#events.emit('key:up', { code, timestamp: performance.now() });
  }

  tick(deltaMs: number): void {
    if (this.#status !== 'playing' || deltaMs <= 0) return;

    this.#elapsedMs = Math.min(this.#elapsedMs + deltaMs, this.#config.durationMs);
    this.#emitTime();

    if (this.#elapsedMs >= this.#config.durationMs) this.#end();
  }

  getResult(): GameResult {
    return {
      score: this.#score,
      hits: this.#hits,
      misses: this.#misses,
      accuracy: calculateAccuracy(this.#hits, this.#misses),
      elapsedMs: this.#elapsedMs,
      durationMs: this.#config.durationMs,
    };
  }

  destroy(): void {
    this.#events.clear();
    this.#pressed.clear();
  }

  #evaluate(code: KeyCode, timestamp: number): void {
    const target = this.#target;
    const correct = target !== null && code === target;
    this.#events.emit('input:result', { code, expected: target, correct, timestamp });

    if (!correct || target === null) {
      this.#misses += 1;
      this.#emitScore(0);
      return;
    }

    this.#hits += 1;
    this.#score += this.#config.pointsPerHit;
    this.#emitScore(this.#config.pointsPerHit);
    this.#setTarget(this.#targetGenerator.next(), target);
  }

  #emitScore(delta: number): void {
    this.#events.emit('score:change', {
      score: this.#score,
      delta,
      hits: this.#hits,
      misses: this.#misses,
      accuracy: calculateAccuracy(this.#hits, this.#misses),
    });
  }

  #end(): void {
    this.#setStatus('gameover');
    this.#events.emit('game:over', this.getResult());
  }

  #setStatus(status: GameStatus): void {
    if (this.#status === status) return;
    const previous = this.#status;
    this.#status = status;
    this.#events.emit('state:change', { status, previous });
  }

  #setTarget(code: KeyCode | null, previous: KeyCode | null = this.#target): void {
    this.#target = code;
    this.#events.emit('target:change', { code, previous });
  }

  #emitTime(): void {
    const durationMs = this.#config.durationMs;
    this.#events.emit('time:update', {
      elapsedMs: this.#elapsedMs,
      remainingMs: Math.max(0, durationMs - this.#elapsedMs),
      durationMs,
    });
  }
}
