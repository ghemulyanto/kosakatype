export function calculateAccuracy(hits: number, misses: number): number {
  const total = hits + misses;
  return total === 0 ? 1 : hits / total;
}
