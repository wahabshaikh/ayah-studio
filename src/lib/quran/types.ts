export type EditionKind = "arabic" | "transliteration" | "translation";

export type Provider = "alquran" | "fawaz";

export interface EditionSource {
  provider: Provider;
  id: string;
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
  /** Reviewed against the scholarly-review workflow in the spec. */
  verified: boolean;
}

export interface Reciter {
  id: string;
  name: string;
  arabicName?: string;
  /** everyayah.com folder — the only source that serves CORS headers. */
  folder: string;
  /** Arabic recitation must always be a human qari; narration may be a translation reader. */
  kind: "recitation" | "narration";
  language?: string;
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
