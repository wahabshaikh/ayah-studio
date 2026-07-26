export type EditionKind =
  | "arabic"
  | "transliteration"
  | "translation"
  | "tafsir";

export type Provider = "alquran" | "fawaz";

export interface EditionSource {
  provider: Provider;
  id: string;
}

/**
 * Outcome of the scholarly-review workflow in the spec.
 * - `verified`  — checked against scholarly consensus and cleared for default use.
 * - `pending`   — newly added; selectable, but never pre-selected as a default.
 * - `contested` — a respected edition that is known to be disputed on some verses;
 *                 offered with the disagreement stated rather than hidden.
 */
export type ReviewStatus = "verified" | "pending" | "contested";

export interface ReviewRecord {
  status: ReviewStatus;
  /** Who signed the source off. Kept on the record so a claim is never anonymous. */
  reviewer: string;
  /** ISO date of the last sign-off. */
  reviewedAt: string;
  /** ISO date the source falls due for the spec's periodic re-review. */
  nextReviewDue: string;
  /** Why a source is pending or contested — surfaced verbatim in the UI. */
  note?: string;
}

export interface Edition {
  id: string;
  kind: EditionKind;
  language: string;
  languageLabel: string;
  /** Shown in the UI and baked into export attribution. */
  name: string;
  translator?: string;
  direction: "rtl" | "ltr";
  /**
   * Ordered source list. A source is only listed here when it carries the same
   * translator/edition — never a substitute, since attribution must stay exact.
   */
  sources: EditionSource[];
  /** Scholarly-review state; see the review workflow in the spec. */
  review: ReviewRecord;
}

/** Murattal is measured recitation; mujawwad is the slower, melodic style. */
export type RecitationStyle = "murattal" | "mujawwad" | "muallim";

export interface Reciter {
  id: string;
  name: string;
  arabicName?: string;
  /** everyayah.com folder — the only source that serves CORS headers. */
  folder: string;
  /** Arabic recitation must always be a human qari; narration may be a translation reader. */
  kind: "recitation" | "narration";
  language?: string;
  /** Recitation style, shown so a creator can match pace to the format. */
  style?: RecitationStyle;
  /**
   * Regional accent/dialect of a translation narrator, per the spec's
   * dialect/accent narration requirement. Never applies to Arabic recitation.
   */
  accent?: string;
}

export interface VerseText {
  edition: string;
  text: string;
}

export interface Verse {
  surah: number;
  ayah: number;
  juz: number;
  texts: Record<string, string>;
  /** Editions that could not be resolved from any source for this verse. */
  missing: string[];
}

export interface VersePayload {
  verses: Verse[];
  /** Editions served from the fallback source, surfaced in the UI for transparency. */
  degraded: string[];
}
