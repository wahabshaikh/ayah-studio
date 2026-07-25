/**
 * Rasterises the app icon to PNG without a native image dependency.
 * Run with: node scripts/generate-icons.mjs
 */
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const OUT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "../public/icons");

const COLORS = {
  bg: [15, 42, 34, 255],
  bgDeep: [7, 18, 15, 255],
  gold: [212, 175, 55, 255],
  jade: [47, 191, 143, 255],
};

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

function encodePng(width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function starPolygon(cx, cy, points, outer, inner, rotation) {
  const vertices = [];
  for (let i = 0; i < points * 2; i++) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = rotation + (Math.PI * i) / points;
    vertices.push([cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius]);
  }
  return vertices;
}

function insidePolygon(x, y, vertices) {
  let inside = false;
  for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
    const [xi, yi] = vertices[i];
    const [xj, yj] = vertices[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function blend(target, offset, color, coverage) {
  if (coverage <= 0) return;
  const alpha = coverage;
  for (let c = 0; c < 3; c++) {
    target[offset + c] = Math.round(
      target[offset + c] * (1 - alpha) + color[c] * alpha,
    );
  }
  target[offset + 3] = 255;
}

function render(size, { maskable }) {
  const pixels = Buffer.alloc(size * size * 4);
  const samples = 3;
  const center = size / 2;
  // Maskable icons must survive an aggressive circular crop, so shrink the art.
  const artScale = maskable ? 0.72 : 1;
  const radius = size * 0.22;

  const outerStar = starPolygon(center, center, 8, size * 0.4 * artScale, size * 0.17 * artScale, Math.PI / 8);
  const innerStar = starPolygon(center, center, 8, size * 0.335 * artScale, size * 0.14 * artScale, Math.PI / 8);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const offset = (y * size + x) * 4;
      let bgCoverage = 0;
      let goldCoverage = 0;
      let jadeCoverage = 0;
      let holeCoverage = 0;

      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          const px = x + (sx + 0.5) / samples;
          const py = y + (sy + 0.5) / samples;

          const inRounded = maskable
            ? true
            : roundedRectContains(px, py, size, radius);
          if (inRounded) bgCoverage++;
          if (!inRounded) continue;

          if (insidePolygon(px, py, outerStar)) goldCoverage++;
          if (insidePolygon(px, py, innerStar)) holeCoverage++;

          const distance = Math.hypot(px - center, py - center);
          if (distance < size * 0.135 * artScale) jadeCoverage++;
          if (distance < size * 0.095 * artScale) jadeCoverage--;
        }
      }

      const total = samples * samples;
      blend(pixels, offset, COLORS.bgDeep, bgCoverage / total);
      blend(pixels, offset, COLORS.bg, bgCoverage / total);
      blend(pixels, offset, COLORS.gold, goldCoverage / total);
      blend(pixels, offset, COLORS.bg, holeCoverage / total);
      blend(pixels, offset, COLORS.jade, Math.max(0, jadeCoverage) / total);
    }
  }

  return encodePng(size, size, pixels);
}

function roundedRectContains(x, y, size, radius) {
  if (x < 0 || y < 0 || x > size || y > size) return false;
  const dx = Math.max(radius - x, 0, x - (size - radius));
  const dy = Math.max(radius - y, 0, y - (size - radius));
  return Math.hypot(dx, dy) <= radius;
}

mkdirSync(OUT_DIR, { recursive: true });

const targets = [
  { name: "icon-192.png", size: 192, maskable: false },
  { name: "icon-512.png", size: 512, maskable: false },
  { name: "icon-maskable-512.png", size: 512, maskable: true },
  { name: "apple-touch-icon.png", size: 180, maskable: true },
];

for (const target of targets) {
  writeFileSync(
    resolve(OUT_DIR, target.name),
    render(target.size, { maskable: target.maskable }),
  );
  console.log(`wrote ${target.name} (${target.size}px)`);
}
