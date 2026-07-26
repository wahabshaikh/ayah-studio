import { NextResponse } from "next/server";
import { findEdition, getSurah } from "@/lib/quran/catalog";
import { juzOf } from "@/lib/quran/juzs";
import type { Edition, Verse, VersePayload } from "@/lib/quran/types";

export const revalidate = 86400;

const ALQURAN = "https://api.alquran.cloud/v1";
const FAWAZ = "https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions";

interface ChapterText {
  /** ayah number in surah -> text */
  [ayah: number]: string;
}

async function fetchJson(url: string, timeoutMs = 12_000): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      next: { revalidate },
    });
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fromAlquran(editionId: string, surah: number): Promise<ChapterText> {
  const data = (await fetchJson(`${ALQURAN}/surah/${surah}/${editionId}`)) as {
    data?: { ayahs?: { numberInSurah: number; text: string }[] };
  };
  const ayahs = data?.data?.ayahs;
  if (!ayahs?.length) throw new Error("empty edition payload");
  const out: ChapterText = {};
  for (const a of ayahs) out[a.numberInSurah] = a.text;
  return out;
}

async function fromFawaz(editionId: string, surah: number): Promise<ChapterText> {
  const data = (await fetchJson(`${FAWAZ}/${editionId}/${surah}.json`)) as {
    chapter?: { verse: number; text: string }[];
  };
  const verses = data?.chapter;
  if (!verses?.length) throw new Error("empty edition payload");
  const out: ChapterText = {};
  for (const v of verses) out[v.verse] = v.text;
  return out;
}

/**
 * Walks an edition's source list in priority order. Sources only ever carry the
 * same translator, so a fallback never silently changes what the video attributes.
 */
async function resolveEdition(
  edition: Edition,
  surah: number,
): Promise<{ text: ChapterText; degraded: boolean }> {
  const errors: string[] = [];
  for (const [index, source] of edition.sources.entries()) {
    try {
      const text =
        source.provider === "alquran"
          ? await fromAlquran(source.id, surah)
          : await fromFawaz(source.id, surah);
      return { text, degraded: index > 0 };
    } catch (err) {
      errors.push(`${source.provider}:${source.id} ${(err as Error).message}`);
    }
  }
  throw new Error(`all sources failed for ${edition.id} — ${errors.join("; ")}`);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const surah = Number(url.searchParams.get("surah") ?? 1);
  const editionIds = (url.searchParams.get("editions") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (!Number.isInteger(surah) || surah < 1 || surah > 114) {
    return NextResponse.json({ error: "surah must be 1–114" }, { status: 400 });
  }
  if (!editionIds.length) {
    return NextResponse.json({ error: "editions is required" }, { status: 400 });
  }

  const meta = getSurah(surah);
  const from = Math.max(1, Number(url.searchParams.get("from") ?? 1));
  const to = Math.min(
    meta.numberOfAyahs,
    Number(url.searchParams.get("to") ?? meta.numberOfAyahs),
  );
  if (to < from) {
    return NextResponse.json({ error: "invalid ayah range" }, { status: 400 });
  }

  const editions = editionIds
    .map(findEdition)
    .filter((e): e is Edition => Boolean(e));
  if (!editions.length) {
    return NextResponse.json({ error: "no known editions requested" }, { status: 400 });
  }

  const results = await Promise.allSettled(
    editions.map((e) => resolveEdition(e, surah)),
  );

  const texts: Record<string, ChapterText> = {};
  const degraded: string[] = [];
  const unavailable: string[] = [];

  results.forEach((result, i) => {
    const edition = editions[i];
    if (result.status === "fulfilled") {
      texts[edition.id] = result.value.text;
      if (result.value.degraded) degraded.push(edition.id);
    } else {
      unavailable.push(edition.id);
    }
  });

  if (!Object.keys(texts).length) {
    return NextResponse.json(
      { error: "Qur'an sources are unreachable right now.", unavailable },
      { status: 503 },
    );
  }

  const verses: Verse[] = [];
  for (let ayah = from; ayah <= to; ayah++) {
    const entry: Verse = {
      surah,
      ayah,
      juz: juzOf(surah, ayah),
      texts: {},
      missing: [...unavailable],
    };
    for (const edition of editions) {
      const text = texts[edition.id]?.[ayah];
      if (text) entry.texts[edition.id] = text;
      else if (!entry.missing.includes(edition.id)) entry.missing.push(edition.id);
    }
    verses.push(entry);
  }

  const payload: VersePayload = { verses, degraded };
  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
