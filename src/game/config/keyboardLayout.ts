import type { KeyCode, KeyDefinition, KeyRow } from '../types/keys';

function key(code: KeyCode, label: string, width = 1): KeyDefinition {
  return { code, label, width };
}

// 60% ANSI layout. Widths are measured in key units (1u = one standard key).
export const KEYBOARD_LAYOUT: readonly KeyRow[] = [
  [
    key('Escape', 'Esc'),
    key('Digit1', '1'),
    key('Digit2', '2'),
    key('Digit3', '3'),
    key('Digit4', '4'),
    key('Digit5', '5'),
    key('Digit6', '6'),
    key('Digit7', '7'),
    key('Digit8', '8'),
    key('Digit9', '9'),
    key('Digit0', '0'),
    key('Minus', '-'),
    key('Equal', '='),
    key('Backspace', 'Backspace', 2),
  ],
  [
    key('Tab', 'Tab', 1.5),
    key('KeyQ', 'Q'),
    key('KeyW', 'W'),
    key('KeyE', 'E'),
    key('KeyR', 'R'),
    key('KeyT', 'T'),
    key('KeyY', 'Y'),
    key('KeyU', 'U'),
    key('KeyI', 'I'),
    key('KeyO', 'O'),
    key('KeyP', 'P'),
    key('BracketLeft', '['),
    key('BracketRight', ']'),
    key('Backslash', '\\', 1.5),
  ],
  [
    key('CapsLock', 'Caps', 1.75),
    key('KeyA', 'A'),
    key('KeyS', 'S'),
    key('KeyD', 'D'),
    key('KeyF', 'F'),
    key('KeyG', 'G'),
    key('KeyH', 'H'),
    key('KeyJ', 'J'),
    key('KeyK', 'K'),
    key('KeyL', 'L'),
    key('Semicolon', ';'),
    key('Quote', "'"),
    key('Enter', 'Enter', 2.25),
  ],
  [
    key('ShiftLeft', 'Shift', 2.25),
    key('KeyZ', 'Z'),
    key('KeyX', 'X'),
    key('KeyC', 'C'),
    key('KeyV', 'V'),
    key('KeyB', 'B'),
    key('KeyN', 'N'),
    key('KeyM', 'M'),
    key('Comma', ','),
    key('Period', '.'),
    key('Slash', '/'),
    key('ShiftRight', 'Shift', 2.75),
  ],
  [
    key('ControlLeft', 'Ctrl', 1.25),
    key('MetaLeft', 'Win', 1.25),
    key('AltLeft', 'Alt', 1.25),
    key('Space', '', 6.25),
    key('AltRight', 'Alt', 1.25),
    key('MetaRight', 'Win', 1.25),
    key('ContextMenu', 'Menu', 1.25),
    key('ControlRight', 'Ctrl', 1.25),
  ],
];

export const KEY_DEFINITIONS: ReadonlyMap<KeyCode, KeyDefinition> = new Map(
  KEYBOARD_LAYOUT.flat().map((definition) => [definition.code, definition]),
);

export function isLayoutKey(code: string): code is KeyCode {
  return KEY_DEFINITIONS.has(code);
}

export function getKeyDefinition(code: KeyCode): KeyDefinition | undefined {
  return KEY_DEFINITIONS.get(code);
}

export function getKeyLabel(code: KeyCode): string {
  return KEY_DEFINITIONS.get(code)?.label ?? code;
}
