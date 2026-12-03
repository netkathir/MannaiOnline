import type { Category, Order, Product } from "@/types/commerce";

/** Pure aggregation helpers for the dashboard and reports (frontend-only). */

export type RangeKey = "7d" | "30d" | "90d" | "all";

export const RANGE_OPTIONS: { value: RangeKey; label: string }[] = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "all", label: "All time" },
];

const DAY = 86_400_000;

export const countsAsSale = (o: Order) => o.orderStatus !== "Cancelled";

/** Anchor ranges on the latest order so demo data always has something to show. */
export function anchorTime(orders: readonly Order[]): number {
  return orders.reduce((m, o) => Math.max(m, new Date(o.createdAt).getTime()), 0) || 0;
}

export function filterByRange(orders: readonly Order[], range: RangeKey, from?: string, to?: string): Order[] {
  if (from || to) {
    const f = from ? new Date(from).getTime() : -Infinity;
    const t = to ? new Date(to).getTime() + DAY : Infinity;
    return orders.filter((o) => {
      const c = new Date(o.createdAt).getTime();
      return c >= f && c < t;
    });
  }
  if (range === "all") return [...orders];
  const days = range === "7d" ? 7 : range === "30d" ? 30 : 90;
  const anchor = anchorTime(orders);
  return orders.filter((o) => new Date(o.createdAt).getTime() > anchor - days * DAY);
}

export interface Bucket {
  label: string;
  value: number;
}

export function salesSeries(orders: readonly Order[], range: RangeKey): Bucket[] {
  return timeSeries(orders.filter(countsAsSale), range, (o) => o.total);
}

/** Sums `valueOf` per day (short ranges) or per month, oldest first. */
export function timeSeries(orders: readonly Order[], range: RangeKey, valueOf: (o: Order) => number): Bucket[] {
  if (orders.length === 0) return [];
  const byDay = range === "7d" || range === "30d";
  const map = new Map<string, { label: string; value: number; key: number }>();
  for (const o of orders) {
    const d = new Date(o.createdAt);
    const key = byDay
      ? Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
      : Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1);
    const label = byDay
      ? d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", timeZone: "UTC" })
      : d.toLocaleDateString("en-IN", { month: "short", year: "2-digit", timeZone: "UTC" });
    const cur = map.get(String(key)) ?? { label, value: 0, key };
    cur.value += valueOf(o);
    map.set(String(key), cur);
  }
  return [...map.values()].sort((a, b) => a.key - b.key).map(({ label, value }) => ({ label, value }));
}

export function statusCounts(orders: readonly Order[]): Bucket[] {
  const labels = ["Order Received", "Packing", "Shipment", "Delivered", "Cancelled"] as const;
  return labels.map((label) => ({ label, value: orders.filter((o) => o.orderStatus === label).length }));
}

export function topProducts(orders: readonly Order[], limit = 5): { productId: string; name: string; qty: number; revenue: number }[] {
  const map = new Map<string, { productId: string; name: string; qty: number; revenue: number }>();
  for (const o of orders.filter(countsAsSale)) {
    for (const i of o.items) {
      const cur = map.get(i.productId) ?? { productId: i.productId, name: i.name, qty: 0, revenue: 0 };
      cur.qty += i.qty;
      cur.revenue += i.qty * i.price;
      map.set(i.productId, cur);
    }
  }
  return [...map.values()].sort((a, b) => b.qty - a.qty).slice(0, limit);
}

export function revenueByCategory(
  orders: readonly Order[],
  products: readonly Product[],
  categories: readonly Category[],
): Bucket[] {
  const catOf = new Map(products.map((p) => [p.id, p.categoryId]));
  const catById = new Map(categories.map((c) => [c.id, c]));
  const map = new Map<string, number>();
  for (const o of orders.filter(countsAsSale)) {
    for (const i of o.items) {
      let cat = catById.get(catOf.get(i.productId) ?? "");
      // Roll sub-categories up to their parent for a readable chart.
      if (cat?.parentId) cat = catById.get(cat.parentId) ?? cat;
      const name = cat?.name ?? "Other";
      map.set(name, (map.get(name) ?? 0) + i.qty * i.price);
    }
  }
  return [...map.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}

export const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);
