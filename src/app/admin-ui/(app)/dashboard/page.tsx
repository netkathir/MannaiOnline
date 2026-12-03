"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2Icon,
  ClipboardListIcon,
  IndianRupeeIcon,
  XCircleIcon,
  PackageIcon,
  ShoppingCartIcon,
  UsersIcon,
} from "lucide-react";

import { AreaChart, DonutChart } from "@/components/admin/charts";
import {
  PageHead,
  Panel,
  Pill,
  SelectBox,
  StatCard,
} from "@/components/admin/kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCollection } from "@/hooks/use-collection";
import {
  RANGE_OPTIONS,
  countsAsSale,
  filterByRange,
  sum,
  timeSeries,
  type RangeKey,
} from "@/lib/frontend-services/analytics";
import { inr, orderStatusLabel } from "@/lib/frontend-services/calc";
import { COLLECTIONS } from "@/lib/frontend-services/collections";
import type { OrderStatus } from "@/types/commerce";

const STATUSES: OrderStatus[] = [
  "Order Received",
  "Packing",
  "Shipment",
  "Delivered",
  "Cancelled",
];


export default function DashboardPage() {
  const [range, setRange] = useState<RangeKey>("30d");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const { items: allOrders } = useCollection(COLLECTIONS.orders);
  const { items: products } = useCollection(COLLECTIONS.products);
  const { items: customers } = useCollection(COLLECTIONS.customers);
  const { items: categories } = useCollection(COLLECTIONS.categories);

  const custom = Boolean(from || to);
  const invalidRange = Boolean(from && to && from > to);
  const orders = useMemo(
    () =>
      invalidRange
        ? []
        : filterByRange(allOrders, range, from || undefined, to || undefined),
    [allOrders, range, from, to, invalidRange],
  );
  const sales = orders.filter(countsAsSale);
  const revenue = sum(sales.map((o) => o.subtotal - o.discount));
  const byStatus = (s: OrderStatus) =>
    orders.filter((o) => o.orderStatus === s).length;
  // Custom ranges are shown per month, like "All time".
  const bucketRange = custom ? "all" : range;
  const ordersTrend = timeSeries(orders, bucketRange, () => 1);
  const revenueTrend = timeSeries(sales, bucketRange, (o) => o.subtotal - o.discount);
  const productsByCategory = useMemo(() => {
    const byId = new Map(categories.map((c) => [c.id, c]));
    const counts = new Map<string, number>();
    for (const p of products) {
      const category = byId.get(p.categoryId);
      const top = category?.parentId ? byId.get(category.parentId) : category;
      const name = top?.name ?? "Uncategorised";
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
    const sorted = [...counts]
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value);
    // The chart has six colours; fold the smallest categories together.
    if (sorted.length <= 6) return sorted;
    return [...sorted.slice(0, 5), { label: "Other", value: sum(sorted.slice(5).map((d) => d.value)) }];
  }, [products, categories]);

  return (
    <div className="space-y-6">
      <PageHead
        title="Dashboard"
        description="Product, order, customer, revenue and order-status summary."
      />

      <Panel
        title="Date range"
        description={
          custom
            ? "Custom range"
            : RANGE_OPTIONS.find((r) => r.value === range)?.label
        }
      >
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-44">
            <label className="text-muted-foreground mb-1 block text-xs">
              Period
            </label>
            <SelectBox
              aria-label="Date range"
              value={range}
              onChange={(v) => {
                setRange(v as RangeKey);
                setFrom("");
                setTo("");
              }}
              options={RANGE_OPTIONS}
            />
          </div>
          <div>
            <label
              htmlFor="dash-from"
              className="text-muted-foreground mb-1 block text-xs"
            >
              From
            </label>
            <Input
              id="dash-from"
              type="date"
              value={from}
              max={to || undefined}
              onChange={(e) => setFrom(e.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="dash-to"
              className="text-muted-foreground mb-1 block text-xs"
            >
              To
            </label>
            <Input
              id="dash-to"
              type="date"
              value={to}
              min={from || undefined}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>
          {custom ? (
            <Button
              variant="outline"
              onClick={() => {
                setFrom("");
                setTo("");
              }}
            >
              Clear
            </Button>
          ) : null}
        </div>
        {invalidRange ? (
          <p className="text-destructive mt-2 text-xs">
            From date cannot be after To date.
          </p>
        ) : null}
        <p className="text-muted-foreground mt-2 text-xs">
          Date range applies to orders, revenue and order status. Products and
          customers show current totals.
        </p>
      </Panel>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Products"
          value={products.length}
          hint={`${products.filter((p) => p.status === "Active").length} active`}
          icon={<PackageIcon className="size-4" />}
        />
        <StatCard
          label="Total Orders"
          value={orders.length}
          hint={`${sales.length} not cancelled`}
          icon={<ShoppingCartIcon className="size-4" />}
          tone="info"
        />
        <StatCard
          label="Total Revenue"
          value={inr(revenue)}
          hint="Excl. tax & shipping"
          icon={<IndianRupeeIcon className="size-4" />}
          tone="success"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title="Total Products" description="By category">
          <DonutChart data={productsByCategory} ariaLabel="Total products by category" />
        </Panel>
        <Panel title="Total Orders" description={`${orders.length} in selected range`}>
          {ordersTrend.length ? (
            <AreaChart data={ordersTrend} width={340} format={(v) => `${v} order(s)`} ariaLabel="Orders over time" />
          ) : (
            <p className="text-muted-foreground text-sm">No orders in this range.</p>
          )}
        </Panel>
        <Panel title="Total Revenue" description={`${inr(revenue)} in selected range`}>
          {revenueTrend.length ? (
            <AreaChart data={revenueTrend} width={340} ariaLabel="Revenue over time" />
          ) : (
            <p className="text-muted-foreground text-sm">No revenue in this range.</p>
          )}
        </Panel>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Registered Users"
          value={customers.length}
          hint="All registered customers"
          icon={<UsersIcon className="size-4" />}
          tone="info"
        />
        <StatCard
          label="Active Orders"
          value={
            orders.filter(
              (o) =>
                o.orderStatus !== "Delivered" && o.orderStatus !== "Cancelled",
            ).length
          }
          hint="Confirmed, packed or out for delivery"
          icon={<ClipboardListIcon className="size-4" />}
          tone="warning"
        />
        <StatCard
          label="Delivered Orders"
          value={byStatus("Delivered")}
          hint="In selected range"
          icon={<CheckCircle2Icon className="size-4" />}
          tone="success"
        />
        <StatCard
          label="Cancelled Orders"
          value={byStatus("Cancelled")}
          hint="In selected range"
          icon={<XCircleIcon className="size-4" />}
          tone="danger"
        />
      </div>

      <Panel title="Order status summary">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {STATUSES.map((s) => (
            <div
              key={s}
              className="border-border flex items-center justify-between rounded-lg border p-3"
            >
              <Pill value={orderStatusLabel(s)} />
              <span className="text-lg font-semibold tabular-nums">
                {byStatus(s)}
              </span>
            </div>
          ))}
        </div>
      </Panel>

    </div>
  );
}
