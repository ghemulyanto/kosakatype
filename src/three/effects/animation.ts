export function damp(current: number, target: number, lambda: number, delta: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * delta));
}

export interface SpringState {
  value: number;
  velocity: number;
}

export function stepSpring(
  state: SpringState,
  target: number,
  stiffness: number,
  damping: number,
  delta: number,
): void {
  const steps = Math.max(1, Math.ceil(delta / (1 / 120)));
  const step = delta / steps;
  for (let i = 0; i < steps; i += 1) {
    const force = -stiffness * (state.value - target) - damping * state.velocity;
    state.velocity += force * step;
    state.value += state.velocity * step;
  }
}
