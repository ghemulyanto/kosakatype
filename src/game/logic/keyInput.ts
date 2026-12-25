const LETTER_CODE_PATTERN = /^Key([A-Z])$/;
const DIGIT_CODE_PATTERN = /^Digit[0-9]$/;

// Keys that type a character which can never match a lowercase a–z vocabulary word.
const NON_LETTER_CHARACTER_CODES = new Set([
  'Minus',
  'Equal',
  'BracketLeft',
  'BracketRight',
  'Backslash',
  'Semicolon',
  'Quote',
  'Comma',
  'Period',
  'Slash',
  'Space',
]);

export function letterFromKeyCode(code: string): string | null {
  const match = LETTER_CODE_PATTERN.exec(code);
  return match ? match[1].toLowerCase() : null;
}

export function isNonLetterCharacterKey(code: string): boolean {
  return DIGIT_CODE_PATTERN.test(code) || NON_LETTER_CHARACTER_CODES.has(code);
}

export function keyCodeForLetter(letter: string): string {
  return `Key${letter.toUpperCase()}`;
}
