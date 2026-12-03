"use client";

import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";

import { useCollection, useSettings } from "@/hooks/use-collection";
import { usePersistedJson } from "@/hooks/use-persisted-json";
import { useSelectedPincode } from "@/hooks/use-selected-pincode";
import { isAvailableAt } from "@/lib/frontend-services/pincodes";
import { calcShipping, evaluatePromo } from "@/lib/frontend-services/calc";
import { calcGst, type GstBreakdown } from "@/lib/frontend-services/gst";
import { CART_KEY, COLLECTIONS } from "@/lib/frontend-services/collections";
import type { Product } from "@/types/commerce";

export interface CartLine {
  id: string;
  qty: number;
}

interface CartState {
  lines: CartLine[];
  promoCode: string;
  /** Delivery state chosen at checkout; decides CGST+SGST or IGST. */
  deliveryState?: string;
}

export interface CartItem {
  product: Product;
  qty: number;
  lineTotal: number;
}

interface CartValue {
  items: CartItem[];
  count: number;
  subtotal: number;
  promoCode: string;
  promoMessage: string;
  promoOk: boolean;
  discount: number;
  tax: number;
  gst: GstBreakdown;
  /** Global Parameters: maximum quantity of one product per order. */
  maxPerOrder: number;
  setDeliveryState: (state: string) => void;
  shipping: number;
  total: number;
  add: (id: string, qty?: number) => { ok: boolean; message: string };
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  applyPromo: (code: string) => { ok: boolean; message: string };
  removePromo: () => void;
}

const EMPTY: CartState = { lines: [], promoCode: "" };
const CartContext = createContext<CartValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [state, update] = usePersistedJson<CartState>(CART_KEY, EMPTY);
  const { items: products } = useCollection(COLLECTIONS.products);
  const { items: promos } = useCollection(COLLECTIONS.promos);
  const [settings] = useSettings();
  const [pincode] = useSelectedPincode();

  const maxPerOrder = settings.maxOrderQuantity > 0 ? settings.maxOrderQuantity : Number.MAX_SAFE_INTEGER;

  const items = useMemo<CartItem[]>(
    () =>
      state.lines.flatMap((l) => {
        const product = products.find((p) => p.id === l.id && p.status === "Active");
        // Drop lines whose product was removed or deactivated by an admin.
        if (!product) return [];
        const qty = Math.max(1, Math.min(l.qty, maxPerOrder, Math.max(1, product.stock - product.reserved)));
        return [{ product, qty, lineTotal: product.price * qty }];
      }),
    [state.lines, products, maxPerOrder],
  );

  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
  const promo = state.promoCode ? evaluatePromo(state.promoCode, subtotal, promos) : null;
  const discount = promo?.ok ? promo.discount : 0;
  const taxable = Math.max(0, subtotal - discount);
  const gst = calcGst(taxable, settings, state.deliveryState);
  const tax = gst.total;
  const shipping = calcShipping(settings, items.map((i) => ({ weightGrams: i.product.weightGrams, qty: i.qty })), taxable);

  const add = useCallback<CartValue["add"]>(
    (id, qty = 1) => {
      const p = products.find((x) => x.id === id);
      if (!p) return { ok: false, message: "Product not found." };
      if (!isAvailableAt(p, pincode)) return { ok: false, message: `This product is not available at PIN code ${pincode}.` };
      const available = p.stock - p.reserved;
      const current = state.lines.find((l) => l.id === id)?.qty ?? 0;
      if (available <= 0) return { ok: false, message: "This product is out of stock." };
      if (current + qty > available) return { ok: false, message: `Only ${available} available. You already have ${current} in your cart.` };
      if (current + qty > maxPerOrder) return { ok: false, message: `You can buy at most ${maxPerOrder} of a single product in one order.` };
      update((cur) => ({
        ...cur,
        lines: cur.lines.some((l) => l.id === id) ? cur.lines.map((l) => (l.id === id ? { ...l, qty: l.qty + qty } : l)) : [...cur.lines, { id, qty }],
      }));
      return { ok: true, message: `${p.name} added to cart.` };
    },
    [products, state.lines, update, maxPerOrder, pincode],
  );

  const setQty = useCallback(
    (id: string, qty: number) =>
      update((cur) => ({ ...cur, lines: qty <= 0 ? cur.lines.filter((l) => l.id !== id) : cur.lines.map((l) => (l.id === id ? { ...l, qty: Math.min(qty, maxPerOrder) } : l)) })),
    [update, maxPerOrder],
  );
  const setDeliveryState = useCallback(
    (next: string) => update((cur) => ((cur.deliveryState ?? "") === next ? cur : { ...cur, deliveryState: next })),
    [update],
  );
  const remove = useCallback((id: string) => update((cur) => ({ ...cur, lines: cur.lines.filter((l) => l.id !== id) })), [update]);
  const clear = useCallback(() => update(() => EMPTY), [update]);

  const applyPromo = useCallback<CartValue["applyPromo"]>(
    (code) => {
      const r = evaluatePromo(code, subtotal, promos);
      if (r.ok) update((cur) => ({ ...cur, promoCode: code.trim().toUpperCase() }));
      return { ok: r.ok, message: r.message };
    },
    [subtotal, promos, update],
  );
  const removePromo = useCallback(() => update((cur) => ({ ...cur, promoCode: "" })), [update]);

  const value = useMemo<CartValue>(
    () => ({
      items,
      count: items.reduce((n, i) => n + i.qty, 0),
      subtotal,
      promoCode: promo?.ok ? state.promoCode : "",
      promoMessage: promo && !promo.ok ? promo.message : "",
      promoOk: Boolean(promo?.ok),
      discount,
      tax,
      gst,
      maxPerOrder,
      setDeliveryState,
      shipping,
      total: taxable + tax + shipping,
      add,
      setQty,
      remove,
      clear,
      applyPromo,
      removePromo,
    }),
    [items, subtotal, promo, state.promoCode, discount, tax, gst, maxPerOrder, setDeliveryState, shipping, taxable, add, setQty, remove, clear, applyPromo, removePromo],
  );

  return <CartContext value={value}>{children}</CartContext>;
}

export function useCart(): CartValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
