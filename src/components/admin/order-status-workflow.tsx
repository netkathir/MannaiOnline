"use client";

import { useMemo, useState } from "react";
import {
  CheckIcon,
  PackageCheckIcon,
  PackageIcon,
  ReceiptIcon,
  TruckIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Field, Panel, Pill, SelectBox } from "@/components/admin/kit";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { setOrderStatus } from "@/lib/frontend-services/actions";
import {
  ORDER_WORKFLOW,
  formatDateTime,
  orderStatusLabel,
} from "@/lib/frontend-services/calc";
import { COURIER_OPTIONS } from "@/lib/frontend-services/couriers";
import { cn } from "@/lib/utils";
import type { Order, OrderStatus } from "@/types/commerce";

type WorkflowAction = "packing" | "shipment" | "delivered";

const ACTION_STATUS: Record<WorkflowAction, OrderStatus> = {
  packing: "Packing",
  shipment: "Shipment",
  delivered: "Delivered",
};

const ICONS: Record<OrderStatus, typeof PackageIcon> = {
  "Order Received": ReceiptIcon,
  Packing: PackageIcon,
  Shipment: TruckIcon,
  Delivered: PackageCheckIcon,
  Cancelled: XIcon,
};

interface ShipmentErrors {
  courier?: string;
  awb?: string;
}

/** Sequential admin workflow shown immediately below the Items section. */
export function OrderStatusWorkflow({
  order,
  onChanged,
}: {
  order: Order;
  onChanged?: () => void;
}) {
  const [courier, setCourier] = useState(order.shipment.courier);
  const [awb, setAwb] = useState(order.shipment.awb);
  const [errors, setErrors] = useState<ShipmentErrors>({});
  const [busy, setBusy] = useState(false);
  const [confirmAction, setConfirmAction] = useState<WorkflowAction | null>(
    null,
  );

  const cancelled = order.orderStatus === "Cancelled";
  const paid = order.paymentStatus === "Paid";
  const currentIndex = ORDER_WORKFLOW.findIndex(
    (step) => step.status === order.orderStatus,
  );
  const currentLabel = orderStatusLabel(order.orderStatus);

  const courierOptions = useMemo(() => {
    const candidates = [
      ...COURIER_OPTIONS,
      order.shipment.courier,
      courier,
    ];
    return Array.from(
      new Set(candidates.map((value) => value.trim()).filter(Boolean)),
    );
  }, [order.shipment.courier, courier]);

  const eventAt = (status: OrderStatus) =>
    order.timeline.find((event) => event.status === status)?.at;

  function validateShipment(): boolean {
    const next: ShipmentErrors = {};
    if (!courier.trim()) next.courier = "Courier Partner is required.";
    if (!awb.trim()) next.awb = "AWB Number is required.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function request(action: WorkflowAction) {
    if (busy || !paid) return;
    if (action === "shipment" && !validateShipment()) return;
    setConfirmAction(action);
  }

  async function runTransition() {
    if (!confirmAction || busy) return;
    setBusy(true);
    try {
      const result = setOrderStatus(
        order.id,
        ACTION_STATUS[confirmAction],
        confirmAction === "shipment"
          ? {
              courier: courier.trim(),
              awb: awb.trim(),
              note: "Courier Partner and AWB submitted by administrator.",
            }
          : {},
      );
      if (result.ok) {
        toast.success(result.message);
        onChanged?.();
      } else {
        toast.error(result.message);
      }
    } finally {
      setBusy(false);
    }
  }

  const paymentNotice = paid ? null : (
    <p className="text-muted-foreground mt-3 text-xs">
      Payment is {order.paymentStatus.toLowerCase()}. The order can be processed
      only after successful payment verification.
    </p>
  );

  return (
    <Panel title="Order Status" actions={<Pill value={currentLabel} />}>
      <ol
        className="grid gap-4 sm:grid-cols-4 sm:gap-0"
        aria-label="Order status progression"
      >
        {ORDER_WORKFLOW.map((step, index) => {
          const reached = !cancelled && index <= currentIndex;
          const current = !cancelled && index === currentIndex;
          const Icon = ICONS[step.status];
          const at = eventAt(step.status);
          return (
            <li
              key={step.status}
              className="relative flex items-start gap-3 sm:flex-col sm:items-center sm:text-center"
              aria-current={current ? "step" : undefined}
            >
              {index > 0 ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-5 right-1/2 hidden h-0.5 w-full sm:block",
                    reached ? "bg-primary" : "bg-border",
                  )}
                />
              ) : null}
              <span
                className={cn(
                  "relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full border-2",
                  reached
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground",
                  current && "ring-primary/25 ring-4",
                )}
              >
                {reached && !current ? (
                  <CheckIcon className="size-4" />
                ) : (
                  <Icon className="size-4" />
                )}
              </span>
              <span className="sm:mt-2">
                <span
                  className={cn(
                    "block text-sm font-medium",
                    !reached && "text-muted-foreground",
                  )}
                >
                  {step.label}
                </span>
                <span className="text-muted-foreground block text-xs">
                  {at ? formatDateTime(at) : reached ? "" : "Pending"}
                </span>
              </span>
            </li>
          );
        })}
      </ol>

      <div className="border-border mt-5 border-t pt-5">
        {cancelled ? (
          <div className="space-y-1">
            <p className="text-sm font-medium">This order was cancelled.</p>
            <p className="text-muted-foreground text-xs">
              No further status changes are available for cancelled orders.
            </p>
          </div>
        ) : order.orderStatus === "Order Received" ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium">
                Current status: {currentLabel}
              </p>
              <p className="text-muted-foreground mt-0.5 text-xs">
                The order is confirmed and ready to be packed.
              </p>
            </div>
            <Button
              disabled={busy || !paid}
              title={
                paid
                  ? undefined
                  : "Payment must be verified before processing this order."
              }
              onClick={() => request("packing")}
            >
              Move to Packing
            </Button>
          </div>
        ) : order.orderStatus === "Packing" ? (
          <form
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(event) => {
              event.preventDefault();
              request("shipment");
            }}
          >
            <Field label="Courier Partner" required error={errors.courier}>
              <SelectBox
                aria-label="Courier Partner"
                value={courier}
                onChange={(value) => {
                  setCourier(value);
                  setErrors((currentErrors) => ({
                    ...currentErrors,
                    courier: undefined,
                  }));
                }}
                options={courierOptions}
                placeholder="Select courier partner"
                invalid={Boolean(errors.courier)}
                disabled={busy || !paid}
              />
            </Field>
            <Field label="AWB Number" required error={errors.awb}>
              <Input
                value={awb}
                onChange={(event) => {
                  setAwb(event.target.value);
                  setErrors((currentErrors) => ({
                    ...currentErrors,
                    awb: undefined,
                  }));
                }}
                placeholder="Enter AWB number"
                maxLength={40}
                aria-label="AWB Number"
                aria-invalid={Boolean(errors.awb)}
                disabled={busy || !paid}
              />
            </Field>
            <div className="flex flex-col gap-2 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-muted-foreground text-xs">
                Both courier partner and AWB number are required to mark this
                order out for delivery.
              </p>
              <Button
                type="submit"
                disabled={busy || !paid}
                title={
                  paid
                    ? undefined
                    : "Payment must be verified before processing this order."
                }
              >
                Submit
              </Button>
            </div>
          </form>
        ) : order.orderStatus === "Shipment" ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium">
                Current status: {currentLabel}
              </p>
              <p className="text-muted-foreground mt-0.5 text-xs">
                {courier || order.shipment.courier
                  ? `Courier: ${courier || order.shipment.courier}. `
                  : ""}
                {awb || order.shipment.awb
                  ? `AWB: ${awb || order.shipment.awb}.`
                  : ""}
              </p>
            </div>
            <Button
              disabled={busy || !paid}
              title={
                paid
                  ? undefined
                  : "Payment must be verified before processing this order."
              }
              onClick={() => request("delivered")}
            >
              Mark as Delivered
            </Button>
          </div>
        ) : (
          <div>
            <p className="text-sm font-medium">Delivered — final status.</p>
            <p className="text-muted-foreground mt-0.5 text-xs">
              No further status transitions are available.
            </p>
          </div>
        )}
        {paymentNotice}
      </div>

      <ConfirmDialog
        open={confirmAction !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmAction(null);
        }}
        title="Confirm Order Status Change"
        description="Are you sure you want to move this order to the next stage?"
        confirmLabel="Yes, Continue"
        cancelLabel="No, Cancel"
        onConfirm={runTransition}
      />
    </Panel>
  );
}
