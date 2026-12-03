"use client";

import Link from "next/link";
import { Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { OrderSummary, PromoBox } from "@/components/store/cart-widgets";
import { RequireCustomer } from "@/components/store/require-customer";
import { useCart } from "@/components/store/cart-context";
import { ProductThumb } from "@/components/shared/product-thumb";
import { resolveProductImage } from "@/lib/product-images";
import { useSelectedPincode } from "@/hooks/use-selected-pincode";
import { isAvailableAt } from "@/lib/frontend-services/pincodes";
import { inr } from "@/lib/frontend-services/calc";

function CartContent() {
  const c = useCart();
  const [pincode] = useSelectedPincode();
  if (c.items.length === 0) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <ShoppingCart className="mx-auto size-12 text-slate-300" />
        <h1 className="mt-4 text-2xl font-bold">Your cart is empty</h1>
        <p className="mt-1 text-slate-500">Add appliances and furniture you love to get started.</p>
        <Link href="/store/products" className="bg-primary mt-5 inline-block rounded-md px-6 py-3 text-sm font-bold text-white">Continue shopping</Link>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-5 text-2xl font-bold">Shopping Cart <span className="text-base font-normal text-slate-500">({c.count} items)</span></h1>
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <ul className="space-y-3">
          {c.items.map(({ product: p, qty, lineTotal }) => {
            const max = Math.max(1, Math.min(p.stock - p.reserved, c.maxPerOrder));
            return (
              <li key={p.id} className="flex gap-4 rounded-lg border border-slate-200 bg-white p-4">
                <Link href={`/store/products/${p.id}`} className="shrink-0"><ProductThumb seed={p.categoryId} imageUrl={resolveProductImage(p)} alt={p.name} className="size-20 rounded-md sm:size-24" /></Link>
                <div className="min-w-0 flex-1">
                  <Link href={`/store/products/${p.id}`} className="line-clamp-2 font-medium hover:underline">{p.name}</Link>
                  <p className="text-xs text-slate-500">{inr(p.price)} each · SKU {p.sku}</p>
                  {!isAvailableAt(p, pincode) ? <p className="text-xs font-medium text-rose-600">Not available at PIN code {pincode}</p> : null}
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <div className="flex items-center rounded-md border border-slate-300" role="group" aria-label={`Quantity for ${p.name}`}>
                      <button aria-label="Decrease quantity" className="p-2 disabled:opacity-40" disabled={qty <= 1} onClick={() => c.setQty(p.id, qty - 1)}><Minus className="size-3.5" /></button>
                      <span className="w-9 text-center text-sm font-semibold">{qty}</span>
                      <button aria-label="Increase quantity" className="p-2 disabled:opacity-40" disabled={qty >= max} onClick={() => c.setQty(p.id, qty + 1)}><Plus className="size-3.5" /></button>
                    </div>
                    <button onClick={() => { c.remove(p.id); toast.success("Removed from cart."); }} className="flex items-center gap-1 text-xs font-medium text-rose-600 hover:underline"><Trash2 className="size-3.5" /> Remove</button>
                    {qty >= max ? <span className="text-xs text-orange-600">{qty >= c.maxPerOrder ? `Max ${c.maxPerOrder} per order` : "Max available"}</span> : null}
                  </div>
                </div>
                <p className="font-bold tabular-nums">{inr(lineTotal)}</p>
              </li>
            );
          })}
        </ul>
        <aside className="h-fit space-y-4 rounded-lg border border-slate-200 bg-white p-5" aria-label="Order summary">
          <h2 className="font-bold">Order summary</h2>
          <PromoBox />
          <OrderSummary />
          <Link href="/store/checkout" className="bg-primary hover:bg-primary-hover block rounded-md py-3 text-center text-sm font-bold text-white">Proceed to checkout</Link>
          <Link href="/store/products" className="block text-center text-sm font-medium text-slate-600 hover:underline">Continue shopping</Link>
        </aside>
      </div>
    </div>
  );
}

export default function CartPage() {
  return (
    <RequireCustomer>
      <CartContent />
    </RequireCustomer>
  );
}
