"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ARABIC_SCRIPTS,
  ASPECTS,
  DEFAULT_SAFE_TRANSLATIONS,
  NARRATORS,
  RECITATION_STYLE_LABEL,
  RECITERS,
  SURAHS,
  TAFSIRS,
  TRANSLATIONS,
  TRANSLATION_LANGUAGES,
  TRANSLITERATIONS,
  findEdition,
  findReciter,
  getSurah,
  narratorsForLanguages,
} from "@/lib/quran/catalog";
import {
  REVIEW_INTERVAL_MONTHS,
  isVerified,
  reviewLabel,
  type DisputedVerse,
} from "@/lib/quran/review";
import type { Edition } from "@/lib/quran/types";
import {
  JUZS,
  ayahCountForRanges,
  juzLabel,
  rangesForJuz,
} from "@/lib/quran/juzs";
import {
  ARABIC_FONTS,
  LATIN_FONTS,
  LAYOUTS,
  PATTERNS,
  type BrandKit,
  type LayoutId,
  type PatternId,
} from "@/lib/render/design";
import { track } from "@/lib/analytics";
import { useKits } from "@/lib/store/kits";
import type { ProjectDoc } from "@/lib/store/project";
import {
  Button,
  Card,
  ErrorNotice,
  SectionTitle,
  Segmented,
  SheetPicker,
  Toggle,
  type Option,
} from "@/components/ui";

type Update = (patch: Partial<ProjectDoc>) => void;

const QUICK_PRESETS = [
  { label: "Ayat al-Kursi", surah: 2, from: 255, to: 255 },
  { label: "Al-Fatiha", surah: 1, from: 1, to: 7 },
  { label: "Al-Ikhlas", surah: 112, from: 1, to: 4 },
  { label: "Ar-Rahman 1–13", surah: 55, from: 1, to: 13 },
  { label: "Al-Mulk 1–5", surah: 67, from: 1, to: 5 },
  { label: "Al-Kahf 1–10", surah: 18, from: 1, to: 10 },
];

/** Above this, a single video gets unwieldy and batch mode is the better tool. */
export const SINGLE_VIDEO_AYAH_LIMIT = 12;

export function ScopeStep({
  doc,
  update,
  onConvertToBatch,
}: {
  doc: ProjectDoc;
  update: Update;
  onConvertToBatch: () => void;
}) {
  const surah = getSurah(doc.surah);
  const count =
    doc.scopeMode === "juz"
      ? ayahCountForRanges(rangesForJuz(doc.juz))
      : doc.scopeMode === "surah"
        ? surah.numberOfAyahs
        : doc.to - doc.from + 1;

  const surahOptions: Option[] = SURAHS.map((s) => ({
    id: String(s.number),
    label: `${s.number}. ${s.englishName}`,
    sublabel: `${s.englishNameTranslation} · ${s.numberOfAyahs} ayahs · ${s.revelationType}`,
    meta: s.name,
  }));

  const juzOptions: Option[] = JUZS.map((juz) => ({
    id: String(juz.number),
    label: `Juz ${juz.number}`,
    sublabel: juzLabel(juz.number).replace(/^Juz \d+ · /, ""),
  }));

  const setRange = (from: number, to: number) => {
    const max = surah.numberOfAyahs;
    const safeFrom = Math.min(Math.max(1, from), max);
    const safeTo = Math.min(Math.max(safeFrom, to), max);
    update({ scopeMode: "range", from: safeFrom, to: safeTo });
  };

  return (
    <div className="space-y-4">
      <div>
        <SectionTitle hint="Tap a preset to start fast">Quick starts</SectionTitle>
        <div className="scroll-hide -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {QUICK_PRESETS.map((preset) => (
            <button
              key={preset.label}
              onClick={() =>
                update({
                  scopeMode: "range",
                  surah: preset.surah,
                  from: preset.from,
                  to: preset.to,
                })
              }
              className="tap shrink-0 rounded-full border border-jade-500/25 bg-ink-850/70 px-4 text-sm whitespace-nowrap text-mist-200 hover:border-jade-500/50"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <Segmented
        label="Scope"
        value={doc.scopeMode}
        options={[
          { id: "range" as const, label: "Range" },
          { id: "surah" as const, label: "Surah" },
          { id: "juz" as const, label: "Juz" },
        ]}
        onChange={(scopeMode) => {
          if (scopeMode === "surah") {
            update({
              scopeMode,
              from: 1,
              to: getSurah(doc.surah).numberOfAyahs,
            });
          } else if (scopeMode === "juz") {
            update({ scopeMode });
          } else {
            update({ scopeMode });
          }
        }}
      />

      {doc.scopeMode === "juz" ? (
        <SheetPicker
          label="Juz"
          value={String(doc.juz)}
          options={juzOptions}
          description="All 30 juz, with start and end references."
          onChange={(id) => update({ scopeMode: "juz", juz: Number(id) })}
        />
      ) : (
        <SheetPicker
          label="Surah"
          value={String(doc.surah)}
          options={surahOptions}
          description="All 114 surahs, searchable by name or number."
          onChange={(id) => {
            const next = getSurah(Number(id));
            update({
              surah: next.number,
              from: 1,
              to:
                doc.scopeMode === "surah"
                  ? next.numberOfAyahs
                  : Math.min(next.numberOfAyahs, doc.to - doc.from + 1),
            });
          }}
        />
      )}

      {doc.scopeMode === "range" ? (
        <Card>
          <SectionTitle hint={`${surah.numberOfAyahs} ayahs in ${surah.englishName}`}>
            Verse range
          </SectionTitle>
          <div className="flex items-center gap-3">
            <NumberField
              label="From"
              value={doc.from}
              min={1}
              max={surah.numberOfAyahs}
              onChange={(value) => setRange(value, doc.to)}
            />
            <span className="mt-5 text-mist-500">—</span>
            <NumberField
              label="To"
              value={doc.to}
              min={doc.from}
              max={surah.numberOfAyahs}
              onChange={(value) => setRange(doc.from, value)}
            />
            <div className="mt-5 ml-auto text-right">
              <p className="text-lg text-mist-100">{count}</p>
              <p className="text-xs text-mist-500">{count === 1 ? "ayah" : "ayahs"}</p>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <Button
              variant="subtle"
              className="h-9 flex-1 text-xs"
              onClick={() =>
                update({
                  scopeMode: "surah",
                  from: 1,
                  to: surah.numberOfAyahs,
                })
              }
            >
              Whole surah
            </Button>
            <Button
              variant="subtle"
              className="h-9 flex-1 text-xs"
              onClick={() => setRange(doc.from, doc.from)}
            >
              Single ayah
            </Button>
          </div>
        </Card>
      ) : (
        <Card>
          <SectionTitle>Selected scope</SectionTitle>
          <p className="text-sm text-mist-200">
            {doc.scopeMode === "juz"
              ? juzLabel(doc.juz)
              : `${surah.englishName} · ${surah.numberOfAyahs} ayahs`}
          </p>
          <p className="mt-1 text-xs text-mist-500">
            {count} ayahs — use batch mode for one video per ayah or per surah.
          </p>
        </Card>
      )}

      {count > SINGLE_VIDEO_AYAH_LIMIT ? (
        <ErrorNotice
          tone="warning"
          title="This range is long for one video"
          message={`${count} ayahs will make a long single video. Batch mode renders one video per ayah instead, with its own queue and “download all”.`}
          actionLabel="Convert to batch"
          action={onConvertToBatch}
        />
      ) : null}
    </div>
  );
}

/** Picker metadata that surfaces the scholarly-review state of a source. */
function editionOption(edition: Edition): Option {
  const status = edition.review.status;
  return {
    id: edition.id,
    label:
      edition.kind === "translation" || edition.kind === "tafsir"
        ? `${edition.languageLabel} — ${edition.name}`
        : edition.name,
    sublabel:
      status === "verified"
        ? edition.translator
        : (edition.review.note ?? edition.translator),
    meta: reviewLabel(edition),
  };
}

export function TextStep({
  doc,
  update,
  missing,
  disputed,
}: {
  doc: ProjectDoc;
  update: Update;
  missing: string[];
  disputed: DisputedVerse[];
}) {
  const showTransliteration =
    doc.layout === "trilingual" || doc.layout === "karaoke";

  const selectedTranslations = doc.translationIds
    .map(findEdition)
    .filter((e): e is Edition => Boolean(e));
  const unreviewed = selectedTranslations.filter((e) => !isVerified(e));
  // The spec's guidance on disputed verses: prefer several respected
  // translations side by side over silently shipping one reading.
  const singleTranslationOnDisputed =
    disputed.length > 0 && doc.translationIds.length < 2 && doc.layout !== "arabic";

  return (
    <div className="space-y-4">
      <Segmented<LayoutId>
        label="Layout"
        value={doc.layout}
        options={LAYOUTS.map((l) => ({ id: l.id, label: l.label }))}
        onChange={(layout) => update({ layout })}
      />
      <p className="-mt-1 text-xs text-mist-500">
        {LAYOUTS.find((l) => l.id === doc.layout)?.description}
      </p>

      <SheetPicker
        label="Arabic script"
        value={doc.arabicEdition}
        searchable={false}
        options={ARABIC_SCRIPTS.map((e) => ({
          ...editionOption(e),
          sublabel: e.sources.map((s) => s.provider).join(" → "),
        }))}
        onChange={(id) => update({ arabicEdition: id })}
      />

      {showTransliteration ? (
        <SheetPicker
          label="Transliteration"
          value={doc.transliterationId ?? ""}
          options={TRANSLITERATIONS.map((e) => ({
            ...editionOption(e),
            label: e.name,
            meta: e.languageLabel,
          }))}
          onChange={(id) => update({ transliterationId: id })}
        />
      ) : null}

      {doc.layout !== "arabic" ? (
        <SheetPicker
          label="Translations"
          multiple
          values={doc.translationIds}
          description={`${TRANSLATIONS.length} editions across ${TRANSLATION_LANGUAGES.length} languages. Pick more than one for a side-by-side layout — the translator is always shown on-screen.`}
          options={TRANSLATIONS.map(editionOption)}
          onChangeMultiple={(ids) =>
            update({ translationIds: ids.length ? ids : ["en.sahih"] })
          }
        />
      ) : null}

      {doc.layout !== "arabic" ? (
        <SheetPicker
          label="Tafsir footnote"
          value={doc.tafsirId ?? ""}
          searchable={false}
          description="Optional short commentary shown under the verse, labelled and attributed separately. Tafsir is scholarly explanation, not scripture."
          options={[
            { id: "", label: "None", sublabel: "No commentary footnote" },
            ...TAFSIRS.map(editionOption),
          ]}
          onChange={(id) => update({ tafsirId: id || null })}
        />
      ) : null}

      {singleTranslationOnDisputed ? (
        <ErrorNotice
          tone="warning"
          title="This selection includes a commonly disputed verse"
          message={`${disputed
            .map((v) => `${v.surah}:${v.ayah}`)
            .join(", ")} — respected translations differ here. Showing two translations side by side lets viewers see the difference instead of trusting one reading.`}
          actionLabel="Add a second translation"
          action={() =>
            update({
              translationIds: Array.from(
                new Set([
                  ...doc.translationIds,
                  DEFAULT_SAFE_TRANSLATIONS.find(
                    (e) => !doc.translationIds.includes(e.id),
                  )?.id ?? "en.itani",
                ]),
              ),
            })
          }
        />
      ) : null}

      {disputed.length ? (
        <Card>
          <SectionTitle hint={`${disputed.length} in this scope`}>
            Where translators differ
          </SectionTitle>
          <ul className="space-y-2.5 text-xs text-mist-400">
            {disputed.map((verse) => (
              <li key={`${verse.surah}:${verse.ayah}`}>
                <span className="font-semibold text-mist-200">
                  {verse.surah}:{verse.ayah}
                </span>{" "}
                — {verse.note}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      {unreviewed.length ? (
        <ErrorNotice
          tone="warning"
          title="A selected source is not cleared for default use"
          message={unreviewed
            .map((e) => `${e.name}: ${e.review.note ?? reviewLabel(e)}`)
            .join(" · ")}
        />
      ) : null}

      {missing.length ? (
        <ErrorNotice
          tone="warning"
          title="A source isn't available for this range"
          message={`${missing
            .map((id) => findEdition(id)?.name ?? id)
            .join(", ")} couldn't be loaded for every ayah in this selection. Pick another edition or shorten the range.`}
        />
      ) : null}

      <Card>
        <SectionTitle>Source transparency</SectionTitle>
        <ul className="space-y-1.5 text-xs text-mist-400">
          <li>
            Arabic text and translations come from Tanzil via the Al Quran Cloud
            API, with a second verified mirror as fallback.
          </li>
          <li>
            Attribution for every source you select is written into the video and
            the export sidecar automatically.
          </li>
          <li>
            Sources marked <em>Awaiting review</em> are selectable but never
            pre-selected, and re-review falls due every {REVIEW_INTERVAL_MONTHS}{" "}
            months. <Link href="/help#review" className="underline underline-offset-4">How review works</Link>.
          </li>
        </ul>
      </Card>
    </div>
  );
}

export function AudioStep({ doc, update }: { doc: ProjectDoc; update: Update }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [previewing, setPreviewing] = useState<string | null>(null);

  const previewReciter = (id: string) => {
    if (!audioRef.current) audioRef.current = new Audio();
    const audio = audioRef.current;
    if (previewing === id) {
      audio.pause();
      setPreviewing(null);
      return;
    }
    audio.src = `/api/audio?reciter=${id}&surah=${doc.surah}&ayah=${doc.from}`;
    audio.play().catch(() => setPreviewing(null));
    setPreviewing(id);
    audio.onended = () => setPreviewing(null);
  };

  useEffect(() => () => audioRef.current?.pause(), []);

  const translationLanguages = useMemo(
    () =>
      doc.translationIds
        .map((id) => findEdition(id)?.language)
        .filter((l): l is string => Boolean(l)),
    [doc.translationIds],
  );

  // Narrators recorded in a language the project actually shows come first, so
  // the dialect/accent choice is framed by what the viewer will be reading.
  const matchingNarrators = useMemo(
    () => narratorsForLanguages(translationLanguages),
    [translationLanguages],
  );
  const narratorOptions: Option[] = useMemo(() => {
    const ordered = [
      ...matchingNarrators,
      ...NARRATORS.filter((n) => !matchingNarrators.includes(n)),
    ];
    return ordered.map((n) => ({
      id: n.id,
      label: n.name,
      sublabel: n.accent
        ? `${n.accent}${matchingNarrators.includes(n) ? " · matches a chosen translation" : ""}`
        : undefined,
      meta: n.language?.toUpperCase(),
    }));
  }, [matchingNarrators]);

  const defaultNarrator = matchingNarrators[0] ?? NARRATORS[0];
  const activeNarrator = doc.narratorId ? findReciter(doc.narratorId) : undefined;
  const narratorLanguageMismatch =
    activeNarrator?.language &&
    translationLanguages.length > 0 &&
    !translationLanguages.includes(activeNarrator.language);

  return (
    <div className="space-y-4">
      <SheetPicker
        label="Reciter (Arabic)"
        value={doc.reciterId}
        description={`${RECITERS.length} verified human qaris. Arabic recitation is never AI-generated.`}
        options={RECITERS.map((r) => ({
          id: r.id,
          label: r.name,
          sublabel: r.arabicName,
          meta: r.style ? RECITATION_STYLE_LABEL[r.style] : "Human qari",
        }))}
        onChange={(id) => update({ reciterId: id })}
      />
      <p className="-mt-1 text-xs text-mist-500">
        Murattal is measured, everyday recitation. Mujawwad is slower and melodic
        — it suits short clips but runs noticeably longer per ayah.
      </p>

      <div className="flex flex-wrap gap-2">
        {RECITERS.slice(0, 4).map((reciter) => (
          <button
            key={reciter.id}
            onClick={() => previewReciter(reciter.id)}
            className="tap rounded-full border border-jade-500/20 bg-ink-850/70 px-3.5 text-xs text-mist-300 hover:border-jade-500/40"
          >
            {previewing === reciter.id ? "■ Stop" : "▶"} {reciter.name.split(" ")[0]}
          </button>
        ))}
      </div>

      <Card>
        <SectionTitle hint={`${NARRATORS.length} voices`}>
          Translation narration
        </SectionTitle>
        <p className="mb-3 text-xs text-mist-400">
          Plays after the Arabic recitation of each ayah, never over it — the
          format used by long-running channels like The Meaning of Islam. Every
          narrator here is a human recording.
        </p>
        <Toggle
          label="Add spoken translation"
          checked={Boolean(doc.narratorId)}
          onChange={(on) => update({ narratorId: on ? defaultNarrator.id : null })}
        />
        {doc.narratorId ? (
          <div className="mt-3 space-y-3">
            <SheetPicker
              label="Narrator voice & accent"
              value={doc.narratorId}
              searchable={false}
              description="Each voice is a human recording of a specific translation, listed with its regional accent."
              options={narratorOptions}
              onChange={(id) => update({ narratorId: id })}
            />

            {narratorLanguageMismatch ? (
              <ErrorNotice
                tone="info"
                title="Narration language differs from your captions"
                message={`This voice reads a ${activeNarrator?.language?.toUpperCase()} translation while your on-screen text is in ${translationLanguages
                  .map((l) => l.toUpperCase())
                  .join(", ")}. That is fine for a bilingual audience — just make sure it is deliberate.`}
                actionLabel={
                  matchingNarrators.length ? "Use a matching voice" : undefined
                }
                action={
                  matchingNarrators.length
                    ? () => update({ narratorId: matchingNarrators[0].id })
                    : undefined
                }
              />
            ) : null}

            <div className="flex flex-wrap gap-2">
              {narratorOptions.slice(0, 4).map((option) => (
                <button
                  key={option.id}
                  onClick={() => previewReciter(option.id)}
                  className="tap rounded-full border border-jade-500/20 bg-ink-850/70 px-3.5 text-xs text-mist-300 hover:border-jade-500/40"
                >
                  {previewing === option.id ? "■ Stop" : "▶"} {option.label}
                </button>
              ))}
            </div>
            <Toggle
              label="This narration is AI-generated"
              description="Adds a required on-video disclosure. Only ever applies to the translation track."
              checked={doc.aiNarration}
              onChange={(aiNarration) =>
                update({ aiNarration, aiNarrationConsent: false })
              }
            />
            {doc.aiNarration ? (
              <div className="rounded-xl border border-warn-500/40 bg-warn-500/10 p-3">
                <Toggle
                  label="I own this voice or have the owner's permission"
                  description="Required before export. Your confirmation is logged separately from the audio."
                  checked={doc.aiNarrationConsent}
                  onChange={(aiNarrationConsent) => update({ aiNarrationConsent })}
                />
              </div>
            ) : null}
          </div>
        ) : null}
      </Card>

      <Card>
        <SectionTitle>Pacing</SectionTitle>
        <label className="block text-xs text-mist-400" htmlFor="gap">
          Pause between ayahs — {doc.gapSeconds.toFixed(2)}s
        </label>
        <input
          id="gap"
          type="range"
          min={0}
          max={2}
          step={0.05}
          value={doc.gapSeconds}
          onChange={(event) => update({ gapSeconds: Number(event.target.value) })}
          className="mt-2 w-full accent-jade-500"
        />
      </Card>
    </div>
  );
}

export function DesignStep({
  doc,
  update,
  kit,
}: {
  doc: ProjectDoc;
  update: Update;
  kit: BrandKit;
}) {
  const { kits, upsert, duplicate } = useKits();
  const [confirmLockedEdit, setConfirmLockedEdit] = useState(false);

  const editKit = (patch: Partial<BrandKit>) => {
    if (kit.locked) {
      setConfirmLockedEdit(true);
      return;
    }
    upsert({ ...kit, ...patch });
  };

  const editPalette = (key: keyof BrandKit["palette"], value: string) =>
    editKit({ palette: { ...kit.palette, [key]: value } });

  const uploadLogo = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => editKit({ logo: String(reader.result) });
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4">
      <SheetPicker
        label="Brand kit"
        value={kit.id}
        options={kits.map((k) => ({
          id: k.id,
          label: k.name,
          sublabel: `${k.arabicFont} · ${k.latinFont}`,
          meta: k.locked ? "Locked" : undefined,
        }))}
        onChange={(id) => {
          update({ kitId: id });
          track("brand_kit_reused", {
            kit: kits.find((k) => k.id === id)?.name ?? id,
          });
        }}
      />

      {confirmLockedEdit ? (
        <ErrorNotice
          tone="warning"
          title="This brand kit is locked"
          message="Locked kits are shared with other projects and in-progress batches. Duplicate it to make changes safely."
          actionLabel="Duplicate kit"
          action={() => {
            const copy = duplicate(kit.id);
            if (copy) update({ kitId: copy.id });
            setConfirmLockedEdit(false);
          }}
        />
      ) : null}

      <Segmented
        label="Dimensions"
        value={doc.aspectId}
        options={ASPECTS.map((a) => ({ id: a.id, label: a.label.split(" ")[0] }))}
        onChange={(aspectId) => update({ aspectId })}
      />
      <p className="-mt-1 text-xs text-mist-500">
        {ASPECTS.find((a) => a.id === doc.aspectId)?.platform}
      </p>

      <Card>
        <SectionTitle>Typography</SectionTitle>
        <div className="space-y-3">
          <SheetPicker
            label="Arabic font"
            value={kit.arabicFont}
            searchable={false}
            options={ARABIC_FONTS.map((f) => ({
              id: f.id,
              label: f.label,
              sublabel: f.note,
            }))}
            onChange={(arabicFont) => editKit({ arabicFont })}
          />
          <SheetPicker
            label="Latin font"
            value={kit.latinFont}
            searchable={false}
            options={LATIN_FONTS.map((f) => ({
              id: f.id,
              label: f.label,
              sublabel: f.note,
            }))}
            onChange={(latinFont) => editKit({ latinFont })}
          />
        </div>
      </Card>

      <Card>
        <SectionTitle hint={`${Math.round(kit.patternOpacity * 100)}% opacity`}>
          Pattern
        </SectionTitle>
        <div className="grid grid-cols-4 gap-2">
          {PATTERNS.map((pattern) => (
            <button
              key={pattern.id}
              onClick={() => editKit({ pattern: pattern.id as PatternId })}
              className={`tap rounded-lg border px-2 py-2 text-[0.68rem] ${
                kit.pattern === pattern.id
                  ? "border-jade-500/60 bg-jade-500/10 text-jade-300"
                  : "border-jade-500/15 bg-ink-850/60 text-mist-400"
              }`}
            >
              {pattern.label}
            </button>
          ))}
        </div>
        <input
          type="range"
          aria-label="Pattern opacity"
          min={0}
          max={0.4}
          step={0.01}
          value={kit.patternOpacity}
          onChange={(event) =>
            editKit({ patternOpacity: Number(event.target.value) })
          }
          className="mt-3 w-full accent-jade-500"
        />
      </Card>

      <Card>
        <SectionTitle>Colours</SectionTitle>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {(
            [
              ["bg", "Background"],
              ["bgAccent", "Gradient"],
              ["arabic", "Arabic"],
              ["transliteration", "Translit"],
              ["translation", "Translation"],
              ["accent", "Accent"],
              ["pattern", "Pattern"],
              ["muted", "Caption"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 text-xs text-mist-400">
              <input
                type="color"
                value={kit.palette[key]}
                onChange={(event) => editPalette(key, event.target.value)}
                aria-label={label}
                className="h-8 w-8 shrink-0 cursor-pointer rounded-lg border border-jade-500/20 bg-transparent"
              />
              {label}
            </label>
          ))}
        </div>
      </Card>

      <Card>
        <SectionTitle>Logo &amp; watermark</SectionTitle>
        <div className="flex items-center gap-3">
          <label className="tap inline-flex cursor-pointer items-center rounded-xl border border-jade-500/25 bg-ink-850/70 px-4 text-sm hover:border-jade-500/50">
            {kit.logo ? "Replace logo" : "Upload logo"}
            <input
              type="file"
              accept="image/png,image/jpeg,image/svg+xml,image/webp"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) uploadLogo(file);
              }}
            />
          </label>
          {kit.logo ? (
            <Button
              variant="danger"
              className="h-10 px-3 text-xs"
              onClick={() => editKit({ logo: undefined })}
            >
              Remove
            </Button>
          ) : null}
        </div>
        <input
          type="text"
          value={kit.watermark ?? ""}
          placeholder="@yourhandle"
          aria-label="Watermark text"
          onChange={(event) => editKit({ watermark: event.target.value })}
          className="tap mt-3 w-full rounded-xl border border-jade-500/20 bg-ink-850 px-4 text-sm outline-none placeholder:text-mist-500 focus:border-jade-500/50"
        />
      </Card>
    </div>
  );
}

function NumberField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="flex-1">
      <span className="mb-1 block text-[0.68rem] font-semibold tracking-[0.14em] text-mist-500 uppercase">
        {label}
      </span>
      <input
        type="number"
        inputMode="numeric"
        value={value}
        min={min}
        max={max}
        onChange={(event) => onChange(Number(event.target.value))}
        className="tap w-full rounded-xl border border-jade-500/20 bg-ink-850 px-3 text-center text-lg outline-none focus:border-jade-500/50"
      />
    </label>
  );
}
