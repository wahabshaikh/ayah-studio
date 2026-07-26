import { getSurah } from "./catalog";
import { rangesForJuz, type SurahRange } from "./juzs";

export interface ScopeInput {
  scopeMode: "range" | "surah" | "juz";
  surah: number;
  from: number;
  to: number;
  juz: number;
}

/** Resolves the project scope into one or more single-surah fetch ranges. */
export function scopeRanges(doc: ScopeInput): SurahRange[] {
  if (doc.scopeMode === "juz") return rangesForJuz(doc.juz);
  if (doc.scopeMode === "surah") {
    const surah = getSurah(doc.surah);
    return [{ surah: surah.number, from: 1, to: surah.numberOfAyahs }];
  }
  return [{ surah: doc.surah, from: doc.from, to: doc.to }];
}

export type BatchSplit = "per-ayah" | "per-2" | "per-5" | "per-surah" | "per-juz";

/**
 * Groups a flat verse list into batch items according to the split mode.
 * Per-juz produces a single group covering the whole loaded scope.
 */
export function groupVersesForBatch<T extends { surah: number; ayah: number; juz: number }>(
  verses: T[],
  split: BatchSplit,
): T[][] {
  if (!verses.length) return [];

  if (split === "per-juz") {
    return [verses];
  }

  if (split === "per-surah") {
    const groups: T[][] = [];
    let current: T[] = [];
    let currentSurah = -1;
    for (const verse of verses) {
      if (verse.surah !== currentSurah) {
        if (current.length) groups.push(current);
        current = [verse];
        currentSurah = verse.surah;
      } else {
        current.push(verse);
      }
    }
    if (current.length) groups.push(current);
    return groups;
  }

  const size = split === "per-ayah" ? 1 : split === "per-2" ? 2 : 5;
  const chunks: T[][] = [];
  for (let i = 0; i < verses.length; i += size) {
    chunks.push(verses.slice(i, i + size));
  }
  return chunks;
}
