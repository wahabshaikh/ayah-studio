"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { idbGet, idbSet } from "./idb";
import type { SurahRange } from "./quran/juzs";
import type { VersePayload } from "./quran/types";

function subscribeToConnectivity(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

export function useOnline() {
  return useSyncExternalStore(
    subscribeToConnectivity,
    () => navigator.onLine,
    // Assume online during SSR so the offline banner never flashes on load.
    () => true,
  );
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/**
 * The prompt is captured on load but only shown when the app calls `promptInstall`,
 * so it can be deferred to a meaningful moment (a first successful export).
 */
export function useInstallPrompt() {
  const deferred = useRef<BeforeInstallPromptEvent | null>(null);
  const [available, setAvailable] = useState(false);
  const [installedEvent, setInstalledEvent] = useState(false);

  const standalone = useSyncExternalStore(
    subscribeToDisplayMode,
    () => window.matchMedia("(display-mode: standalone)").matches,
    () => false,
  );

  useEffect(() => {
    const handler = (event: Event) => {
      event.preventDefault();
      deferred.current = event as BeforeInstallPromptEvent;
      setAvailable(true);
    };
    const installedHandler = () => {
      setInstalledEvent(true);
      setAvailable(false);
    };
    window.addEventListener("beforeinstallprompt", handler);
    window.addEventListener("appinstalled", installedHandler);
    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
      window.removeEventListener("appinstalled", installedHandler);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    const event = deferred.current;
    if (!event) return "unavailable" as const;
    await event.prompt();
    const choice = await event.userChoice;
    deferred.current = null;
    setAvailable(false);
    return choice.outcome;
  }, []);

  return { available, installed: installedEvent || standalone, promptInstall };
}

function subscribeToDisplayMode(callback: () => void) {
  const query = window.matchMedia("(display-mode: standalone)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

export interface VersesState {
  data: VersePayload | null;
  loading: boolean;
  error: string | null;
  /** True when the payload came from the offline cache rather than the network. */
  fromCache: boolean;
  reload: () => void;
}

const VERSE_CACHE_TTL = 1000 * 60 * 60 * 24 * 30;

export function useVerses(
  surah: number,
  from: number,
  to: number,
  editionIds: string[],
): VersesState {
  const editionKey = [...editionIds].sort().join(",");
  const key = `verses:${surah}:${from}:${to}:${editionKey}`;

  // Keyed result rather than a separate loading flag, so "is this stale?" is
  // derived during render instead of synchronised through an effect.
  const [result, setResult] = useState<{
    key: string;
    settled: boolean;
    data: VersePayload | null;
    error: string | null;
    fromCache: boolean;
  } | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const editions = editionKey.split(",").filter(Boolean);
    if (!editions.length) return;

    (async () => {
      const cached = await idbGet<VersePayload>(key, VERSE_CACHE_TTL);
      if (cached && !cancelled) {
        setResult({ key, settled: false, data: cached, error: null, fromCache: true });
      }

      try {
        const params = new URLSearchParams({
          surah: String(surah),
          from: String(from),
          to: String(to),
          editions: editions.join(","),
        });
        const res = await fetch(`/api/verses?${params}`);
        if (!res.ok) {
          const body = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(body.error ?? `Request failed (${res.status})`);
        }
        const payload = (await res.json()) as VersePayload;
        if (cancelled) return;
        await idbSet(key, payload);
        setResult({
          key,
          settled: true,
          data: payload,
          error: null,
          fromCache: false,
        });
      } catch (err) {
        if (cancelled) return;
        setResult((previous) =>
          previous?.key === key && previous.data
            ? { ...previous, settled: true }
            : {
                key,
                settled: true,
                data: null,
                error: (err as Error).message,
                fromCache: false,
              },
        );
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [key, editionKey, surah, from, to, nonce]);

  const current = result?.key === key ? result : null;

  return {
    data: current?.data ?? null,
    loading: !current?.settled,
    error: current?.error ?? null,
    fromCache: current?.fromCache ?? false,
    reload: () => setNonce((n) => n + 1),
  };
}

/**
 * Fetches one or more surah ranges in parallel and merges them into a single
 * VersePayload. Used for juz / multi-surah batch scopes without changing the
 * single-surah API contract.
 */
export function useVerseRanges(
  ranges: SurahRange[],
  editionIds: string[],
): VersesState {
  const editionKey = [...editionIds].sort().join(",");
  const rangesKey = ranges
    .map((range) => `${range.surah}:${range.from}-${range.to}`)
    .join("|");
  const key = `verses-ranges:${rangesKey}:${editionKey}`;

  const [result, setResult] = useState<{
    key: string;
    settled: boolean;
    data: VersePayload | null;
    error: string | null;
    fromCache: boolean;
  } | null>(null);
  const [nonce, setNonce] = useState(0);
  const rangesRef = useRef(ranges);
  rangesRef.current = ranges;

  useEffect(() => {
    let cancelled = false;
    const editions = editionKey.split(",").filter(Boolean);
    const currentRanges = rangesRef.current;
    if (!editions.length || !currentRanges.length) return;

    (async () => {
      const cached = await idbGet<VersePayload>(key, VERSE_CACHE_TTL);
      if (cached && !cancelled) {
        setResult({ key, settled: false, data: cached, error: null, fromCache: true });
      }

      try {
        const payloads = await Promise.all(
          currentRanges.map(async (range) => {
            const params = new URLSearchParams({
              surah: String(range.surah),
              from: String(range.from),
              to: String(range.to),
              editions: editions.join(","),
            });
            const res = await fetch(`/api/verses?${params}`);
            if (!res.ok) {
              const body = (await res.json().catch(() => ({}))) as { error?: string };
              throw new Error(body.error ?? `Request failed (${res.status})`);
            }
            return (await res.json()) as VersePayload;
          }),
        );
        if (cancelled) return;

        const merged: VersePayload = {
          verses: payloads.flatMap((payload) => payload.verses),
          degraded: Array.from(
            new Set(payloads.flatMap((payload) => payload.degraded)),
          ),
        };
        await idbSet(key, merged);
        setResult({
          key,
          settled: true,
          data: merged,
          error: null,
          fromCache: false,
        });
      } catch (err) {
        if (cancelled) return;
        setResult((previous) =>
          previous?.key === key && previous.data
            ? { ...previous, settled: true }
            : {
                key,
                settled: true,
                data: null,
                error: (err as Error).message,
                fromCache: false,
              },
        );
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [key, editionKey, rangesKey, nonce]);

  const current = result?.key === key ? result : null;

  return {
    data: current?.data ?? null,
    loading: !current?.settled,
    error: current?.error ?? null,
    fromCache: current?.fromCache ?? false,
    reload: () => setNonce((n) => n + 1),
  };
}

/** Waits for the webfonts the canvas renderer needs before the first paint. */
export function useFontsReady(families: string[]) {
  const signature = families.join("|");
  const [loaded, setLoaded] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (typeof document !== "undefined" && document.fonts) {
        await Promise.all(
          signature
            .split("|")
            .filter(Boolean)
            .map((family) =>
              document.fonts.load(`64px "${family}"`).catch(() => undefined),
            ),
        );
        await document.fonts.ready;
      }
      if (!cancelled) setLoaded(signature);
    })();
    return () => {
      cancelled = true;
    };
  }, [signature]);

  return loaded === signature;
}
