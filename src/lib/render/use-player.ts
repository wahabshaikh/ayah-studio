"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StudioEngine, recordEngine, supportsInBrowserRender, type RenderItem } from "./engine";
import { drawScene } from "./frame";

export type PlayerStatus =
  | "draft"
  | "preparing"
  | "ready"
  | "playing"
  | "exporting"
  | "error";

export interface PlayerState {
  status: PlayerStatus;
  time: number;
  duration: number;
  error: string | null;
  /** Ayahs whose recitation audio could not be fetched; timing was estimated. */
  audioFailures: { surah: number; ayah: number }[];
  activeIndex: number;
  exportProgress: number;
  prepare: () => Promise<void>;
  play: () => Promise<void>;
  pause: () => void;
  seekToItem: (index: number) => void;
  exportVideo: (fps?: number) => Promise<{ blob: Blob; extension: string } | null>;
  cancelExport: () => void;
  serverRenderRequired: boolean;
}

/**
 * Two-tier preview from the spec: a static draft frame updates instantly on
 * every edit, and the high-fidelity path only decodes audio when asked for.
 */
export function usePlayer(
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  items: RenderItem[],
  options: { gapSeconds: number; draftProgress?: number },
): PlayerState {
  const engineRef = useRef<StudioEngine | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [phase, setPhase] = useState<PlayerStatus>("draft");
  const [rawTime, setTime] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [rawActiveIndex, setActiveIndex] = useState(0);
  const [exportProgress, setExportProgress] = useState(0);
  /** Keyed to the scene signature so a stale timeline is detected during render. */
  const [prepared, setPrepared] = useState<{
    signature: string;
    duration: number;
    audioFailures: { surah: number; ayah: number }[];
  } | null>(null);

  const serverRenderRequired = useMemo(
    () => typeof window !== "undefined" && !supportsInBrowserRender(),
    [],
  );

  const signature = useMemo(
    () =>
      JSON.stringify(
        items.map((item) => ({
          v: `${item.surah}:${item.ayah}`,
          r: item.recitationUrl,
          n: item.narrationUrl,
          b: item.scene.blocks.map((b) => `${b.kind}:${b.text.length}`),
          a: item.scene.aspect.id,
          k: item.scene.kit.id,
          u: item.scene.kit.updatedAt,
          l: item.scene.layout,
          h: item.scene.wordHighlight,
          s: item.scene.showSafeZones,
        })),
      ),
    [items],
  );

  // Any edit invalidates the prepared timeline, so the engine is torn down and
  // the derived values below fall back to draft until prepare() runs again.
  const stale = prepared?.signature !== signature;
  useEffect(() => {
    engineRef.current?.dispose();
    engineRef.current = null;
  }, [signature]);

  const activeIndex = Math.min(rawActiveIndex, Math.max(0, items.length - 1));
  const duration = stale ? 0 : prepared.duration;
  const audioFailures = stale ? [] : prepared.audioFailures;
  const time = stale ? 0 : rawTime;
  const status: PlayerStatus =
    stale && phase !== "preparing" && phase !== "error" ? "draft" : phase;

  const drawDraft = useCallback(
    (index: number) => {
      const canvas = canvasRef.current;
      const item = items[index];
      if (!canvas || !item) return;
      canvas.width = item.scene.aspect.width;
      canvas.height = item.scene.aspect.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      drawScene(ctx, { ...item.scene, progress: options.draftProgress ?? 0.34 });
    },
    [canvasRef, items, options.draftProgress],
  );

  useEffect(() => {
    if (status === "draft" || status === "ready") drawDraft(activeIndex);
  }, [drawDraft, activeIndex, status]);

  const prepare = useCallback(async () => {
    if (!items.length) return;
    setPhase("preparing");
    setError(null);
    try {
      const engine = new StudioEngine(items, {
        gapSeconds: options.gapSeconds,
        fps: 30,
      });
      await engine.prepare();
      engineRef.current = engine;
      setPrepared({
        signature,
        duration: engine.duration,
        audioFailures: engine.audioFailures,
      });
      setPhase("ready");
    } catch (err) {
      setError((err as Error).message);
      setPhase("error");
    }
  }, [items, options.gapSeconds, signature]);

  const play = useCallback(async () => {
    if (!engineRef.current) await prepare();
    const engine = engineRef.current;
    const canvas = canvasRef.current;
    if (!engine || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    setPhase("playing");
    await engine.play(
      ctx,
      (t) => {
        setTime(t);
        const index = engine.segments.findIndex(
          (segment) => t >= segment.start && t < segment.start + segment.duration,
        );
        if (index >= 0) setActiveIndex(index);
      },
      () => setPhase("ready"),
    );
  }, [canvasRef, prepare]);

  const pause = useCallback(() => {
    engineRef.current?.stop();
    setPhase(engineRef.current ? "ready" : "draft");
  }, []);

  const seekToItem = useCallback(
    (index: number) => {
      engineRef.current?.stop();
      setActiveIndex(index);
      setPhase(engineRef.current ? "ready" : "draft");
      drawDraft(index);
    },
    [drawDraft],
  );

  const exportVideo = useCallback(
    async (fps = 30) => {
      const canvas = canvasRef.current;
      if (!canvas || !items.length) return null;
      if (!engineRef.current) await prepare();
      const engine = engineRef.current;
      if (!engine) return null;

      const controller = new AbortController();
      abortRef.current = controller;
      setPhase("exporting");
      setExportProgress(0);
      setError(null);

      try {
        const result = await recordEngine(engine, canvas, {
          fps,
          signal: controller.signal,
          onProgress: setExportProgress,
        });
        setPhase("ready");
        setExportProgress(1);
        return { blob: result.blob, extension: result.extension };
      } catch (err) {
        if ((err as Error).name === "AbortError") {
          setPhase("ready");
          return null;
        }
        setError(
          (err as Error).message === "BROWSER_UNSUPPORTED"
            ? "Your browser doesn't support in-app rendering."
            : (err as Error).message,
        );
        setPhase("error");
        return null;
      } finally {
        abortRef.current = null;
      }
    },
    [canvasRef, items.length, prepare],
  );

  const cancelExport = useCallback(() => abortRef.current?.abort(), []);

  useEffect(() => {
    return () => {
      engineRef.current?.dispose();
    };
  }, []);

  return {
    status,
    time,
    duration,
    error,
    audioFailures,
    activeIndex,
    exportProgress,
    prepare,
    play,
    pause,
    seekToItem,
    exportVideo,
    cancelExport,
    serverRenderRequired,
  };
}
