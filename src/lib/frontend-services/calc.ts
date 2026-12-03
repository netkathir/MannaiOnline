import type {
  Order,
  OrderItem,
  OrderStatus,
  Product,
  PromoCode,
  StoreSettings,
} from "@/types/commerce";

/** Pure money/lifecycle helpers shared by the storefront, admin and mock seeds. */

export const ORDER_FLOW: readonly OrderStatus[] = [
  "Order Received",
  "Packing",
  "Shipment",
  "Delivered",
];

/** Business labels shown in the admin workflow; stored statuses stay unchanged. */
export const ORDER_WORKFLOW: readonly { status: OrderStatus; label: string }[] =
  [
    { status: "Order Received", label: "Confirmed" },
    { status: "Packing", label: "Packed" },
    { status: "Shipment", label: "Out for Delivery" },
    { status: "Delivered", label: "Delivered" },
  ];

export const orderStatusLabel = (status: OrderStatus): string =>
  ORDER_WORKFLOW.find((step) => step.status === status)?.label ?? status;

export const inr = (value: number): string =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value);

export const formatDate = (iso: string): string => {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const formatDateTime = (iso: string): string => {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const discountPercent = (price: number, mrp: number): number =>
  mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;

/** Selling price from weighted-average cost and the global margin. */
export const sellingPrice = (cost: number, marginPercent: number): number =>
  Math.round(cost * (1 + marginPercent / 100));

export const marginPercent = (cost: number, price: number): number =>
  cost > 0 ? Math.round(((price - cost) / cost) * 1000) / 10 : 0;

/** Weighted-average cost after receiving `qty` units at `unitCost`. */
export const weightedAverageCost = (
  currentStock: number,
  currentCost: number,
  qty: number,
  unitCost: number,
): number => {
  const total = currentStock + qty;
  if (total <= 0) return unitCost;
  return (
    Math.round(((currentStock * currentCost + qty * unitCost) / total) * 100) /
    100
  );
};

export function calcShipping(
  settings: StoreSettings,
  lines: { weightGrams: number; qty: number }[],
  subtotalAfterDiscount: number,
): number {
  if (lines.length === 0) return 0;
  if (
    settings.freeDeliveryEnabled &&
    subtotalAfterDiscount >= settings.freeShippingAbove
  )
    return 0;
  const grams = lines.reduce((sum, l) => sum + l.weightGrams * l.qty, 0);
  const kilos = Math.max(1, Math.ceil(grams / 1000));
  return settings.manualBaseCharge + settings.manualPerKgCharge * (kilos - 1);
}

export const calcTax = (taxable: number, gstPercent: number): number =>
  Math.round(taxable * (gstPercent / 100));

export interface PromoResult {
  ok: boolean;
  discount: number;
  message: string;
  promo?: PromoCode;
}

export function evaluatePromo(
  rawCode: string,
  /** Eligible order amount (product subtotal). */
  subtotal: number,
  promos: readonly PromoCode[],
  now: Date = new Date(),
): PromoResult {
  const code = rawCode.trim().toUpperCase();
  if (!code) return { ok: false, discount: 0, message: "Enter a promo code." };
  const promo = promos.find((p) => p.code.toUpperCase() === code);
  if (!promo) return { ok: false, discount: 0, message: "Invalid promo code." };
  if (!promo.active)
    return {
      ok: false,
      discount: 0,
      message: "This promo code is currently unavailable.",
    };
  if (promo.startAt && now < new Date(promo.startAt)) {
    return {
      ok: false,
      discount: 0,
      message: "This promo code is not yet valid.",
    };
  }
  if (promo.endAt && now > new Date(promo.endAt)) {
    return { ok: false, discount: 0, message: "This promo code has expired." };
  }
  if (subtotal < promo.minOrderAmount) {
    return {
      ok: false,
      discount: 0,
      message: `Minimum order amount required to apply this promo code is ${inr(promo.minOrderAmount)}.`,
    };
  }
  if (promo.usedCount >= promo.maxUses) {
    return {
      ok: false,
      discount: 0,
      message: "This promo code has reached its usage limit.",
    };
  }
  const discount = Math.min(
    Math.round(((subtotal * promo.discountPercent) / 100) * 100) / 100,
    subtotal,
  );
  return {
    ok: true,
    discount,
    message: "Promo code applied successfully.",
    promo,
  };
}

export const itemsSubtotal = (items: readonly OrderItem[]): number =>
  items.reduce((sum, i) => sum + i.price * i.qty, 0);

export const stockState = (
  p: Pick<Product, "stock" | "reserved" | "lowStockThreshold">,
) => {
  const available = Math.max(0, p.stock - p.reserved);
  if (available === 0) return "Out of Stock" as const;
  if (available <= p.lowStockThreshold) return "Low Stock" as const;
  return "In Stock" as const;
};

/** Why an order cannot be cancelled, or null when it can. Packed and later never can. */
export const cancellationBlockReason = (
  order: Pick<Order, "orderStatus" | "createdAt">,
  windowHours: number,
  now: number = Date.now(),
): string | null => {
  if (order.orderStatus === "Cancelled") return "This order is already cancelled.";
  if (order.orderStatus !== "Order Received")
    return "This order has been packed and can no longer be cancelled.";
  if (!(windowHours > 0)) return "Order cancellation is not available.";
  const deadline = new Date(order.createdAt).getTime() + windowHours * 3_600_000;
  // An unreadable order date fails closed.
  if (!(now <= deadline))
    return `The ${windowHours}-hour cancellation window for this order has passed.`;
  return null;
};

export const canCancelOrder = (
  order: Pick<Order, "orderStatus" | "createdAt">,
  windowHours: number,
  now?: number,
): boolean => cancellationBlockReason(order, windowHours, now) === null;

export const nextOrderStatus = (status: OrderStatus): OrderStatus | null => {
  const idx = ORDER_FLOW.indexOf(status);
  return idx >= 0 && idx < ORDER_FLOW.length - 1
    ? (ORDER_FLOW[idx + 1] ?? null)
    : null;
};
