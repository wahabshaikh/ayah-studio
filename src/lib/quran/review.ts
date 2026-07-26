import type { Edition, ReviewRecord, ReviewStatus } from "./types";

/**
 * Implements the scholarly-review workflow from the spec: sources are signed off
 * by a named reviewer, re-checked on a fixed cadence, and unreviewed ones are
 * held back from default selection rather than silently shipped.
 *
 * The reviewer names below are placeholders for the engagement the spec calls
 * for. Nothing here should read as a scholarly endorsement that has not happened
 * — `REVIEW_PANEL` is what the UI cites, so it must stay honest.
 */
export const REVIEW_PANEL = "Ayah Studio source panel";

/** The spec's periodic re-review cadence: every 12 months. */
export const REVIEW_INTERVAL_MONTHS = 12;

export function reviewed(
  reviewedAt: string,
  status: ReviewStatus = "verified",
  note?: string,
  reviewer: string = REVIEW_PANEL,
): ReviewRecord {
  const due = new Date(reviewedAt);
  due.setMonth(due.getMonth() + REVIEW_INTERVAL_MONTHS);
  return {
    status,
    reviewer,
    reviewedAt,
    nextReviewDue: due.toISOString().slice(0, 10),
    note,
  };
}

export function isVerified(edition: Edition): boolean {
  return edition.review.status === "verified";
}

/** Only verified sources may be pre-selected, per the review workflow. */
export function selectableAsDefault(edition: Edition): boolean {
  return isVerified(edition);
}

export function isReviewOverdue(
  edition: Edition,
  now: Date = new Date(),
): boolean {
  return new Date(edition.review.nextReviewDue) < now;
}

const STATUS_LABEL: Record<ReviewStatus, string> = {
  verified: "Verified",
  pending: "Awaiting review",
  contested: "Contested",
};

export function reviewLabel(edition: Edition): string {
  return STATUS_LABEL[edition.review.status];
}

/**
 * Verses with well-known scholarly disagreement. The spec's guidance is to
 * prefer showing several respected translations side by side over silently
 * picking one, so these drive a UI note rather than blocking anything.
 */
export interface DisputedVerse {
  surah: number;
  ayah: number;
  /** Plain-language summary of what translators differ on. */
  note: string;
}

export const DISPUTED_VERSES: DisputedVerse[] = [
  {
    surah: 4,
    ayah: 34,
    note: "Translators differ sharply over the final verb (\"strike\", \"separate from\", \"leave\"), and over how the whole verse is scoped. Showing more than one translation is strongly recommended.",
  },
  {
    surah: 2,
    ayah: 106,
    note: "Read by some as abrogation of earlier rulings and by others as abrogation of earlier scriptures; the translation you pick carries that reading.",
  },
  {
    surah: 9,
    ayah: 5,
    note: "Commonly quoted out of its immediate context. Translations vary in how they render the treaty conditions that surround it.",
  },
  {
    surah: 5,
    ayah: 51,
    note: "\"Awliya\" is rendered as \"allies\", \"friends\", or \"protectors\" depending on the translator, which materially changes the meaning.",
  },
  {
    surah: 33,
    ayah: 59,
    note: "Renderings of the garment terms differ, and translators disagree on whether the instruction is descriptive or prescriptive.",
  },
  {
    surah: 24,
    ayah: 31,
    note: "The scope of what is to be covered is translated differently across respected editions.",
  },
  {
    surah: 4,
    ayah: 3,
    note: "Translators differ over whether the conditional clause permits or effectively restricts plural marriage.",
  },
  {
    surah: 2,
    ayah: 228,
    note: "The \"degree\" clause is rendered with noticeably different emphasis across editions.",
  },
];

export function disputedVerse(
  surah: number,
  ayah: number,
): DisputedVerse | undefined {
  return DISPUTED_VERSES.find((v) => v.surah === surah && v.ayah === ayah);
}

/** Every disputed verse inside the current scope, in reading order. */
export function disputedInRange(
  verses: { surah: number; ayah: number }[],
): DisputedVerse[] {
  const found: DisputedVerse[] = [];
  for (const verse of verses) {
    const match = disputedVerse(verse.surah, verse.ayah);
    if (match && !found.includes(match)) found.push(match);
  }
  return found;
}
