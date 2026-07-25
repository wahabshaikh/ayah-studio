"use client";

import { useCallback, useRef, useState } from "react";
import JSZip from "jszip";
import { StudioEngine, recordEngine, type RenderItem } from "./engine";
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
  blob?: Blob;
  url?: string;
  error?: string;
  /** Set when a required translation or audio track is missing for this ayah. */
  reviewReason?: string;
}

export interface BatchRunnerState {
  items: BatchItem[];
  running: boolean;
  completed: number;
  failed: number;
  /** Rough estimate in seconds, since recording happens in real time. */
  estimateSeconds: number;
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

export function useBatchRunner(options: {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  gapSeconds: number;
  attributionText: string;
}): BatchRunnerState {
  const [items, setItems] = useState<BatchItem[]>([]);
  const [running, setRunning] = useState(false);
  const renderItemsRef = useRef<Map<string, RenderItem[]>>(new Map());
  const runningRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  const patch = useCallback((id: string, changes: Partial<BatchItem>) => {
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, ...changes } : item)),
    );
  }, []);

  const setup = useCallback(
    (groups: RenderItem[][], filenames: string[], reviews: (string | undefined)[]) => {
      const map = new Map<string, RenderItem[]>();
      const seen = new Map<string, number>();

      const next = groups.map((group, index) => {
        const first = group[0];
        const id = `${first.surah}:${first.ayah}:${index}`;
        map.set(id, group);

        // Disambiguate rather than silently overwrite a duplicate output name.
        const base = filenames[index];
        const count = seen.get(base) ?? 0;
        seen.set(base, count + 1);
        const filename = count
          ? base.replace(/(\.[^.]+)$/, `_v${count + 1}$1`)
          : base;

        return {
          id,
          surah: first.surah,
          ayah: first.ayah,
          label:
            group.length > 1
              ? `${first.surah}:${first.ayah}–${group.at(-1)!.ayah}`
              : `${first.surah}:${first.ayah}`,
          filename,
          status: (reviews[index] ? "review" : "queued") as StatusKind,
          progress: 0,
          selected: true,
          reviewReason: reviews[index],
        } satisfies BatchItem;
      });

      renderItemsRef.current = map;
      setItems(next);
    },
    [],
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

      const queue = items.filter(predicate);
      let index = 0;

      while (index < queue.length) {
        if (!runningRef.current) break;
        const item = queue[index];
        patch(item.id, { status: "rendering", progress: 0 });
        try {
          await renderOne(item);
        } catch (err) {
          if ((err as Error).name === "AbortError") {
            patch(item.id, { status: "queued", progress: 0 });
            break;
          }
          // A failed item never blocks the rest of the batch.
          patch(item.id, {
            status: "failed",
            progress: 0,
            error: (err as Error).message,
          });
        }
        index++;
      }

      runningRef.current = false;
      setRunning(false);
      notify("Batch finished", "Your Qur'an videos are ready to download.");
    },
    [items, patch, renderOne],
  );

  const start = useCallback(
    () => runQueue((item) => item.selected && item.status !== "rendered"),
    [runQueue],
  );

  const retryFailed = useCallback(
    () => runQueue((item) => item.status === "failed"),
    [runQueue],
  );

  const retry = useCallback(
    async (id: string) => {
      const item = items.find((entry) => entry.id === id);
      if (!item || runningRef.current) return;
      runningRef.current = true;
      setRunning(true);
      patch(id, { status: "rendering", progress: 0 });
      try {
        await renderOne(item);
      } catch (err) {
        patch(id, { status: "failed", error: (err as Error).message });
      }
      runningRef.current = false;
      setRunning(false);
    },
    [items, patch, renderOne],
  );

  const pause = useCallback(() => {
    runningRef.current = false;
    setRunning(false);
  }, []);

  const cancel = useCallback(() => {
    runningRef.current = false;
    abortRef.current?.abort();
    setRunning(false);
    setItems((current) =>
      current.map((item) =>
        item.status === "rendering" ? { ...item, status: "queued", progress: 0 } : item,
      ),
    );
  }, []);

  const toggle = useCallback(
    (id: string) =>
      setItems((current) =>
        current.map((item) =>
          item.id === id ? { ...item, selected: !item.selected } : item,
        ),
      ),
    [],
  );

  const toggleAll = useCallback(
    (selected: boolean) =>
      setItems((current) => current.map((item) => ({ ...item, selected }))),
    [],
  );

  const downloadAll = useCallback(async () => {
    const zip = new JSZip();
    const rendered = items.filter((item) => item.blob);
    const failed = items.filter((item) => item.status === "failed");

    for (const item of rendered) {
      zip.file(item.filename, item.blob as Blob);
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
  }, [items, options.attributionText]);

  const completed = items.filter((item) => item.status === "rendered").length;
  const failed = items.filter((item) => item.status === "failed").length;
  const pending = items.filter(
    (item) => item.selected && item.status !== "rendered",
  ).length;

  return {
    items,
    running,
    completed,
    failed,
    estimateSeconds: pending * AVERAGE_AYAH_SECONDS,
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
