"use client";

import type { AnalyticsEvent, AnalyticsEventName } from "./analytics-events";
import { eventsIdbAll, eventsIdbAppend, eventsIdbClear } from "./idb";

/**
 * Product instrumentation for the KPIs in the spec.
 *
 * Deliberately on-device only: events are written to IndexedDB and never leave
 * the browser. The spec names PostHog/Amplitude/Mixpanel as the eventual sink,
 * but shipping a third-party tracker would mean sending Qur'an reading habits
 * to a vendor with no consent flow and no privacy policy in place yet. The
 * event names match the spec exactly, so pointing them at a real sink later is
 * a change of transport, not of instrumentation.
 */
export type { AnalyticsEvent, AnalyticsEventName };

/** Names that should only ever be recorded once for a given browser. */
const ONCE_ONLY: AnalyticsEventName[] = [
  "first_project_started",
  "first_export_completed",
  // Fires from an effect on every load once installed, so it must be deduped.
  "pwa_installed",
];

const ONCE_KEY = "qvs.analytics.once";

function alreadyRecorded(name: AnalyticsEventName): boolean {
  if (typeof localStorage === "undefined") return false;
  try {
    const raw = localStorage.getItem(ONCE_KEY);
    const seen = raw ? (JSON.parse(raw) as string[]) : [];
    return seen.includes(name);
  } catch {
    return false;
  }
}

function markRecorded(name: AnalyticsEventName): void {
  if (typeof localStorage === "undefined") return;
  try {
    const raw = localStorage.getItem(ONCE_KEY);
    const seen = raw ? (JSON.parse(raw) as string[]) : [];
    if (!seen.includes(name)) {
      localStorage.setItem(ONCE_KEY, JSON.stringify([...seen, name]));
    }
  } catch {
    // A blocked localStorage just means the once-only guard is best-effort.
  }
}

export async function track(
  name: AnalyticsEventName,
  props?: AnalyticsEvent["props"],
): Promise<void> {
  if (ONCE_ONLY.includes(name)) {
    if (alreadyRecorded(name)) return;
    markRecorded(name);
  }
  await eventsIdbAppend<AnalyticsEvent>({ name, at: Date.now(), props });
}

export async function allEvents(): Promise<AnalyticsEvent[]> {
  const events = await eventsIdbAll<AnalyticsEvent>();
  return events.sort((a, b) => a.at - b.at);
}

export async function clearEvents(): Promise<void> {
  await eventsIdbClear();
  try {
    localStorage.removeItem(ONCE_KEY);
  } catch {
    // Nothing to clean up.
  }
}
