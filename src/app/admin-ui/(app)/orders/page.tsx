"use client";

import { useRouter } from "next/navigation";

import { DataGrid } from "@/components/admin/data-grid";
import { PageHead, Pill, StatCard } from "@/components/admin/kit";
import { useCollection, useSettings } from "@/hooks/use-collection";
import {
  canCancelOrder,
  formatDate,
  inr,
  orderStatusLabel,
} from "@/lib/frontend-services/calc";
import { COLLECTIONS } from "@/lib/frontend-services/collections";
import type { Order, OrderStatus } from "@/types/commerce";

/**
 * FSD module 13 - Order Management: view orders, payment details, customer
 * information, order statuses, cancellation eligibility and shipment information.
 */

const STATUSES: OrderStatus[] = [
  "Order Received",
  "Packing",
  "Shipment",
  "Delivered",
  "Cancelled",
];
const cancellation = (o: Order, hours: number) =>
  o.orderStatus === "Cancelled"
    ? "Cancelled"
    : canCancelOrder(o, hours)
      ? "Eligible"
      : "Not eligible";

export default function OrdersPage() {
  const router = useRouter();
  const [{ cancellationWindowHours }] = useSettings();
  const { items: orders } = useCollection(COLLECTIONS.orders);
  const count = (s: string) => orders.filter((o) => o.orderStatus === s).length;

  return (
    <div className="space-y-6">
      <PageHead
        title="Orders"
        description="Confirmed → Packed → Out for Delivery → Delivered. Customers can cancel before Packed, within the configured time limit."
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label={orderStatusLabel("Order Received")}
          value={count("Order Received")}
          tone="info"
        />
        <StatCard
          label={orderStatusLabel("Packing")}
          value={count("Packing")}
          tone="warning"
        />
        <StatCard
          label={orderStatusLabel("Shipment")}
          value={count("Shipment")}
          tone="info"
        />
        <StatCard
          label={orderStatusLabel("Delivered")}
          value={count("Delivered")}
          tone="success"
        />
        <StatCard label="Cancelled" value={count("Cancelled")} tone="danger" />
      </div>
      <DataGrid
        rows={orders}
        getId={(o) => o.id}
        searchPlaceholder="Search by Order ID or customer..."
        searchText={(o) =>
          `${o.id} ${o.customerName} ${o.customerEmail} ${o.shippingAddress.phone}`
        }
        compactFilters
        defaultSort={{ id: "date", dir: "desc" }}
        onRowClick={(o) => router.push(`/admin-ui/orders/${o.id}`)}
        filters={[
          {
            id: "status",
            label: "Status",
            allLabel: "All Status",
            options: STATUSES.map((s) => ({
              value: s,
              label: orderStatusLabel(s),
            })),
            get: (o) => o.orderStatus,
          },
        ]}
        dateRange={{ get: (o) => o.createdAt }}
        columns={[
          {
            id: "id",
            header: "Order",
            sortValue: (o) => o.id,
            cell: (o) => (
              <span className="text-primary font-medium">{o.id}</span>
            ),
          },
          {
            id: "customer",
            header: "Customer",
            sortValue: (o) => o.customerName,
            cell: (o) => (
              <div>
                <p>{o.customerName}</p>
                <p className="text-muted-foreground text-xs">
                  {o.customerEmail}
                </p>
              </div>
            ),
          },
          {
            id: "date",
            header: "Date",
            hideBelow: "md",
            sortValue: (o) => o.createdAt,
            cell: (o) => formatDate(o.createdAt),
          },
          {
            id: "payment",
            header: "Payment",
            hideBelow: "md",
            cell: (o) => <Pill value={o.paymentStatus} />,
          },
          {
            id: "status",
            header: "Order Status",
            cell: (o) => <Pill value={orderStatusLabel(o.orderStatus)} />,
          },
          {
            id: "cancel",
            header: "Cancellation",
            hideBelow: "lg",
            cell: (o) => (
              <span className="text-muted-foreground text-xs">
                {cancellation(o, cancellationWindowHours)}
              </span>
            ),
          },
          {
            id: "awb",
            header: "Shipment (AWB)",
            hideBelow: "lg",
            cell: (o) =>
              o.shipment.awb ? (
                <span className="font-mono text-xs">{o.shipment.awb}</span>
              ) : (
                <span className="text-muted-foreground text-xs">-</span>
              ),
          },
          {
            id: "total",
            header: "Total",
            align: "right",
            sortValue: (o) => o.total,
            cell: (o) => <span className="tabular-nums">{inr(o.total)}</span>,
          },
        ]}
        emptyTitle="No orders found"
        emptyDescription="Orders placed in the store will appear here."
      />
    </div>
  );
}
