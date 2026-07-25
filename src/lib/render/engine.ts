import { drawScene, type Scene } from "./frame";

export interface RenderItem {
  surah: number;
  ayah: number;
  scene: Omit<Scene, "progress">;
  recitationUrl?: string;
  /** Translation narration, played after the Arabic rather than over it. */
  narrationUrl?: string;
}

export interface Segment {
  item: RenderItem;
  start: number;
  recitationDuration: number;
  narrationDuration: number;
  duration: number;
  recitation?: AudioBuffer;
  narration?: AudioBuffer;
  /** Set when audio could not be fetched and timing had to be estimated. */
  estimated: boolean;
}

export interface EngineOptions {
  gapSeconds: number;
  fps: number;
}

export class MissingAudioError extends Error {
  constructor(
    message: string,
    readonly surah: number,
    readonly ayah: number,
  ) {
    super(message);
    this.name = "MissingAudioError";
  }
}

const audioBufferCache = new Map<string, AudioBuffer>();

function estimateDuration(text: string) {
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(4, words * 0.62);
}

export class StudioEngine {
  private context: AudioContext | null = null;
  private sources: AudioBufferSourceNode[] = [];
  private raf = 0;
  private startedAt = 0;
  private logoCache = new Map<string, HTMLImageElement>();

  segments: Segment[] = [];
  duration = 0;
  /** Items whose audio is unavailable, surfaced to the UI as a recoverable error. */
  audioFailures: { surah: number; ayah: number }[] = [];

  constructor(
    private items: RenderItem[],
    private options: EngineOptions = { gapSeconds: 0.45, fps: 30 },
  ) {}

  private async decode(url: string, ctx: AudioContext): Promise<AudioBuffer> {
    const cached = audioBufferCache.get(url);
    if (cached) return cached;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`audio ${res.status}`);
    const bytes = await res.arrayBuffer();
    const buffer = await ctx.decodeAudioData(bytes);
    audioBufferCache.set(url, buffer);
    return buffer;
  }

  async prepare(onProgress?: (ratio: number) => void): Promise<void> {
    const ctx = new AudioContext();
    this.context = ctx;
    this.segments = [];
    this.audioFailures = [];
    let cursor = 0;

    for (const [index, item] of this.items.entries()) {
      let recitation: AudioBuffer | undefined;
      let narration: AudioBuffer | undefined;
      let estimated = false;

      if (item.recitationUrl) {
        try {
          recitation = await this.decode(item.recitationUrl, ctx);
        } catch {
          this.audioFailures.push({ surah: item.surah, ayah: item.ayah });
          estimated = true;
        }
      } else {
        estimated = true;
      }

      if (item.narrationUrl) {
        try {
          narration = await this.decode(item.narrationUrl, ctx);
        } catch {
          narration = undefined;
        }
      }

      const arabicText =
        item.scene.blocks.find((b) => b.kind === "arabic")?.text ?? "";
      const recitationDuration = recitation?.duration ?? estimateDuration(arabicText);
      const narrationDuration = narration?.duration ?? 0;

      const segment: Segment = {
        item,
        start: cursor,
        recitationDuration,
        narrationDuration,
        duration: recitationDuration + narrationDuration,
        recitation,
        narration,
        estimated,
      };
      this.segments.push(segment);
      cursor += segment.duration + this.options.gapSeconds;
      onProgress?.((index + 1) / this.items.length);
    }

    this.duration = Math.max(0, cursor - this.options.gapSeconds);
    await ctx.suspend();
  }

  segmentAt(time: number): { segment: Segment; progress: number } {
    const segments = this.segments;
    if (!segments.length) throw new Error("engine has no segments");
    let active = segments[0];
    for (const segment of segments) {
      if (time >= segment.start) active = segment;
      else break;
    }
    const local = time - active.start;
    const progress =
      active.recitationDuration > 0
        ? Math.min(1, Math.max(0, local / active.recitationDuration))
        : 1;
    return { segment: active, progress };
  }

  private async logoFor(dataUrl?: string): Promise<HTMLImageElement | null> {
    if (!dataUrl) return null;
    const cached = this.logoCache.get(dataUrl);
    if (cached) return cached;
    const image = new Image();
    image.src = dataUrl;
    await image.decode().catch(() => undefined);
    this.logoCache.set(dataUrl, image);
    return image;
  }

  drawAt(ctx: CanvasRenderingContext2D, time: number) {
    const { segment, progress } = this.segmentAt(time);
    drawScene(ctx, { ...segment.item.scene, progress });
  }

  /** Preloads logo bitmaps so the first painted frame is never missing the brand mark. */
  async warmAssets() {
    const logos = new Set(
      this.items
        .map((i) => (i.scene.logoImage as HTMLImageElement | undefined)?.src)
        .filter(Boolean) as string[],
    );
    await Promise.all([...logos].map((src) => this.logoFor(src)));
  }

  private scheduleAudio(destination?: AudioNode) {
    const ctx = this.context;
    if (!ctx) return;
    this.sources = [];
    const base = ctx.currentTime + 0.12;
    for (const segment of this.segments) {
      if (segment.recitation) {
        const node = ctx.createBufferSource();
        node.buffer = segment.recitation;
        node.connect(destination ?? ctx.destination);
        node.start(base + segment.start);
        this.sources.push(node);
      }
      if (segment.narration) {
        const node = ctx.createBufferSource();
        node.buffer = segment.narration;
        node.connect(destination ?? ctx.destination);
        node.start(base + segment.start + segment.recitationDuration);
        this.sources.push(node);
      }
    }
    this.startedAt = base;
  }

  async play(
    ctx2d: CanvasRenderingContext2D,
    onTime: (time: number) => void,
    onEnd: () => void,
    fromTime = 0,
  ) {
    const ctx = this.context;
    if (!ctx) throw new Error("call prepare() first");
    await ctx.resume();
    this.scheduleAudio();
    const offset = fromTime;

    const tick = () => {
      const elapsed = ctx.currentTime - this.startedAt + offset;
      if (elapsed >= this.duration) {
        this.drawAt(ctx2d, this.duration - 0.001);
        onTime(this.duration);
        onEnd();
        return;
      }
      if (elapsed >= 0) {
        this.drawAt(ctx2d, elapsed);
        onTime(elapsed);
      }
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  stop() {
    cancelAnimationFrame(this.raf);
    for (const source of this.sources) {
      try {
        source.stop();
      } catch {
        // Already stopped; nothing to clean up.
      }
    }
    this.sources = [];
    this.context?.suspend();
  }

  async dispose() {
    this.stop();
    await this.context?.close();
    this.context = null;
  }
}

export function pickMimeType(): { mimeType: string; extension: string } {
  const candidates = [
    { mimeType: "video/mp4;codecs=avc1.42E01E,mp4a.40.2", extension: "mp4" },
    { mimeType: "video/webm;codecs=vp9,opus", extension: "webm" },
    { mimeType: "video/webm;codecs=vp8,opus", extension: "webm" },
    { mimeType: "video/webm", extension: "webm" },
  ];
  for (const candidate of candidates) {
    if (
      typeof MediaRecorder !== "undefined" &&
      MediaRecorder.isTypeSupported(candidate.mimeType)
    ) {
      return candidate;
    }
  }
  return { mimeType: "", extension: "webm" };
}

export function supportsInBrowserRender() {
  return (
    typeof MediaRecorder !== "undefined" &&
    typeof HTMLCanvasElement !== "undefined" &&
    typeof HTMLCanvasElement.prototype.captureStream === "function"
  );
}

export interface RecordResult {
  blob: Blob;
  extension: string;
  durationSeconds: number;
}

/**
 * Records in real time via MediaRecorder. The spec's hybrid model keeps a
 * server-side renderer for batch/4K work; this is the client-side path that
 * makes single exports work with no infrastructure.
 */
export async function recordEngine(
  engine: StudioEngine,
  canvas: HTMLCanvasElement,
  options: { fps?: number; onProgress?: (ratio: number) => void; signal?: AbortSignal } = {},
): Promise<RecordResult> {
  if (!supportsInBrowserRender()) {
    throw new Error("BROWSER_UNSUPPORTED");
  }
  const fps = options.fps ?? 30;
  // The backing store must be at export resolution before captureStream reads it.
  const aspect = engine.segments[0]?.item.scene.aspect;
  if (aspect) {
    canvas.width = aspect.width;
    canvas.height = aspect.height;
  }
  const ctx2d = canvas.getContext("2d");
  if (!ctx2d) throw new Error("2D canvas context unavailable");

  const audioContext = new AudioContext();
  const destination = audioContext.createMediaStreamDestination();
  const stream = canvas.captureStream(fps);
  for (const track of destination.stream.getAudioTracks()) {
    stream.addTrack(track);
  }

  const { mimeType, extension } = pickMimeType();
  const recorder = new MediaRecorder(stream, {
    ...(mimeType ? { mimeType } : {}),
    videoBitsPerSecond: 8_000_000,
  });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data);
  };

  const finished = new Promise<Blob>((resolve) => {
    recorder.onstop = () =>
      resolve(new Blob(chunks, { type: mimeType || "video/webm" }));
  });

  const base = audioContext.currentTime + 0.2;
  for (const segment of engine.segments) {
    if (segment.recitation) {
      const node = audioContext.createBufferSource();
      node.buffer = segment.recitation;
      node.connect(destination);
      node.start(base + segment.start);
    }
    if (segment.narration) {
      const node = audioContext.createBufferSource();
      node.buffer = segment.narration;
      node.connect(destination);
      node.start(base + segment.start + segment.recitationDuration);
    }
  }

  recorder.start(200);

  await new Promise<void>((resolve, reject) => {
    const tick = () => {
      if (options.signal?.aborted) {
        recorder.stop();
        audioContext.close();
        reject(new DOMException("Export cancelled", "AbortError"));
        return;
      }
      const elapsed = audioContext.currentTime - base;
      const time = Math.min(Math.max(elapsed, 0), engine.duration);
      engine.drawAt(ctx2d, Math.min(time, engine.duration - 0.001));
      options.onProgress?.(engine.duration ? time / engine.duration : 1);
      if (elapsed >= engine.duration) {
        resolve();
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  // Trailing hold so the final frame is not clipped by the encoder flush.
  await new Promise((resolve) => setTimeout(resolve, 350));
  recorder.stop();
  const blob = await finished;
  await audioContext.close();

  return { blob, extension, durationSeconds: engine.duration };
}
