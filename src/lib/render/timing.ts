/**
 * Maps 0–1 progress to a word index using character-length weights.
 * Longer words (and Arabic with diacritics) hold the highlight longer than
 * short particles — better than linear-by-count, still approximate.
 */
export function activeWordIndex(words: string[], progress: number): number {
  if (!words.length) return -1;
  const clamped = Math.min(1, Math.max(0, progress));
  if (clamped >= 1) return words.length - 1;

  const weights = words.map((word) => Math.max(1, [...word].length));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let cursor = clamped * total;

  for (let index = 0; index < weights.length; index++) {
    cursor -= weights[index];
    if (cursor < 0) return index;
  }
  return words.length - 1;
}
