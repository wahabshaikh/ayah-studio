import { findAspect } from "@/lib/quran/catalog";

/**
 * Publishing presets for the platforms this tool targets. These are packaging
 * helpers only — nothing here uploads on the creator's behalf, so no platform
 * credentials are ever requested or stored.
 */
export interface PlatformPreset {
  id: string;
  label: string;
  /** Accepted aspect ratios, most recommended first. */
  aspectIds: string[];
  /** Practical upper bound for the format, in seconds. */
  maxSeconds: number;
  /** Caption/description character budget. */
  captionLimit: number;
  hashtags: string[];
  /** Pre-publish checks a creator should run before posting. */
  checklist: string[];
}

export const PLATFORMS: PlatformPreset[] = [
  {
    id: "tiktok",
    label: "TikTok",
    aspectIds: ["9:16"],
    maxSeconds: 180,
    captionLimit: 2200,
    hashtags: ["quran", "quranrecitation", "islam", "dawah", "ayah"],
    checklist: [
      "Check the safe-zone guide — TikTok's caption and button rail cover the bottom third.",
      "Keep the verse readable for at least two seconds before the audio moves on.",
      "Credit the reciter and translator in the caption, not only on-screen.",
      "Avoid adding trending music over the recitation.",
    ],
  },
  {
    id: "reels",
    label: "Instagram Reels",
    aspectIds: ["9:16", "4:5"],
    maxSeconds: 90,
    captionLimit: 2200,
    hashtags: ["quran", "islam", "islamicreminder", "dawah", "quranverse"],
    checklist: [
      "Reels crop to 9:16 — check the safe zones before posting a 4:5 cut.",
      "The first line of the caption is all most viewers see; lead with the verse reference.",
      "Add the translator credit — Instagram strips your on-screen text from search.",
      "Turn off auto-generated captions so they don't cover the translation.",
    ],
  },
  {
    id: "shorts",
    label: "YouTube Shorts",
    aspectIds: ["9:16"],
    maxSeconds: 180,
    captionLimit: 5000,
    hashtags: ["shorts", "quran", "islam", "quranrecitation"],
    checklist: [
      "Include #shorts in the title or description so it is classified correctly.",
      "Upload the .srt sidecar as a caption track rather than burning in subtitles twice.",
      "Put the full attribution in the description — Shorts descriptions are indexed.",
    ],
  },
  {
    id: "youtube",
    label: "YouTube",
    aspectIds: ["16:9"],
    maxSeconds: 3600,
    captionLimit: 5000,
    hashtags: ["quran", "quranrecitation", "islam", "tafsir"],
    checklist: [
      "Upload the .srt sidecar as a caption track for accessibility and search.",
      "Put the translation edition and reciter in the description and the pinned comment.",
      "Use a 16:9 export — a vertical upload will be letterboxed.",
      "Set the video as suitable for all audiences unless your channel says otherwise.",
    ],
  },
  {
    id: "instagram-feed",
    label: "Instagram feed",
    aspectIds: ["1:1", "4:5"],
    maxSeconds: 60,
    captionLimit: 2200,
    hashtags: ["quran", "islam", "islamicquotes", "ayah"],
    checklist: [
      "4:5 takes more of the feed than 1:1 — prefer it unless your grid is square.",
      "Feed video is muted by default; make sure the verse reads without audio.",
      "Credit the translator in the caption.",
    ],
  },
];

export function findPlatform(id: string): PlatformPreset {
  return PLATFORMS.find((p) => p.id === id) ?? PLATFORMS[0];
}

/** Platforms whose recommended aspect ratios include the given export size. */
export function platformsForAspect(aspectId: string): PlatformPreset[] {
  return PLATFORMS.filter((p) => p.aspectIds.includes(aspectId));
}

export interface CaptionInput {
  surahName: string;
  verseRef: string;
  /** The translated verse text, when a single translation is shown. */
  translationText?: string;
  /** The attribution line already baked into the video. */
  attribution: string;
  /** Optional creator handle from the brand kit. */
  watermark?: string;
  aiNarration?: boolean;
}

/**
 * Builds a ready-to-paste caption. Attribution is always included — the
 * licensing terms require it in the description as well as on the frame.
 */
export function buildCaption(
  platform: PlatformPreset,
  input: CaptionInput,
): string {
  const lines: string[] = [];
  lines.push(`${input.surahName} — ${input.verseRef}`);

  if (input.translationText) {
    lines.push("", `"${input.translationText.replace(/\s+/g, " ").trim()}"`);
  }

  lines.push("", input.attribution);

  if (input.aiNarration) {
    lines.push(
      "Translation narration is AI-generated. The Arabic recitation is a human qari.",
    );
  }

  if (input.watermark) lines.push("", input.watermark);

  lines.push("", platform.hashtags.map((tag) => `#${tag}`).join(" "));

  const caption = lines.join("\n");
  if (caption.length <= platform.captionLimit) return caption;

  // Trim the quoted verse first — attribution and hashtags must survive.
  const withoutQuote = [
    `${input.surahName} — ${input.verseRef}`,
    "",
    input.attribution,
    "",
    platform.hashtags.map((tag) => `#${tag}`).join(" "),
  ].join("\n");
  return withoutQuote.slice(0, platform.captionLimit);
}

export interface PlatformFit {
  aspectMatches: boolean;
  recommendedAspectLabel: string;
  durationExceeded: boolean;
}

/** Checks an export's dimensions and length against a platform's limits. */
export function checkFit(
  platform: PlatformPreset,
  aspectId: string,
  durationSeconds: number,
): PlatformFit {
  return {
    aspectMatches: platform.aspectIds.includes(aspectId),
    recommendedAspectLabel: findAspect(platform.aspectIds[0]).label,
    durationExceeded: durationSeconds > platform.maxSeconds,
  };
}
