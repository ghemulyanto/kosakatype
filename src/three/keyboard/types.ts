import type { KeyCode } from '../../game/types/keys';

export type KeyFeedback = 'correct' | 'wrong';

export interface KeycapHandle {
  readonly code: KeyCode;
  press(): void;
  release(): void;
  setTarget(active: boolean): void;
  flash(kind: KeyFeedback): void;
  update(deltaSeconds: number): void;
}
