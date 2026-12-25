import { GAME_CONFIG } from '../config/gameConfig';
import { isNonLetterCharacterKey, keyCodeForLetter, letterFromKeyCode } from '../logic/keyInput';
import { calculateAccuracy, calculateWordScore } from '../logic/scoring';
import type { GameEventMap } from '../types/events';
import type { GameConfig, GameResult, GameStatus } from '../types/game';
import type { KeyCode } from '../types/keys';
import { VocabularySelector } from '../vocabulary/VocabularySelector';
import type { VocabularyEntry } from '../vocabulary/types';
import { Emitter, type Listener } from '../../utils/emitter';

export class GameController {
  readonly #events = new Emitter<GameEventMap>();
  readonly #random: () => number;
  readonly #pressed = new Set<KeyCode>();
  #config: GameConfig;
  #selector: VocabularySelector;

  #status: GameStatus = 'idle';
  #score = 0;
  #hits = 0;
  #misses = 0;
  #wordsCompleted = 0;
  #elapsedMs = 0;
  #challenge: VocabularyEntry | null = null;
  #typedLength = 0;
  #target: KeyCode | null = null;

  constructor(config: GameConfig = GAME_CONFIG, random: () => number = Math.random) {
    this.#config = config;
    this.#random = random;
    this.#selector = new VocabularySelector(config.vocabulary, random);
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

  get wordsCompleted(): number {
    return this.#wordsCompleted;
  }

  get elapsedMs(): number {
    return this.#elapsedMs;
  }

  get durationMs(): number {
    return this.#config.durationMs;
  }

  get challenge(): VocabularyEntry | null {
    return this.#challenge;
  }

  get typedLength(): number {
    return this.#typedLength;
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
      this.#selector = new VocabularySelector(config.vocabulary, this.#random);
    } else {
      this.#selector.reset();
    }

    this.#score = 0;
    this.#hits = 0;
    this.#misses = 0;
    this.#wordsCompleted = 0;
    this.#elapsedMs = 0;
    this.#typedLength = 0;

    this.#events.emit('game:start', { durationMs: this.#config.durationMs });
    this.#emitScore(0);
    this.#emitTime();
    this.#setStatus('playing');
    this.#loadNextChallenge();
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
    this.#typedLength = 0;
    const previous = this.#challenge;
    this.#challenge = null;
    this.#events.emit('challenge:change', { challenge: null, previous });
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

    if (this.#status === 'playing') this.#evaluateKey(code, timestamp);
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
      wordsCompleted: this.#wordsCompleted,
      elapsedMs: this.#elapsedMs,
      durationMs: this.#config.durationMs,
    };
  }

  destroy(): void {
    this.#events.clear();
    this.#pressed.clear();
  }

  #evaluateKey(code: KeyCode, timestamp: number): void {
    const challenge = this.#challenge;
    if (!challenge) return;

    if (code === 'Backspace') {
      this.#handleBackspace();
      return;
    }

    const letter = letterFromKeyCode(code);
    if (letter !== null) {
      this.#handleLetter(code, letter, challenge, timestamp);
      return;
    }

    if (isNonLetterCharacterKey(code)) {
      this.#events.emit('input:result', {
        code,
        expected: this.#expectedKeyCode(),
        correct: false,
        timestamp,
      });
      this.#misses += 1;
      this.#emitScore(0);
    }
    // Other layout keys (Shift, Enter, Tab, modifiers, …) are ignored for gameplay.
  }

  #handleLetter(
    code: KeyCode,
    letter: string,
    challenge: VocabularyEntry,
    timestamp: number,
  ): void {
    const expectedLetter = challenge.word[this.#typedLength];
    if (expectedLetter === undefined) return;

    const expectedKey = keyCodeForLetter(expectedLetter);
    const correct = letter === expectedLetter;
    this.#events.emit('input:result', { code, expected: expectedKey, correct, timestamp });

    if (!correct) {
      this.#misses += 1;
      this.#emitScore(0);
      return;
    }

    this.#hits += 1;
    this.#typedLength += 1;
    this.#emitProgress();

    if (this.#typedLength >= challenge.word.length) {
      const points = calculateWordScore(challenge.word.length, this.#config.pointsPerLetter);
      this.#score += points;
      this.#wordsCompleted += 1;
      this.#emitScore(points);
      this.#events.emit('word:complete', {
        challenge,
        points,
        score: this.#score,
        wordsCompleted: this.#wordsCompleted,
      });
      this.#loadNextChallenge();
      return;
    }

    this.#emitScore(0);
    this.#setTarget(this.#expectedKeyCode());
  }

  #handleBackspace(): void {
    if (this.#typedLength === 0) return;
    this.#typedLength -= 1;
    this.#emitProgress();
    this.#setTarget(this.#expectedKeyCode());
  }

  #loadNextChallenge(): void {
    const previous = this.#challenge;
    const next = this.#selector.next();
    this.#challenge = next;
    this.#typedLength = 0;
    this.#events.emit('challenge:change', { challenge: next, previous });
    this.#emitProgress();
    this.#setTarget(this.#expectedKeyCode());
  }

  #expectedKeyCode(): KeyCode | null {
    const challenge = this.#challenge;
    if (!challenge || this.#typedLength >= challenge.word.length) return null;
    return keyCodeForLetter(challenge.word[this.#typedLength]);
  }

  #emitProgress(): void {
    const challenge = this.#challenge;
    if (!challenge) return;
    this.#events.emit('challenge:progress', {
      typedLength: this.#typedLength,
      wordLength: challenge.word.length,
    });
  }

  #emitScore(delta: number): void {
    this.#events.emit('score:change', {
      score: this.#score,
      delta,
      hits: this.#hits,
      misses: this.#misses,
      accuracy: calculateAccuracy(this.#hits, this.#misses),
      wordsCompleted: this.#wordsCompleted,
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
