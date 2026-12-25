import { isLayoutKey } from '../config/keyboardLayout';
import type { KeyCode } from '../types/keys';

const ACTIVATION_CODES = new Set(['Enter', 'NumpadEnter', 'Space']);
const CONTROL_SELECTOR = 'button, a[href], summary, [role="button"]';

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tagName = target.tagName;
  return tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT';
}

export function isActivationOnControl(event: KeyboardEvent): boolean {
  if (!ACTIVATION_CODES.has(event.code)) return false;
  const target = event.target;
  return target instanceof HTMLElement && target.closest(CONTROL_SELECTOR) !== null;
}

export function isDialogTabNavigation(event: KeyboardEvent): boolean {
  if (event.code !== 'Tab') return false;
  const target = event.target;
  return target instanceof HTMLElement && target.closest('[role="dialog"]') !== null;
}

export function normalizeKeyCode(event: KeyboardEvent): KeyCode | null {
  if (event.repeat) return null;
  if (event.ctrlKey || event.metaKey || event.altKey) return null;
  return isLayoutKey(event.code) ? event.code : null;
}
