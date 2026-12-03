"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  CreditCard,
  Landmark,
  Loader2,
  Plus,
  ShieldCheck,
  Smartphone,
  Truck,
} from "lucide-react";
import { toast } from "sonner";

import { AddressForm } from "@/components/store/address-form";
import { useAuth } from "@/components/store/auth-context";
import { OrderSummary, PromoBox } from "@/components/store/cart-widgets";
import { useCart } from "@/components/store/cart-context";
import { RequireCustomer } from "@/components/store/require-customer";
import { useCollection, useSettings } from "@/hooks/use-collection";
import { placeOrder } from "@/lib/frontend-services/actions";
import { inr } from "@/lib/frontend-services/calc";
import { COLLECTIONS } from "@/lib/frontend-services/collections";
import { NOT_SERVICEABLE_MESSAGE, isAvailableAt, isServiceablePincode } from "@/lib/frontend-services/pincodes";
import type { Address } from "@/types/commerce";

const PAYMENTS = [
  { id: "UPI", label: "UPI", icon: Smartphone },
  { id: "Credit / Debit Card", label: "Credit / Debit Card", icon: CreditCard },
  { id: "Net Banking", label: "Net Banking", icon: Landmark },
];

function AddressCard({
  a,
  selected,
  onSelect,
  name,
}: {
  a: Address;
  selected: boolean;
  onSelect: () => void;
  name: string;
}) {
  return (
    <label
      className={`flex cursor-pointer gap-3 rounded-md border p-3 text-sm ${selected ? "border-primary bg-primary-soft" : "border-slate-200"}`}
    >
      <input
        type="radio"
        name={name}
        checked={selected}
        onChange={onSelect}
        className="mt-1"
      />
      <span>
        <b>{a.label}</b>
        {a.addressType ? ` (${a.addressType})` : ""} · {a.fullName}
        <span className="block text-slate-600">
          {a.line1}
          {a.line2 ? `, ${a.line2}` : ""}, {a.city}, {a.state} - {a.pincode}
        </span>
        <span className="block text-slate-600">{a.country || "India"}</span>
        <span className="block text-slate-500">{a.phone}</span>
      </span>
    </label>
  );
}

function CheckoutContent() {
  const { customer, saveAddress } = useAuth();
  const cart = useCart();
  const router = useRouter();
  const [settings] = useSettings();
  const { items: pincodes } = useCollection(COLLECTIONS.pincodes);
  const addresses = customer?.addresses ?? [];
  const [shipId, setShipId] = useState("");
  const [billId, setBillId] = useState("");
  const [sameBilling, setSameBilling] = useState(true);
  const [adding, setAdding] = useState(false);
  const [payment, setPayment] = useState("UPI");
  const [accepted, setAccepted] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState("");

  const ship =
    addresses.find((a) => a.id === shipId) ??
    addresses.find((a) => a.isDefault) ??
    addresses[0];
  const bill = sameBilling
    ? ship
    : (addresses.find((a) => a.id === billId) ?? ship);

  const unserviceable = Boolean(ship) && !isServiceablePincode(ship!.pincode, pincodes);

  const undeliverable = ship
    ? cart.items.filter((i) => !isAvailableAt(i.product, ship.pincode))
    : [];
  const undeliverableMessage = undeliverable.length
    ? `Not available at PIN code ${ship!.pincode}: ${undeliverable.map((i) => i.product.name).join(", ")}. Remove these items or choose another address.`
    : "";

  // GP-03: the delivery state decides CGST + SGST or IGST in the order summary.
  const { setDeliveryState } = cart;
  const shipState = ship?.state ?? "";
  useEffect(() => {
    setDeliveryState(shipState);
  }, [shipState, setDeliveryState]);

  // GP-05: online payment (Razorpay) can be switched off in Global Parameters.
  const methodIds = [
    ...(settings.razorpayEnabled ? PAYMENTS.map((m) => m.id) : []),
    ...(settings.codEnabled ? ["Cash on Delivery"] : []),
  ];
  const chosen = methodIds.includes(payment) ? payment : (methodIds[0] ?? "");

  if (!customer) return null;
  if (cart.items.length === 0 && !placing) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Nothing to check out</h1>
        <Link
          href="/store/products"
          className="bg-primary mt-5 inline-block rounded-md px-6 py-3 text-sm font-bold text-white"
        >
          Browse products
        </Link>
      </div>
    );
  }

  function place() {
    setError("");
    if (!ship) return setError("Add a delivery address to continue.");
    if (unserviceable) return setError(NOT_SERVICEABLE_MESSAGE);
    if (undeliverableMessage) return setError(undeliverableMessage);
    if (!bill) return setError("Select a billing address.");
    if (!chosen)
      return setError(
        "No payment method is currently available. Please try again later.",
      );
    // GP-TC-03 / GP-TC-04: the Terms & Conditions must be accepted before payment.
    if (!accepted)
      return setError(
        "Please accept the Terms & Conditions to proceed with payment.",
      );
    setPlacing(true);
    // Simulated payment gateway latency. No real payment is taken.
    setTimeout(() => {
      const result = placeOrder({
        customerId: customer!.id,
        lines: cart.items.map((i) => ({ productId: i.product.id, qty: i.qty })),
        shippingAddress: ship,
        billingAddress: bill,
        paymentMethod: chosen,
        promoCode: cart.promoCode,
        discount: cart.discount,
      });
      if (!result.ok) {
        setPlacing(false);
        setError(result.message);
        toast.error(result.message);
        return;
      }
      cart.clear();
      router.replace(`/store/order-confirmation/${result.data.id}`);
    }, 1400);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-5 text-2xl font-bold">Checkout</h1>
      <div className="grid gap-6 lg:grid-cols-[1fr_24rem]">
        <div className="space-y-5">
          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="mb-2 font-bold">1. Customer details</h2>
            <p className="text-sm">
              {customer.name} · {customer.email} · {customer.phone}
            </p>
          </section>

          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-bold">2. Delivery address</h2>
              <Link
                href="/store/account/addresses"
                className="text-primary-dark text-sm font-semibold hover:underline"
              >
                Manage addresses
              </Link>
            </div>
            {addresses.length === 0 && !adding ? (
              <p className="mb-3 text-sm text-slate-500">
                You have no saved addresses yet.
              </p>
            ) : null}
            <div className="space-y-2">
              {addresses.map((a) => (
                <AddressCard
                  key={a.id}
                  a={a}
                  name="ship"
                  selected={ship?.id === a.id}
                  onSelect={() => setShipId(a.id)}
                />
              ))}
            </div>
            {unserviceable ? (
              <p role="alert" className="mt-3 rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {NOT_SERVICEABLE_MESSAGE}
              </p>
            ) : null}
            {!unserviceable && undeliverableMessage ? (
              <p role="alert" className="mt-3 rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {undeliverableMessage}
              </p>
            ) : null}
            {adding ? (
              <div className="mt-4 rounded-md bg-slate-50 p-4">
                <AddressForm
                  submitLabel="Save & use this address"
                  onCancel={() => setAdding(false)}
                  onSubmit={(v) => {
                    const created = saveAddress(v);
                    if (created) setShipId(created.id);
                    setAdding(false);
                    toast.success("Address saved.");
                  }}
                />
              </div>
            ) : (
              <button
                onClick={() => setAdding(true)}
                className="mt-3 flex items-center gap-1 text-sm font-semibold text-primary"
              >
                <Plus className="size-4" /> Add new address
              </button>
            )}
            <label className="mt-4 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={sameBilling}
                onChange={(e) => setSameBilling(e.target.checked)}
              />{" "}
              Billing address same as delivery address
            </label>
            {!sameBilling && addresses.length > 0 ? (
              <div className="mt-3 space-y-2">
                {addresses.map((a) => (
                  <AddressCard
                    key={a.id}
                    a={a}
                    name="bill"
                    selected={bill?.id === a.id}
                    onSelect={() => setBillId(a.id)}
                  />
                ))}
              </div>
            ) : null}
          </section>

          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="mb-3 font-bold">3. Delivery option</h2>
            <label className="border-primary bg-primary-soft flex items-center gap-3 rounded-md border p-3 text-sm">
              <input type="radio" checked readOnly />{" "}
              <Truck className="size-4" />
              <span className="flex-1">
                <b>Standard delivery</b> (calculated by weight)
              </span>
              <b>{cart.shipping === 0 ? "Free" : inr(cart.shipping)}</b>
            </label>
            {settings.freeDeliveryEnabled ? (
              <p className="mt-2 text-xs text-slate-500">
                Free delivery on orders above {inr(settings.freeShippingAbove)}.
              </p>
            ) : null}
          </section>

          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="mb-3 font-bold">4. Payment method</h2>
            <div className="space-y-2">
              {settings.razorpayEnabled
                ? PAYMENTS.map(({ id, label, icon: Icon }) => (
                    <label
                      key={id}
                      className={`flex cursor-pointer items-center gap-3 rounded-md border p-3 text-sm ${chosen === id ? "border-primary bg-primary-soft" : "border-slate-200"}`}
                    >
                      <input
                        type="radio"
                        name="pay"
                        checked={chosen === id}
                        onChange={() => setPayment(id)}
                      />{" "}
                      <Icon className="size-4" /> {label}
                    </label>
                  ))
                : null}
              {methodIds.length === 0 ? (
                <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
                  Online payment is currently unavailable.
                </p>
              ) : null}
              {settings.codEnabled ? (
                <label
                  className={`flex cursor-pointer items-center gap-3 rounded-md border p-3 text-sm ${chosen === "Cash on Delivery" ? "border-primary bg-primary-soft" : "border-slate-200"}`}
                >
                  <input
                    type="radio"
                    name="pay"
                    checked={chosen === "Cash on Delivery"}
                    onChange={() => setPayment("Cash on Delivery")}
                  />{" "}
                  Cash on Delivery
                </label>
              ) : null}
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
              <ShieldCheck className="size-4" /> Demo checkout: payment is
              simulated and always succeeds. No money is charged.
            </p>
          </section>
        </div>

        <aside
          className="h-fit space-y-4 rounded-lg border border-slate-200 bg-white p-5 lg:sticky lg:top-28"
          aria-label="Order summary"
        >
          <h2 className="font-bold">Order summary</h2>
          <PromoBox />
          <OrderSummary showItems />
          {error ? (
            <p
              role="alert"
              className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700"
            >
              {error}
            </p>
          ) : null}
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => {
                setAccepted(e.target.checked);
                setError("");
              }}
              className="mt-0.5"
              aria-label="Accept Terms & Conditions"
            />
            <span>
              I have read and accept the{" "}
              <Link
                href="/store/terms"
                target="_blank"
                className="text-primary-dark font-semibold underline"
              >
                Terms &amp; Conditions
              </Link>
              .
            </span>
          </label>
          <button
            onClick={place}
            disabled={placing || !accepted || !chosen || unserviceable || undeliverable.length > 0}
            className="bg-primary hover:bg-primary-hover flex w-full items-center justify-center gap-2 rounded-md py-3 text-sm font-bold text-white disabled:opacity-70"
          >
            {placing ? (
              <>
                <Loader2 className="size-4 animate-spin" /> Processing payment…
              </>
            ) : (
              `Place order · ${inr(cart.total)}`
            )}
          </button>
        </aside>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <RequireCustomer>
      <CheckoutContent />
    </RequireCustomer>
  );
}
