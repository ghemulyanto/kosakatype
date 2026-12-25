export type KeyCode = string;

export interface KeyDefinition {
  readonly code: KeyCode;
  readonly label: string;
  readonly width: number;
}

export type KeyRow = readonly KeyDefinition[];
