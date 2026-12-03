"use client";

import Link from "next/link";
import { use } from "react";
import { CheckCircle2 } from "lucide-react";

import { GstSummary } from "@/components/store/gst-summary";
import { RequireCustomer } from "@/components/store/require-customer";
import { useAuth } from "@/components/store/auth-context";
import { useCollection } from "@/hooks/use-collection";
import { orderStatusLabel, inr } from "@/lib/frontend-services/calc";
import { COLLECTIONS } from "@/lib/frontend-services/collections";

function Content({ orderId }: { orderId: string }) {
  const { customer } = useAuth();
  const { items } = useCollection(COLLECTIONS.orders);
  const order = items.find(
    (o) => o.id === orderId && o.customerId === customer?.id,
  );
  if (!order) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Order not found</h1>
        <Link
          href="/store/account/orders"
          className="bg-primary mt-5 inline-block rounded-md px-6 py-3 text-sm font-bold text-white"
        >
          My orders
        </Link>
      </div>
    );
  }
  const a = order.shippingAddress;
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="rounded-lg border border-slate-200 bg-white p-6 text-center sm:p-8">
        <CheckCircle2 className="text-primary mx-auto size-14" />
        <h1 className="mt-3 text-2xl font-bold">
          Thank you! Your order is confirmed.
        </h1>
        <p className="mt-1 text-slate-600">
          Order number <b>{order.id}</b>
        </p>
        <p className="mt-1 text-sm text-slate-500">
          Payment {order.paymentStatus.toLowerCase()} via {order.paymentMethod}{" "}
          · Status: {orderStatusLabel(order.orderStatus)}
        </p>
      </div>
      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <section className="rounded-lg border border-slate-200 bg-white p-5 text-sm">
          <h2 className="mb-2 font-bold">Delivery address</h2>
          <address className="not-italic text-slate-600">
            {a.fullName}
            <br />
            {a.line1}
            <br />
            {a.city}, {a.state} - {a.pincode}
            <br />
            {a.country || "India"}
            <br />
            {a.phone}
          </address>
        </section>
        <section className="rounded-lg border border-slate-200 bg-white p-5 text-sm">
          <h2 className="mb-2 font-bold">Amount</h2>
          <dl className="border-t border-slate-200">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 border-b border-slate-200 py-3">
              <dt>Subtotal</dt>
              <dd className="justify-self-end whitespace-nowrap tabular-nums">{inr(order.subtotal)}</dd>
            </div>
            {order.discount > 0 ? (
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 border-b border-slate-200 py-3">
                <dt>Discount</dt>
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
              <dt>Total paid</dt>
              <dd className="justify-self-end whitespace-nowrap tabular-nums">{inr(order.total)}</dd>
            </div>
          </dl>
        </section>
      </div>
      <section className="mt-5 rounded-lg border border-slate-200 bg-white p-5 text-sm">
        <h2 className="mb-2 font-bold">Items</h2>
        <ul className="divide-y">
          {order.items.map((i) => (
            <li key={i.productId} className="flex justify-between py-2">
              <span>
                {i.name} × {i.qty}
              </span>
              <span className="tabular-nums">{inr(i.price * i.qty)}</span>
            </li>
          ))}
        </ul>
      </section>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href={`/store/account/orders/${order.id}`}
          className="bg-primary hover:bg-primary-hover rounded-md px-6 py-3 text-sm font-bold text-white"
        >
          View order
        </Link>
        <Link
          href="/store/products"
          className="rounded-md border border-slate-300 px-6 py-3 text-sm font-semibold"
        >
          Continue shopping
        </Link>
      </div>
    </div>
  );
}

export default function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = use(params);
  return (
    <RequireCustomer>
      <Content orderId={orderId} />
    </RequireCustomer>
  );
}
