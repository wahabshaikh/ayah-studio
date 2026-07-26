import type { AnalyticsEvent } from "./analytics-events";

/**
 * Pure reducers over the event log. Kept out of the client-only `analytics`
 * module so the summarisation logic can run — and be checked — anywhere.
 */
export interface Insights {
  totalExports: number;
  totalAyahsCovered: number;
  /** Distinct surah:ayah references exported — the spec's reach proxy. */
  versesCovered: number;
  languages: string[];
  topVerses: { ref: string; count: number }[];
  topLanguages: { language: string; count: number }[];
  batchesStarted: number;
  batchesCompleted: number;
  batchItemsFailed: number;
  /** Batch completions as a share of batches started. */
  batchCompletionRate: number | null;
  kitsCreated: number;
  kitReuses: number;
  installed: boolean;
  firstExportAt: number | null;
  lastExportAt: number | null;
  /** Exports per ISO week, oldest first — the weekly creation rate KPI. */
  weekly: { week: string; exports: number }[];
}

function isoWeek(timestamp: number): string {
  const date = new Date(timestamp);
  // Shift to the Thursday of this week, which fixes the ISO week-year.
  const target = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()),
  );
  const day = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const week = Math.ceil(
    ((target.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7,
  );
  return `${target.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

function rank(counts: Map<string, number>, limit: number) {
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([key, count]) => ({ key, count }));
}

export function summarise(events: AnalyticsEvent[]): Insights {
  const exports = events.filter((e) => e.name === "video_export_completed");

  const verseCounts = new Map<string, number>();
  const languageCounts = new Map<string, number>();
  let totalAyahs = 0;

  for (const event of exports) {
    const ref = String(event.props?.verseRef ?? "");
    if (ref) verseCounts.set(ref, (verseCounts.get(ref) ?? 0) + 1);

    const languages = String(event.props?.languages ?? "")
      .split("-")
      .filter(Boolean);
    for (const language of languages) {
      languageCounts.set(language, (languageCounts.get(language) ?? 0) + 1);
    }

    totalAyahs += Number(event.props?.ayahCount ?? 0);
  }

  const weeks = new Map<string, number>();
  for (const event of exports) {
    const week = isoWeek(event.at);
    weeks.set(week, (weeks.get(week) ?? 0) + 1);
  }

  const batchesStarted = events.filter((e) => e.name === "batch_started").length;
  const batchesCompleted = events.filter(
    (e) => e.name === "batch_completed",
  ).length;

  return {
    totalExports: exports.length,
    totalAyahsCovered: totalAyahs,
    versesCovered: verseCounts.size,
    languages: [...languageCounts.keys()].sort(),
    topVerses: rank(verseCounts, 8).map(({ key, count }) => ({
      ref: key,
      count,
    })),
    topLanguages: rank(languageCounts, 8).map(({ key, count }) => ({
      language: key,
      count,
    })),
    batchesStarted,
    batchesCompleted,
    batchItemsFailed: events.filter((e) => e.name === "batch_item_failed").length,
    batchCompletionRate: batchesStarted
      ? batchesCompleted / batchesStarted
      : null,
    kitsCreated: events.filter((e) => e.name === "brand_kit_created").length,
    kitReuses: events.filter((e) => e.name === "brand_kit_reused").length,
    installed: events.some((e) => e.name === "pwa_installed"),
    firstExportAt: exports[0]?.at ?? null,
    lastExportAt: exports.at(-1)?.at ?? null,
    weekly: [...weeks.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([week, count]) => ({ week, exports: count })),
  };
}
