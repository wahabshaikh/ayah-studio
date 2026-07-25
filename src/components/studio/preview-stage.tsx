"use client";

import type { RefObject } from "react";
import type { AspectPreset } from "@/lib/quran/catalog";
import type { PlayerState } from "@/lib/render/use-player";
import { Button, Progress, StatusBadge } from "@/components/ui";

function formatTime(seconds: number) {
  const total = Math.max(0, Math.round(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

export function PreviewStage({
  canvasRef,
  player,
  aspect,
  verseRefs,
  fidelity,
  onFidelityChange,
  compact,
}: {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  player: PlayerState;
  aspect: AspectPreset;
  verseRefs: string[];
  fidelity: "draft" | "high";
  onFidelityChange: (value: "draft" | "high") => void;
  compact?: boolean;
}) {
  const { status } = player;
  const busy = status === "preparing" || status === "exporting";

  return (
    <div className="space-y-3">
      <div className="relative mx-auto w-full" style={{ maxWidth: compact ? 300 : 340 }}>
        <div
          className="relative overflow-hidden rounded-2xl border border-jade-500/20 bg-ink-900 shadow-2xl shadow-black/50"
          style={{ aspectRatio: `${aspect.width} / ${aspect.height}` }}
        >
          <canvas
            ref={canvasRef}
            className="h-full w-full"
            aria-label={`Video preview — ${verseRefs[player.activeIndex] ?? ""}`}
          />
          {busy ? (
            <div className="absolute inset-0 grid place-items-center bg-ink-950/70 text-xs text-mist-300">
              {status === "preparing" ? "Loading recitation…" : "Recording…"}
            </div>
          ) : null}
        </div>

        <div className="absolute -top-2.5 left-3">
          <StatusBadge
            status={
              status === "playing" || status === "exporting"
                ? "rendering"
                : status === "error"
                  ? "failed"
                  : status === "ready"
                    ? "rendered"
                    : "queued"
            }
          />
        </div>
      </div>

      <div className="flex items-center justify-center gap-2">
        <Button
          variant="ghost"
          className="h-10 w-10 px-0"
          aria-label="Previous ayah"
          disabled={player.activeIndex === 0}
          onClick={() => player.seekToItem(player.activeIndex - 1)}
        >
          ⏮
        </Button>
        <Button
          variant="primary"
          className="h-12 px-6"
          disabled={busy}
          onClick={() => (status === "playing" ? player.pause() : player.play())}
        >
          {status === "playing" ? "❙❙ Pause" : "▶ Play with audio"}
        </Button>
        <Button
          variant="ghost"
          className="h-10 w-10 px-0"
          aria-label="Next ayah"
          disabled={player.activeIndex >= verseRefs.length - 1}
          onClick={() => player.seekToItem(player.activeIndex + 1)}
        >
          ⏭
        </Button>
      </div>

      {player.duration > 0 ? (
        <div className="text-center text-xs text-mist-500">
          {formatTime(player.time)} / {formatTime(player.duration)}
        </div>
      ) : null}

      {status === "exporting" ? (
        <Progress value={player.exportProgress} label="Recording export" />
      ) : null}

      <div className="flex gap-1.5 rounded-xl bg-ink-850/70 p-1.5">
        {(
          [
            ["draft", "Draft preview"],
            ["high", "High fidelity"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => {
              onFidelityChange(id);
              if (id === "high") player.prepare();
            }}
            aria-pressed={fidelity === id}
            className={`tap flex-1 rounded-lg text-xs transition-colors ${
              fidelity === id
                ? "bg-jade-500 font-semibold text-ink-950"
                : "text-mist-400 hover:text-mist-100"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {verseRefs.length > 1 ? (
        <div className="scroll-hide -mx-1 flex gap-1.5 overflow-x-auto px-1">
          {verseRefs.map((ref, index) => (
            <button
              key={ref}
              onClick={() => player.seekToItem(index)}
              aria-current={index === player.activeIndex ? "true" : undefined}
              className={`tap shrink-0 rounded-lg px-3 text-xs ${
                index === player.activeIndex
                  ? "bg-jade-500/20 text-jade-300"
                  : "bg-ink-850/70 text-mist-400"
              }`}
            >
              {ref}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
