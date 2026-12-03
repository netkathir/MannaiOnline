"use client";

import Link from "next/link";
import { useState } from "react";

import { DataGrid } from "@/components/admin/data-grid";
import { RefundDetails } from "@/components/shared/refund-details";
import { DetailGrid, PageHead, Pill, StatCard } from "@/components/admin/kit";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useCollection } from "@/hooks/use-collection";
import { sum } from "@/lib/frontend-services/analytics";
import { formatDateTime, inr } from "@/lib/frontend-services/calc";
import { COLLECTIONS } from "@/lib/frontend-services/collections";
import { REFUND_STATUSES, normalizeRefund, refundLabel } from "@/lib/frontend-services/refunds";
import type { Order } from "@/types/commerce";

const AMOUNT_BANDS = ["Under ₹5,000", "₹5,000 – ₹20,000", "Above ₹20,000"];
const amountBand = (total: number) => AMOUNT_BANDS[total < 5000 ? 0 : total <= 20000 ? 1 : 2]!;

export default function PaymentsPage() {
  const { items: orders } = useCollection(COLLECTIONS.orders);
  const { items: refunds } = useCollection(COLLECTIONS.refunds);
  const [open, setOpen] = useState<Order | null>(null);
  const refundOf = (orderId: string) => {
    const found = refunds.find((r) => r.orderId === orderId);
    return found ? refundLabel(normalizeRefund(found).status) : "";
  };
  const openRefunds = open ? refunds.filter((r) => r.orderId === open.id) : [];
  const paid = orders.filter((o) => o.paymentStatus === "Paid");
  const refunded = orders.filter((o) => o.paymentStatus === "Refunded");

  return (
    <div className="space-y-6">
      <PageHead title="Payments" description="View online payment details and payment statuses." />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Collected" value={inr(sum(paid.map((o) => o.total)))} hint={`${paid.length} payments`} tone="success" />
        <StatCard label="Refunded" value={inr(sum(refunded.map((o) => o.total)))} hint={`${refunded.length} payments`} tone="warning" />
        <StatCard label="Failed / pending" value={orders.filter((o) => o.paymentStatus === "Failed" || o.paymentStatus === "Pending").length} />
      </div>
      <DataGrid
        rows={orders}
        getId={(o) => o.id}
        searchPlaceholder="Search transaction, order or customer..."
        searchText={(o) => `${o.transactionId} ${o.id} ${o.customerName}`}
        defaultSort={{ id: "date", dir: "desc" }}
        onRowClick={setOpen}
        dateRange={{ get: (o) => o.createdAt }}
        exportName="payments"
        exportRow={(o) => ({ Transaction: o.transactionId, Order: o.id, Customer: o.customerName, Method: o.paymentMethod, Date: o.createdAt, Status: o.paymentStatus, Refund: refundOf(o.id), Amount: o.total })}
        filters={[
          { id: "status", label: "Payment status", options: ["Paid", "Pending", "Failed", "Refunded"], get: (o) => o.paymentStatus },
          { id: "method", label: "Method", allLabel: "All methods", options: [...new Set(orders.map((o) => o.paymentMethod))], get: (o) => o.paymentMethod },
          { id: "refund", label: "Refund status", allLabel: "All refund statuses", options: REFUND_STATUSES.map(refundLabel), get: (o) => refundOf(o.id) },
          { id: "amount", label: "Amount", allLabel: "All amounts", options: AMOUNT_BANDS, get: (o) => amountBand(o.total) },
        ]}
        columns={[
          { id: "txn", header: "Transaction", cell: (o) => <span className="font-mono text-xs">{o.transactionId}</span> },
          { id: "order", header: "Order", sortValue: (o) => o.id, cell: (o) => o.id },
          { id: "customer", header: "Customer", hideBelow: "md", cell: (o) => o.customerName },
          { id: "method", header: "Method", hideBelow: "lg", cell: (o) => o.paymentMethod },
          { id: "date", header: "Date", hideBelow: "md", sortValue: (o) => o.createdAt, cell: (o) => formatDateTime(o.createdAt) },
          { id: "status", header: "Status", cell: (o) => <Pill value={o.paymentStatus} /> },
          { id: "refund", header: "Refund", hideBelow: "lg", cell: (o) => (refundOf(o.id) ? <Pill value={refundOf(o.id)} /> : "-") },
          { id: "amount", header: "Amount", align: "right", sortValue: (o) => o.total, cell: (o) => <span className="tabular-nums">{inr(o.total)}</span> },
        ]}
      />

      <Sheet open={open !== null} onOpenChange={(v) => !v && setOpen(null)}>
        <SheetContent side="right" className="bg-card w-[28rem]">
          <div className="space-y-5 overflow-y-auto p-6">
            <div>
              <SheetTitle className="text-lg font-semibold">Payment details</SheetTitle>
              <SheetDescription className="text-muted-foreground font-mono text-xs">{open?.transactionId}</SheetDescription>
            </div>
            {open ? (
              <>
                <DetailGrid
                  items={[
                    { label: "Status", value: <Pill value={open.paymentStatus} /> },
                    { label: "Amount", value: inr(open.total) },
                    { label: "Method", value: open.paymentMethod },
                    { label: "Date", value: formatDateTime(open.createdAt) },
                    { label: "Order", value: open.id },
                    { label: "Customer", value: open.customerName },
                  ]}
                />
                {openRefunds.map((r) => (
                  <RefundDetails key={r.id} refund={r} audit />
                ))}
                <Button asChild variant="outline" className="w-full">
                  <Link href={`/admin-ui/orders/${open.id}`}>Open order</Link>
                </Button>
              </>
            ) : null}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
