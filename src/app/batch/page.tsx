"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ASPECTS,
  SURAHS,
  attributionLine,
  getSurah,
} from "@/lib/quran/catalog";
import { useFontsReady, useVerses } from "@/lib/hooks";
import { useKits } from "@/lib/store/kits";
import { useProject } from "@/lib/store/project";
import {
  buildRenderItems,
  exportFilename,
  type SceneConfig,
} from "@/lib/render/scene";
import { useBatchRunner } from "@/lib/render/batch";
import { Thumbnail } from "@/components/studio/thumbnail";
import {
  Button,
  Card,
  ErrorNotice,
  Progress,
  SectionTitle,
  Segmented,
  SheetPicker,
  StatusBadge,
} from "@/components/ui";

/** Above this many items a batch is worth an explicit confirmation. */
const LARGE_BATCH_THRESHOLD = 25;

export default function BatchPage() {
  const { doc, update } = useProject();
  const kits = useKits();
  const kit = kits.kits.find((k) => k.id === doc.kitId) ?? kits.kits[0];
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [split, setSplit] = useState<"per-ayah" | "per-2" | "per-5">("per-ayah");
  const [confirmLarge, setConfirmLarge] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const surah = getSurah(doc.surah);

  const editionIds = useMemo(() => {
    const ids = [doc.arabicEdition];
    if (
      (doc.layout === "trilingual" || doc.layout === "karaoke") &&
      doc.transliterationId
    ) {
      ids.push(doc.transliterationId);
    }
    if (doc.layout !== "arabic") ids.push(...doc.translationIds);
    return Array.from(new Set(ids));
  }, [doc.arabicEdition, doc.layout, doc.transliterationId, doc.translationIds]);

  const verses = useVerses(doc.surah, doc.from, doc.to, editionIds);
  const fontsReady = useFontsReady([kit.arabicFont, kit.latinFont]);

  const config: SceneConfig = useMemo(
    () => ({
      arabicEdition: doc.arabicEdition,
      transliterationId: doc.transliterationId,
      translationIds: doc.translationIds,
      reciterId: doc.reciterId,
      narratorId: doc.narratorId,
      layout: doc.layout,
      aspectId: doc.aspectId,
      wordHighlight: doc.wordHighlight,
      showSafeZones: false,
      aiNarration: doc.aiNarration,
    }),
    [doc],
  );

  const groups = useMemo(() => {
    if (!verses.data) return [];
    const size = split === "per-ayah" ? 1 : split === "per-2" ? 2 : 5;
    const chunks = [];
    for (let i = 0; i < verses.data.verses.length; i += size) {
      chunks.push(verses.data.verses.slice(i, i + size));
    }
    return chunks;
  }, [verses.data, split]);

  const renderGroups = useMemo(() => {
    if (!fontsReady) return [];
    return groups.map((group) => buildRenderItems(group, config, kit));
  }, [groups, config, kit, fontsReady]);

  const attribution = useMemo(
    () =>
      attributionLine({
        arabicEdition: doc.arabicEdition,
        translationIds: doc.layout === "arabic" ? [] : doc.translationIds,
        transliterationId:
          doc.layout === "trilingual" || doc.layout === "karaoke"
            ? doc.transliterationId ?? undefined
            : undefined,
        reciterId: doc.reciterId,
        narratorId: doc.narratorId ?? undefined,
      }),
    [doc],
  );

  const runner = useBatchRunner({
    canvasRef,
    gapSeconds: doc.gapSeconds,
    attributionText: attribution,
  });

  const setup = runner.setup;
  useEffect(() => {
    if (!renderGroups.length) return;
    setup(
      renderGroups,
      groups.map((group) =>
        exportFilename(
          group[0].surah,
          group[0].ayah,
          group.at(-1)!.ayah,
          config,
          "mp4",
        ),
      ),
      groups.map((group) => {
        const missing = group.flatMap((verse) => verse.missing);
        return missing.length
          ? `Missing source for this ayah: ${[...new Set(missing)].join(", ")}`
          : undefined;
      }),
    );
  }, [renderGroups, groups, config, setup]);

  const total = runner.items.length;
  const selected = runner.items.filter((item) => item.selected).length;
  const progress = total ? runner.completed / total : 0;

  const startBatch = () => {
    if (selected > LARGE_BATCH_THRESHOLD && !confirmLarge) {
      setConfirmLarge(true);
      return;
    }
    setConfirmLarge(false);
    runner.start();
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 pb-[calc(6rem+var(--safe-bottom))]">
      <header className="mb-5">
        <h1 className="font-display text-2xl">Batch export</h1>
        <p className="mt-1 text-sm text-mist-400">
          One video per ayah across a range, with a single set of global settings.
          Every item keeps its own status so one failure never stops the run.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-4">
          <Card>
            <SectionTitle>Scope</SectionTitle>
            <div className="space-y-3">
              <SheetPicker
                label="Surah"
                value={String(doc.surah)}
                options={SURAHS.map((s) => ({
                  id: String(s.number),
                  label: `${s.number}. ${s.englishName}`,
                  sublabel: `${s.numberOfAyahs} ayahs`,
                }))}
                onChange={(id) => {
                  const next = getSurah(Number(id));
                  update({ surah: next.number, from: 1, to: next.numberOfAyahs });
                }}
              />
              <div className="flex items-center gap-3">
                <label className="flex-1 text-xs text-mist-400">
                  From
                  <input
                    type="number"
                    value={doc.from}
                    min={1}
                    max={surah.numberOfAyahs}
                    onChange={(event) =>
                      update({
                        from: Math.min(
                          Math.max(1, Number(event.target.value)),
                          doc.to,
                        ),
                      })
                    }
                    className="tap mt-1 w-full rounded-xl border border-jade-500/20 bg-ink-850 px-3 text-center text-base text-mist-100 outline-none focus:border-jade-500/50"
                  />
                </label>
                <label className="flex-1 text-xs text-mist-400">
                  To
                  <input
                    type="number"
                    value={doc.to}
                    min={doc.from}
                    max={surah.numberOfAyahs}
                    onChange={(event) =>
                      update({
                        to: Math.min(
                          surah.numberOfAyahs,
                          Math.max(doc.from, Number(event.target.value)),
                        ),
                      })
                    }
                    className="tap mt-1 w-full rounded-xl border border-jade-500/20 bg-ink-850 px-3 text-center text-base text-mist-100 outline-none focus:border-jade-500/50"
                  />
                </label>
              </div>
              <Segmented
                label="Split"
                value={split}
                options={[
                  { id: "per-ayah" as const, label: "1 ayah" },
                  { id: "per-2" as const, label: "2 ayahs" },
                  { id: "per-5" as const, label: "5 ayahs" },
                ]}
                onChange={setSplit}
              />
            </div>
          </Card>

          <Card>
            <SectionTitle hint="Applied to every item">Global settings</SectionTitle>
            <dl className="space-y-2 text-xs">
              <Row label="Brand kit" value={kit.name} />
              <Row
                label="Dimensions"
                value={ASPECTS.find((a) => a.id === doc.aspectId)?.label ?? doc.aspectId}
              />
              <Row label="Layout" value={doc.layout} />
              <Row label="Reciter" value={doc.reciterId} />
            </dl>
            <Link
              href="/studio"
              className="mt-3 inline-block text-xs text-jade-300 underline underline-offset-4"
            >
              Change in Studio →
            </Link>
          </Card>

          <Card>
            <SectionTitle>Estimate</SectionTitle>
            <dl className="space-y-2 text-xs">
              <Row label="Items selected" value={`${selected} of ${total}`} />
              <Row
                label="Estimated render time"
                value={`~${Math.max(1, Math.round(runner.estimateSeconds / 60))} min`}
              />
              <Row label="Cost" value="Free — rendered on your device" />
            </dl>
            <p className="mt-2 text-[0.68rem] text-mist-500">
              Recording runs in real time, so a batch takes roughly as long as the
              videos play. Keep this tab open.
            </p>
          </Card>
        </div>

        <div className="space-y-4">
          {verses.error ? (
            <ErrorNotice
              title="We couldn't load this range"
              message="The Qur'an text sources are unreachable. Retry, or reduce the range."
              actionLabel="Retry"
              action={verses.reload}
              details={verses.error}
            />
          ) : null}

          {confirmLarge ? (
            <ErrorNotice
              tone="warning"
              title={`That's ${selected} videos`}
              message={`This batch will take roughly ${Math.round(
                runner.estimateSeconds / 60,
              )} minutes of real-time recording. Start anyway?`}
              actionLabel="Start batch"
              action={() => {
                setConfirmLarge(false);
                runner.start();
              }}
            />
          ) : null}

          {confirmCancel ? (
            <ErrorNotice
              tone="warning"
              title="Cancel this batch?"
              message="Items already rendered are kept. Anything in progress goes back to queued."
              actionLabel="Yes, cancel"
              action={() => {
                runner.cancel();
                setConfirmCancel(false);
              }}
            />
          ) : null}

          <Card>
            <Progress
              value={progress}
              label={`${runner.completed} of ${total} rendered${
                runner.failed ? ` · ${runner.failed} failed` : ""
              }`}
            />
            <div className="mt-3 flex flex-wrap gap-2">
              {runner.running ? (
                <>
                  <Button variant="outline" onClick={runner.pause}>
                    Pause
                  </Button>
                  <Button variant="danger" onClick={() => setConfirmCancel(true)}>
                    Cancel
                  </Button>
                </>
              ) : (
                <Button
                  variant="primary"
                  disabled={!selected || !renderGroups.length}
                  onClick={startBatch}
                >
                  {runner.completed ? "Resume batch" : "Start batch"}
                </Button>
              )}
              {runner.failed ? (
                <Button variant="outline" onClick={runner.retryFailed}>
                  Retry {runner.failed} failed
                </Button>
              ) : null}
              <Button
                variant="outline"
                disabled={!runner.completed}
                onClick={runner.downloadAll}
              >
                Download all ({runner.completed})
              </Button>
              <Button
                variant="ghost"
                className="ml-auto text-xs"
                onClick={() => runner.toggleAll(selected !== total)}
              >
                {selected === total ? "Deselect all" : "Select all"}
              </Button>
            </div>
          </Card>

          {!renderGroups.length && !verses.error ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="skeleton rounded-xl"
                  style={{ aspectRatio: "9 / 16" }}
                />
              ))}
            </div>
          ) : null}

          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {runner.items.map((item, index) => {
              const renderItem = renderGroups[index]?.[0];
              return (
                <li
                  key={item.id}
                  className={`overflow-hidden rounded-xl border transition-colors ${
                    item.selected
                      ? "border-jade-500/30 bg-ink-850/60"
                      : "border-transparent bg-ink-900/60 opacity-60"
                  }`}
                >
                  <div className="relative">
                    {renderItem ? (
                      <Thumbnail scene={renderItem.scene} className="w-full" />
                    ) : (
                      <div className="skeleton" style={{ aspectRatio: "9 / 16" }} />
                    )}
                    <label className="tap absolute top-2 left-2 flex items-center">
                      <input
                        type="checkbox"
                        checked={item.selected}
                        onChange={() => runner.toggle(item.id)}
                        aria-label={`Include ${item.label}`}
                        className="h-5 w-5 accent-jade-500"
                      />
                    </label>
                    {item.status === "rendering" ? (
                      <div className="absolute inset-x-0 bottom-0 h-1 bg-ink-950/60">
                        <div
                          className="h-full bg-jade-500"
                          style={{ width: `${item.progress * 100}%` }}
                        />
                      </div>
                    ) : null}
                  </div>
                  <div className="space-y-1.5 p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-mist-200">{item.label}</span>
                      <StatusBadge status={item.status} />
                    </div>
                    {item.reviewReason ? (
                      <p className="text-[0.65rem] text-warn-500">
                        {item.reviewReason}
                      </p>
                    ) : null}
                    {item.status === "failed" ? (
                      <button
                        onClick={() => runner.retry(item.id)}
                        className="w-full rounded-lg bg-danger-500/15 py-1 text-[0.68rem] text-danger-500"
                      >
                        Failed — tap to retry
                      </button>
                    ) : null}
                    {item.url ? (
                      <a
                        href={item.url}
                        download={item.filename}
                        className="block truncate text-[0.65rem] text-jade-300 underline underline-offset-2"
                      >
                        {item.filename}
                      </a>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* Off-screen render target shared by every batch item. */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed -left-[9999px] h-px w-px opacity-0"
        aria-hidden
      />
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-mist-500">{label}</dt>
      <dd className="truncate text-mist-200">{value}</dd>
    </div>
  );
}
