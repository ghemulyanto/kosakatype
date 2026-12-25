export function calculateAccuracy(hits: number, misses: number): number {
  const total = hits + misses;
  return total === 0 ? 1 : hits / total;
}

export function calculateWordScore(wordLength: number, pointsPerLetter: number): number {
  return Math.max(0, Math.floor(wordLength)) * Math.max(0, pointsPerLetter);
}
