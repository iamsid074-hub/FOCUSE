"use client";

import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

/**
 * Returns false on SSR and during initial hydration, then true on client.
 * Prevents hydration mismatches for localStorage / Date / matchMedia reads.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}
