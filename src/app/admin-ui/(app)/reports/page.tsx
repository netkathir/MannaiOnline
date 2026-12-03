"use client";

import { useMemo, useState } from "react";

import { AreaChart, BarChart } from "@/components/admin/charts";
import { DataGrid, type GridColumn } from "@/components/admin/data-grid";
import { Field, PageHead, Panel, Pill, SelectBox, StatCard, TabBar } from "@/components/admin/kit";
import { DateRangeFilter } from "@/components/tables/date-range-filter";
import { Button } from "@/components/ui/button";
import { useCollection } from "@/hooks/use-collection";
import {
  RANGE_OPTIONS,
  countsAsSale,
  filterByRange,
  revenueByCategory,
  salesSeries,
  sum,
  topProducts,
  type RangeKey,
} from "@/lib/frontend-services/analytics";
import { orderStatusLabel, formatDate, inr, stockState } from "@/lib/frontend-services/calc";
import { COLLECTIONS } from "@/lib/frontend-services/collections";
import type { OrderStatus, Order } from "@/types/commerce";

const TABS = ["Sales", "Orders", "Customers", "Products", "Inventory", "Revenue & Profit"].map((t) => ({ value: t, label: t }));

export default function ReportsPage() {
  const [tab, setTab] = useState("Sales");
  const [range, setRange] = useState<RangeKey>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const { items: allOrders } = useCollection(COLLECTIONS.orders);
  const { items: products } = useCollection(COLLECTIONS.products);
  const { items: customers } = useCollection(COLLECTIONS.customers);
  const { items: categories } = useCollection(COLLECTIONS.categories);

  const dateError = from && to && to < from ? "End date is before the start date." : "";
  const orders = useMemo(() => filterByRange(allOrders, range, dateError ? "" : from, dateError ? "" : to), [allOrders, range, from, to, dateError]);
  const sales = orders.filter(countsAsSale);
  const series = salesSeries(orders, range === "all" || from || to ? "90d" : range);
  const costOf = (productId: string) => products.find((p) => p.id === productId)?.costPrice ?? 0;
  const profitOf = (o: Order) => sum(o.items.map((i) => (i.price - costOf(i.productId)) * i.qty)) - o.discount;

  const orderColumns: GridColumn<Order>[] = [
    { id: "id", header: "Order", sortValue: (o) => o.id, cell: (o) => o.id },
    { id: "customer", header: "Customer", cell: (o) => o.customerName },
    { id: "date", header: "Date", sortValue: (o) => o.createdAt, cell: (o) => formatDate(o.createdAt) },
    { id: "status", header: "Status", cell: (o) => <Pill value={orderStatusLabel(o.orderStatus)} /> },
    { id: "total", header: "Total", align: "right", sortValue: (o) => o.total, cell: (o) => <span className="tabular-nums">{inr(o.total)}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHead title="Reports" description="Operational reports computed from the demo data. Every table can be exported to CSV." />

      {tab !== "Inventory" ? (
        <Panel>
          <div className="flex flex-wrap items-end gap-3">
            <Field label="Period" className="w-44">
              <SelectBox
                value={range}
                onChange={(v) => {
                  setRange(v as RangeKey);
                  setFrom("");
                  setTo("");
                }}
                options={RANGE_OPTIONS}
              />
            </Field>
            <DateRangeFilter
              from={from}
              to={to}
              onFromChange={setFrom}
              onToChange={setTo}
              error={dateError || undefined}
              className="w-full sm:w-auto"
            />
            {from || to ? (
              <Button variant="ghost" onClick={() => { setFrom(""); setTo(""); }}>
                Clear dates
              </Button>
            ) : null}
          </div>
        </Panel>
      ) : null}

      <TabBar tabs={TABS} value={tab} onChange={setTab} />

      {tab === "Sales" ? (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Gross sales" value={inr(sum(sales.map((o) => o.total)))} tone="success" />
            <StatCard label="Orders" value={sales.length} />
            <StatCard label="Average order value" value={inr(sales.length ? sum(sales.map((o) => o.total)) / sales.length : 0)} />
          </div>
          <Panel title="Sales trend">{series.length ? <AreaChart data={series} ariaLabel="Sales trend" /> : <p className="text-muted-foreground text-sm">No sales for this period.</p>}</Panel>
          <DataGrid rowPopup={false} rows={sales} columns={orderColumns} getId={(o) => o.id} searchText={(o) => `${o.id} ${o.customerName}`} exportName="sales-report" exportRow={(o) => ({ Order: o.id, Customer: o.customerName, Date: o.createdAt, Total: o.total })} />
        </>
      ) : null}

      {tab === "Orders" ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {["Order Received", "Packing", "Shipment", "Delivered", "Cancelled"].map((s) => (
              <StatCard key={s} label={orderStatusLabel(s as OrderStatus)} value={orders.filter((o) => o.orderStatus === s).length} />
            ))}
          </div>
          <DataGrid
            rowPopup={false}
            rows={orders}
            columns={orderColumns}
            getId={(o) => o.id}
            searchText={(o) => `${o.id} ${o.customerName}`}
            filters={[{ id: "s", label: "Status", options: (["Order Received", "Packing", "Shipment", "Delivered", "Cancelled"] as const).map((s) => ({ value: s, label: orderStatusLabel(s) })), get: (o) => o.orderStatus }]}
            exportName="orders-report"
            exportRow={(o) => ({ Order: o.id, Customer: o.customerName, Date: o.createdAt, Status: orderStatusLabel(o.orderStatus), Payment: o.paymentStatus, Total: o.total })}
          />
        </>
      ) : null}

      {tab === "Customers" ? (
        <DataGrid
            rowPopup={false}
          rows={customers.map((c) => {
            const mine = sales.filter((o) => o.customerId === c.id);
            return { ...c, orderCount: mine.length, spent: sum(mine.map((o) => o.total)) };
          })}
          getId={(c) => c.id}
          searchText={(c) => `${c.name} ${c.email}`}
          defaultSort={{ id: "spent", dir: "desc" }}
          columns={[
            { id: "name", header: "Customer", sortValue: (c) => c.name, cell: (c) => (<div><p className="font-medium">{c.name}</p><p className="text-muted-foreground text-xs">{c.email}</p></div>) },
            { id: "joined", header: "Joined", hideBelow: "md", cell: (c) => formatDate(c.createdAt) },
            { id: "orders", header: "Orders", align: "right", sortValue: (c) => c.orderCount, cell: (c) => c.orderCount },
            { id: "spent", header: "Spent", align: "right", sortValue: (c) => c.spent, cell: (c) => <span className="tabular-nums">{inr(c.spent)}</span> },
          ]}
          exportName="customers-report"
          exportRow={(c) => ({ Customer: c.name, Email: c.email, Orders: c.orderCount, Spent: c.spent })}
        />
      ) : null}

      {tab === "Products" ? (
        <div className="grid gap-6 xl:grid-cols-3">
          <Panel title="Revenue by category" className="xl:col-span-1">
            <BarChart data={revenueByCategory(orders, products, categories)} ariaLabel="Revenue by category" />
          </Panel>
          <div className="xl:col-span-2">
            <DataGrid
            rowPopup={false}
              rows={topProducts(orders, 100)}
              getId={(t) => t.productId}
              searchText={(t) => t.name}
              defaultSort={{ id: "qty", dir: "desc" }}
              columns={[
                { id: "name", header: "Product", sortValue: (t) => t.name, cell: (t) => t.name },
                { id: "qty", header: "Units sold", align: "right", sortValue: (t) => t.qty, cell: (t) => t.qty },
                { id: "rev", header: "Revenue", align: "right", sortValue: (t) => t.revenue, cell: (t) => <span className="tabular-nums">{inr(t.revenue)}</span> },
              ]}
              emptyTitle="No product sales in this period"
              exportName="products-report"
              exportRow={(t) => ({ Product: t.name, Units: t.qty, Revenue: t.revenue })}
            />
          </div>
        </div>
      ) : null}

      {tab === "Inventory" ? (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="In stock" value={products.filter((p) => stockState(p) === "In Stock").length} tone="success" />
            <StatCard label="Low stock" value={products.filter((p) => stockState(p) === "Low Stock").length} tone="warning" />
            <StatCard label="Out of stock" value={products.filter((p) => stockState(p) === "Out of Stock").length} tone="danger" />
          </div>
          <DataGrid
            rowPopup={false}
            rows={products}
            getId={(p) => p.id}
            searchPlaceholder="Search product or SKU..."
            searchText={(p) => `${p.name} ${p.sku}`}
            filters={[
              { id: "s", label: "Stock status", options: ["In Stock", "Low Stock", "Out of Stock"], get: (p) => stockState(p) },
            ]}
            columns={[
              { id: "name", header: "Product", sortValue: (p) => p.name, cell: (p) => (<div><p className="font-medium">{p.name}</p><p className="text-muted-foreground text-xs">{p.sku}</p></div>) },
              { id: "stock", header: "On hand", align: "right", sortValue: (p) => p.stock, cell: (p) => p.stock },
              { id: "value", header: "Value", align: "right", hideBelow: "md", sortValue: (p) => p.stock * p.costPrice, cell: (p) => <span className="tabular-nums">{inr(p.stock * p.costPrice)}</span> },
              { id: "state", header: "Status", cell: (p) => <Pill value={stockState(p)} /> },
            ]}
            exportName="inventory-report"
            exportRow={(p) => ({ SKU: p.sku, Product: p.name, OnHand: p.stock, Value: p.stock * p.costPrice, Status: stockState(p) })}
          />
        </>
      ) : null}

      {tab === "Revenue & Profit" ? (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Revenue (excl. tax)" value={inr(sum(sales.map((o) => o.subtotal - o.discount)))} tone="success" />
            <StatCard label="Estimated profit" value={inr(sum(sales.map(profitOf)))} hint="Based on current average cost" tone="success" />
            <StatCard label="GST collected" value={inr(sum(sales.map((o) => o.tax)))} />
          </div>
          <DataGrid
            rowPopup={false}
            rows={sales}
            getId={(o) => o.id}
            searchText={(o) => `${o.id} ${o.customerName}`}
            columns={[
              { id: "id", header: "Order", sortValue: (o) => o.id, cell: (o) => o.id },
              { id: "date", header: "Date", hideBelow: "md", sortValue: (o) => o.createdAt, cell: (o) => formatDate(o.createdAt) },
              { id: "rev", header: "Revenue", align: "right", sortValue: (o) => o.subtotal - o.discount, cell: (o) => <span className="tabular-nums">{inr(o.subtotal - o.discount)}</span> },
              { id: "profit", header: "Profit", align: "right", sortValue: profitOf, cell: (o) => <span className="tabular-nums">{inr(profitOf(o))}</span> },
            ]}
            exportName="revenue-profit-report"
            exportRow={(o) => ({ Order: o.id, Date: o.createdAt, Revenue: o.subtotal - o.discount, Profit: profitOf(o), GST: o.tax })}
          />
        </>
      ) : null}
    </div>
  );
}
