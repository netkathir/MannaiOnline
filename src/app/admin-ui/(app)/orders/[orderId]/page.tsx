"use client";

import Link from "next/link";
import { use } from "react";
import { ArrowLeftIcon } from "lucide-react";

import { DetailGrid, PageHead, Panel, Pill } from "@/components/admin/kit";
import { EmptyState } from "@/components/shared/empty-state";
import { OrderStatusWorkflow } from "@/components/admin/order-status-workflow";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

import { useAdminAuth } from "@/components/admin/admin-auth";
import { RefundDetails } from "@/components/shared/refund-details";
import { useCollection, useSettings } from "@/hooks/use-collection";
import { initiateRefund } from "@/lib/frontend-services/refunds";
import {
  cancellationBlockReason,
  formatDate,
  formatDateTime,
  inr,
  orderStatusLabel,
} from "@/lib/frontend-services/calc";
import { COLLECTIONS } from "@/lib/frontend-services/collections";

/**
 * FSD module 13 - Order Management (order detail): order and item details,
 * payment details, customer information, order status, cancellation
 * eligibility and shipment information.
 */
export default function OrderDetailPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = use(params);
  const { items: orders } = useCollection(COLLECTIONS.orders);
  const { items: invoices } = useCollection(COLLECTIONS.invoices);
  const { items: refunds } = useCollection(COLLECTIONS.refunds);
  const [{ cancellationWindowHours }] = useSettings();
  const { session } = useAdminAuth();
  const order = orders.find((o) => o.id === orderId);
  const invoice = invoices.find((i) => i.orderId === orderId);

  if (!order) {
    return (
      <EmptyState
        title="Order not found"
        description={`There is no order ${orderId}.`}
        action={
          <Button asChild>
            <Link href="/admin-ui/orders">Back to orders</Link>
          </Button>
        }
      />
    );
  }

  const blocked = cancellationBlockReason(order, cancellationWindowHours);
  const orderRefunds = refunds.filter((r) => r.orderId === order.id);
  const s = order.shipment;
  const gstHalf = Math.round(order.tax / 2);
  const cgstAmount = order.cgst ?? gstHalf;
  const sgstAmount = order.sgst ?? order.tax - gstHalf;

  return (
    <div className="space-y-6">
      <PageHead
        title={`Order ${order.id}`}
        description={`Placed ${formatDateTime(order.createdAt)} by ${order.customerName}`}
        actions={
          <Button asChild variant="outline">
            <Link href="/admin-ui/orders">
              <ArrowLeftIcon /> Orders
            </Link>
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Panel title="Items" bodyClassName="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-muted-foreground border-border border-b text-left text-xs">
                    <th className="px-5 py-2.5 font-medium">Product</th>
                    <th className="px-3 py-2.5 text-right font-medium">
                      Price
                    </th>
                    <th className="px-3 py-2.5 text-right font-medium">Qty</th>
                    <th className="px-5 py-2.5 text-right font-medium">
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((i) => (
                    <tr
                      key={i.productId}
                      className="border-border/60 border-b last:border-0"
                    >
                      <td className="px-5 py-2.5">
                        <p className="font-medium">{i.name}</p>
                        <p className="text-muted-foreground text-xs">{i.sku}</p>
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {inr(i.price)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {i.qty}
                      </td>
                      <td className="px-5 py-2.5 text-right tabular-nums">
                        {inr(i.price * i.qty)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className="border-border border-t px-5 text-sm">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 border-b border-slate-200 py-3">
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd className="justify-self-end whitespace-nowrap tabular-nums">{inr(order.subtotal)}</dd>
              </div>
              {order.discount > 0 ? (
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 border-b border-slate-200 py-3">
                  <dt className="text-muted-foreground">
                    Discount{order.promoCode ? ` (${order.promoCode})` : ""}
                  </dt>
                  <dd className="justify-self-end whitespace-nowrap tabular-nums">- {inr(order.discount)}</dd>
                </div>
              ) : null}
              {order.tax > 0 ? (
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-b border-slate-200 py-3">
                  <dt className="text-muted-foreground">Total GST</dt>
                  <dd className="justify-self-end whitespace-nowrap tabular-nums">{inr(order.tax)}</dd>
                  <dd className="col-span-2 text-xs text-slate-500">
                    {order.taxType === "IGST"
                      ? `IGST: ${inr(order.igst ?? order.tax)}`
                      : `CGST: ${inr(cgstAmount)} | SGST: ${inr(sgstAmount)}`}
                  </dd>
                </div>
              ) : null}
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 border-b border-slate-200 py-3">
                <dt className="text-muted-foreground">Delivery</dt>
                <dd className="justify-self-end whitespace-nowrap tabular-nums">
                  {order.shipping === 0 ? "Free" : inr(order.shipping)}
                </dd>
              </div>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 pt-4 text-base font-bold">
                <dt>Total</dt>
                <dd className="justify-self-end whitespace-nowrap tabular-nums">{inr(order.total)}</dd>
              </div>
            </dl>
          </Panel>

          <OrderStatusWorkflow key={order.orderStatus} order={order} />

          <Panel
            title="Shipment information"
            description="Shipment details are maintained under Delivery."
          >
            {s.awb || s.courier ? (
              <DetailGrid
                items={[
                  { label: "Courier", value: s.courier || "-" },
                  {
                    label: "AWB number",
                    value: s.awb ? (
                      <span className="font-mono text-xs">{s.awb}</span>
                    ) : (
                      "-"
                    ),
                  },
                  {
                    label: "Expected delivery",
                    value: s.expectedDelivery
                      ? formatDate(s.expectedDelivery)
                      : "-",
                  },
                  {
                    label: "Tracking",
                    value: s.trackingUrl ? (
                      <a
                        href={s.trackingUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-primary hover:underline"
                      >
                        Track shipment
                      </a>
                    ) : (
                      "-"
                    ),
                  },
                ]}
              />
            ) : (
              <p className="text-muted-foreground text-sm">
                No shipment information has been recorded for this order yet.
              </p>
            )}
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Order">
            <DetailGrid
              items={[
                {
                  label: "Order Number",
                  value: <span className="font-mono text-xs">{order.id}</span>,
                },
                { label: "Order Date", value: formatDateTime(order.createdAt) },
                {
                  label: "Order Status",
                  value: <Pill value={orderStatusLabel(order.orderStatus)} />,
                },
              ]}
            />
          </Panel>
          <Panel title="Customer">
            <DetailGrid
              items={[
                { label: "Name", value: order.customerName },
                { label: "Email", value: order.customerEmail },
                { label: "Phone", value: order.shippingAddress.phone || "-" },
              ]}
            />
          </Panel>
          <Panel title="Delivery address">
            <address className="text-sm leading-relaxed not-italic">
              {order.shippingAddress.fullName}
              <br />
              {order.shippingAddress.line1}
              <br />
              {order.shippingAddress.city}, {order.shippingAddress.state} -{" "}
              {order.shippingAddress.pincode}
              <br />
              {order.shippingAddress.phone}
            </address>
          </Panel>
          <Panel title="Payment details">
            <DetailGrid
              items={[
                {
                  label: "Status",
                  value: <Pill value={order.paymentStatus} />,
                },
                { label: "Method", value: order.paymentMethod },
                {
                  label: "Invoice Number",
                  value: invoice ? (
                    <span className="font-mono text-xs">{invoice.number}</span>
                  ) : (
                    <span className="text-muted-foreground">
                      Not generated (issued after successful payment)
                    </span>
                  ),
                },
                {
                  label: "Transaction ID",
                  value: (
                    <span className="font-mono text-xs">
                      {order.transactionId}
                    </span>
                  ),
                },
                { label: "Amount", value: inr(order.total) },
              ]}
            />
          </Panel>
          {orderRefunds.length > 0 || (order.orderStatus === "Cancelled" && order.paymentStatus === "Paid") ? (
            <Panel
              title="Refund"
              actions={
                <Button asChild variant="ghost" size="sm">
                  <Link href="/admin-ui/refunds">Manage refunds</Link>
                </Button>
              }
            >
              {orderRefunds.length > 0 ? (
                <div className="space-y-4">
                  {orderRefunds.map((r) => (
                    <RefundDetails key={r.id} refund={r} audit />
                  ))}
                </div>
              ) : (
                <Button
                  onClick={() => {
                    const result = initiateRefund(order.id, session?.name ?? "Admin");
                    if (result.ok) toast.success(result.message);
                    else toast.error(result.message);
                  }}
                >
                  Initiate refund
                </Button>
              )}
            </Panel>
          ) : null}
          <Panel title="Cancellation eligibility">
            {order.orderStatus === "Cancelled" ? (
              <p className="text-sm">
                Cancelled. Reason: {order.cancelReason || "-"}
              </p>
            ) : blocked ? (
              <p className="text-muted-foreground text-sm">
                <span className="text-foreground font-medium">Not eligible.</span> {blocked}
              </p>
            ) : (
              <p className="text-sm">
                <span className="font-medium">Eligible.</span> The customer can cancel within{" "}
                {cancellationWindowHours} hour(s) of placing the order, until it is packed.
              </p>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
