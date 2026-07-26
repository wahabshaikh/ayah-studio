"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { track } from "@/lib/analytics";
import { STARTER_KITS, cloneKit, type BrandKit } from "@/lib/render/design";

interface KitState {
  kits: BrandKit[];
  upsert: (kit: BrandKit) => void;
  duplicate: (id: string) => BrandKit | undefined;
  remove: (id: string) => void;
  get: (id: string) => BrandKit;
}

export const useKits = create<KitState>()(
  persist(
    (set, get) => ({
      kits: STARTER_KITS,
      upsert: (kit) =>
        set((state) => {
          const next = { ...kit, updatedAt: Date.now() };
          const index = state.kits.findIndex((k) => k.id === kit.id);
          if (index === -1) {
            track("brand_kit_created", { kit: next.name });
            return { kits: [...state.kits, next] };
          }
          const kits = [...state.kits];
          kits[index] = next;
          return { kits };
        }),
      duplicate: (id) => {
        const source = get().kits.find((k) => k.id === id);
        if (!source) return undefined;
        const copy = cloneKit(source);
        track("brand_kit_created", { kit: copy.name, from: source.name });
        set((state) => ({ kits: [...state.kits, copy] }));
        return copy;
      },
      remove: (id) =>
        set((state) => ({ kits: state.kits.filter((k) => k.id !== id) })),
      get: (id) => get().kits.find((k) => k.id === id) ?? get().kits[0],
    }),
    {
      name: "qvs.kits",
      version: 1,
      merge: (persisted, current) => {
        const saved = (persisted as Partial<KitState>)?.kits ?? [];
        // Starter kits are re-seeded on every load so a deleted default can come back.
        const custom = saved.filter(
          (kit) => !STARTER_KITS.some((starter) => starter.id === kit.id),
        );
        const overridden = STARTER_KITS.map(
          (starter) => saved.find((kit) => kit.id === starter.id) ?? starter,
        );
        return { ...current, kits: [...overridden, ...custom] };
      },
    },
  ),
);
