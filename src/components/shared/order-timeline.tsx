import {
  CheckIcon,
  PackageCheckIcon,
  PackageIcon,
  ReceiptIcon,
  TruckIcon,
  XIcon,
} from "lucide-react";

import {
  ORDER_FLOW,
  ORDER_WORKFLOW,
  formatDateTime,
} from "@/lib/frontend-services/calc";
import { cn } from "@/lib/utils";
import type { Order, OrderStatus } from "@/types/commerce";

const ICONS: Record<OrderStatus, typeof PackageIcon> = {
  "Order Received": ReceiptIcon,
  Packing: PackageIcon,
  Shipment: TruckIcon,
  Delivered: PackageCheckIcon,
  Cancelled: XIcon,
};

/**
 * Visual lifecycle: Order Received -> Packing -> Shipment -> Delivered.
 * Shared by the admin order page and the customer tracking page.
 */
export function OrderTimeline({
  order,
  className,
}: {
  order: Pick<Order, "orderStatus" | "timeline">;
  className?: string;
}) {
  const cancelled = order.orderStatus === "Cancelled";
  const currentIdx = ORDER_FLOW.indexOf(order.orderStatus);
  const eventAt = (s: OrderStatus) =>
    order.timeline.find((t) => t.status === s)?.at;

  return (
    <div className={className}>
      <ol
        className="grid gap-4 sm:grid-cols-4 sm:gap-0"
        aria-label="Order progress"
      >
        {ORDER_WORKFLOW.map((step, i) => {
          const done = !cancelled && i <= currentIdx;
          const current = !cancelled && i === currentIdx;
          const reached = cancelled ? Boolean(eventAt(step.status)) : done;
          const Icon = ICONS[step.status];
          const at = eventAt(step.status);
          return (
            <li
              key={step.status}
              className="relative flex items-start gap-3 sm:flex-col sm:items-center sm:text-center"
            >
              {i > 0 ? (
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
      {cancelled ? (
        <p
          role="status"
          className="bg-destructive/10 text-destructive mt-4 flex items-center gap-2 rounded-lg px-3 py-2 text-sm"
        >
          <XIcon className="size-4" /> This order was cancelled
          {eventAt("Cancelled")
            ? ` on ${formatDateTime(eventAt("Cancelled") ?? "")}`
            : ""}
          .
        </p>
      ) : null}
    </div>
  );
}
