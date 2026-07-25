import type { PatternId } from "./design";

type Ctx = CanvasRenderingContext2D;

/**
 * Patterns are drawn procedurally rather than shipped as image assets so they
 * stay crisp at every export resolution and add nothing to the offline cache.
 */
export function drawPattern(
  ctx: Ctx,
  id: PatternId,
  width: number,
  height: number,
  color: string,
  opacity: number,
) {
  if (id === "none" || opacity <= 0) return;
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  const scale = Math.min(width, height) / 1080;

  switch (id) {
    case "girih":
      girih(ctx, width, height, scale);
      break;
    case "rubElHizb":
      rubElHizb(ctx, width, height, scale);
      break;
    case "zellij":
      zellij(ctx, width, height, scale);
      break;
    case "arabesque":
      arabesque(ctx, width, height, scale);
      break;
    case "mihrab":
      mihrab(ctx, width, height, scale);
      break;
    case "nightSky":
      nightSky(ctx, width, height, scale);
      break;
  }
  ctx.restore();
}

function star(ctx: Ctx, cx: number, cy: number, points: number, outer: number, inner: number, rotation = 0) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = rotation + (Math.PI * i) / points;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function girih(ctx: Ctx, w: number, h: number, s: number) {
  const cell = 180 * s;
  ctx.lineWidth = 2 * s;
  for (let y = -cell; y < h + cell; y += cell) {
    for (let x = -cell; x < w + cell; x += cell) {
      const cx = x + cell / 2;
      const cy = y + cell / 2;
      star(ctx, cx, cy, 8, cell * 0.46, cell * 0.19, Math.PI / 8);
      ctx.stroke();
      star(ctx, cx, cy, 8, cell * 0.22, cell * 0.09, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - cell / 2, cy);
      ctx.lineTo(cx, cy - cell / 2);
      ctx.lineTo(cx + cell / 2, cy);
      ctx.lineTo(cx, cy + cell / 2);
      ctx.closePath();
      ctx.stroke();
    }
  }
}

function rubElHizb(ctx: Ctx, w: number, h: number, s: number) {
  const cell = 220 * s;
  ctx.lineWidth = 2.5 * s;
  let row = 0;
  for (let y = -cell; y < h + cell; y += cell * 0.8) {
    const offset = row % 2 === 0 ? 0 : cell / 2;
    for (let x = -cell; x < w + cell; x += cell) {
      const cx = x + offset;
      const size = cell * 0.28;
      for (const rot of [0, Math.PI / 4]) {
        ctx.save();
        ctx.translate(cx, y);
        ctx.rotate(rot);
        ctx.strokeRect(-size / 2, -size / 2, size, size);
        ctx.restore();
      }
    }
    row++;
  }
}

function zellij(ctx: Ctx, w: number, h: number, s: number) {
  const cell = 120 * s;
  ctx.lineWidth = 1.6 * s;
  for (let y = -cell; y < h + cell; y += cell) {
    for (let x = -cell; x < w + cell; x += cell) {
      ctx.beginPath();
      ctx.moveTo(x + cell / 2, y);
      ctx.lineTo(x + cell, y + cell / 2);
      ctx.lineTo(x + cell / 2, y + cell);
      ctx.lineTo(x, y + cell / 2);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + cell / 2, y + cell / 2, cell * 0.17, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function arabesque(ctx: Ctx, w: number, h: number, s: number) {
  const cell = 160 * s;
  ctx.lineWidth = 2 * s;
  for (let y = -cell; y < h + cell; y += cell) {
    for (let x = -cell; x < w + cell; x += cell) {
      const cx = x + cell / 2;
      const cy = y + cell / 2;
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI * 2 * i) / 6;
        ctx.beginPath();
        ctx.ellipse(
          cx + (Math.cos(angle) * cell) / 5,
          cy + (Math.sin(angle) * cell) / 5,
          cell * 0.3,
          cell * 0.12,
          angle,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
      }
    }
  }
}

function mihrab(ctx: Ctx, w: number, h: number, s: number) {
  ctx.lineWidth = 3 * s;
  const inset = Math.min(w, h) * 0.1;
  const archWidth = w - inset * 2;
  const archTop = inset + archWidth * 0.35;
  for (let i = 0; i < 3; i++) {
    const pad = i * 26 * s;
    ctx.beginPath();
    ctx.moveTo(inset + pad, h - inset);
    ctx.lineTo(inset + pad, archTop);
    ctx.quadraticCurveTo(w / 2, inset + pad - archWidth * 0.1, w - inset - pad, archTop);
    ctx.lineTo(w - inset - pad, h - inset);
    ctx.stroke();
  }
  star(ctx, w / 2, archTop * 0.55, 8, 40 * s, 17 * s, Math.PI / 8);
  ctx.stroke();
}

function nightSky(ctx: Ctx, w: number, h: number, s: number) {
  // Deterministic scatter so a re-render produces an identical frame.
  let seed = 1337;
  const random = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const baseAlpha = ctx.globalAlpha;
  const count = Math.round((w * h) / (9000 * s));
  for (let i = 0; i < count; i++) {
    const x = random() * w;
    const y = random() * h;
    const r = (random() * 1.8 + 0.4) * s;
    ctx.globalAlpha = baseAlpha * (0.4 + random() * 0.6);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = baseAlpha;
}
