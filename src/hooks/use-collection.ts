"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

import { usePersistedJson } from "@/hooks/use-persisted-json";
import {
  SETTINGS_FALLBACK,
  SETTINGS_KEY,
  nextId,
  type CollectionDef,
} from "@/lib/frontend-services/collections";
import type { StoreSettings } from "@/types/commerce";

export interface Collection<T extends { id: string }> {
  items: T[];
  add: (item: T) => void;
  /** Adds an item with a generated id; returns the created record. */
  create: (prefix: string, draft: Omit<T, "id">) => T;
  patch: (id: string, changes: Partial<T>) => void;
  remove: (id: string) => void;
  replace: (items: T[]) => void;
}

/**
 * Reactive handle on a mock collection. The server render and first client
 * render both use the seed data (no hydration mismatch); stored changes are
 * adopted right after hydration.
 */
export function useCollection<T extends { id: string }>(def: CollectionDef<T>): Collection<T> {
  const [items, update] = usePersistedJson<T[]>(def.key, def.seed);

  const add = useCallback((item: T) => update((cur) => [item, ...cur]), [update]);
  const patch = useCallback(
    (id: string, changes: Partial<T>) =>
      update((cur) => cur.map((x) => (x.id === id ? { ...x, ...changes } : x))),
    [update],
  );
  const remove = useCallback((id: string) => update((cur) => cur.filter((x) => x.id !== id)), [update]);
  const replace = useCallback((next: T[]) => update(() => next), [update]);
  const create = useCallback(
    (prefix: string, draft: Omit<T, "id">) => {
      let created!: T;
      update((cur) => {
        created = { ...draft, id: nextId(prefix, cur) } as T;
        return [created, ...cur];
      });
      return created;
    },
    [update],
  );

  return useMemo(
    () => ({ items, add, create, patch, remove, replace }),
    [items, add, create, patch, remove, replace],
  );
}

export function useSettings(): readonly [StoreSettings, (changes: Partial<StoreSettings>) => void] {
  const [stored, update] = usePersistedJson<StoreSettings>(SETTINGS_KEY, SETTINGS_FALLBACK);
  const merged = useMemo(() => ({ ...SETTINGS_FALLBACK, ...stored }), [stored]);
  const set = useCallback(
    (changes: Partial<StoreSettings>) => update((cur) => ({ ...SETTINGS_FALLBACK, ...cur, ...changes })),
    [update],
  );
  return [merged, set] as const;
}

const noopSubscribe = () => () => {};

/** False during SSR/hydration, true afterwards. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}
