"use client";

import { useEffect, useRef } from "react";
import { drawScene, type Scene } from "@/lib/render/frame";

const THUMBNAIL_WIDTH = 240;

/**
 * Renders a batch tile at a fraction of export resolution. Every measurement in
 * the frame renderer is relative to the frame size, so a scaled aspect produces
 * a faithful miniature without allocating a full 1080p canvas per tile.
 */
export function Thumbnail({
  scene,
  className,
}: {
  scene: Omit<Scene, "progress">;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const ratio = scene.aspect.height / scene.aspect.width;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const width = THUMBNAIL_WIDTH;
    const height = Math.round(width * ratio);
    const scale = width / scene.aspect.width;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawScene(ctx, {
      ...scene,
      progress: 0.3,
      showSafeZones: false,
      aspect: {
        ...scene.aspect,
        width,
        height,
        safeTop: scene.aspect.safeTop * scale,
        safeBottom: scene.aspect.safeBottom * scale,
      },
    });
  }, [scene, ratio]);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className={className}
      style={{ aspectRatio: `${scene.aspect.width} / ${scene.aspect.height}` }}
    />
  );
}
