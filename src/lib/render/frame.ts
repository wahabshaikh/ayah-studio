import type { AspectPreset } from "@/lib/quran/catalog";
import type { BrandKit, LayoutId } from "./design";
import { drawPattern } from "./patterns";
import { activeWordIndex } from "./timing";

type Ctx = CanvasRenderingContext2D;

export interface TextBlock {
  kind: "arabic" | "transliteration" | "translation" | "tafsir";
  text: string;
  /** Small label shown above the block, e.g. the translator name. */
  label?: string;
  rtl: boolean;
  /** Relative weight used to derive font size from the frame height. */
  scale: number;
  color: string;
  font: string;
  italic?: boolean;
}

export interface Scene {
  aspect: AspectPreset;
  kit: BrandKit;
  layout: LayoutId;
  surahName: string;
  verseRef: string;
  blocks: TextBlock[];
  attribution: string;
  wordHighlight: boolean;
  /** 0–1 position within the current ayah, used for word highlighting. */
  progress: number;
  showSafeZones?: boolean;
  logoImage?: CanvasImageSource | null;
  aiNarrationDisclosure?: string;
}

interface Line {
  words: string[];
  /** Logical index of each word within the block, for highlight lookup. */
  indices: number[];
  width: number;
}

interface LaidOutBlock {
  block: TextBlock;
  lines: Line[];
  fontSize: number;
  lineHeight: number;
  labelSize: number;
  height: number;
  wordCount: number;
}

function fontString(family: string, size: number, italic?: boolean, weight = 400) {
  return `${italic ? "italic " : ""}${weight} ${size}px "${family}", serif`;
}

function wrap(ctx: Ctx, words: string[], maxWidth: number): Line[] {
  const lines: Line[] = [];
  let current: string[] = [];
  let indices: number[] = [];

  const flush = () => {
    if (!current.length) return;
    lines.push({
      words: current,
      indices,
      width: ctx.measureText(current.join(" ")).width,
    });
    current = [];
    indices = [];
  };

  words.forEach((word, i) => {
    const candidate = [...current, word].join(" ");
    if (current.length && ctx.measureText(candidate).width > maxWidth) flush();
    current.push(word);
    indices.push(i);
  });
  flush();
  return lines;
}

function layoutBlocks(
  ctx: Ctx,
  scene: Scene,
  maxWidth: number,
  maxHeight: number,
): { blocks: LaidOutBlock[]; total: number } {
  const { height } = scene.aspect;
  let shrink = 1;

  for (let attempt = 0; attempt < 24; attempt++) {
    const laid: LaidOutBlock[] = [];
    let total = 0;

    for (const block of scene.blocks) {
      const fontSize = height * block.scale * shrink;
      const lineHeight =
        fontSize * (block.kind === "arabic" ? 1.85 : block.rtl ? 1.7 : 1.38);
      const labelSize = fontSize * 0.34;
      ctx.font = fontString(block.font, fontSize, block.italic);
      const words = block.text.split(/\s+/).filter(Boolean);
      const lines = wrap(ctx, words, maxWidth);
      const labelHeight = block.label ? labelSize * 2.1 : 0;
      const blockHeight = lines.length * lineHeight + labelHeight;
      laid.push({
        block,
        lines,
        fontSize,
        lineHeight,
        labelSize,
        height: blockHeight,
        wordCount: words.length,
      });
      total += blockHeight;
    }

    const gap = height * 0.028 * shrink;
    total += gap * Math.max(0, laid.length - 1);

    if (total <= maxHeight || shrink <= 0.36) return { blocks: laid, total };
    shrink *= 0.92;
  }
  return { blocks: [], total: 0 };
}

function paintLine(
  ctx: Ctx,
  line: Line,
  centerX: number,
  y: number,
  rtl: boolean,
  color: string,
  highlight: { index: number; color: string } | null,
) {
  if (!highlight) {
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.direction = rtl ? "rtl" : "ltr";
    ctx.fillText(line.words.join(" "), centerX, y);
    return;
  }

  // Word-level painting: lay tokens out in visual order so RTL reads right-to-left.
  ctx.textAlign = "left";
  ctx.direction = "ltr";
  const spaceWidth = ctx.measureText("\u00a0").width;
  const order = rtl
    ? line.words.map((w, i) => ({ w, i })).reverse()
    : line.words.map((w, i) => ({ w, i }));
  const widths = order.map((t) => ctx.measureText(t.w).width);
  const total = widths.reduce((a, b) => a + b, 0) + spaceWidth * (order.length - 1);

  let x = centerX - total / 2;
  order.forEach((token, visualIndex) => {
    const isActive = line.indices[token.i] === highlight.index;
    if (isActive) {
      ctx.save();
      ctx.globalAlpha = 0.18;
      ctx.fillStyle = highlight.color;
      const padding = widths[visualIndex] * 0.08;
      ctx.beginPath();
      ctx.roundRect(
        x - padding,
        y - ctx.measureText("M").actualBoundingBoxAscent * 1.35,
        widths[visualIndex] + padding * 2,
        ctx.measureText("M").actualBoundingBoxAscent * 1.9,
        widths[visualIndex] * 0.06,
      );
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = isActive ? highlight.color : color;
    ctx.fillText(token.w, x, y);
    x += widths[visualIndex] + spaceWidth;
  });
}

export function drawScene(ctx: Ctx, scene: Scene) {
  const { width, height } = scene.aspect;
  const { kit } = scene;
  const margin = width * 0.085;

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  const gradient = ctx.createLinearGradient(0, 0, width * 0.4, height);
  gradient.addColorStop(0, kit.palette.bgAccent);
  gradient.addColorStop(0.55, kit.palette.bg);
  gradient.addColorStop(1, kit.palette.bg);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  drawPattern(
    ctx,
    kit.pattern,
    width,
    height,
    kit.palette.pattern,
    kit.patternOpacity,
  );

  const vignette = ctx.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.2,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.75,
  );
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,0,0,0.42)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);

  const headerBottom = scene.aspect.safeTop + height * 0.075;
  const footerTop = height - scene.aspect.safeBottom - height * 0.055;

  ctx.textBaseline = "alphabetic";

  // Header: surah name and verse reference.
  ctx.textAlign = "center";
  ctx.direction = "ltr";
  const headerSize = height * 0.019;
  ctx.font = fontString(kit.latinFont, headerSize, false, 600);
  ctx.fillStyle = kit.palette.accent;
  const header = `${scene.surahName.toUpperCase()}  ·  ${scene.verseRef}`;
  ctx.save();
  ctx.letterSpacing = `${headerSize * 0.22}px`;
  ctx.fillText(header, width / 2, headerBottom);
  ctx.restore();

  ctx.strokeStyle = kit.palette.accent;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = Math.max(1, height * 0.0012);
  ctx.beginPath();
  ctx.moveTo(width / 2 - width * 0.08, headerBottom + height * 0.018);
  ctx.lineTo(width / 2 + width * 0.08, headerBottom + height * 0.018);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Body.
  const bodyTop = headerBottom + height * 0.05;
  const bodyBottom = footerTop - height * 0.03;
  const maxWidth = width - margin * 2;
  const { blocks } = layoutBlocks(ctx, scene, maxWidth, bodyBottom - bodyTop);

  const totalHeight = blocks.reduce((sum, b) => sum + b.height, 0);
  const gap = height * 0.028;
  const stackHeight = totalHeight + gap * Math.max(0, blocks.length - 1);
  let y = bodyTop + Math.max(0, (bodyBottom - bodyTop - stackHeight) / 2);

  for (const laid of blocks) {
    const { block } = laid;
    if (block.label) {
      ctx.font = fontString(kit.latinFont, laid.labelSize, false, 600);
      ctx.fillStyle = kit.palette.muted;
      ctx.textAlign = "center";
      ctx.direction = "ltr";
      ctx.save();
      ctx.letterSpacing = `${laid.labelSize * 0.18}px`;
      ctx.fillText(block.label.toUpperCase(), width / 2, y + laid.labelSize);
      ctx.restore();
      y += laid.labelSize * 2.1;
    }

    ctx.font = fontString(block.font, laid.fontSize, block.italic);
    const highlightKinds =
      scene.layout === "karaoke"
        ? new Set(["arabic", "transliteration"])
        : new Set(["arabic"]);
    const highlightIndex =
      scene.wordHighlight &&
      highlightKinds.has(block.kind) &&
      laid.wordCount > 0
        ? activeWordIndex(
            block.text.split(/\s+/).filter(Boolean),
            scene.progress,
          )
        : -1;

    for (const line of laid.lines) {
      y += laid.lineHeight;
      paintLine(
        ctx,
        line,
        width / 2,
        y - laid.lineHeight * 0.28,
        block.rtl,
        block.color,
        highlightIndex >= 0
          ? { index: highlightIndex, color: scene.kit.palette.accent }
          : null,
      );
    }
    y += gap;
  }

  // Footer: attribution is auto-injected — never optional, per the licensing terms.
  ctx.textAlign = "center";
  ctx.direction = "ltr";
  const attributionSize = height * 0.0132;
  ctx.font = fontString(kit.latinFont, attributionSize, false, 500);
  ctx.fillStyle = kit.palette.muted;
  const attributionLines = wrapPlain(ctx, scene.attribution, width - margin * 1.2);
  attributionLines.slice(0, 2).forEach((line, i) => {
    ctx.fillText(line, width / 2, footerTop + i * attributionSize * 1.5);
  });

  if (scene.aiNarrationDisclosure) {
    ctx.fillStyle = kit.palette.accent;
    ctx.font = fontString(kit.latinFont, attributionSize, true, 600);
    ctx.fillText(
      scene.aiNarrationDisclosure,
      width / 2,
      footerTop + attributionSize * 1.5 * Math.min(2, attributionLines.length) + attributionSize * 1.4,
    );
  }

  if (kit.watermark) {
    ctx.font = fontString(kit.latinFont, height * 0.015, false, 600);
    ctx.fillStyle = kit.palette.accent;
    ctx.globalAlpha = 0.75;
    ctx.textAlign = "center";
    ctx.fillText(kit.watermark, width / 2, height - scene.aspect.safeBottom * 0.35);
    ctx.globalAlpha = 1;
  }

  if (scene.logoImage) {
    const logoHeight = height * 0.045;
    const source = scene.logoImage as HTMLImageElement;
    const ratio =
      source.naturalWidth && source.naturalHeight
        ? source.naturalWidth / source.naturalHeight
        : 1;
    ctx.drawImage(
      scene.logoImage,
      width / 2 - (logoHeight * ratio) / 2,
      scene.aspect.safeTop * 0.35,
      logoHeight * ratio,
      logoHeight,
    );
  }

  if (scene.showSafeZones) {
    ctx.strokeStyle = "rgba(255,80,80,0.65)";
    ctx.setLineDash([12, 10]);
    ctx.lineWidth = 2;
    ctx.strokeRect(
      margin * 0.4,
      scene.aspect.safeTop,
      width - margin * 0.8,
      height - scene.aspect.safeTop - scene.aspect.safeBottom,
    );
    ctx.setLineDash([]);
  }

  ctx.restore();
}

function wrapPlain(ctx: Ctx, text: string, maxWidth: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (current && ctx.measureText(candidate).width > maxWidth) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}
