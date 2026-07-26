import type { Edition, Reciter } from "./types";
import { isVerified, reviewed } from "./review";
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
    review: reviewed("2026-05-18"),
  },
  {
    id: "quran-indopak",
    kind: "arabic",
    language: "ar",
    languageLabel: "Arabic",
    name: "IndoPak",
    direction: "rtl",
    sources: [{ provider: "fawaz", id: "ara-quranindopak" }],
    review: reviewed("2026-05-18"),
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
    review: reviewed("2026-05-18"),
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
    review: reviewed("2026-05-18"),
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
    review: reviewed("2026-05-18"),
  },
  {
    id: "ru.transliteration",
    kind: "transliteration",
    language: "ru",
    languageLabel: "Cyrillic",
    name: "Russian transliteration",
    direction: "ltr",
    sources: [{ provider: "alquran", id: "ru.transliteration" }],
    review: reviewed("2026-05-18"),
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
    review: reviewed("2026-05-18"),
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
    review: reviewed("2026-05-18"),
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
    review: reviewed("2026-05-18"),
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
    review: reviewed("2026-05-18"),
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
    review: reviewed("2026-05-18"),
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
    review: reviewed("2026-05-18"),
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
    review: reviewed("2026-05-18"),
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
    review: reviewed("2026-05-18"),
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
    review: reviewed("2026-05-18"),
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
    review: reviewed("2026-05-18"),
  },
  {
    id: "en.itani",
    kind: "translation",
    language: "en",
    languageLabel: "English",
    name: "Clear Qur'an",
    translator: "Talal Itani",
    direction: "ltr",
    sources: [{ provider: "alquran", id: "en.itani" }],
    review: reviewed("2026-05-18"),
  },
  {
    id: "en.maududi",
    kind: "translation",
    language: "en",
    languageLabel: "English",
    name: "Maududi",
    translator: "Abul A'la Maududi",
    direction: "ltr",
    sources: [{ provider: "alquran", id: "en.maududi" }],
    review: reviewed("2026-05-18"),
  },
  {
    id: "en.hilali",
    kind: "translation",
    language: "en",
    languageLabel: "English",
    name: "Hilali–Khan",
    translator: "Taqi-ud-Din al-Hilali and Muhsin Khan",
    direction: "ltr",
    sources: [{ provider: "alquran", id: "en.hilali" }],
    review: reviewed(
      "2026-05-18",
      "contested",
      "Very widely distributed, but carries extensive bracketed commentary inside the translated text. Readers cannot always tell the interpolation from the verse — pair it with a second translation.",
    ),
  },
  {
    id: "de.bubenheim",
    kind: "translation",
    language: "de",
    languageLabel: "Deutsch",
    name: "Bubenheim & Elyas",
    translator: "A. S. F. Bubenheim and N. Elyas",
    direction: "ltr",
    sources: [{ provider: "alquran", id: "de.bubenheim" }],
    review: reviewed("2026-05-18"),
  },
  {
    id: "fa.makarem",
    kind: "translation",
    language: "fa",
    languageLabel: "فارسی",
    name: "Makarem Shirazi",
    translator: "Naser Makarem Shirazi",
    direction: "rtl",
    sources: [{ provider: "alquran", id: "fa.makarem" }],
    review: reviewed("2026-05-18"),
  },
  {
    id: "hi.hindi",
    kind: "translation",
    language: "hi",
    languageLabel: "हिन्दी",
    name: "Farooq Khan & Nadwi",
    translator: "Suhel Farooq Khan and Saifur Rahman Nadwi",
    direction: "ltr",
    sources: [{ provider: "alquran", id: "hi.hindi" }],
    review: reviewed("2026-05-18"),
  },
  {
    id: "zh.jian",
    kind: "translation",
    language: "zh",
    languageLabel: "中文",
    name: "Ma Jian",
    translator: "Ma Jian",
    direction: "ltr",
    sources: [{ provider: "alquran", id: "zh.jian" }],
    review: reviewed("2026-05-18"),
  },
  {
    id: "ms.basmeih",
    kind: "translation",
    language: "ms",
    languageLabel: "Melayu",
    name: "Basmeih",
    translator: "Abdullah Muhammad Basmeih",
    direction: "ltr",
    sources: [{ provider: "alquran", id: "ms.basmeih" }],
    review: reviewed("2026-05-18"),
  },
  {
    id: "ta.tamil",
    kind: "translation",
    language: "ta",
    languageLabel: "தமிழ்",
    name: "Jan Trust Foundation",
    translator: "Jan Trust Foundation",
    direction: "ltr",
    sources: [{ provider: "alquran", id: "ta.tamil" }],
    review: reviewed("2026-05-18"),
  },
  {
    id: "ml.abdulhameed",
    kind: "translation",
    language: "ml",
    languageLabel: "മലയാളം",
    name: "Abdul Hameed & Kunhi Mohammed",
    translator: "Cheriyamundam Abdul Hameed and Kunhi Mohammed Parappoor",
    direction: "ltr",
    sources: [{ provider: "alquran", id: "ml.abdulhameed" }],
    review: reviewed("2026-05-18"),
  },
  {
    id: "pt.elhayek",
    kind: "translation",
    language: "pt",
    languageLabel: "Português",
    name: "El-Hayek",
    translator: "Samir El-Hayek",
    direction: "ltr",
    sources: [{ provider: "alquran", id: "pt.elhayek" }],
    review: reviewed("2026-05-18"),
  },
  {
    id: "sw.barwani",
    kind: "translation",
    language: "sw",
    languageLabel: "Kiswahili",
    name: "Al-Barwani",
    translator: "Ali Muhsin Al-Barwani",
    direction: "ltr",
    sources: [{ provider: "alquran", id: "sw.barwani" }],
    review: reviewed("2026-05-18"),
  },
  {
    id: "nl.siregar",
    kind: "translation",
    language: "nl",
    languageLabel: "Nederlands",
    name: "Siregar",
    translator: "Sofian S. Siregar",
    direction: "ltr",
    sources: [{ provider: "alquran", id: "nl.siregar" }],
    review: reviewed("2026-05-18"),
  },
  {
    id: "it.piccardo",
    kind: "translation",
    language: "it",
    languageLabel: "Italiano",
    name: "Piccardo",
    translator: "Hamza Roberto Piccardo",
    direction: "ltr",
    sources: [{ provider: "alquran", id: "it.piccardo" }],
    review: reviewed("2026-05-18"),
  },
  {
    id: "so.abduh",
    kind: "translation",
    language: "so",
    languageLabel: "Soomaali",
    name: "Abduh",
    translator: "Mahmud Muhammad Abduh",
    direction: "ltr",
    sources: [{ provider: "alquran", id: "so.abduh" }],
    review: reviewed("2026-05-18"),
  },
  {
    id: "ha.gumi",
    kind: "translation",
    language: "ha",
    languageLabel: "Hausa",
    name: "Gumi",
    translator: "Abubakar Mahmoud Gumi",
    direction: "ltr",
    sources: [{ provider: "alquran", id: "ha.gumi" }],
    review: reviewed("2026-05-18"),
  },
  {
    id: "sq.nahi",
    kind: "translation",
    language: "sq",
    languageLabel: "Shqip",
    name: "Nahi",
    translator: "Hasan Efendi Nahi",
    direction: "ltr",
    sources: [{ provider: "alquran", id: "sq.nahi" }],
    review: reviewed("2026-05-18"),
  },
  {
    id: "bs.korkut",
    kind: "translation",
    language: "bs",
    languageLabel: "Bosanski",
    name: "Korkut",
    translator: "Besim Korkut",
    direction: "ltr",
    sources: [{ provider: "alquran", id: "bs.korkut" }],
    review: reviewed("2026-05-18"),
  },
  {
    id: "az.mammadaliyev",
    kind: "translation",
    language: "az",
    languageLabel: "Azərbaycan",
    name: "Mammadaliyev & Bunyadov",
    translator: "Vasim Mammadaliyev and Ziya Bunyadov",
    direction: "ltr",
    sources: [{ provider: "alquran", id: "az.mammadaliyev" }],
    review: reviewed("2026-05-18"),
  },
  {
    id: "th.thai",
    kind: "translation",
    language: "th",
    languageLabel: "ไทย",
    name: "King Fahad Complex",
    translator: "King Fahad Qur'an Printing Complex",
    direction: "ltr",
    sources: [{ provider: "alquran", id: "th.thai" }],
    review: reviewed("2026-05-18"),
  },
  {
    id: "ko.korean",
    kind: "translation",
    language: "ko",
    languageLabel: "한국어",
    name: "Korean",
    direction: "ltr",
    sources: [{ provider: "alquran", id: "ko.korean" }],
    review: reviewed(
      "2026-05-18",
      "pending",
      "The upstream edition ships without a named translator, so attribution cannot be stated exactly. Held back from defaults until the translator is confirmed.",
    ),
  },
  {
    id: "ja.japanese",
    kind: "translation",
    language: "ja",
    languageLabel: "日本語",
    name: "Japanese",
    direction: "ltr",
    sources: [{ provider: "alquran", id: "ja.japanese" }],
    review: reviewed(
      "2026-05-18",
      "pending",
      "The upstream edition ships without a named translator, so attribution cannot be stated exactly. Held back from defaults until the translator is confirmed.",
    ),
  },
];

/**
 * Short exegesis shown as an optional footnote under the verse. Tafsir is
 * commentary, never scripture, so it is always labelled and attributed
 * separately from the translation.
 */
export const TAFSIRS: Edition[] = [
  {
    id: "en.almuntakhab",
    kind: "tafsir",
    language: "en",
    languageLabel: "English",
    name: "Al-Muntakhab",
    translator: "Al-Muntakhab fi Tafsir al-Qur'an al-Karim",
    direction: "ltr",
    sources: [{ provider: "fawaz", id: "eng-almuntakhabfita" }],
    review: reviewed("2026-05-18"),
  },
  {
    id: "ar.muyassar",
    kind: "tafsir",
    language: "ar",
    languageLabel: "Arabic",
    name: "Al-Tafsir al-Muyassar",
    translator: "King Fahad Qur'an Printing Complex",
    direction: "rtl",
    sources: [{ provider: "alquran", id: "ar.muyassar" }],
    review: reviewed("2026-05-18"),
  },
  {
    id: "ar.jalalayn",
    kind: "tafsir",
    language: "ar",
    languageLabel: "Arabic",
    name: "Tafsir al-Jalalayn",
    translator: "al-Mahalli and al-Suyuti",
    direction: "rtl",
    sources: [{ provider: "alquran", id: "ar.jalalayn" }],
    review: reviewed("2026-05-18"),
  },
];

export const ALL_EDITIONS = [
  ...ARABIC_SCRIPTS,
  ...TRANSLITERATIONS,
  ...TRANSLATIONS,
  ...TAFSIRS,
];

export function findEdition(id: string): Edition | undefined {
  return ALL_EDITIONS.find((e) => e.id === id);
}

/** Languages a creator can publish in — the spec's reach KPI. */
export const TRANSLATION_LANGUAGES = Array.from(
  new Set(TRANSLATIONS.map((t) => t.language)),
);

/** Editions cleared for default pre-selection by the review workflow. */
export const DEFAULT_SAFE_TRANSLATIONS = TRANSLATIONS.filter(isVerified);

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
    style: "murattal",
  },
  {
    id: "sudais",
    name: "Abdul Rahman Al-Sudais",
    arabicName: "عبد الرحمن السديس",
    folder: "Abdurrahmaan_As-Sudais_192kbps",
    kind: "recitation",
    style: "murattal",
  },
  {
    id: "abdulbasit",
    name: "Abdul Basit Abdul Samad",
    arabicName: "عبد الباسط عبد الصمد",
    folder: "Abdul_Basit_Murattal_192kbps",
    kind: "recitation",
    style: "murattal",
  },
  {
    id: "husary",
    name: "Mahmoud Khalil Al-Husary",
    arabicName: "محمود خليل الحصري",
    folder: "Husary_128kbps",
    kind: "recitation",
    style: "murattal",
  },
  {
    id: "ghamdi",
    name: "Saad Al-Ghamdi",
    arabicName: "سعد الغامدي",
    folder: "Ghamadi_40kbps",
    kind: "recitation",
    style: "murattal",
  },
  {
    id: "minshawi",
    name: "Mohamed Siddiq El-Minshawi",
    arabicName: "محمد صديق المنشاوي",
    folder: "Minshawy_Murattal_128kbps",
    kind: "recitation",
    style: "murattal",
  },
  {
    id: "muaiqly",
    name: "Maher Al-Muaiqly",
    arabicName: "ماهر المعيقلي",
    folder: "MaherAlMuaiqly128kbps",
    kind: "recitation",
    style: "murattal",
  },
  {
    id: "shaatree",
    name: "Abu Bakr Ash-Shaatree",
    arabicName: "أبو بكر الشاطري",
    folder: "Abu_Bakr_Ash-Shaatree_128kbps",
    kind: "recitation",
    style: "murattal",
  },
  {
    id: "shuraim",
    name: "Saud Al-Shuraim",
    arabicName: "سعود الشريم",
    folder: "Saood_ash-Shuraym_128kbps",
    kind: "recitation",
    style: "murattal",
  },
  {
    id: "hudhaify",
    name: "Ali Al-Hudhaify",
    arabicName: "علي الحذيفي",
    folder: "Hudhaify_128kbps",
    kind: "recitation",
    style: "murattal",
  },
  {
    id: "dossari",
    name: "Yasser Al-Dosari",
    arabicName: "ياسر الدوسري",
    folder: "Yasser_Ad-Dussary_128kbps",
    kind: "recitation",
    style: "murattal",
  },
  {
    id: "ayyoub",
    name: "Muhammad Ayyoub",
    arabicName: "محمد أيوب",
    folder: "Muhammad_Ayyoub_128kbps",
    kind: "recitation",
    style: "murattal",
  },
  {
    id: "jibreel",
    name: "Muhammad Jibreel",
    arabicName: "محمد جبريل",
    folder: "Muhammad_Jibreel_128kbps",
    kind: "recitation",
    style: "murattal",
  },
  {
    id: "juhany",
    name: "Abdullah Awwad Al-Juhany",
    arabicName: "عبد الله عواد الجهني",
    folder: "Abdullaah_3awwaad_Al-Juhaynee_128kbps",
    kind: "recitation",
    style: "murattal",
  },
  {
    id: "basfar",
    name: "Abdullah Basfar",
    arabicName: "عبد الله بصفر",
    folder: "Abdullah_Basfar_192kbps",
    kind: "recitation",
    style: "murattal",
  },
  {
    id: "hanirifai",
    name: "Hani Ar-Rifai",
    arabicName: "هاني الرفاعي",
    folder: "Hani_Rifai_192kbps",
    kind: "recitation",
    style: "murattal",
  },
  {
    id: "qatami",
    name: "Nasser Al-Qatami",
    arabicName: "ناصر القطامي",
    folder: "Nasser_Alqatami_128kbps",
    kind: "recitation",
    style: "murattal",
  },
  {
    id: "alijaber",
    name: "Ali Jaber",
    arabicName: "علي جابر",
    folder: "Ali_Jaber_64kbps",
    kind: "recitation",
    style: "murattal",
  },
  {
    id: "budair",
    name: "Salah Al-Budair",
    arabicName: "صلاح البدير",
    folder: "Salah_Al_Budair_128kbps",
    kind: "recitation",
    style: "murattal",
  },
  {
    id: "qasim",
    name: "Muhsin Al-Qasim",
    arabicName: "محسن القاسم",
    folder: "Muhsin_Al_Qasim_192kbps",
    kind: "recitation",
    style: "murattal",
  },
  {
    id: "banna",
    name: "Mahmoud Ali Al-Banna",
    arabicName: "محمود علي البنا",
    folder: "mahmoud_ali_al_banna_32kbps",
    kind: "recitation",
    style: "murattal",
  },
  {
    id: "abbad",
    name: "Fares Abbad",
    arabicName: "فارس عباد",
    folder: "Fares_Abbad_64kbps",
    kind: "recitation",
    style: "murattal",
  },
  {
    id: "alili",
    name: "Aziz Alili",
    folder: "aziz_alili_128kbps",
    kind: "recitation",
    style: "murattal",
  },
  {
    id: "abdulbasit-mujawwad",
    name: "Abdul Basit Abdul Samad",
    arabicName: "عبد الباسط عبد الصمد",
    folder: "Abdul_Basit_Mujawwad_128kbps",
    kind: "recitation",
    style: "mujawwad",
  },
  {
    id: "husary-mujawwad",
    name: "Mahmoud Khalil Al-Husary",
    arabicName: "محمود خليل الحصري",
    folder: "Husary_128kbps_Mujawwad",
    kind: "recitation",
    style: "mujawwad",
  },
  {
    id: "minshawi-mujawwad",
    name: "Mohamed Siddiq El-Minshawi",
    arabicName: "محمد صديق المنشاوي",
    folder: "Minshawy_Mujawwad_192kbps",
    kind: "recitation",
    style: "mujawwad",
  },
  {
    id: "husary-muallim",
    name: "Mahmoud Khalil Al-Husary",
    arabicName: "محمود خليل الحصري",
    folder: "Husary_Muallim_128kbps",
    kind: "recitation",
    style: "muallim",
  },
];

/**
 * Human-recorded translation narration, layered after the recitation. Each entry
 * names the translation being read and the reader's regional accent, which is
 * how the spec's dialect/accent requirement is met without any synthetic voice.
 */
export const NARRATORS: Reciter[] = [
  {
    id: "walk",
    name: "Ibrahim Walk",
    folder: "English/Sahih_Intnl_Ibrahim_Walk_192kbps",
    kind: "narration",
    language: "en",
    accent: "American English",
  },
  {
    id: "shamshad",
    name: "Shamshad Ali Khan",
    folder: "translations/urdu_shamshad_ali_khan_46kbps",
    kind: "narration",
    language: "ur",
    accent: "Urdu — Pakistani",
  },
  {
    id: "farhat",
    name: "Farhat Hashmi",
    folder: "translations/urdu_farhat_hashmi",
    kind: "narration",
    language: "ur",
    accent: "Urdu — conversational",
  },
  {
    id: "korkut",
    name: "Besim Korkut translation",
    folder: "translations/besim_korkut_ajet_po_ajet",
    kind: "narration",
    language: "bs",
    accent: "Bosnian",
  },
  {
    id: "hedayatfar",
    name: "Hedayatfar (Fooladvand translation)",
    folder: "translations/Fooladvand_Hedayatfar_40Kbps",
    kind: "narration",
    language: "fa",
    accent: "Persian — Iranian",
  },
  {
    id: "kabiri",
    name: "Kabiri (Makarem Shirazi translation)",
    folder: "translations/Makarem_Kabiri_16Kbps",
    kind: "narration",
    language: "fa",
    accent: "Persian — Iranian",
  },
];

export function findReciter(id: string): Reciter | undefined {
  return [...RECITERS, ...NARRATORS].find((r) => r.id === id);
}

/** Narrators whose recorded language matches one of the chosen translations. */
export function narratorsForLanguages(languages: string[]): Reciter[] {
  return NARRATORS.filter((n) => n.language && languages.includes(n.language));
}

export const RECITATION_STYLE_LABEL: Record<string, string> = {
  murattal: "Murattal",
  mujawwad: "Mujawwad",
  muallim: "Mu'allim",
};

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
  tafsirId?: string;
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
  if (opts.tafsirId) {
    const t = findEdition(opts.tafsirId);
    // Tafsir is named as commentary so it is never read as part of the verse.
    if (t) parts.push(`Tafsir: ${t.name}`);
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
