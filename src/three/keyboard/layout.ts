import type { KeyDefinition, KeyRow } from '../../game/types/keys';

export const KEYBOARD_UNIT = 0.62;
export const KEYBOARD_GAP = 0.06;

export const KEYCAP_HEIGHT = 0.3;
export const KEYCAP_RADIUS = 0.08;
export const KEYCAP_TAPER = 0.86;
export const KEYCAP_DISH = 0.016;
export const KEYCAP_TRAVEL = 0.065;

// Case stack, measured from the key deck top surface (y = 0).
export const DECK_PADDING = 0.14;
export const DECK_HEIGHT = 0.09;
export const DECK_TOP_Y = 0;

export const CASE_PADDING = 0.4;
export const CASE_HEIGHT = 0.42;
export const CASE_TOP_Y = 0.02;

export const PLINTH_PADDING = 0.46;
export const PLINTH_HEIGHT = 0.08;
export const PLINTH_TOP_OVERLAP = 0.03;

const CASE_BOTTOM_Y = CASE_TOP_Y - CASE_HEIGHT;
const PLINTH_BOTTOM_Y = CASE_BOTTOM_Y + PLINTH_TOP_OVERLAP - PLINTH_HEIGHT;
export const KEYBOARD_FLOOR_Y = PLINTH_BOTTOM_Y - 0.005;

export interface KeyPlacement {
  readonly key: KeyDefinition;
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
}

export function computeKeyPlacements(
  layout: readonly KeyRow[],
  unit: number = KEYBOARD_UNIT,
): KeyPlacement[] {
  const placements: KeyPlacement[] = [];
  const depth = unit;

  layout.forEach((row, rowIndex) => {
    const rowWidth = row.reduce((sum, key) => sum + key.width, 0);
    let cursor = (-rowWidth / 2) * unit;
    const z = (rowIndex - (layout.length - 1) / 2) * unit;

    for (const key of row) {
      const width = key.width * unit;
      placements.push({ key, x: cursor + width / 2, z, width, depth });
      cursor += width;
    }
  });

  return placements;
}

export interface KeyboardWorldSize {
  readonly width: number;
  readonly depth: number;
}

export function getKeyboardWorldSize(
  layout: readonly KeyRow[],
  unit: number = KEYBOARD_UNIT,
): KeyboardWorldSize {
  const columns = Math.max(
    ...layout.map((row) => row.reduce((sum, key) => sum + key.width, 0)),
  );
  return { width: columns * unit, depth: layout.length * unit };
}
