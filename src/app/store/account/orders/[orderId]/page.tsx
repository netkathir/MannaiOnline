"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { toast } from "sonner";

import { InvoiceDocument } from "@/components/shared/invoice-document";
import { GstSummary } from "@/components/store/gst-summary";
import { OrderTimeline } from "@/components/shared/order-timeline";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Pill } from "@/components/admin/kit";
import { useAuth } from "@/components/store/auth-context";
import { RefundDetails } from "@/components/shared/refund-details";
import { useCollection, useSettings } from "@/hooks/use-collection";
import { cancelOrder } from "@/lib/frontend-services/actions";
import { cancellationBlockReason, formatDate, formatDateTime, inr, orderStatusLabel } from "@/lib/frontend-services/calc";
import { COLLECTIONS } from "@/lib/frontend-services/collections";

export default function OrderDetailsPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = use(params);
  const { customer } = useAuth();
  const { items } = useCollection(COLLECTIONS.orders);
  const { items: invoices } = useCollection(COLLECTIONS.invoices);
  const [showInvoice, setShowInvoice] = useState(false);
  const [reason, setReason] = useState("");
  const [settings] = useSettings();
  const { items: refunds } = useCollection(COLLECTIONS.refunds);
  // Re-checked every 15s so the option disables itself when the window closes.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(timer);
  }, []);
  const order = items.find(
    (o) => o.id === orderId && o.customerId === customer?.id,
  );

  if (!order) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-10 text-center">
        <h1 className="text-xl font-bold">Order not found</h1>
        <Link
          href="/store/account/orders"
          className="text-primary-dark mt-3 inline-block font-semibold underline"
        >
          Back to my orders
        </Link>
      </div>
    );
  }
  const invoice = invoices.find((i) => i.orderId === order.id);
  const a = order.shippingAddress;
  const orderRefunds = refunds.filter((r) => r.orderId === order.id);
  const hours = settings.cancellationWindowHours;
  const blocked = cancellationBlockReason(order, hours, now);
  const deadline = new Date(new Date(order.createdAt).getTime() + hours * 3_600_000);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <div>
          <Link
            href="/store/account/orders"
            className="text-xs text-primary hover:underline"
          >
            ← My orders
          </Link>
          <h1 className="text-xl font-bold">Order {order.id}</h1>
          <p className="text-sm text-slate-500">
            Placed {formatDate(order.createdAt)}
          </p>
        </div>
        <Pill value={orderStatusLabel(order.orderStatus)} />
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-5 print:hidden">
        <h2 className="mb-4 font-bold">Order tracking</h2>
        <OrderTimeline order={order} />
        <dl className="mt-5 grid gap-3 border-t pt-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-slate-500">Tracking number (AWB)</dt>
            <dd className="font-mono">
              {order.shipment.awb || "Not assigned yet"}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Courier</dt>
            <dd>{order.shipment.courier || "-"}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Expected delivery</dt>
            <dd>
              {order.shipment.expectedDelivery
                ? formatDate(order.shipment.expectedDelivery)
                : "-"}
            </dd>
          </div>
        </dl>
      </section>

      <div className="grid gap-5 md:grid-cols-2 print:hidden">
        <section className="rounded-lg border border-slate-200 bg-white p-5 text-sm">
          <h2 className="mb-2 font-bold">Items</h2>
          <ul className="divide-y">
            {order.items.map((i) => (
              <li key={i.productId} className="flex justify-between gap-3 py-2">
                <Link
                  href={`/store/products/${i.productId}`}
                  className="hover:underline"
                >
                  {i.name} × {i.qty}
                </Link>
                <span className="tabular-nums">{inr(i.price * i.qty)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 border-t border-slate-200">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 border-b border-slate-200 py-3">
              <dt>Subtotal</dt>
              <dd className="justify-self-end whitespace-nowrap tabular-nums">{inr(order.subtotal)}</dd>
            </div>
            {order.discount > 0 ? (
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 border-b border-slate-200 py-3">
                <dt>Discount ({order.promoCode})</dt>
                <dd className="justify-self-end whitespace-nowrap tabular-nums">− {inr(order.discount)}</dd>
              </div>
            ) : null}
            <GstSummary
              type={order.taxType}
              tax={order.tax}
              cgst={order.cgst}
              sgst={order.sgst}
              igst={order.igst}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-b border-slate-200 py-3"
            />
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 border-b border-slate-200 py-3">
              <dt>Delivery</dt>
              <dd className="justify-self-end whitespace-nowrap tabular-nums">{order.shipping ? inr(order.shipping) : "Free"}</dd>
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 pt-4 text-base font-bold">
              <dt>Total</dt>
              <dd className="justify-self-end whitespace-nowrap tabular-nums">{inr(order.total)}</dd>
            </div>
          </dl>
        </section>
        <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 text-sm">
          <div>
            <h2 className="mb-1 font-bold">Delivery address</h2>
            <address className="not-italic text-slate-600">
              {a.fullName}
              <br />
              {a.line1}
              <br />
              {a.city}, {a.state} - {a.pincode}
              <br />
              {a.country || "India"}
            </address>
          </div>
          <div>
            <h2 className="mb-1 font-bold">Payment</h2>
            <p className="text-slate-600">
              {order.paymentMethod} · <Pill value={order.paymentStatus} />
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {invoice ? (
              <button
                onClick={() => setShowInvoice((s) => !s)}
                className="rounded-md border border-slate-300 px-4 py-2 font-semibold"
              >
                {showInvoice ? "Hide invoice" : "View invoice"}
              </button>
            ) : (
              <p className="text-xs text-slate-500">
                Invoice will be available once your order is packed.
              </p>
            )}
          </div>
          {orderRefunds.map((r) => (
            <div key={r.id}>
              <h2 className="mb-1 font-bold">Refund</h2>
              <RefundDetails refund={r} />
            </div>
          ))}
          {order.orderStatus === "Cancelled" ? (
            <p className="rounded-md bg-rose-50 p-3 text-rose-700">
              Cancelled. Reason: {order.cancelReason || "-"}.
            </p>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-slate-500">
                {blocked ?? `You can cancel this order until ${formatDateTime(deadline.toISOString())}, as long as it has not been packed.`}
              </p>
              {blocked ? null : (
                <input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Reason (optional)"
                  aria-label="Cancellation reason"
                  className="w-full rounded-md border border-slate-300 px-3 py-2"
                />
              )}
              <ConfirmDialog
                trigger={
                  <button
                    disabled={Boolean(blocked)}
                    className="rounded-md border border-rose-300 px-4 py-2 font-semibold text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Cancel order
                  </button>
                }
                title={`Cancel order ${order.id}?`}
                description="This cannot be undone. Your payment will be refunded."
                confirmLabel="Cancel order"
                variant="destructive"
                onConfirm={() => {
                  const r = cancelOrder(order.id, reason.trim(), customer?.id ?? "");
                  if (r.ok) toast.success(r.message);
                  else toast.error(r.message);
                }}
              />
            </div>
          )}
        </section>
      </div>
      {showInvoice && invoice ? (
        <InvoiceDocument invoice={invoice} order={order} />
      ) : null}
    </div>
  );
}
