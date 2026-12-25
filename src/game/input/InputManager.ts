import type { KeyCode } from '../types/keys';
import {
  isActivationOnControl,
  isDialogTabNavigation,
  isEditableTarget,
  normalizeKeyCode,
} from './normalize';

export type KeyListener = (code: KeyCode) => void;

export class InputManager {
  #target: Window | null = null;
  readonly #pressed = new Set<KeyCode>();
  readonly #keyDownListeners = new Set<KeyListener>();
  readonly #keyUpListeners = new Set<KeyListener>();

  get attached(): boolean {
    return this.#target !== null;
  }

  attach(target: Window = window): void {
    if (this.#target === target) return;
    this.detach();
    this.#target = target;
    target.addEventListener('keydown', this.#onKeyDown);
    target.addEventListener('keyup', this.#onKeyUp);
    target.addEventListener('blur', this.#onBlur);
  }

  detach(): void {
    const target = this.#target;
    if (!target) return;
    target.removeEventListener('keydown', this.#onKeyDown);
    target.removeEventListener('keyup', this.#onKeyUp);
    target.removeEventListener('blur', this.#onBlur);
    this.#target = null;
    this.#releaseAll();
  }

  onKeyDown(listener: KeyListener): () => void {
    this.#keyDownListeners.add(listener);
    return () => this.#keyDownListeners.delete(listener);
  }

  onKeyUp(listener: KeyListener): () => void {
    this.#keyUpListeners.add(listener);
    return () => this.#keyUpListeners.delete(listener);
  }

  dispose(): void {
    this.detach();
    this.#keyDownListeners.clear();
    this.#keyUpListeners.clear();
  }

  #releaseAll(): void {
    for (const code of this.#pressed) {
      for (const listener of this.#keyUpListeners) listener(code);
    }
    this.#pressed.clear();
  }

  readonly #onKeyDown = (event: KeyboardEvent): void => {
    if (isEditableTarget(event.target)) return;
    if (isActivationOnControl(event) || isDialogTabNavigation(event)) return;
    const code = normalizeKeyCode(event);
    if (!code || this.#pressed.has(code)) return;
    event.preventDefault();
    this.#pressed.add(code);
    for (const listener of this.#keyDownListeners) listener(code);
  };

  readonly #onKeyUp = (event: KeyboardEvent): void => {
    const code = event.code;
    if (!this.#pressed.has(code)) return;
    this.#pressed.delete(code);
    for (const listener of this.#keyUpListeners) listener(code);
  };

  readonly #onBlur = (): void => {
    this.#releaseAll();
  };
}
