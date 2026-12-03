"use client";

import { useState } from "react";
import { RefreshCwIcon, SendIcon } from "lucide-react";
import { toast } from "sonner";

import { useAdminAuth } from "@/components/admin/admin-auth";
import { DataGrid } from "@/components/admin/data-grid";
import { Field, PageHead, Pill, StatCard } from "@/components/admin/kit";
import { FormDialog } from "@/components/shared/form-dialog";
import { RefundDetails } from "@/components/shared/refund-details";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCollection } from "@/hooks/use-collection";
import { sum } from "@/lib/frontend-services/analytics";
import { formatDate, inr } from "@/lib/frontend-services/calc";
import { COLLECTIONS } from "@/lib/frontend-services/collections";
import {
  REFUND_STATUSES,
  checkRefundStatus,
  normalizeRefund,
  reconcileRefund,
  refundLabel,
  submitRefund,
} from "@/lib/frontend-services/refunds";

/**
 * FSD module 15 - Refund Management: send refunds to the payment gateway, follow
 * their status, retry failures and reconcile outcomes confirmed elsewhere.
 */
export default function RefundsPage() {
  const { items } = useCollection(COLLECTIONS.refunds);
  const refunds = items.map(normalizeRefund);
  const { session } = useAdminAuth();
  const by = session?.name ?? "Admin";
  const [openId, setOpenId] = useState("");
  const [detail, setDetail] = useState("");
  const open = refunds.find((r) => r.id === openId);

  const total = (statuses: string[]) => inr(sum(refunds.filter((r) => statuses.includes(r.status)).map((r) => r.amount)));
  const count = (status: string) => refunds.filter((r) => r.status === status).length;

  function report(result: { ok: boolean; message: string }) {
    if (result.ok) {
      toast.success(result.message);
      setDetail("");
    } else toast.error(result.message);
  }

  function close() {
    setOpenId("");
    setDetail("");
  }

  return (
    <div className="space-y-6">
      <PageHead
        title="Refunds"
        description="Send refunds to the payment gateway, track them, retry failures and reconcile. The gateway is currently simulated: no money is moved."
      />
      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label="Initiated" value={count("Initiated")} tone="warning" />
        <StatCard label="Processing" value={count("Processing")} tone="info" />
        <StatCard label="Failed" value={count("Failed")} tone="danger" />
        <StatCard label="Refunded" value={total(["Completed"])} hint={`Outstanding ${total(["Initiated", "Processing", "Failed"])}`} tone="success" />
      </div>
      <DataGrid
        rows={refunds}
        getId={(r) => r.id}
        searchText={(r) => `${r.id} ${r.orderId} ${r.customerName} ${r.reason} ${r.gatewayRefundId ?? ""}`}
        searchPlaceholder="Search refunds..."
        onRowClick={(r) => setOpenId(r.id)}
        filters={[{ id: "status", label: "Status", options: REFUND_STATUSES.map(refundLabel), get: (r) => refundLabel(r.status) }]}
        dateRange={{ get: (r) => r.requestedAt }}
        columns={[
          { id: "id", header: "Refund", sortValue: (r) => r.id, cell: (r) => <span className="font-medium">{r.id}</span> },
          { id: "order", header: "Order", cell: (r) => r.orderId },
          { id: "customer", header: "Customer", hideBelow: "md", cell: (r) => r.customerName },
          { id: "reference", header: "Reference", hideBelow: "lg", cell: (r) => <span className="font-mono text-xs">{r.gatewayRefundId || "-"}</span> },
          { id: "date", header: "Initiated", hideBelow: "md", sortValue: (r) => r.requestedAt, cell: (r) => formatDate(r.requestedAt) },
          { id: "status", header: "Status", cell: (r) => <Pill value={refundLabel(r.status)} /> },
          { id: "amount", header: "Amount", align: "right", sortValue: (r) => r.amount, cell: (r) => <span className="tabular-nums">{inr(r.amount)}</span> },
        ]}
        emptyTitle="No refunds"
        emptyDescription="A refund appears here when a paid order is cancelled."
      />

      <FormDialog
        open={Boolean(open)}
        onOpenChange={(o) => {
          if (!o) close();
        }}
        title={open ? `Refund ${open.id}` : "Refund"}
        description={open ? `Order ${open.orderId} · ${open.customerName}` : ""}
        footer={
          <>
            <Button variant="outline" onClick={close}>
              Close
            </Button>
            {open?.status === "Initiated" || open?.status === "Failed" ? (
              <Button onClick={() => report(submitRefund(open.id, by))}>
                <SendIcon /> {open.status === "Failed" ? "Retry refund" : "Send to gateway"}
              </Button>
            ) : null}
            {open?.status === "Processing" ? (
              <Button onClick={() => report(checkRefundStatus(open.id, by))}>
                <RefreshCwIcon /> Check status
              </Button>
            ) : null}
          </>
        }
      >
        {open ? (
          <div className="space-y-5">
            <RefundDetails refund={open} audit />
            {open.status !== "Completed" ? (
              <div className="border-border space-y-3 border-t pt-4">
                <h3 className="text-sm font-semibold">Manual reconciliation</h3>
                <Field label="Transaction reference or failure reason" hint="Use only after confirming the outcome with the gateway or bank.">
                  <Input value={detail} aria-label="Reconciliation detail" maxLength={120} onChange={(e) => setDetail(e.target.value)} />
                </Field>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={() => report(reconcileRefund(open.id, "Completed", detail, by))}>
                    Mark completed
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => report(reconcileRefund(open.id, "Failed", detail, by))}>
                    Mark failed
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </FormDialog>
    </div>
  );
}
