import {
  attributionLine,
  findAspect,
  findEdition,
  getSurah,
} from "@/lib/quran/catalog";
import type { Verse } from "@/lib/quran/types";
import type { BrandKit, LayoutId } from "./design";
import type { TextBlock } from "./frame";
import type { RenderItem } from "./engine";

export interface SceneConfig {
  arabicEdition: string;
  transliterationId: string | null;
  translationIds: string[];
  tafsirId: string | null;
  reciterId: string;
  narratorId: string | null;
  layout: LayoutId;
  aspectId: string;
  wordHighlight: boolean;
  showSafeZones: boolean;
  aiNarration: boolean;
}

const SCALES = {
  arabic: { single: 0.062, multi: 0.05 },
  transliteration: 0.024,
  translation: { single: 0.026, multi: 0.022 },
  tafsir: 0.0165,
};

/**
 * Tafsir entries run to whole paragraphs upstream. The spec asks for a short
 * footnote overlay, so the snippet is cut at a word boundary and marked with an
 * ellipsis rather than silently truncated mid-word.
 */
const TAFSIR_SNIPPET_CHARS = 190;

export function tafsirSnippet(
  text: string,
  limit = TAFSIR_SNIPPET_CHARS,
): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= limit) return clean;
  const cut = clean.slice(0, limit);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > limit * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

export function buildBlocks(
  verse: Verse,
  config: SceneConfig,
  kit: BrandKit,
): TextBlock[] {
  const blocks: TextBlock[] = [];
  const arabic = verse.texts[config.arabicEdition];
  const showTransliteration =
    config.layout === "trilingual" || config.layout === "karaoke";
  const showTranslation = config.layout !== "arabic";
  const translationIds = showTranslation ? config.translationIds : [];
  const multi = translationIds.length > 1 || showTransliteration;

  if (arabic) {
    blocks.push({
      kind: "arabic",
      text: arabic,
      rtl: true,
      scale: multi ? SCALES.arabic.multi : SCALES.arabic.single,
      color: kit.palette.arabic,
      font: kit.arabicFont,
    });
  }

  if (showTransliteration && config.transliterationId) {
    const text = verse.texts[config.transliterationId];
    if (text) {
      blocks.push({
        kind: "transliteration",
        text,
        rtl: false,
        scale: SCALES.transliteration,
        color: kit.palette.transliteration,
        font: kit.latinFont,
        italic: true,
      });
    }
  }

  for (const id of translationIds) {
    const text = verse.texts[id];
    if (!text) continue;
    const edition = findEdition(id);
    blocks.push({
      kind: "translation",
      text,
      // The translator is always on-screen, not just in the description.
      label: translationIds.length > 1 ? edition?.translator ?? edition?.name : undefined,
      rtl: edition?.direction === "rtl",
      scale:
        translationIds.length > 1
          ? SCALES.translation.multi
          : SCALES.translation.single,
      color: kit.palette.translation,
      font: edition?.direction === "rtl" ? kit.arabicFont : kit.latinFont,
    });
  }

  // Tafsir is commentary, so it is labelled by name and set apart from the
  // verse text — never styled to read as part of the translation.
  if (showTranslation && config.tafsirId) {
    const text = verse.texts[config.tafsirId];
    if (text) {
      const edition = findEdition(config.tafsirId);
      blocks.push({
        kind: "tafsir",
        text: tafsirSnippet(text),
        label: `Tafsir · ${edition?.name ?? config.tafsirId}`,
        rtl: edition?.direction === "rtl",
        scale: SCALES.tafsir,
        color: kit.palette.muted,
        font: edition?.direction === "rtl" ? kit.arabicFont : kit.latinFont,
        italic: edition?.direction !== "rtl",
      });
    }
  }

  return blocks;
}

export function buildRenderItems(
  verses: Verse[],
  config: SceneConfig,
  kit: BrandKit,
  logoImage?: CanvasImageSource | null,
): RenderItem[] {
  const aspect = findAspect(config.aspectId);
  const attribution = attributionLine({
    arabicEdition: config.arabicEdition,
    translationIds: config.layout === "arabic" ? [] : config.translationIds,
    transliterationId:
      config.layout === "trilingual" || config.layout === "karaoke"
        ? config.transliterationId ?? undefined
        : undefined,
    tafsirId:
      config.layout === "arabic" ? undefined : config.tafsirId ?? undefined,
    reciterId: config.reciterId,
    narratorId: config.narratorId ?? undefined,
  });

  return verses.map((verse) => {
    const surah = getSurah(verse.surah);
    return {
      surah: verse.surah,
      ayah: verse.ayah,
      recitationUrl: `/api/audio?reciter=${config.reciterId}&surah=${verse.surah}&ayah=${verse.ayah}`,
      narrationUrl: config.narratorId
        ? `/api/audio?reciter=${config.narratorId}&surah=${verse.surah}&ayah=${verse.ayah}`
        : undefined,
      scene: {
        aspect,
        kit,
        layout: config.layout,
        surahName: surah.englishName,
        verseRef: `${verse.surah}:${verse.ayah}`,
        blocks: buildBlocks(verse, config, kit),
        attribution,
        wordHighlight: config.wordHighlight && config.layout === "karaoke",
        showSafeZones: config.showSafeZones,
        logoImage: logoImage ?? null,
        aiNarrationDisclosure: config.aiNarration
          ? "Translation narration is AI-generated. Arabic recitation is a human qari."
          : undefined,
      },
    };
  });
}

function pad3(value: number) {
  return String(value).padStart(3, "0");
}

/** Matches the naming convention in the spec: 018_001-010_en-fr_trilingual.mp4 */
export function exportFilename(
  surah: number,
  from: number,
  to: number,
  config: SceneConfig,
  extension: string,
  suffix?: string,
): string {
  const range = from === to ? pad3(from) : `${pad3(from)}-${pad3(to)}`;
  const languages =
    config.layout === "arabic"
      ? "ar"
      : config.translationIds
          .map((id) => findEdition(id)?.language ?? id)
          .join("-") || "ar";
  const parts = [pad3(surah), range, languages, config.layout];
  if (suffix) parts.push(suffix);
  return `${parts.join("_")}.${extension}`;
}

export function captionsSrt(
  segments: { start: number; duration: number; text: string }[],
): string {
  const stamp = (seconds: number) => {
    const ms = Math.floor((seconds % 1) * 1000);
    const total = Math.floor(seconds);
    const h = String(Math.floor(total / 3600)).padStart(2, "0");
    const m = String(Math.floor((total % 3600) / 60)).padStart(2, "0");
    const s = String(total % 60).padStart(2, "0");
    return `${h}:${m}:${s},${String(ms).padStart(3, "0")}`;
  };
  return segments
    .map((segment, index) =>
      [
        index + 1,
        `${stamp(segment.start)} --> ${stamp(segment.start + segment.duration)}`,
        segment.text,
        "",
      ].join("\n"),
    )
    .join("\n");
}
