"use client";

import { useState } from "react";
import { toast } from "sonner";

import { DataGrid } from "@/components/admin/data-grid";
import { ShipmentForm } from "@/components/admin/shipment-form";
import { DetailGrid, PageHead, Panel, Pill } from "@/components/admin/kit";
import { OrderTimeline } from "@/components/shared/order-timeline";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import {
  RecordViewDialog,
  useRecordView,
} from "@/components/shared/record-view-dialog";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { useCollection } from "@/hooks/use-collection";
import { setOrderStatus } from "@/lib/frontend-services/actions";
import {
  formatDate,
  nextOrderStatus,
  orderStatusLabel,
} from "@/lib/frontend-services/calc";
import { COLLECTIONS } from "@/lib/frontend-services/collections";
import type { OrderStatus } from "@/types/commerce";

export default function DeliveryPage() {
  const { items: orders } = useCollection(COLLECTIONS.orders);
  const [openId, setOpenId] = useState<string | null>(null);
  const shippable = orders.filter((o) => o.orderStatus !== "Cancelled");
  const open = orders.find((o) => o.id === openId) ?? null;
  const next = open ? nextOrderStatus(open.orderStatus) : null;
  const missingShipmentDetails =
    open !== null &&
    next === "Shipment" &&
    (!open.shipment.courier || !open.shipment.awb);

  const record = useRecordView(shippable);

  function closeManage() {
    setOpenId(null);
    record.resume();
  }

  return (
    <div className="space-y-6">
      <PageHead
        title="Delivery"
        description="Record courier and AWB details and move orders through delivery."
      />
      <DataGrid
        onRowClick={record.view}
        rows={shippable}
        getId={(o) => o.id}
        searchPlaceholder="Search order, AWB or courier..."
        searchText={(o) =>
          `${o.id} ${o.customerName} ${o.shipment.awb} ${o.shipment.courier} ${o.shippingAddress.city}`
        }
        defaultSort={{ id: "date", dir: "desc" }}
        filters={[
          {
            id: "status",
            label: "Delivery status",
            options: (
              [
                "Order Received",
                "Packing",
                "Shipment",
                "Delivered",
              ] as OrderStatus[]
            ).map((s) => ({ value: s, label: orderStatusLabel(s) })),
            get: (o) => o.orderStatus,
          },
        ]}
        columns={[
          {
            id: "id",
            header: "Order",
            sortValue: (o) => o.id,
            cell: (o) => <span className="font-medium">{o.id}</span>,
          },
          {
            id: "dest",
            header: "Destination",
            hideBelow: "md",
            cell: (o) =>
              `${o.shippingAddress.city}, ${o.shippingAddress.state}`,
          },
          {
            id: "courier",
            header: "Courier",
            hideBelow: "md",
            cell: (o) => o.shipment.courier || "-",
          },
          {
            id: "awb",
            header: "AWB",
            hideBelow: "lg",
            cell: (o) => (
              <span className="font-mono text-xs">
                {o.shipment.awb || "Not assigned"}
              </span>
            ),
          },
          {
            id: "date",
            header: "Ordered",
            hideBelow: "lg",
            sortValue: (o) => o.createdAt,
            cell: (o) => formatDate(o.createdAt),
          },
          {
            id: "status",
            header: "Status",
            cell: (o) => <Pill value={orderStatusLabel(o.orderStatus)} />,
          },
        ]}
        emptyTitle="No shipments yet"
        emptyDescription="Orders ready for delivery will appear here."
      />

      <Sheet open={open !== null} onOpenChange={(o) => !o && closeManage()}>
        <SheetContent side="right" className="bg-card w-[32rem]">
          <div className="space-y-5 overflow-y-auto p-6">
            <div>
              <SheetTitle className="text-lg font-semibold">
                Shipment {open?.id}
              </SheetTitle>
              <SheetDescription className="text-muted-foreground text-sm">
                {open?.customerName}
              </SheetDescription>
            </div>
            {open ? (
              <>
                <OrderTimeline order={open} />
                <DetailGrid
                  items={[
                    {
                      label: "Delivery address",
                      value: `${open.shippingAddress.line1}, ${open.shippingAddress.city}, ${open.shippingAddress.state} - ${open.shippingAddress.pincode}`,
                    },
                    {
                      label: "Expected delivery",
                      value: open.shipment.expectedDelivery
                        ? formatDate(open.shipment.expectedDelivery)
                        : "-",
                    },
                  ]}
                />
                <Panel title="Shipment details">
                  <ShipmentForm
                    orderId={open.id}
                    shipment={open.shipment}
                    formId="delivery-shipment"
                  />
                </Panel>
                {next ? (
                  <ConfirmDialog
                    title="Confirm Order Status Change"
                    description="Are you sure you want to move this order to the next stage?"
                    confirmLabel="Yes, Continue"
                    cancelLabel="No, Cancel"
                    trigger={
                      <Button
                        className="w-full"
                        disabled={
                          open.paymentStatus !== "Paid" ||
                          missingShipmentDetails
                        }
                        title={
                          open.paymentStatus !== "Paid"
                            ? "Payment must be verified before processing this order."
                            : missingShipmentDetails
                              ? "Save courier and AWB details before moving to Out for Delivery."
                              : undefined
                        }
                      >
                        Mark as {orderStatusLabel(next)}
                      </Button>
                    }
                    onConfirm={() => {
                      const result = setOrderStatus(open.id, next);
                      if (result.ok) toast.success(result.message);
                      else toast.error(result.message);
                    }}
                  />
                ) : null}
              </>
            ) : null}
          </div>
        </SheetContent>
      </Sheet>

      <RecordViewDialog
        open={record.record !== null}
        onClose={record.close}
        title="Shipment details"
        description={record.record?.id}
        items={
          record.record
            ? [
                { label: "Order", value: record.record.id },
                { label: "Customer", value: record.record.customerName },
                {
                  label: "Delivery Address",
                  value: `${record.record.shippingAddress.line1}, ${record.record.shippingAddress.city}, ${record.record.shippingAddress.state} - ${record.record.shippingAddress.pincode}`,
                },
                { label: "Courier", value: record.record.shipment.courier },
                { label: "AWB", value: record.record.shipment.awb },
                {
                  label: "Ordered",
                  value: formatDate(record.record.createdAt),
                },
                {
                  label: "Expected Delivery",
                  value: record.record.shipment.expectedDelivery
                    ? formatDate(record.record.shipment.expectedDelivery)
                    : "",
                },
                {
                  label: "Status",
                  value: (
                    <Pill value={orderStatusLabel(record.record.orderStatus)} />
                  ),
                },
              ]
            : []
        }
        onEdit={() => {
          const row = record.record;
          if (row) record.edit(() => setOpenId(row.id));
        }}
      />
    </div>
  );
}
