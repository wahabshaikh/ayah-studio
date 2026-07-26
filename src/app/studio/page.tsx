"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  attributionLine,
  findAspect,
  findEdition,
  getSurah,
} from "@/lib/quran/catalog";
import { track } from "@/lib/analytics";
import { useFontsReady, useInstallPrompt, useVerseRanges } from "@/lib/hooks";
import {
  PLATFORMS,
  buildCaption,
  checkFit,
  findPlatform,
  platformsForAspect,
} from "@/lib/export/platforms";
import { disputedInRange } from "@/lib/quran/review";
import { scopeRanges } from "@/lib/quran/scope";
import { useKits } from "@/lib/store/kits";
import { useProject, type ProjectDoc } from "@/lib/store/project";
import {
  buildRenderItems,
  captionsSrt,
  exportFilename,
  type SceneConfig,
} from "@/lib/render/scene";
import { usePlayer, type PlayerState } from "@/lib/render/use-player";
import {
  AudioStep,
  DesignStep,
  ScopeStep,
  SINGLE_VIDEO_AYAH_LIMIT,
  TextStep,
} from "@/components/studio/steps";
import { PreviewStage } from "@/components/studio/preview-stage";
import {
  Button,
  Card,
  ErrorNotice,
  Progress,
  SectionTitle,
  Segmented,
  Toggle,
} from "@/components/ui";

const STEPS = [
  { id: "scope", label: "Scope" },
  { id: "text", label: "Text" },
  { id: "audio", label: "Audio" },
  { id: "design", label: "Design" },
  { id: "preview", label: "Preview" },
  { id: "export", label: "Export" },
] as const;

type StepId = (typeof STEPS)[number]["id"];

export default function StudioPage() {
  const router = useRouter();
  const { doc, update, undo, redo, past, future } = useProject();
  const kits = useKits();
  const install = useInstallPrompt();

  const [step, setStep] = useState<StepId>("scope");
  const [fidelity, setFidelity] = useState<"draft" | "high">("draft");
  const [exported, setExported] = useState<{ name: string; url: string } | null>(null);
  const [showInstall, setShowInstall] = useState(false);

  const kit = kits.kits.find((k) => k.id === doc.kitId) ?? kits.kits[0];
  const surah = getSurah(doc.surah);

  const editionIds = useMemo(() => {
    const ids = [doc.arabicEdition];
    if (
      (doc.layout === "trilingual" || doc.layout === "karaoke") &&
      doc.transliterationId
    ) {
      ids.push(doc.transliterationId);
    }
    if (doc.layout !== "arabic") {
      ids.push(...doc.translationIds);
      if (doc.tafsirId) ids.push(doc.tafsirId);
    }
    return Array.from(new Set(ids));
  }, [
    doc.arabicEdition,
    doc.layout,
    doc.transliterationId,
    doc.translationIds,
    doc.tafsirId,
  ]);

  const ranges = useMemo(
    () =>
      scopeRanges({
        scopeMode: doc.scopeMode,
        surah: doc.surah,
        from: doc.from,
        to: doc.to,
        juz: doc.juz,
      }),
    [doc.scopeMode, doc.surah, doc.from, doc.to, doc.juz],
  );
  const verses = useVerseRanges(ranges, editionIds);
  const fontsReady = useFontsReady([kit.arabicFont, kit.latinFont]);

  const logoImage = useLogo(kit.logo);

  const config: SceneConfig = useMemo(
    () => ({
      arabicEdition: doc.arabicEdition,
      transliterationId: doc.transliterationId,
      translationIds: doc.translationIds,
      tafsirId: doc.tafsirId,
      reciterId: doc.reciterId,
      narratorId: doc.narratorId,
      layout: doc.layout,
      aspectId: doc.aspectId,
      wordHighlight: doc.wordHighlight,
      showSafeZones: doc.showSafeZones,
      aiNarration: doc.aiNarration,
    }),
    [doc],
  );

  const items = useMemo(() => {
    if (!verses.data || !fontsReady) return [];
    return buildRenderItems(verses.data.verses, config, kit, logoImage);
  }, [verses.data, config, kit, logoImage, fontsReady]);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const player = usePlayer(canvasRef, items, { gapSeconds: doc.gapSeconds });

  const missingEditions = useMemo(() => {
    if (!verses.data) return [];
    const missing = new Set<string>();
    for (const verse of verses.data.verses) {
      for (const id of verse.missing) missing.add(id);
    }
    return [...missing];
  }, [verses.data]);

  const disputedVerses = useMemo(
    () => disputedInRange(verses.data?.verses ?? []),
    [verses.data],
  );

  const attribution = useMemo(
    () =>
      attributionLine({
        arabicEdition: doc.arabicEdition,
        translationIds: doc.layout === "arabic" ? [] : doc.translationIds,
        transliterationId:
          doc.layout === "trilingual" || doc.layout === "karaoke"
            ? doc.transliterationId ?? undefined
            : undefined,
        tafsirId:
          doc.layout === "arabic" ? undefined : doc.tafsirId ?? undefined,
        reciterId: doc.reciterId,
        narratorId: doc.narratorId ?? undefined,
      }),
    [
      doc.arabicEdition,
      doc.layout,
      doc.translationIds,
      doc.transliterationId,
      doc.tafsirId,
      doc.reciterId,
      doc.narratorId,
    ],
  );

  /** First translated verse in scope, used to prefill the publish caption. */
  const captionVerseText = useMemo(() => {
    const verse = verses.data?.verses[0];
    const id = doc.translationIds[0];
    if (!verse || !id || doc.layout === "arabic") return undefined;
    return verse.texts[id];
  }, [verses.data, doc.translationIds, doc.layout]);

  const aspect = findAspect(doc.aspectId);
  const verseRefs = items.map((item) => `${item.surah}:${item.ayah}`);
  const consentBlocked = doc.aiNarration && !doc.aiNarrationConsent;

  useEffect(() => {
    if (step === "preview" && fidelity === "high") player.prepare();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  useEffect(() => {
    track("first_project_started");
  }, []);

  useEffect(() => {
    if (install.installed) track("pwa_installed");
  }, [install.installed]);

  const handleExport = async () => {
    const result = await player.exportVideo(30);
    if (!result) return;
    const name = exportFilename(
      doc.surah,
      doc.from,
      doc.to,
      config,
      result.extension,
    );
    const url = URL.createObjectURL(result.blob);
    setExported({ name, url });
    download(url, name);

    const languages =
      doc.layout === "arabic"
        ? "ar"
        : doc.translationIds
            .map((id) => findEdition(id)?.language ?? id)
            .join("-");
    track("video_export_completed", {
      verseRef: `${doc.surah}:${doc.from}${doc.from === doc.to ? "" : `-${doc.to}`}`,
      languages,
      ayahCount: items.length,
      layout: doc.layout,
      aspect: doc.aspectId,
      tafsir: Boolean(doc.tafsirId),
      narration: Boolean(doc.narratorId),
    });
    track("first_export_completed", { languages });

    if (install.available) {
      setShowInstall(true);
      track("install_prompt_shown");
    }
  };

  const downloadCaptions = () => {
    const engineSegments = player.duration > 0;
    if (!engineSegments) return;
    const srt = captionsSrt(
      items.map((item, index) => ({
        start: index * (player.duration / items.length),
        duration: player.duration / items.length,
        text:
          item.scene.blocks
            .filter((b) => b.kind === "translation")
            .map((b) => b.text)
            .join("\n") || item.scene.blocks[0]?.text || "",
      })),
    );
    const url = URL.createObjectURL(new Blob([srt], { type: "text/plain" }));
    download(url, exportFilename(doc.surah, doc.from, doc.to, config, "srt"));
    URL.revokeObjectURL(url);
  };

  const stepIndex = STEPS.findIndex((s) => s.id === step);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-4 pb-[calc(6.5rem+var(--safe-bottom))] lg:pb-10">
      <div className="mb-4 flex items-center gap-3">
        <input
          value={doc.name}
          onChange={(event) => update({ name: event.target.value })}
          aria-label="Project name"
          className="min-w-0 flex-1 truncate rounded-lg bg-transparent py-1 font-display text-xl outline-none focus:bg-ink-850 focus:px-2"
        />
        <Button
          variant="ghost"
          className="h-9 w-9 px-0"
          aria-label="Undo"
          disabled={!past.length}
          onClick={undo}
        >
          ↺
        </Button>
        <Button
          variant="ghost"
          className="h-9 w-9 px-0"
          aria-label="Redo"
          disabled={!future.length}
          onClick={redo}
        >
          ↻
        </Button>
      </div>

      <nav aria-label="Steps" className="mb-5">
        <ol className="scroll-hide flex gap-1.5 overflow-x-auto">
          {STEPS.map((item, index) => (
            <li key={item.id}>
              <button
                onClick={() => setStep(item.id)}
                aria-current={step === item.id ? "step" : undefined}
                className={`tap flex shrink-0 items-center gap-2 rounded-full px-3.5 text-sm transition-colors ${
                  step === item.id
                    ? "bg-jade-500 font-semibold text-ink-950"
                    : index < stepIndex
                      ? "bg-jade-500/15 text-jade-300"
                      : "bg-ink-850/70 text-mist-400"
                }`}
              >
                <span className="text-[0.68rem] opacity-70">{index + 1}</span>
                {item.label}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          {verses.error ? (
            <ErrorNotice
              title="We couldn't load this verse range"
              message="The Qur'an text sources are unreachable right now. Retry, or pick a different translation."
              actionLabel="Retry"
              action={verses.reload}
              details={verses.error}
            />
          ) : null}

          {verses.fromCache ? (
            <ErrorNotice
              tone="info"
              title="Showing your offline copy"
              message="This text came from your device cache. It will refresh automatically when the network is back."
            />
          ) : null}

          {verses.data?.degraded.length ? (
            <ErrorNotice
              tone="info"
              title="Using a mirror for one source"
              message={`${verses.data.degraded
                .map((id) => findEdition(id)?.name ?? id)
                .join(", ")} came from the backup mirror. Same edition, same translator.`}
            />
          ) : null}

          {step === "scope" ? (
            <ScopeStep
              doc={doc}
              update={update}
              onConvertToBatch={() => router.push("/batch")}
            />
          ) : null}
          {step === "text" ? (
            <TextStep
              doc={doc}
              update={update}
              missing={missingEditions}
              disputed={disputedVerses}
            />
          ) : null}
          {step === "audio" ? <AudioStep doc={doc} update={update} /> : null}
          {step === "design" ? (
            <DesignStep doc={doc} update={update} kit={kit} />
          ) : null}

          {step === "preview" ? (
            <div className="space-y-4">
              <Card>
                <SectionTitle>Preview options</SectionTitle>
                <Toggle
                  label="Word-by-word highlight"
                  description="Timing is estimated from the ayah duration, not word-level data."
                  checked={doc.wordHighlight}
                  onChange={(wordHighlight) => update({ wordHighlight })}
                  disabled={doc.layout !== "karaoke"}
                />
                <Toggle
                  label="Safe-zone guides"
                  description="Shows where platform UI overlaps your text. Preview only."
                  checked={doc.showSafeZones}
                  onChange={(showSafeZones) => update({ showSafeZones })}
                />
              </Card>

              {player.audioFailures.length ? (
                <ErrorNotice
                  tone="warning"
                  title="Some recitation audio is missing"
                  message={`Audio isn't available for ${player.audioFailures
                    .map((f) => `${f.surah}:${f.ayah}`)
                    .join(", ")} from this reciter. Timing was estimated — pick another reciter for full coverage.`}
                />
              ) : null}

              {player.serverRenderRequired ? (
                <ErrorNotice
                  tone="warning"
                  title="This browser can't render in-app"
                  message="Your browser doesn't support in-app video recording. Use Chrome or Edge on desktop or Android to export."
                />
              ) : null}

              {player.error ? (
                <ErrorNotice
                  title="Preview couldn't be prepared"
                  message="We couldn't load everything this preview needs. Retry, or switch reciter."
                  actionLabel="Retry"
                  action={player.prepare}
                  details={player.error}
                />
              ) : null}
            </div>
          ) : null}

          {step === "export" ? (
            <ExportPanel
              doc={doc}
              config={config}
              player={player}
              consentBlocked={consentBlocked}
              onExport={handleExport}
              onCaptions={downloadCaptions}
              exported={exported}
              itemCount={items.length}
              attribution={attribution}
              captionVerseText={captionVerseText}
              watermark={kit.watermark}
              surahName={surah.englishName}
            />
          ) : null}
        </div>

        <aside className="lg:sticky lg:top-20 lg:self-start">
          {items.length ? (
            <PreviewStage
              canvasRef={canvasRef}
              player={player}
              aspect={aspect}
              verseRefs={verseRefs}
              fidelity={fidelity}
              onFidelityChange={setFidelity}
            />
          ) : (
            <div
              className="skeleton mx-auto w-full rounded-2xl"
              style={{ maxWidth: 340, aspectRatio: `${aspect.width} / ${aspect.height}` }}
            />
          )}

          <Card className="mt-4">
            <SectionTitle>Attribution baked into export</SectionTitle>
            <p className="text-xs leading-relaxed text-mist-400">{attribution}</p>
          </Card>
        </aside>
      </div>

      {showInstall && install.available ? (
        <div className="fixed inset-x-4 bottom-24 z-40 mx-auto max-w-md rounded-2xl border border-jade-500/30 bg-ink-900 p-4 shadow-2xl lg:bottom-6">
          <p className="text-sm font-semibold">Install Ayah Studio</p>
          <p className="mt-1 text-xs text-mist-400">
            Add it to your home screen for one-tap access and faster reloads.
          </p>
          <div className="mt-3 flex gap-2">
            <Button
              variant="primary"
              className="h-9 flex-1 text-xs"
              onClick={() => {
                install.promptInstall();
                setShowInstall(false);
              }}
            >
              Install
            </Button>
            <Button
              variant="ghost"
              className="h-9 text-xs"
              onClick={() => setShowInstall(false)}
            >
              Not now
            </Button>
          </div>
        </div>
      ) : null}

      {/* Thumb-reachable action bar; hidden on desktop where the sidebar takes over. */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-jade-500/10 bg-ink-950/95 px-4 pt-3 pb-[calc(0.75rem+var(--safe-bottom))] backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center gap-2">
          <Button
            variant="outline"
            className="flex-1"
            disabled={stepIndex === 0}
            onClick={() => setStep(STEPS[Math.max(0, stepIndex - 1)].id)}
          >
            Back
          </Button>
          {step === "export" ? (
            <Button
              variant="primary"
              className="flex-[2]"
              disabled={consentBlocked || player.status === "exporting"}
              onClick={handleExport}
            >
              {player.status === "exporting" ? "Exporting…" : "Export video"}
            </Button>
          ) : (
            <Button
              variant="primary"
              className="flex-[2]"
              onClick={() =>
                setStep(STEPS[Math.min(STEPS.length - 1, stepIndex + 1)].id)
              }
            >
              Next: {STEPS[Math.min(STEPS.length - 1, stepIndex + 1)].label}
            </Button>
          )}
        </div>
      </div>

      <div className="mt-6 hidden items-center gap-2 lg:flex">
        <Button
          variant="outline"
          disabled={stepIndex === 0}
          onClick={() => setStep(STEPS[Math.max(0, stepIndex - 1)].id)}
        >
          Back
        </Button>
        <Button
          variant="primary"
          onClick={() =>
            setStep(STEPS[Math.min(STEPS.length - 1, stepIndex + 1)].id)
          }
          disabled={stepIndex === STEPS.length - 1}
        >
          Next
        </Button>
        <Link
          href="/batch"
          className="ml-auto text-sm text-mist-400 underline underline-offset-4 hover:text-mist-100"
        >
          Need one video per ayah? Open batch mode →
        </Link>
      </div>

      <p className="mt-8 text-center text-xs text-mist-500">
        {surah.englishName} · {surah.englishNameTranslation} ·{" "}
        {doc.to - doc.from + 1} ayah{doc.to - doc.from ? "s" : ""}
        {doc.to - doc.from + 1 > SINGLE_VIDEO_AYAH_LIMIT
          ? " · consider batch mode"
          : ""}
      </p>
    </div>
  );
}

function ExportPanel({
  doc,
  config,
  player,
  consentBlocked,
  onExport,
  onCaptions,
  exported,
  itemCount,
  attribution,
  captionVerseText,
  watermark,
  surahName,
}: {
  doc: ProjectDoc;
  config: SceneConfig;
  player: PlayerState;
  consentBlocked: boolean;
  onExport: () => void;
  onCaptions: () => void;
  exported: { name: string; url: string } | null;
  itemCount: number;
  attribution: string;
  captionVerseText?: string;
  watermark?: string;
  surahName: string;
}) {
  const aspect = findAspect(doc.aspectId);
  const estimate = player.duration || itemCount * 8;

  return (
    <div className="space-y-4">
      <Card>
        <SectionTitle hint={`${aspect.width}×${aspect.height}`}>
          Export summary
        </SectionTitle>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <Detail label="Filename">
            <code className="text-xs break-all text-jade-300">
              {exportFilename(doc.surah, doc.from, doc.to, config, "mp4")}
            </code>
          </Detail>
          <Detail label="Format">{aspect.label}</Detail>
          <Detail label="Ayahs">{itemCount}</Detail>
          <Detail label="Estimated length">{Math.round(estimate)}s</Detail>
        </dl>
        <p className="mt-3 text-xs text-mist-500">
          Recording happens in real time in your browser, so an export takes about
          as long as the video runs. Keep this tab visible until it finishes.
        </p>
      </Card>

      {consentBlocked ? (
        <ErrorNotice
          title="Confirm voice consent before exporting"
          message="You marked this narration as AI-generated. Confirm you own the voice or have the owner's permission on the Audio step."
        />
      ) : null}

      {player.status === "exporting" ? (
        <Card>
          <Progress value={player.exportProgress} label="Recording" />
          <Button
            variant="danger"
            className="mt-3 w-full"
            onClick={player.cancelExport}
          >
            Cancel export
          </Button>
        </Card>
      ) : (
        <Button
          variant="primary"
          className="h-12 w-full"
          disabled={consentBlocked || !itemCount}
          onClick={onExport}
        >
          Export video
        </Button>
      )}

      {exported ? (
        <Card>
          <SectionTitle>Last export</SectionTitle>
          <p className="text-sm break-all text-mist-200">{exported.name}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={exported.url}
              download={exported.name}
              className="tap inline-flex items-center rounded-xl border border-jade-500/25 bg-ink-850/70 px-4 text-sm hover:border-jade-500/50"
            >
              Download again
            </a>
            <Button variant="subtle" className="text-xs" onClick={onCaptions}>
              Download captions (.srt)
            </Button>
          </div>
        </Card>
      ) : null}

      <PublishPanel
        aspectId={doc.aspectId}
        durationSeconds={estimate}
        surahName={surahName}
        verseRef={doc.from === doc.to ? `${doc.surah}:${doc.from}` : `${doc.surah}:${doc.from}-${doc.to}`}
        translationText={captionVerseText}
        attribution={attribution}
        watermark={watermark}
        aiNarration={doc.aiNarration}
      />
    </div>
  );
}

/**
 * Packaging help for publishing — recommended dimensions, a caption with the
 * required attribution already in it, and the pre-publish checks for the target
 * platform. Nothing is uploaded from here; no platform account is connected.
 */
function PublishPanel({
  aspectId,
  durationSeconds,
  surahName,
  verseRef,
  translationText,
  attribution,
  watermark,
  aiNarration,
}: {
  aspectId: string;
  durationSeconds: number;
  surahName: string;
  verseRef: string;
  translationText?: string;
  attribution: string;
  watermark?: string;
  aiNarration: boolean;
}) {
  const suggested = platformsForAspect(aspectId)[0] ?? PLATFORMS[0];
  const [platformId, setPlatformId] = useState(suggested.id);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState(false);

  const platform = findPlatform(platformId);
  const fit = checkFit(platform, aspectId, durationSeconds);
  const caption = buildCaption(platform, {
    surahName,
    verseRef,
    translationText,
    attribution,
    watermark,
    aiNarration,
  });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(caption);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access can be denied; the textarea below stays selectable.
    }
  };

  return (
    <Card>
      <SectionTitle hint="Nothing is uploaded from here">
        Publish checklist
      </SectionTitle>

      <Segmented
        label="Platform"
        value={platformId}
        options={PLATFORMS.map((p) => ({ id: p.id, label: p.label }))}
        onChange={(id) => {
          setPlatformId(id);
          setChecked({});
        }}
      />

      {!fit.aspectMatches ? (
        <div className="mt-3">
          <ErrorNotice
            tone="warning"
            title={`${platform.label} expects ${fit.recommendedAspectLabel}`}
            message={`This project exports at ${findAspect(aspectId).label}. Change the dimensions on the Design step to avoid letterboxing or a crop.`}
          />
        </div>
      ) : null}

      {fit.durationExceeded ? (
        <div className="mt-3">
          <ErrorNotice
            tone="warning"
            title="Longer than this format allows"
            message={`${Math.round(durationSeconds)}s exceeds the ${platform.maxSeconds}s limit for ${platform.label}. Shorten the verse range or switch to batch mode.`}
          />
        </div>
      ) : null}

      <div className="mt-4">
        <SectionTitle hint={`${caption.length}/${platform.captionLimit}`}>
          Caption
        </SectionTitle>
        <textarea
          readOnly
          value={caption}
          rows={8}
          aria-label={`${platform.label} caption`}
          className="w-full rounded-xl border border-jade-500/20 bg-ink-850 p-3 font-mono text-xs text-mist-300 outline-none focus:border-jade-500/50"
        />
        <Button variant="subtle" className="mt-2 h-9 text-xs" onClick={copy}>
          {copied ? "Copied" : "Copy caption"}
        </Button>
      </div>

      <div className="mt-4">
        <SectionTitle>Before you post</SectionTitle>
        <ul className="space-y-2">
          {platform.checklist.map((entry) => (
            <li key={entry}>
              <label className="flex cursor-pointer items-start gap-2.5 text-xs text-mist-400">
                <input
                  type="checkbox"
                  checked={Boolean(checked[entry])}
                  onChange={(event) =>
                    setChecked((current) => ({
                      ...current,
                      [entry]: event.target.checked,
                    }))
                  }
                  className="mt-0.5 h-4 w-4 shrink-0 accent-jade-500"
                />
                <span className={checked[entry] ? "line-through opacity-60" : ""}>
                  {entry}
                </span>
              </label>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[0.68rem] tracking-[0.14em] text-mist-500 uppercase">
        {label}
      </dt>
      <dd className="mt-0.5 text-mist-100">{children}</dd>
    </div>
  );
}

function useLogo(dataUrl?: string) {
  const [decoded, setDecoded] = useState<{
    src: string;
    element: HTMLImageElement | null;
  } | null>(null);

  useEffect(() => {
    if (!dataUrl) return;
    let cancelled = false;
    const element = new Image();
    element.src = dataUrl;
    element
      .decode()
      .then(() => {
        if (!cancelled) setDecoded({ src: dataUrl, element });
      })
      .catch(() => {
        if (!cancelled) setDecoded({ src: dataUrl, element: null });
      });
    return () => {
      cancelled = true;
    };
  }, [dataUrl]);

  const image = dataUrl && decoded?.src === dataUrl ? decoded.element : null;
  return image;
}

function download(url: string, name: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
}
