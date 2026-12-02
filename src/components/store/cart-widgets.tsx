"use client";

import { useState } from "react";
import { Tag, X } from "lucide-react";
import { toast } from "sonner";

import { useCart } from "@/components/store/cart-context";
import { GstSummary } from "@/components/store/gst-summary";
import { inr } from "@/lib/frontend-services/calc";

export function OrderSummary({ showItems = false }: { showItems?: boolean }) {
  const c = useCart();
  return (
    <dl className="text-sm">
      {showItems
        ? c.items.map((i) => (
            <div
              key={i.product.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 border-b border-slate-200 py-2 text-slate-600"
            >
              <dt className="min-w-0 break-words">
                {i.product.name} × {i.qty}
              </dt>
              <dd className="justify-self-end whitespace-nowrap tabular-nums">{inr(i.lineTotal)}</dd>
            </div>
          ))
        : null}
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 border-b border-slate-200 py-3">
        <dt className="text-slate-600">Subtotal</dt>
        <dd className="justify-self-end whitespace-nowrap tabular-nums">{inr(c.subtotal)}</dd>
      </div>
      {c.discount > 0 ? (
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 border-b border-slate-200 py-3 text-primary-dark">
          <dt>Discount ({c.promoCode})</dt>
          <dd className="justify-self-end whitespace-nowrap tabular-nums">− {inr(c.discount)}</dd>
        </div>
      ) : null}
      <GstSummary
        type={c.gst.type}
        tax={c.gst.total}
        cgst={c.gst.cgst}
        sgst={c.gst.sgst}
        igst={c.gst.igst}
        className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 border-b border-slate-200 py-3"
      />
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 border-b border-slate-200 py-3">
        <dt className="text-slate-600">Delivery</dt>
        <dd className="justify-self-end whitespace-nowrap tabular-nums">
          {c.shipping === 0 ? "Free" : inr(c.shipping)}
        </dd>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 pt-4 text-base font-bold text-slate-900">
        <dt>Total</dt>
        <dd className="justify-self-end whitespace-nowrap tabular-nums">{inr(c.total)}</dd>
      </div>
    </dl>
  );
}

export function PromoBox() {
  const c = useCart();
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <div>
      {c.promoCode ? (
        <p className="bg-primary-soft flex items-center justify-between rounded-md px-3 py-2 text-sm">
          <span className="flex items-center gap-2">
            <Tag className="size-4" /> <b>{c.promoCode}</b> applied
          </span>
          <button
            aria-label="Remove promo code"
            onClick={() => {
              c.removePromo();
              setMsg(null);
              toast.success("Promo code removed successfully.");
            }}
          >
            <X className="size-4" />
          </button>
        </p>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const r = c.applyPromo(code);
            setMsg({ ok: r.ok, text: r.message });
            if (r.ok) {
              setCode("");
              toast.success(r.message);
            }
          }}
          className="flex gap-2"
        >
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Promo code"
            aria-label="Promo code"
            className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm uppercase"
          />
          <button
            type="submit"
            className="rounded-md border border-slate-300 px-4 text-sm font-semibold hover:bg-slate-50"
          >
            Apply
          </button>
        </form>
      )}
      {msg && !msg.ok ? (
        <p role="alert" className="mt-1 text-xs text-rose-600">
          {msg.text}
        </p>
      ) : null}
      {!c.promoCode && c.promoMessage ? (
        <p className="mt-1 text-xs text-rose-600">{c.promoMessage}</p>
      ) : null}
    </div>
  );
}
