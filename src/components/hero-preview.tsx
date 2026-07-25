"use client";

import { useEffect, useRef, useState } from "react";
import { findAspect } from "@/lib/quran/catalog";
import { STARTER_KITS } from "@/lib/render/design";
import { drawScene } from "@/lib/render/frame";
import { useFontsReady } from "@/lib/hooks";

/**
 * A real frame from the export renderer — not a mockup — so the landing page
 * always shows exactly what the product produces.
 */
const SAMPLE = {
  surahName: "Al-Ikhlas",
  verseRef: "112:1",
  arabic: "قُلْ هُوَ ٱللَّهُ أَحَدٌ",
  transliteration: "Qul huwa Allahu ahad",
  translation: 'Say, "He is Allah, [who is] One."',
};

export function HeroPreview() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [index, setIndex] = useState(0);
  const kit = STARTER_KITS[index % STARTER_KITS.length];
  const fontsReady = useFontsReady([kit.arabicFont, kit.latinFont]);

  useEffect(() => {
    const timer = setInterval(() => setIndex((i) => i + 1), 3800);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !fontsReady) return;
    const aspect = findAspect("9:16");
    const scale = 0.42;
    const width = Math.round(aspect.width * scale);
    const height = Math.round(aspect.height * scale);
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    drawScene(ctx, {
      aspect: {
        ...aspect,
        width,
        height,
        safeTop: aspect.safeTop * scale,
        safeBottom: aspect.safeBottom * scale,
      },
      kit,
      layout: "trilingual",
      surahName: SAMPLE.surahName,
      verseRef: SAMPLE.verseRef,
      progress: 0.36,
      wordHighlight: true,
      attribution:
        "Arabic: Uthmani (Tanzil)  ·  Transliteration: Simplified phonetic  ·  English: Saheeh International  ·  Recitation: Mishary Rashid Al-Afasy",
      blocks: [
        {
          kind: "arabic",
          text: SAMPLE.arabic,
          rtl: true,
          scale: 0.05,
          color: kit.palette.arabic,
          font: kit.arabicFont,
        },
        {
          kind: "transliteration",
          text: SAMPLE.transliteration,
          rtl: false,
          scale: 0.024,
          color: kit.palette.transliteration,
          font: kit.latinFont,
          italic: true,
        },
        {
          kind: "translation",
          text: SAMPLE.translation,
          rtl: false,
          scale: 0.026,
          color: kit.palette.translation,
          font: kit.latinFont,
        },
      ],
    });
  }, [kit, fontsReady]);

  return (
    <div className="relative mx-auto w-full max-w-[280px]">
      <div
        aria-hidden
        className="absolute -inset-8 rounded-full bg-jade-500/10 blur-3xl"
      />
      <canvas
        ref={ref}
        role="img"
        aria-label="Sample Qur'an video frame showing Arabic, transliteration and English translation"
        className="relative w-full rounded-2xl border border-jade-500/20 shadow-2xl shadow-black/60"
        style={{ aspectRatio: "9 / 16" }}
      />
      <div className="relative mt-3 flex justify-center gap-1.5">
        {STARTER_KITS.map((entry, i) => (
          <button
            key={entry.id}
            onClick={() => setIndex(i)}
            aria-label={`Preview the ${entry.name} brand kit`}
            className={`h-2 rounded-full transition-all ${
              i === index % STARTER_KITS.length
                ? "w-6 bg-jade-500"
                : "w-2 bg-mist-500/40"
            }`}
          />
        ))}
      </div>
      <p className="relative mt-2 text-center text-xs text-mist-500">
        {kit.name} — one of five starter brand kits
      </p>
    </div>
  );
}
