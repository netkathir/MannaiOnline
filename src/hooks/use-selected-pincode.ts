"use client";

import { useCallback } from "react";

import { useCollection } from "@/hooks/use-collection";
import { usePersistedJson } from "@/hooks/use-persisted-json";
import { COLLECTIONS, PINCODE_KEY } from "@/lib/frontend-services/collections";
import { isServiceablePincode } from "@/lib/frontend-services/pincodes";

/**
 * The delivery PIN code the customer is shopping for ("" = all locations).
 * A choice the Administrator has since removed or deactivated is ignored.
 */
export function useSelectedPincode(): readonly [string, (pincode: string) => void] {
  const [stored, update] = usePersistedJson<string>(PINCODE_KEY, "");
  const { items } = useCollection(COLLECTIONS.pincodes);
  const set = useCallback((pincode: string) => update(() => pincode), [update]);
  return [isServiceablePincode(stored, items) ? stored : "", set] as const;
}
