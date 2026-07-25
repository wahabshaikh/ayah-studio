export type PatternId =
  | "none"
  | "girih"
  | "rubElHizb"
  | "zellij"
  | "arabesque"
  | "mihrab"
  | "nightSky";

export type LayoutId = "arabic" | "bilingual" | "trilingual" | "karaoke";

export interface Palette {
  bg: string;
  bgAccent: string;
  pattern: string;
  arabic: string;
  transliteration: string;
  translation: string;
  accent: string;
  muted: string;
}

export interface BrandKit {
  id: string;
  name: string;
  palette: Palette;
  arabicFont: string;
  latinFont: string;
  pattern: PatternId;
  patternOpacity: number;
  /** Data URL so kits stay self-contained in local storage and in exports. */
  logo?: string;
  watermark?: string;
  /** Studio tier: prevents volunteers overwriting a shared kit in place. */
  locked?: boolean;
  updatedAt: number;
}

export const ARABIC_FONTS = [
  { id: "Amiri Quran", label: "Amiri Quran", note: "Classic naskh, full Qur'anic marks" },
  { id: "Scheherazade New", label: "Scheherazade New", note: "High legibility naskh" },
  { id: "Noto Naskh Arabic", label: "Noto Naskh Arabic", note: "Neutral, broad coverage" },
  { id: "Reem Kufi", label: "Reem Kufi", note: "Geometric kufi display" },
  { id: "Aref Ruqaa", label: "Aref Ruqaa", note: "Calligraphic ruqaa" },
];

export const LATIN_FONTS = [
  { id: "Inter", label: "Inter", note: "Neutral sans" },
  { id: "Cormorant Garamond", label: "Cormorant Garamond", note: "Literary serif" },
  { id: "Playfair Display", label: "Playfair Display", note: "High-contrast serif" },
  { id: "Marcellus", label: "Marcellus", note: "Inscriptional serif" },
  { id: "Space Grotesk", label: "Space Grotesk", note: "Modern geometric sans" },
];

export const PATTERNS: { id: PatternId; label: string }[] = [
  { id: "none", label: "None" },
  { id: "girih", label: "Girih stars" },
  { id: "rubElHizb", label: "Rub el Hizb" },
  { id: "zellij", label: "Zellij tiles" },
  { id: "arabesque", label: "Arabesque" },
  { id: "mihrab", label: "Mihrab arch" },
  { id: "nightSky", label: "Night sky" },
];

export const LAYOUTS: { id: LayoutId; label: string; description: string }[] = [
  { id: "arabic", label: "Arabic only", description: "Recitation-first, no captions" },
  { id: "bilingual", label: "Bilingual", description: "Arabic + one translation" },
  {
    id: "trilingual",
    label: "Trilingual",
    description: "Arabic + transliteration + translation(s)",
  },
  {
    id: "karaoke",
    label: "Word highlight",
    description: "Trilingual with word-by-word highlighting",
  },
];

function kit(
  id: string,
  name: string,
  palette: Palette,
  extra: Partial<BrandKit> = {},
): BrandKit {
  return {
    id,
    name,
    palette,
    arabicFont: "Amiri Quran",
    latinFont: "Cormorant Garamond",
    pattern: "girih",
    patternOpacity: 0.08,
    updatedAt: 0,
    ...extra,
  };
}

export const STARTER_KITS: BrandKit[] = [
  kit(
    "midnight-gold",
    "Midnight & Gold",
    {
      bg: "#07120f",
      bgAccent: "#0f2a22",
      pattern: "#d4af37",
      arabic: "#f6f1e3",
      transliteration: "#8fd6b4",
      translation: "#dfe8e3",
      accent: "#d4af37",
      muted: "#7d8f88",
    },
    { pattern: "girih", patternOpacity: 0.1 },
  ),
  kit(
    "masjid-teal",
    "Masjid Teal",
    {
      bg: "#04212b",
      bgAccent: "#0a3f4a",
      pattern: "#7fe3d4",
      arabic: "#ffffff",
      transliteration: "#7fe3d4",
      translation: "#d6ecef",
      accent: "#f0c987",
      muted: "#6f9099",
    },
    { pattern: "zellij", patternOpacity: 0.09, latinFont: "Marcellus" },
  ),
  kit(
    "parchment",
    "Parchment",
    {
      bg: "#f5efe2",
      bgAccent: "#e6dbc4",
      pattern: "#8a6f3c",
      arabic: "#1e1a12",
      transliteration: "#8a6f3c",
      translation: "#3c352a",
      accent: "#a8823c",
      muted: "#8d8272",
    },
    { pattern: "arabesque", patternOpacity: 0.12, latinFont: "Playfair Display" },
  ),
  kit(
    "dawah-mono",
    "Dawah Mono",
    {
      bg: "#0b0b0d",
      bgAccent: "#1a1a1f",
      pattern: "#ffffff",
      arabic: "#ffffff",
      transliteration: "#9aa0aa",
      translation: "#e6e8ec",
      accent: "#5ee1a0",
      muted: "#6b7280",
    },
    {
      pattern: "nightSky",
      patternOpacity: 0.2,
      latinFont: "Space Grotesk",
      arabicFont: "Noto Naskh Arabic",
    },
  ),
  kit(
    "rawdah-rose",
    "Rawdah Rose",
    {
      bg: "#1a0f18",
      bgAccent: "#3a1c30",
      pattern: "#e8b4c8",
      arabic: "#fdf3f7",
      transliteration: "#e8b4c8",
      translation: "#f2e3ea",
      accent: "#f0c987",
      muted: "#a1808f",
    },
    { pattern: "mihrab", patternOpacity: 0.14, arabicFont: "Scheherazade New" },
  ),
];

export function defaultKit(): BrandKit {
  return { ...STARTER_KITS[0], updatedAt: Date.now() };
}

export function cloneKit(source: BrandKit, name?: string): BrandKit {
  return {
    ...source,
    palette: { ...source.palette },
    id: `kit_${Math.random().toString(36).slice(2, 10)}`,
    name: name ?? `${source.name} copy`,
    locked: false,
    updatedAt: Date.now(),
  };
}
