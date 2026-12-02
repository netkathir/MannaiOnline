"use client";

import { Pill } from "@/components/admin/kit";
import { ResourceManager } from "@/components/admin/resource-manager";
import { formatDate } from "@/lib/frontend-services/calc";
import { COLLECTIONS, nowIso } from "@/lib/frontend-services/collections";
import { PINCODE_PATTERN } from "@/lib/frontend-services/pincodes";
import type { ServicePincode } from "@/types/commerce";

export default function PincodesPage() {
  return (
    <ResourceManager<ServicePincode>
      title="Pincodes"
      singular="Pincode"
      description="Serviceable delivery areas. Customers can register and order only for Active pincodes."
      collection={COLLECTIONS.pincodes}
      idPrefix="PIN-"
      statusKey="status"
      defaults={{ pincode: "", area: "", status: "Active", createdAt: "" }}
      fields={[
        {
          name: "pincode",
          label: "PIN Code",
          type: "text",
          required: true,
          digitsOnly: true,
          exactLength: 6,
          placeholder: "6-digit PIN code",
        },
        { name: "area", label: "Area / locality", type: "text" },
        { name: "status", label: "Status", type: "select", required: true, options: ["Active", "Inactive"] },
      ]}
      columns={[
        { id: "pincode", header: "PIN Code", sortValue: (p) => p.pincode, cell: (p) => <span className="font-medium tabular-nums">{p.pincode}</span> },
        { id: "area", header: "Area", sortValue: (p) => p.area, cell: (p) => p.area || "-" },
        { id: "created", header: "Added", hideBelow: "md", sortValue: (p) => p.createdAt, cell: (p) => formatDate(p.createdAt) },
        { id: "status", header: "Status", cell: (p) => <Pill value={p.status} /> },
      ]}
      filters={[{ id: "status", label: "Status", options: ["Active", "Inactive"], get: (p) => p.status }]}
      searchText={(p) => `${p.pincode} ${p.area}`}
      validate={(draft, _mode, all) => {
        if (!PINCODE_PATTERN.test(draft.pincode)) return "Enter a valid 6-digit PIN code.";
        if (all.some((p) => p.pincode === draft.pincode && p.id !== draft.id)) return "This PIN code is already in the list.";
        return null;
      }}
      prepare={(draft, mode) => (mode === "create" ? { ...draft, createdAt: nowIso() } : draft)}
      exportName="pincodes"
      exportRow={(p) => ({ PinCode: p.pincode, Area: p.area, Status: p.status })}
    />
  );
}
