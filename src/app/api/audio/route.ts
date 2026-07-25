import { findReciter } from "@/lib/quran/catalog";

export const revalidate = 604800;

const EVERYAYAH = "https://everyayah.com/data";

function pad3(n: number) {
  return String(n).padStart(3, "0");
}

/**
 * Recitation audio is proxied rather than linked directly: the export pipeline
 * decodes it through Web Audio, which requires a same-origin (or CORS-clean)
 * response, and the upstream CDNs are inconsistent about CORS headers.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const reciterId = url.searchParams.get("reciter") ?? "";
  const surah = Number(url.searchParams.get("surah"));
  const ayah = Number(url.searchParams.get("ayah"));

  const reciter = findReciter(reciterId);
  if (!reciter) {
    return Response.json({ error: `Unknown reciter "${reciterId}"` }, { status: 400 });
  }
  if (!Number.isInteger(surah) || !Number.isInteger(ayah)) {
    return Response.json({ error: "surah and ayah are required" }, { status: 400 });
  }

  const upstream = `${EVERYAYAH}/${reciter.folder}/${pad3(surah)}${pad3(ayah)}.mp3`;

  let res: Response;
  try {
    res = await fetch(upstream, { next: { revalidate } });
  } catch {
    return Response.json(
      { error: `Recitation audio is unreachable for ${reciter.name}.` },
      { status: 502 },
    );
  }

  if (!res.ok || !res.body) {
    return Response.json(
      {
        error: `Recitation audio isn't available for ${surah}:${ayah} from ${reciter.name}.`,
        recoverable: true,
      },
      { status: 404 },
    );
  }

  return new Response(res.body, {
    headers: {
      "Content-Type": "audio/mpeg",
      "Cache-Control": "public, max-age=604800, immutable",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
