import { describe, expect, it } from 'vitest';
import type { GameConfig, GameResult, InputResult } from '../types/game';
import type { VocabularyEntry } from '../vocabulary/types';
import { GameController } from './GameController';

const VOCABULARY: readonly VocabularyEntry[] = [
  { id: 'en-cat', word: 'cat', meaning: 'kucing', category: 'Animals', difficulty: 'easy' },
  { id: 'en-dog', word: 'dog', meaning: 'anjing', category: 'Animals', difficulty: 'easy' },
  { id: 'en-bird', word: 'bird', meaning: 'burung', category: 'Animals', difficulty: 'easy' },
];

const CONFIG: GameConfig = {
  durationMs: 1000,
  pointsPerLetter: 10,
  vocabulary: VOCABULARY,
};

function codeFor(letter: string): string {
  return `Key${letter.toUpperCase()}`;
}

function press(controller: GameController, code: string): void {
  controller.handleKeyDown(code);
  controller.handleKeyUp(code);
}

function typeWord(controller: GameController, word: string): void {
  for (const letter of word) press(controller, codeFor(letter));
}

function createController(config: GameConfig = CONFIG): GameController {
  return new GameController(config, () => 0);
}

function collectEvents(controller: GameController) {
  const inputResults: InputResult[] = [];
  const challenges: (VocabularyEntry | null)[] = [];
  const progress: { typedLength: number; wordLength: number }[] = [];
  const wordCompletes: {
    challenge: VocabularyEntry;
    points: number;
    score: number;
    wordsCompleted: number;
  }[] = [];
  const scoreChanges: {
    score: number;
    delta: number;
    hits: number;
    misses: number;
    accuracy: number;
    wordsCompleted: number;
  }[] = [];
  const targets: (string | null)[] = [];
  const results: GameResult[] = [];

  controller.on('input:result', (payload) => inputResults.push(payload));
  controller.on('challenge:change', ({ challenge }) => challenges.push(challenge));
  controller.on('challenge:progress', (payload) => progress.push(payload));
  controller.on('word:complete', (payload) => wordCompletes.push(payload));
  controller.on('score:change', (payload) => scoreChanges.push(payload));
  controller.on('target:change', ({ code }) => targets.push(code));
  controller.on('game:over', (payload) => results.push(payload));

  return { inputResults, challenges, progress, wordCompletes, scoreChanges, targets, results };
}

describe('GameController — vocabulary round lifecycle', () => {
  it('starts a round with the first challenge, meaning, progress and expected target key', () => {
    const controller = createController();
    const events = collectEvents(controller);

    controller.start();

    expect(controller.status).toBe('playing');
    expect(controller.challenge).toEqual(VOCABULARY[0]);
    expect(controller.challenge?.meaning).toBe('kucing');
    expect(controller.typedLength).toBe(0);
    expect(controller.target).toBe('KeyC');
    expect(events.challenges).toEqual([VOCABULARY[0]]);
    expect(events.progress).toEqual([{ typedLength: 0, wordLength: 3 }]);
    expect(events.targets).toEqual(['KeyC']);
    expect(events.scoreChanges[0]).toMatchObject({
      score: 0,
      delta: 0,
      hits: 0,
      misses: 0,
      wordsCompleted: 0,
    });
  });

  it('advances on correct characters and scores a completed word once', () => {
    const controller = createController();
    const events = collectEvents(controller);
    controller.start();

    press(controller, 'KeyC');
    expect(controller.typedLength).toBe(1);
    expect(controller.target).toBe('KeyA');
    expect(controller.hits).toBe(1);
    expect(controller.score).toBe(0);
    expect(events.inputResults.at(-1)).toMatchObject({
      code: 'KeyC',
      expected: 'KeyC',
      correct: true,
    });
    expect(events.progress.at(-1)).toEqual({ typedLength: 1, wordLength: 3 });

    press(controller, 'KeyA');
    press(controller, 'KeyT');

    expect(controller.score).toBe(30);
    expect(controller.wordsCompleted).toBe(1);
    expect(controller.hits).toBe(3);
    expect(controller.challenge?.word).toBe('dog');
    expect(controller.typedLength).toBe(0);
    expect(controller.target).toBe('KeyD');
    expect(events.wordCompletes).toHaveLength(1);
    expect(events.wordCompletes[0]).toMatchObject({
      challenge: VOCABULARY[0],
      points: 30,
      score: 30,
      wordsCompleted: 1,
    });
    expect(events.challenges.map((entry) => entry?.word)).toEqual(['cat', 'dog']);
    expect(events.targets).toEqual(['KeyC', 'KeyA', 'KeyT', 'KeyD']);
    expect(events.scoreChanges.at(-1)).toMatchObject({ score: 30, delta: 30, wordsCompleted: 1 });
  });

  it('does not advance, score or change the target on a wrong letter', () => {
    const controller = createController();
    const events = collectEvents(controller);
    controller.start();

    press(controller, 'KeyA');

    expect(controller.typedLength).toBe(0);
    expect(controller.hits).toBe(0);
    expect(controller.misses).toBe(1);
    expect(controller.score).toBe(0);
    expect(controller.target).toBe('KeyC');
    expect(controller.challenge?.word).toBe('cat');
    expect(events.inputResults).toHaveLength(1);
    expect(events.inputResults[0]).toMatchObject({
      code: 'KeyA',
      expected: 'KeyC',
      correct: false,
    });
    expect(events.progress).toHaveLength(1);
    expect(events.scoreChanges.at(-1)).toMatchObject({
      score: 0,
      hits: 0,
      misses: 1,
      accuracy: 0,
    });
  });

  it('never awards duplicate points for the same challenge', () => {
    const controller = createController();
    controller.start();
    typeWord(controller, 'cat');
    expect(controller.score).toBe(30);

    press(controller, 'KeyD');
    expect(controller.typedLength).toBe(1);
    expect(controller.score).toBe(30);

    press(controller, 'KeyO');
    press(controller, 'KeyG');
    expect(controller.score).toBe(60);
    expect(controller.wordsCompleted).toBe(2);

    press(controller, 'KeyC');
    expect(controller.score).toBe(60);
    expect(controller.typedLength).toBe(1);
    expect(controller.challenge?.word).toBe('cat');
  });

  it('supports Backspace to correct progress without affecting accuracy', () => {
    const controller = createController();
    const events = collectEvents(controller);
    controller.start();

    press(controller, 'KeyC');
    press(controller, 'KeyA');
    expect(controller.typedLength).toBe(2);
    expect(controller.target).toBe('KeyT');

    press(controller, 'Backspace');
    expect(controller.typedLength).toBe(1);
    expect(controller.target).toBe('KeyA');
    expect(controller.hits).toBe(2);
    expect(controller.misses).toBe(0);

    press(controller, 'Backspace');
    expect(controller.typedLength).toBe(0);
    expect(controller.target).toBe('KeyC');

    const progressCount = events.progress.length;
    const targetCount = events.targets.length;
    press(controller, 'Backspace');
    expect(controller.typedLength).toBe(0);
    expect(events.progress).toHaveLength(progressCount);
    expect(events.targets).toHaveLength(targetCount);

    typeWord(controller, 'cat');
    expect(controller.score).toBe(30);
    expect(controller.getResult().accuracy).toBe(1);
  });

  it('keeps misses counted across a correction', () => {
    const controller = createController();
    controller.start();

    press(controller, 'KeyC');
    press(controller, 'KeyX');
    press(controller, 'Backspace');

    expect(controller.typedLength).toBe(0);
    expect(controller.hits).toBe(1);
    expect(controller.misses).toBe(1);
    expect(controller.getResult().accuracy).toBe(0.5);
  });

  it('ignores control keys and counts non-letter character keys as misses', () => {
    const controller = createController();
    const events = collectEvents(controller);
    controller.start();

    for (const code of ['ShiftLeft', 'Enter', 'Tab', 'ControlLeft', 'AltLeft', 'CapsLock']) {
      press(controller, code);
    }
    expect(controller.typedLength).toBe(0);
    expect(controller.hits).toBe(0);
    expect(controller.misses).toBe(0);
    expect(events.inputResults).toHaveLength(0);

    press(controller, 'Digit1');
    press(controller, 'Space');
    expect(controller.misses).toBe(2);
    expect(controller.typedLength).toBe(0);
    expect(controller.target).toBe('KeyC');
    expect(events.inputResults).toHaveLength(2);
    expect(events.inputResults[0]).toMatchObject({
      code: 'Digit1',
      expected: 'KeyC',
      correct: false,
    });

    press(controller, 'KeyC');
    expect(controller.hits).toBe(1);
    expect(controller.typedLength).toBe(1);
  });

  it('freezes gameplay and the timer while paused and resumes cleanly', () => {
    const controller = createController();
    const events = collectEvents(controller);
    controller.start();
    press(controller, 'KeyC');

    press(controller, 'Escape');
    expect(controller.status).toBe('paused');

    const inputCount = events.inputResults.length;
    press(controller, 'KeyA');
    expect(controller.typedLength).toBe(1);
    expect(controller.hits).toBe(1);
    expect(events.inputResults).toHaveLength(inputCount);

    controller.tick(500);
    expect(controller.elapsedMs).toBe(0);

    press(controller, 'Escape');
    expect(controller.status).toBe('playing');

    controller.tick(400);
    expect(controller.elapsedMs).toBe(400);

    press(controller, 'KeyA');
    expect(controller.typedLength).toBe(2);
    expect(controller.hits).toBe(2);
  });

  it('ends at the time limit with words completed and character accuracy', () => {
    const controller = createController();
    const events = collectEvents(controller);
    controller.start();
    typeWord(controller, 'cat');
    press(controller, 'KeyZ');

    controller.tick(600);
    expect(controller.status).toBe('playing');
    expect(controller.elapsedMs).toBe(600);

    controller.tick(500);
    expect(controller.status).toBe('gameover');
    expect(controller.elapsedMs).toBe(1000);
    expect(events.results).toHaveLength(1);
    expect(events.results[0]).toEqual({
      score: 30,
      hits: 3,
      misses: 1,
      accuracy: 0.75,
      wordsCompleted: 1,
      elapsedMs: 1000,
      durationMs: 1000,
    });

    press(controller, 'KeyD');
    expect(controller.typedLength).toBe(0);
    expect(controller.score).toBe(30);
  });

  it('returns to idle and clears the active challenge on reset', () => {
    const controller = createController();
    const events = collectEvents(controller);
    controller.start();
    press(controller, 'KeyC');

    controller.reset();

    expect(controller.status).toBe('idle');
    expect(controller.challenge).toBeNull();
    expect(controller.target).toBeNull();
    expect(controller.typedLength).toBe(0);
    expect(events.challenges.at(-1)).toBeNull();
    expect(events.targets.at(-1)).toBeNull();
  });

  it('accepts a new round config with different vocabulary and scoring', () => {
    const controller = createController();
    controller.start();
    controller.reset();

    const custom: GameConfig = {
      durationMs: 500,
      pointsPerLetter: 25,
      vocabulary: [{ id: 'en-elephant', word: 'elephant', meaning: 'gajah', difficulty: 'hard' }],
    };
    controller.start(custom);

    expect(controller.durationMs).toBe(500);
    expect(controller.challenge?.word).toBe('elephant');
    expect(controller.target).toBe('KeyE');

    typeWord(controller, 'elephant');
    expect(controller.score).toBe(200);
    expect(controller.wordsCompleted).toBe(1);
    expect(controller.getResult().accuracy).toBe(1);
  });
});
