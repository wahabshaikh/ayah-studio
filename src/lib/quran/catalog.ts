import type { Edition, Reciter } from "./types";
import surahData from "./surahs.json";

export interface Surah {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  revelationType: string;
  numberOfAyahs: number;
}

export const SURAHS = surahData as Surah[];

export const TOTAL_AYAHS = SURAHS.reduce((n, s) => n + s.numberOfAyahs, 0);

export function getSurah(n: number): Surah {
  return SURAHS[n - 1] ?? SURAHS[0];
}

export const ARABIC_SCRIPTS: Edition[] = [
  {
    id: "quran-uthmani",
    kind: "arabic",
    language: "ar",
    languageLabel: "Arabic",
    name: "Uthmani",
    direction: "rtl",
    sources: [
      { provider: "alquran", id: "quran-uthmani" },
      { provider: "fawaz", id: "ara-quranuthmanihaf" },
    ],
    verified: true,
  },
  {
    id: "quran-indopak",
    kind: "arabic",
    language: "ar",
    languageLabel: "Arabic",
    name: "IndoPak",
    direction: "rtl",
    sources: [{ provider: "fawaz", id: "ara-quranindopak" }],
    verified: true,
  },
  {
    id: "quran-simple-enhanced",
    kind: "arabic",
    language: "ar",
    languageLabel: "Arabic",
    name: "Simple (enhanced)",
    direction: "rtl",
    sources: [
      { provider: "alquran", id: "quran-simple-enhanced" },
      { provider: "fawaz", id: "ara-quransimple" },
    ],
    verified: true,
  },
];

export const TRANSLITERATIONS: Edition[] = [
  {
    id: "en.transliteration",
    kind: "transliteration",
    language: "en",
    languageLabel: "Latin",
    name: "Simplified phonetic",
    translator: "Tanzil transliteration edition",
    direction: "ltr",
    sources: [{ provider: "alquran", id: "en.transliteration" }],
    verified: true,
  },
  {
    id: "tr.transliteration",
    kind: "transliteration",
    language: "tr",
    languageLabel: "Turkish-phonetic",
    name: "Turkish phonetic",
    translator: "Muhammet Abay",
    direction: "ltr",
    sources: [{ provider: "alquran", id: "tr.transliteration" }],
    verified: true,
  },
  {
    id: "ru.transliteration",
    kind: "transliteration",
    language: "ru",
    languageLabel: "Cyrillic",
    name: "Russian transliteration",
    direction: "ltr",
    sources: [{ provider: "alquran", id: "ru.transliteration" }],
    verified: true,
  },
];

export const TRANSLATIONS: Edition[] = [
  {
    id: "en.sahih",
    kind: "translation",
    language: "en",
    languageLabel: "English",
    name: "Saheeh International",
    translator: "Saheeh International",
    direction: "ltr",
    sources: [{ provider: "alquran", id: "en.sahih" }],
    verified: true,
  },
  {
    id: "en.pickthall",
    kind: "translation",
    language: "en",
    languageLabel: "English",
    name: "Pickthall",
    translator: "M. M. Pickthall",
    direction: "ltr",
    sources: [
      { provider: "alquran", id: "en.pickthall" },
      { provider: "fawaz", id: "eng-mohammedmarmadu" },
    ],
    verified: true,
  },
  {
    id: "en.yusufali",
    kind: "translation",
    language: "en",
    languageLabel: "English",
    name: "Yusuf Ali",
    translator: "Abdullah Yusuf Ali",
    direction: "ltr",
    sources: [
      { provider: "alquran", id: "en.yusufali" },
      { provider: "fawaz", id: "eng-abdullahyusufal" },
    ],
    verified: true,
  },
  {
    id: "es.cortes",
    kind: "translation",
    language: "es",
    languageLabel: "Español",
    name: "Julio Cortés",
    translator: "Julio Cortés",
    direction: "ltr",
    sources: [
      { provider: "alquran", id: "es.cortes" },
      { provider: "fawaz", id: "spa-juliocortes" },
    ],
    verified: true,
  },
  {
    id: "fr.hamidullah",
    kind: "translation",
    language: "fr",
    languageLabel: "Français",
    name: "Hamidullah",
    translator: "Muhammad Hamidullah",
    direction: "ltr",
    sources: [
      { provider: "alquran", id: "fr.hamidullah" },
      { provider: "fawaz", id: "fra-muhammadhamidul" },
    ],
    verified: true,
  },
  {
    id: "ur.jalandhry",
    kind: "translation",
    language: "ur",
    languageLabel: "اردو",
    name: "Jalandhry",
    translator: "Fateh Muhammad Jalandhry",
    direction: "rtl",
    sources: [
      { provider: "alquran", id: "ur.jalandhry" },
      { provider: "fawaz", id: "urd-fatehmuhammadja" },
    ],
    verified: true,
  },
  {
    id: "id.indonesian",
    kind: "translation",
    language: "id",
    languageLabel: "Indonesia",
    name: "Kementerian Agama",
    translator: "Indonesian Ministry of Religious Affairs",
    direction: "ltr",
    sources: [
      { provider: "alquran", id: "id.indonesian" },
      { provider: "fawaz", id: "ind-indonesianislam" },
    ],
    verified: true,
  },
  {
    id: "tr.diyanet",
    kind: "translation",
    language: "tr",
    languageLabel: "Türkçe",
    name: "Diyanet İşleri",
    translator: "Diyanet İşleri",
    direction: "ltr",
    sources: [
      { provider: "alquran", id: "tr.diyanet" },
      { provider: "fawaz", id: "tur-diyanetisleri" },
    ],
    verified: true,
  },
  {
    id: "bn.bengali",
    kind: "translation",
    language: "bn",
    languageLabel: "বাংলা",
    name: "Muhiuddin Khan",
    translator: "Muhiuddin Khan",
    direction: "ltr",
    sources: [
      { provider: "alquran", id: "bn.bengali" },
      { provider: "fawaz", id: "ben-muhiuddinkhan" },
    ],
    verified: true,
  },
  {
    id: "ru.kuliev",
    kind: "translation",
    language: "ru",
    languageLabel: "Русский",
    name: "Kuliev",
    translator: "Elmir Kuliev",
    direction: "ltr",
    sources: [{ provider: "alquran", id: "ru.kuliev" }],
    verified: true,
  },
];

export const ALL_EDITIONS = [
  ...ARABIC_SCRIPTS,
  ...TRANSLITERATIONS,
  ...TRANSLATIONS,
];

export function findEdition(id: string): Edition | undefined {
  return ALL_EDITIONS.find((e) => e.id === id);
}

/**
 * Arabic recitation is restricted to verified human qaris; see the religious
 * considerations in the spec. AI/TTS is never offered for the Arabic track.
 */
export const RECITERS: Reciter[] = [
  {
    id: "alafasy",
    name: "Mishary Rashid Al-Afasy",
    arabicName: "مشاري راشد العفاسي",
    folder: "Alafasy_128kbps",
    kind: "recitation",
  },
  {
    id: "sudais",
    name: "Abdul Rahman Al-Sudais",
    arabicName: "عبد الرحمن السديس",
    folder: "Abdurrahmaan_As-Sudais_192kbps",
    kind: "recitation",
  },
  {
    id: "abdulbasit",
    name: "Abdul Basit Abdul Samad",
    arabicName: "عبد الباسط عبد الصمد",
    folder: "Abdul_Basit_Murattal_192kbps",
    kind: "recitation",
  },
  {
    id: "husary",
    name: "Mahmoud Khalil Al-Husary",
    arabicName: "محمود خليل الحصري",
    folder: "Husary_128kbps",
    kind: "recitation",
  },
  {
    id: "ghamdi",
    name: "Saad Al-Ghamdi",
    arabicName: "سعد الغامدي",
    folder: "Ghamadi_40kbps",
    kind: "recitation",
  },
  {
    id: "minshawi",
    name: "Mohamed Siddiq El-Minshawi",
    arabicName: "محمد صديق المنشاوي",
    folder: "Minshawy_Murattal_128kbps",
    kind: "recitation",
  },
];

/** Human-recorded translation narration, layered under the recitation. */
export const NARRATORS: Reciter[] = [
  {
    id: "walk",
    name: "Ibrahim Walk",
    folder: "English/Sahih_Intnl_Ibrahim_Walk_192kbps",
    kind: "narration",
    language: "en",
  },
];

export function findReciter(id: string): Reciter | undefined {
  return [...RECITERS, ...NARRATORS].find((r) => r.id === id);
}

export interface AspectPreset {
  id: string;
  label: string;
  platform: string;
  width: number;
  height: number;
  /** Bottom area covered by platform UI chrome, shown as a safe-zone guide. */
  safeBottom: number;
  safeTop: number;
}

export const ASPECTS: AspectPreset[] = [
  {
    id: "9:16",
    label: "9:16 Vertical",
    platform: "TikTok · Reels · Shorts",
    width: 1080,
    height: 1920,
    safeBottom: 320,
    safeTop: 120,
  },
  {
    id: "16:9",
    label: "16:9 Landscape",
    platform: "YouTube",
    width: 1920,
    height: 1080,
    safeBottom: 90,
    safeTop: 60,
  },
  {
    id: "1:1",
    label: "1:1 Square",
    platform: "Instagram feed",
    width: 1080,
    height: 1080,
    safeBottom: 110,
    safeTop: 80,
  },
  {
    id: "4:5",
    label: "4:5 Portrait",
    platform: "Instagram portrait",
    width: 1080,
    height: 1350,
    safeBottom: 140,
    safeTop: 90,
  },
];

export function findAspect(id: string): AspectPreset {
  return ASPECTS.find((a) => a.id === id) ?? ASPECTS[0];
}

/** Attribution required by Tanzil / Al Quran Cloud terms; auto-injected at export. */
export function attributionLine(opts: {
  arabicEdition?: string;
  translationIds: string[];
  transliterationId?: string;
  reciterId?: string;
  narratorId?: string;
}): string {
  const parts: string[] = [];
  const arabic = opts.arabicEdition ? findEdition(opts.arabicEdition) : undefined;
  if (arabic) parts.push(`Arabic: ${arabic.name} (Tanzil)`);
  if (opts.transliterationId) {
    const t = findEdition(opts.transliterationId);
    if (t) parts.push(`Transliteration: ${t.name}`);
  }
  for (const id of opts.translationIds) {
    const t = findEdition(id);
    if (t) parts.push(`${t.languageLabel}: ${t.translator ?? t.name}`);
  }
  if (opts.reciterId) {
    const r = findReciter(opts.reciterId);
    if (r) parts.push(`Recitation: ${r.name}`);
  }
  if (opts.narratorId) {
    const n = findReciter(opts.narratorId);
    if (n) parts.push(`Narration: ${n.name}`);
  }
  return parts.join("  ·  ");
}
