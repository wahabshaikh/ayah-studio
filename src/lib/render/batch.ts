"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import JSZip from "jszip";
import { track } from "@/lib/analytics";
import { buildCaption, findPlatform } from "@/lib/export/platforms";
import { batchIdbDelete, batchIdbGet, batchIdbSet } from "@/lib/idb";
import { StudioEngine, recordEngine, type RenderItem } from "./engine";
import { captionsSrt } from "./scene";
import type { StatusKind } from "@/components/ui";

export interface BatchItem {
  id: string;
  surah: number;
  ayah: number;
  /** Display reference — a range when the group covers several ayahs. */
  label: string;
  filename: string;
  status: StatusKind;
  progress: number;
  selected: boolean;
  /** Number of ayahs in this item — used for time estimates. */
  ayahCount: number;
  blob?: Blob;
  url?: string;
  error?: string;
  /** Set when a required translation or audio track is missing for this ayah. */
  reviewReason?: string;
}

interface PersistedBatchItem {
  id: string;
  surah: number;
  ayah: number;
  label: string;
  filename: string;
  status: StatusKind;
  progress: number;
  selected: boolean;
  ayahCount: number;
  error?: string;
  reviewReason?: string;
  hasBlob: boolean;
}

interface PersistedBatchQueue {
  items: PersistedBatchItem[];
  savedAt: number;
}

const QUEUE_KEY = "queue";
const blobKey = (id: string) => `blob:${id}`;

export interface BatchRunnerState {
  items: BatchItem[];
  running: boolean;
  completed: number;
  failed: number;
  /** Rough estimate in seconds, since recording happens in real time. */
  estimateSeconds: number;
  restored: boolean;
  /** Each group renders into one video; a group of two ayahs plays them in sequence. */
  setup: (
    groups: RenderItem[][],
    filenames: string[],
    reviews: (string | undefined)[],
  ) => void;
  start: () => Promise<void>;
  pause: () => void;
  cancel: () => void;
  retry: (id: string) => Promise<void>;
  retryFailed: () => Promise<void>;
  toggle: (id: string) => void;
  toggleAll: (selected: boolean) => void;
  downloadAll: () => Promise<void>;
}

const AVERAGE_AYAH_SECONDS = 8;

function notify(title: string, body: string) {
  if (typeof Notification === "undefined") return;
  if (Notification.permission === "granted") {
    new Notification(title, { body, icon: "/icons/icon-192.png" });
  }
}

function revokeUrl(url?: string) {
  if (url) URL.revokeObjectURL(url);
}

function srtForGroup(group: RenderItem[], gapSeconds: number): string {
  let cursor = 0;
  const segments = group.map((item) => {
    const duration = Math.max(1, AVERAGE_AYAH_SECONDS);
    const start = cursor;
    cursor += duration + gapSeconds;
    const text =
      item.scene.blocks
        .filter((block) => block.kind === "translation")
        .map((block) => block.text)
        .join("\n") ||
      item.scene.blocks[0]?.text ||
      item.scene.verseRef;
    return { start, duration, text };
  });
  return captionsSrt(segments);
}

async function persistQueue(items: BatchItem[]) {
  const payload: PersistedBatchQueue = {
    savedAt: Date.now(),
    items: items.map((item) => ({
      id: item.id,
      surah: item.surah,
      ayah: item.ayah,
      label: item.label,
      filename: item.filename,
      status: item.status === "rendering" ? "paused" : item.status,
      progress: item.status === "rendered" ? 1 : 0,
      selected: item.selected,
      ayahCount: item.ayahCount,
      error: item.error,
      reviewReason: item.reviewReason,
      hasBlob: Boolean(item.blob),
    })),
  };
  await batchIdbSet(QUEUE_KEY, payload);

  for (const item of items) {
    if (item.blob && item.status === "rendered") {
      await batchIdbSet(blobKey(item.id), item.blob);
    }
  }
}

export function useBatchRunner(options: {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  gapSeconds: number;
  attributionText: string;
  /** Platform the bundle's captions and checklist are written for. */
  platformId: string;
  /** Creator handle from the brand kit, appended to each caption. */
  watermark?: string;
  aiNarration?: boolean;
}): BatchRunnerState {
  const [items, setItems] = useState<BatchItem[]>([]);
  const [running, setRunning] = useState(false);
  const [restored, setRestored] = useState(false);
  const renderItemsRef = useRef<Map<string, RenderItem[]>>(new Map());
  const itemsRef = useRef<BatchItem[]>([]);
  const runningRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const persistTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const schedulePersist = useCallback((next: BatchItem[]) => {
    if (persistTimer.current) clearTimeout(persistTimer.current);
    persistTimer.current = setTimeout(() => {
      persistQueue(next).catch(() => undefined);
    }, 250);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const saved = await batchIdbGet<PersistedBatchQueue>(QUEUE_KEY);
      if (cancelled || !saved?.items?.length) {
        setRestored(true);
        return;
      }

      const restoredItems: BatchItem[] = [];
      for (const entry of saved.items) {
        let blob: Blob | undefined;
        let url: string | undefined;
        if (entry.hasBlob) {
          blob = (await batchIdbGet<Blob>(blobKey(entry.id))) ?? undefined;
          if (blob) url = URL.createObjectURL(blob);
        }
        restoredItems.push({
          id: entry.id,
          surah: entry.surah,
          ayah: entry.ayah,
          label: entry.label,
          filename: entry.filename,
          status:
            entry.status === "rendering" || entry.status === "paused"
              ? blob
                ? "rendered"
                : "queued"
              : entry.status,
          progress: blob ? 1 : 0,
          selected: entry.selected,
          ayahCount: entry.ayahCount || 1,
          blob,
          url,
          error: entry.error,
          reviewReason: entry.reviewReason,
        });
      }

      if (!cancelled && restoredItems.length) {
        setItems(restoredItems);
      }
      setRestored(true);
    })();

    return () => {
      cancelled = true;
      if (persistTimer.current) clearTimeout(persistTimer.current);
    };
  }, []);

  const patch = useCallback(
    (id: string, changes: Partial<BatchItem>) => {
      setItems((current) => {
        const next = current.map((item) => {
          if (item.id !== id) return item;
          if (changes.url && item.url && changes.url !== item.url) {
            revokeUrl(item.url);
          }
          return { ...item, ...changes };
        });
        schedulePersist(next);
        return next;
      });
    },
    [schedulePersist],
  );

  const setup = useCallback(
    (groups: RenderItem[][], filenames: string[], reviews: (string | undefined)[]) => {
      const map = new Map<string, RenderItem[]>();
      const seen = new Map<string, number>();
      const previous = new Map(itemsRef.current.map((item) => [item.id, item]));
      const nextIds = new Set<string>();

      const next = groups.map((group, index) => {
        const first = group[0];
        const id = `${first.surah}:${first.ayah}:${index}`;
        nextIds.add(id);
        map.set(id, group);

        const base = filenames[index];
        const count = seen.get(base) ?? 0;
        seen.set(base, count + 1);
        const filename = count
          ? base.replace(/(\.[^.]+)$/, `_v${count + 1}$1`)
          : base;

        const reviewReason = reviews[index];
        const prev = previous.get(id);
        const keepRendered = prev?.status === "rendered" && prev.blob;

        return {
          id,
          surah: first.surah,
          ayah: first.ayah,
          label:
            group.length > 1
              ? `${first.surah}:${first.ayah}–${group.at(-1)!.ayah}`
              : `${first.surah}:${first.ayah}`,
          filename: keepRendered ? prev.filename : filename,
          status: keepRendered
            ? ("rendered" as const)
            : reviewReason
              ? ("review" as const)
              : prev?.status === "failed"
                ? ("failed" as const)
                : ("queued" as const),
          progress: keepRendered ? 1 : 0,
          selected: reviewReason ? false : (prev?.selected ?? true),
          ayahCount: group.length,
          blob: keepRendered ? prev.blob : undefined,
          url: keepRendered ? prev.url : undefined,
          error: prev?.status === "failed" ? prev.error : undefined,
          reviewReason,
        } satisfies BatchItem;
      });

      for (const prev of previous.values()) {
        if (!nextIds.has(prev.id)) {
          revokeUrl(prev.url);
          batchIdbDelete(blobKey(prev.id)).catch(() => undefined);
        }
      }

      renderItemsRef.current = map;
      setItems(next);
      schedulePersist(next);
    },
    [schedulePersist],
  );

  const renderOne = useCallback(
    async (item: BatchItem) => {
      const canvas = options.canvasRef.current;
      const group = renderItemsRef.current.get(item.id);
      if (!canvas || !group?.length) throw new Error("render target unavailable");

      const engine = new StudioEngine(group, {
        gapSeconds: options.gapSeconds,
        fps: 30,
      });
      await engine.prepare();

      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const result = await recordEngine(engine, canvas, {
          fps: 30,
          signal: controller.signal,
          onProgress: (ratio) => patch(item.id, { progress: ratio }),
        });
        const url = URL.createObjectURL(result.blob);
        patch(item.id, {
          status: "rendered",
          progress: 1,
          blob: result.blob,
          url,
          error: undefined,
          filename: item.filename.replace(/\.[^.]+$/, `.${result.extension}`),
        });
        await batchIdbSet(blobKey(item.id), result.blob);
      } finally {
        abortRef.current = null;
        await engine.dispose();
      }
    },
    [options.canvasRef, options.gapSeconds, patch],
  );

  const runQueue = useCallback(
    async (predicate: (item: BatchItem) => boolean) => {
      if (runningRef.current) return;
      runningRef.current = true;
      setRunning(true);

      if (typeof Notification !== "undefined" && Notification.permission === "default") {
        Notification.requestPermission().catch(() => undefined);
      }

      // Snapshot ids, then re-read each item so mid-run selection changes apply.
      const queueIds = itemsRef.current.filter(predicate).map((item) => item.id);
      let index = 0;

      track("batch_started", {
        items: queueIds.length,
        platform: options.platformId,
      });

      while (index < queueIds.length) {
        if (!runningRef.current) break;
        const item = itemsRef.current.find((entry) => entry.id === queueIds[index]);
        if (!item || item.status === "rendered" || !item.selected) {
          index++;
          continue;
        }
        patch(item.id, { status: "rendering", progress: 0 });
        try {
          await renderOne(item);
        } catch (err) {
          if ((err as Error).name === "AbortError") {
            patch(item.id, { status: "paused", progress: 0 });
            break;
          }
          // A failed item never blocks the rest of the batch.
          patch(item.id, {
            status: "failed",
            progress: 0,
            error: (err as Error).message,
          });
          track("batch_item_failed", {
            label: item.label,
            reason: (err as Error).message,
          });
        }
        index++;
      }

      const finishedCleanly = runningRef.current && index >= queueIds.length;
      runningRef.current = false;
      setRunning(false);
      if (finishedCleanly) {
        track("batch_completed", {
          items: queueIds.length,
          failed: itemsRef.current.filter((entry) => entry.status === "failed")
            .length,
        });
        notify("Batch finished", "Your Qur'an videos are ready to download.");
      }
    },
    [patch, renderOne, options.platformId],
  );

  const start = useCallback(
    () =>
      runQueue(
        (item) =>
          item.selected &&
          item.status !== "rendered" &&
          item.status !== "review",
      ),
    [runQueue],
  );

  const retryFailed = useCallback(
    () => runQueue((item) => item.status === "failed"),
    [runQueue],
  );

  const retry = useCallback(
    async (id: string) => {
      const item = itemsRef.current.find((entry) => entry.id === id);
      if (!item || runningRef.current) return;
      runningRef.current = true;
      setRunning(true);
      patch(id, { status: "rendering", progress: 0, selected: true });
      try {
        await renderOne(item);
      } catch (err) {
        if ((err as Error).name === "AbortError") {
          patch(id, { status: "paused", progress: 0 });
        } else {
          patch(id, { status: "failed", error: (err as Error).message });
        }
      }
      runningRef.current = false;
      setRunning(false);
    },
    [patch, renderOne],
  );

  const pause = useCallback(() => {
    runningRef.current = false;
    abortRef.current?.abort();
    setRunning(false);
    setItems((current) => {
      const next = current.map((item) =>
        item.status === "rendering"
          ? { ...item, status: "paused" as const, progress: 0 }
          : item,
      );
      schedulePersist(next);
      return next;
    });
  }, [schedulePersist]);

  const cancel = useCallback(() => {
    runningRef.current = false;
    abortRef.current?.abort();
    setRunning(false);
    setItems((current) => {
      const next = current.map((item) =>
        item.status === "rendering" || item.status === "paused"
          ? { ...item, status: "queued" as const, progress: 0 }
          : item,
      );
      schedulePersist(next);
      return next;
    });
  }, [schedulePersist]);

  const toggle = useCallback(
    (id: string) =>
      setItems((current) => {
        const next = current.map((item) =>
          item.id === id ? { ...item, selected: !item.selected } : item,
        );
        schedulePersist(next);
        return next;
      }),
    [schedulePersist],
  );

  const toggleAll = useCallback(
    (selected: boolean) =>
      setItems((current) => {
        const next = current.map((item) =>
          item.status === "review" ? item : { ...item, selected },
        );
        schedulePersist(next);
        return next;
      }),
    [schedulePersist],
  );

  const downloadAll = useCallback(async () => {
    const zip = new JSZip();
    const rendered = itemsRef.current.filter((item) => item.blob);
    const failed = itemsRef.current.filter((item) => item.status === "failed");

    const platform = findPlatform(options.platformId);

    for (const item of rendered) {
      zip.file(item.filename, item.blob as Blob);
      const group = renderItemsRef.current.get(item.id);
      if (group?.length) {
        const srtName = item.filename.replace(/\.[^.]+$/, ".srt");
        zip.file(srtName, srtForGroup(group, options.gapSeconds));

        // A ready-to-paste caption per item, so publishing a whole surah does
        // not mean retyping the attribution dozens of times.
        const first = group[0];
        zip.file(
          `captions/${item.filename.replace(/\.[^.]+$/, ".txt")}`,
          buildCaption(platform, {
            surahName: first.scene.surahName,
            verseRef: item.label,
            translationText: first.scene.blocks.find(
              (block) => block.kind === "translation",
            )?.text,
            attribution: options.attributionText,
            watermark: options.watermark,
            aiNarration: options.aiNarration,
          }),
        );
      }
    }

    zip.file(
      "ATTRIBUTION.txt",
      [
        "Sources used in this batch",
        "==========================",
        options.attributionText,
        "",
        "Qur'an text and translations: Tanzil Project via the Al Quran Cloud API.",
        "Recitation audio: everyayah.com reciter libraries.",
        "The Arabic text must not be altered. Attribution is required by each source's terms.",
      ].join("\n"),
    );

    zip.file(
      "PUBLISHING.txt",
      [
        `Publishing checklist — ${platform.label}`,
        "=".repeat(`Publishing checklist — ${platform.label}`.length),
        "",
        `Recommended dimensions: ${platform.aspectIds.join(" or ")}`,
        `Maximum length: ${platform.maxSeconds}s per video`,
        `Caption limit: ${platform.captionLimit} characters`,
        "",
        "Before you post:",
        ...platform.checklist.map((entry) => `  [ ] ${entry}`),
        "",
        "Per-video captions with attribution already included are in captions/.",
      ].join("\n"),
    );

    if (failed.length) {
      zip.file(
        "FAILED_ITEMS.txt",
        [
          `${failed.length} item(s) did not render:`,
          ...failed.map((item) => `${item.label} — ${item.error ?? "unknown error"}`),
          "",
          "Retry them from the batch grid — successful items above are unaffected.",
        ].join("\n"),
      );
    }

    const blob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `quran-batch-${rendered.length}-videos.zip`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }, [
    options.attributionText,
    options.gapSeconds,
    options.platformId,
    options.watermark,
    options.aiNarration,
  ]);

  const completed = items.filter((item) => item.status === "rendered").length;
  const failed = items.filter((item) => item.status === "failed").length;
  const pendingItems = items.filter(
    (item) =>
      item.selected &&
      item.status !== "rendered" &&
      item.status !== "review",
  );
  const pendingAyahs = pendingItems.reduce(
    (sum, item) => sum + (item.ayahCount || 1),
    0,
  );
  const pendingGaps = Math.max(0, pendingAyahs - pendingItems.length);

  return {
    items,
    running,
    completed,
    failed,
    estimateSeconds:
      pendingAyahs * AVERAGE_AYAH_SECONDS + pendingGaps * options.gapSeconds,
    restored,
    setup,
    start,
    pause,
    cancel,
    retry,
    retryFailed,
    toggle,
    toggleAll,
    downloadAll,
  };
}
