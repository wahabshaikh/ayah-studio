"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { LayoutId } from "@/lib/render/design";

export interface ProjectDoc {
  name: string;
  surah: number;
  from: number;
  to: number;
  arabicEdition: string;
  transliterationId: string | null;
  translationIds: string[];
  reciterId: string;
  narratorId: string | null;
  aiNarration: boolean;
  aiNarrationConsent: boolean;
  layout: LayoutId;
  aspectId: string;
  kitId: string;
  wordHighlight: boolean;
  showSafeZones: boolean;
  gapSeconds: number;
}

export const DEFAULT_DOC: ProjectDoc = {
  name: "Untitled project",
  surah: 2,
  from: 255,
  to: 255,
  arabicEdition: "quran-uthmani",
  transliterationId: "en.transliteration",
  translationIds: ["en.sahih"],
  reciterId: "alafasy",
  narratorId: null,
  aiNarration: false,
  aiNarrationConsent: false,
  layout: "trilingual",
  aspectId: "9:16",
  kitId: "midnight-gold",
  wordHighlight: true,
  showSafeZones: false,
  gapSeconds: 0.45,
};

interface ProjectState {
  doc: ProjectDoc;
  past: ProjectDoc[];
  future: ProjectDoc[];
  /** Snapshots the previous doc so every edit is individually undoable. */
  update: (patch: Partial<ProjectDoc>) => void;
  replace: (doc: ProjectDoc) => void;
  undo: () => void;
  redo: () => void;
  reset: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
}

const HISTORY_LIMIT = 60;

export const useProject = create<ProjectState>()(
  persist(
    (set, get) => ({
      doc: DEFAULT_DOC,
      past: [],
      future: [],
      update: (patch) =>
        set((state) => {
          const next = { ...state.doc, ...patch };
          const changed = (Object.keys(patch) as (keyof ProjectDoc)[]).some(
            (key) => JSON.stringify(state.doc[key]) !== JSON.stringify(next[key]),
          );
          if (!changed) return state;
          return {
            doc: next,
            past: [...state.past, state.doc].slice(-HISTORY_LIMIT),
            future: [],
          };
        }),
      replace: (doc) =>
        set((state) => ({
          doc,
          past: [...state.past, state.doc].slice(-HISTORY_LIMIT),
          future: [],
        })),
      undo: () =>
        set((state) => {
          const previous = state.past.at(-1);
          if (!previous) return state;
          return {
            doc: previous,
            past: state.past.slice(0, -1),
            future: [state.doc, ...state.future].slice(0, HISTORY_LIMIT),
          };
        }),
      redo: () =>
        set((state) => {
          const next = state.future[0];
          if (!next) return state;
          return {
            doc: next,
            past: [...state.past, state.doc].slice(-HISTORY_LIMIT),
            future: state.future.slice(1),
          };
        }),
      reset: () => set({ doc: DEFAULT_DOC, past: [], future: [] }),
      canUndo: () => get().past.length > 0,
      canRedo: () => get().future.length > 0,
    }),
    {
      name: "qvs.project",
      // History is session-scoped; only the document survives a reload.
      partialize: (state) => ({ doc: state.doc }),
    },
  ),
);
