"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { findAspect } from "@/lib/quran/catalog";
import {
  cloneKit,
  defaultKit,
  exportKitJson,
  importKit,
  type BrandKit,
} from "@/lib/render/design";
import { useKits } from "@/lib/store/kits";
import { useProject } from "@/lib/store/project";
import { Thumbnail } from "@/components/studio/thumbnail";
import { Button, Card, ErrorNotice, SectionTitle } from "@/components/ui";

const SAMPLE = {
  arabic: "وَمَا تَوْفِيقِىٓ إِلَّا بِٱللَّهِ",
  transliteration: "Wa ma tawfeeqee illa billah",
  translation: "And my success is not but through Allah.",
};

export default function KitsPage() {
  const { kits, upsert, remove, duplicate } = useKits();
  const { doc, update } = useProject();
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [lockNotice, setLockNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const previewScene = (kit: BrandKit) => {
    const aspect = findAspect("1:1");
    return {
      aspect,
      kit,
      layout: "trilingual" as const,
      surahName: "Hud",
      verseRef: "11:88",
      wordHighlight: false,
      attribution: "Arabic: Uthmani (Tanzil) · English: Saheeh International",
      blocks: [
        {
          kind: "arabic" as const,
          text: SAMPLE.arabic,
          rtl: true,
          scale: 0.055,
          color: kit.palette.arabic,
          font: kit.arabicFont,
        },
        {
          kind: "transliteration" as const,
          text: SAMPLE.transliteration,
          rtl: false,
          scale: 0.026,
          color: kit.palette.transliteration,
          font: kit.latinFont,
          italic: true,
        },
        {
          kind: "translation" as const,
          text: SAMPLE.translation,
          rtl: false,
          scale: 0.028,
          color: kit.palette.translation,
          font: kit.latinFont,
        },
      ],
    };
  };

  const downloadKit = (kit: BrandKit) => {
    const blob = new Blob([exportKitJson(kit)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${kit.name.replace(/\s+/g, "-").toLowerCase()}.kit.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const onImportFile = async (file: File | undefined) => {
    if (!file) return;
    setImportError(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const kit = importKit(parsed);
      upsert(kit);
      update({ kitId: kit.id });
    } catch (err) {
      setImportError(
        err instanceof SyntaxError
          ? "That file isn't valid JSON."
          : (err as Error).message,
      );
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-5">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl">Brand kits</h1>
          <p className="mt-1 max-w-2xl text-sm text-mist-400">
            Fonts, colours, patterning, logo and watermark, saved once and reused
            on every video. Lock a kit to stop it being changed underneath
            in-progress batches.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json,.kit.json"
            className="hidden"
            onChange={(event) => onImportFile(event.target.files?.[0])}
          />
          <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
            Import
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              const created = cloneKit(defaultKit(), "New brand kit");
              upsert(created);
              update({ kitId: created.id });
            }}
          >
            New kit
          </Button>
        </div>
      </header>

      {importError ? (
        <div className="mb-4">
          <ErrorNotice
            title="Couldn't import that kit"
            message={importError}
            actionLabel="Dismiss"
            action={() => setImportError(null)}
          />
        </div>
      ) : null}

      {lockNotice ? (
        <div className="mb-4">
          <ErrorNotice
            tone="warning"
            title="This kit is locked"
            message="Duplicate it to rename or delete safely, or unlock it first if you own the change."
            actionLabel="Dismiss"
            action={() => setLockNotice(null)}
          />
        </div>
      ) : null}

      {confirmDelete ? (
        <div className="mb-4">
          <ErrorNotice
            tone="warning"
            title="Delete this brand kit?"
            message="Projects using it will fall back to the first available kit. This can't be undone."
            actionLabel="Delete kit"
            action={() => {
              const target = kits.find((kit) => kit.id === confirmDelete);
              if (target?.locked) {
                setConfirmDelete(null);
                setLockNotice(target.id);
                return;
              }
              remove(confirmDelete);
              if (doc.kitId === confirmDelete) update({ kitId: kits[0]?.id });
              setConfirmDelete(null);
            }}
          />
        </div>
      ) : null}

      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {kits.map((kit) => {
          const active = kit.id === doc.kitId;
          return (
            <li key={kit.id}>
              <Card className={active ? "ring-1 ring-jade-500/50" : undefined}>
                <Thumbnail
                  scene={previewScene(kit)}
                  className="w-full rounded-lg border border-jade-500/10"
                />
                <div className="mt-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <input
                      value={kit.name}
                      readOnly={Boolean(kit.locked)}
                      onChange={(event) => {
                        if (kit.locked) {
                          setLockNotice(kit.id);
                          return;
                        }
                        upsert({ ...kit, name: event.target.value });
                      }}
                      onClick={() => {
                        if (kit.locked) setLockNotice(kit.id);
                      }}
                      aria-label={`Name of ${kit.name}`}
                      title={kit.locked ? "Locked — duplicate to rename" : undefined}
                      className={`w-full truncate rounded bg-transparent font-display text-base outline-none ${
                        kit.locked
                          ? "cursor-not-allowed text-mist-300"
                          : "focus:bg-ink-850 focus:px-1"
                      }`}
                    />
                    <p className="mt-0.5 truncate text-xs text-mist-500">
                      {kit.arabicFont} · {kit.latinFont} · {kit.pattern}
                      {kit.locked ? " · locked" : ""}
                    </p>
                  </div>
                  {active ? (
                    <span className="shrink-0 rounded-full bg-jade-500/20 px-2 py-0.5 text-[0.62rem] font-semibold tracking-wide text-jade-300 uppercase">
                      In use
                    </span>
                  ) : null}
                </div>

                <div className="mt-3 flex gap-1.5">
                  {Object.entries(kit.palette).map(([key, value]) => (
                    <span
                      key={key}
                      title={key}
                      className="h-5 flex-1 rounded"
                      style={{ backgroundColor: value }}
                    />
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Button
                    variant={active ? "subtle" : "outline"}
                    className="h-9 flex-1 text-xs"
                    onClick={() => update({ kitId: kit.id })}
                    disabled={active}
                  >
                    {active ? "Selected" : "Use kit"}
                  </Button>
                  <Button
                    variant="subtle"
                    className="h-9 text-xs"
                    onClick={() => downloadKit(kit)}
                  >
                    Export
                  </Button>
                  <Button
                    variant="subtle"
                    className="h-9 text-xs"
                    onClick={() => {
                      const copy = duplicate(kit.id);
                      if (copy) update({ kitId: copy.id });
                    }}
                  >
                    Duplicate
                  </Button>
                  <Button
                    variant="subtle"
                    className="h-9 text-xs"
                    onClick={() => upsert({ ...kit, locked: !kit.locked })}
                    aria-pressed={Boolean(kit.locked)}
                  >
                    {kit.locked ? "Unlock" : "Lock"}
                  </Button>
                  <Button
                    variant="danger"
                    className="h-9 text-xs"
                    onClick={() => {
                      if (kit.locked) {
                        setLockNotice(kit.id);
                        return;
                      }
                      setConfirmDelete(kit.id);
                    }}
                  >
                    Delete
                  </Button>
                </div>
              </Card>
            </li>
          );
        })}
      </ul>

      <Card className="mt-8">
        <SectionTitle>Editing kits</SectionTitle>
        <p className="text-sm text-mist-400">
          Fonts, colours, patterns, logo and watermark are edited in the Design
          step of the{" "}
          <Link
            href="/studio"
            className="text-jade-300 underline underline-offset-4"
          >
            Studio
          </Link>
          , so you can see every change against a live frame as you make it.
          Export a kit as JSON to share it; import brings it back as a new unlocked
          copy.
        </p>
      </Card>
    </div>
  );
}
