"use client";

import { MapPin } from "lucide-react";

import { useCollection } from "@/hooks/use-collection";
import { useSelectedPincode } from "@/hooks/use-selected-pincode";
import { COLLECTIONS } from "@/lib/frontend-services/collections";
import { cn } from "@/lib/utils";

/** Delivery location picker; every product listing follows this choice. */
export function PincodeSelect({ className }: { className?: string }) {
  const { items } = useCollection(COLLECTIONS.pincodes);
  const [pincode, setPincode] = useSelectedPincode();
  const active = items
    .filter((p) => p.status === "Active")
    .sort((a, b) => a.pincode.localeCompare(b.pincode));

  return (
    <label className={cn("flex min-w-0 items-center gap-1.5 text-sm text-[#14261a]", className)}>
      <MapPin className="text-primary size-4 shrink-0" aria-hidden="true" />
      <span className="shrink-0">Deliver to</span>
      <select
        aria-label="Delivery PIN code"
        value={pincode}
        onChange={(e) => setPincode(e.target.value)}
        disabled={active.length === 0}
        className="focus-visible:ring-primary/30 h-9 min-w-0 flex-1 rounded-md border border-[#dae8d3] bg-white px-2 text-sm focus-visible:ring-2 focus-visible:outline-none disabled:opacity-60"
      >
        <option value="">{active.length === 0 ? "No delivery areas yet" : "All locations"}</option>
        {active.map((p) => (
          <option key={p.id} value={p.pincode}>
            {p.area ? `${p.pincode} - ${p.area}` : p.pincode}
          </option>
        ))}
      </select>
    </label>
  );
}
