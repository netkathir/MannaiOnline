"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

const LOCAL_STORAGE_EVENT = "erp:local-storage";

function subscribe(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(LOCAL_STORAGE_EVENT, onChange);

  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(LOCAL_STORAGE_EVENT, onChange);
  };
}

function readRaw(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    // Storage can be denied (private browsing); behave as if nothing is stored.
    return null;
  }
}

/**
 * Parsed values keyed by storage key. Many components read the same collection
 * (every product card, every table), so the raw string is parsed once and the
 * same object is shared until the stored string changes.
 */
const parsedCache = new Map<string, { raw: string; value: unknown }>();

function parse<T>(raw: string | null, fallback: T, key?: string): T {
  if (raw === null) {
    return fallback;
  }
  const hit = key ? parsedCache.get(key) : undefined;
  if (hit && hit.raw === raw) {
    return hit.value as T;
  }
  try {
    const value = JSON.parse(raw) as T;
    if (key) {
      parsedCache.set(key, { raw, value });
    }
    return value;
  } catch {
    return fallback;
  }
}

/**
 * A JSON value backed by localStorage, read through `useSyncExternalStore` so
 * the server render uses `fallback` and the client adopts the stored value
 * without an effect-driven second render. The raw string is the snapshot, so
 * the parsed value keeps a stable identity until storage actually changes.
 */
export function usePersistedJson<T>(
  key: string,
  fallback: T,
): readonly [T, (update: (current: T) => T) => void] {
  const raw = useSyncExternalStore(
    subscribe,
    () => readRaw(key),
    () => null,
  );
  // `fallback` is expected to be a module-level constant.
  const value = useMemo(() => parse(raw, fallback, key), [raw, fallback, key]);

  const update = useCallback(
    (fn: (current: T) => T) => {
      const next = fn(parse(readRaw(key), fallback, key));
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // Ignore quota or permission failures.
      }
      window.dispatchEvent(new Event(LOCAL_STORAGE_EVENT));
    },
    [key, fallback],
  );

  return [value, update] as const;
}
