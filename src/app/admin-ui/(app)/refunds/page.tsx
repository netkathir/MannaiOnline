"use client";

import { CheckIcon } from "lucide-react";
import { toast } from "sonner";

import { DataGrid } from "@/components/admin/data-grid";
import { PageHead, Pill, StatCard } from "@/components/admin/kit";
import { Button } from "@/components/ui/button";
import { useCollection } from "@/hooks/use-collection";
import { sum } from "@/lib/frontend-services/analytics";
import { formatDate, inr } from "@/lib/frontend-services/calc";
import { COLLECTIONS } from "@/lib/frontend-services/collections";
import { processRefund } from "@/lib/frontend-services/actions";
import type { Refund } from "@/types/commerce";

/**
 * FSD module 15 - Payment & Refund Management (refunds): "process eligible
 * refunds externally". A refund request is raised automatically when a customer
 * cancels an order before Packing (the only eligible case). The refund itself is
 * paid out outside the application; here it is only marked as processed.
 */
export default function RefundsPage() {
  const refunds = useCollection(COLLECTIONS.refunds);

  function markProcessed(r: Refund) {
    const result = processRefund(r.id);
    if (result.ok) toast.success(result.message);
    else toast.error(result.message);
  }

  const open = refunds.items.filter((r) => r.status === "Pending" || r.status === "Approved");

  return (
    <div className="space-y-6">
      <PageHead
        title="Refunds"
        description="Refunds are available only for orders cancelled before Packing and are paid out externally. Mark a refund as processed once it has been issued."
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Pending" value={open.length} tone="warning" />
        <StatCard label="Pending amount" value={inr(sum(open.map((r) => r.amount)))} />
        <StatCard label="Processed" value={inr(sum(refunds.items.filter((r) => r.status === "Processed").map((r) => r.amount)))} tone="success" />
      </div>
      <DataGrid
        rows={refunds.items}
        getId={(r) => r.id}
        searchText={(r) => `${r.id} ${r.orderId} ${r.customerName} ${r.reason}`}
        searchPlaceholder="Search refunds..."
        filters={[{ id: "status", label: "Status", options: ["Pending", "Processed"], get: (r) => (r.status === "Processed" ? "Processed" : "Pending") }]}
        columns={[
          { id: "id", header: "Refund", sortValue: (r) => r.id, cell: (r) => <span className="font-medium">{r.id}</span> },
          { id: "order", header: "Order", cell: (r) => r.orderId },
          { id: "customer", header: "Customer", hideBelow: "md", cell: (r) => r.customerName },
          { id: "reason", header: "Reason", hideBelow: "lg", cell: (r) => <span className="line-clamp-1 max-w-xs">{r.reason}</span> },
          { id: "date", header: "Requested", hideBelow: "md", sortValue: (r) => r.requestedAt, cell: (r) => formatDate(r.requestedAt) },
          { id: "status", header: "Status", cell: (r) => <Pill value={r.status === "Processed" ? "Processed" : "Pending"} /> },
          { id: "amount", header: "Amount", align: "right", sortValue: (r) => r.amount, cell: (r) => <span className="tabular-nums">{inr(r.amount)}</span> },
        ]}
        rowActions={(r) =>
          r.status === "Processed" ? null : (
            <Button size="sm" onClick={() => markProcessed(r)}>
              <CheckIcon /> Mark processed
            </Button>
          )
        }
        emptyTitle="No refund requests"
        emptyDescription="A refund request appears here when a customer cancels an order before Packing."
      />
    </div>
  );
}
