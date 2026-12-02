"use client";

import { useState } from "react";
import { PlusIcon } from "lucide-react";
import { toast } from "sonner";

import { DataGrid } from "@/components/admin/data-grid";
import { Field, PageHead, Panel, Pill, SelectBox, StatCard } from "@/components/admin/kit";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { FormDialog } from "@/components/shared/form-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCollection, useSettings } from "@/hooks/use-collection";
import { receivePurchase } from "@/lib/frontend-services/actions";
import { formatDate, inr, sellingPrice, weightedAverageCost } from "@/lib/frontend-services/calc";
import { COLLECTIONS, nowIso } from "@/lib/frontend-services/collections";
import type { PurchaseLine, PurchaseOrder } from "@/types/commerce";

/**
 * Purchase Entry: record received stock. Confirming adds the quantities to stock,
 * recalculates the weighted-average buying cost and revises the selling price
 * with the global margin. All prices exclude GST.
 */

interface DraftLine {
  productId: string;
  quantity: string;
  unitCost: string;
}

const EMPTY_LINE: DraftLine = { productId: "", quantity: "1", unitCost: "" };

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

function nextReference(existing: readonly PurchaseOrder[]): string {
  const max = existing.reduce((m, p) => {
    const n = /^PUR(\d+)$/.exec(p.id)?.[1];
    return n ? Math.max(m, Number(n)) : m;
  }, 0);
  return `PUR${String(max + 1).padStart(5, "0")}`;
}

const num = (v: number | undefined) => (v === undefined ? "-" : String(v));
const money = (v: number | undefined) => (v === undefined ? "-" : inr(v));

export default function PurchasesPage() {
  const purchases = useCollection(COLLECTIONS.purchases);
  const { items: vendors } = useCollection(COLLECTIONS.vendors);
  const { items: products } = useCollection(COLLECTIONS.products);
  const [settings] = useSettings();
  const [tab, setTab] = useState<"history" | "entry">("history");
  const [date, setDate] = useState(today);
  const [vendorId, setVendorId] = useState("");
  const [lines, setLines] = useState<DraftLine[]>([EMPTY_LINE]);
  const [confirming, setConfirming] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const margin = settings.pricingMarginPercent;
  const reference = nextReference(purchases.items);
  const vendorName = (id: string) => vendors.find((v) => v.id === id)?.name ?? "-";
  const product = (id: string) => products.find((p) => p.id === id);
  const viewed = purchases.items.find((p) => p.id === openId) ?? null;

  /** Figures a line will produce, or null while it is incomplete. */
  function calc(l: DraftLine) {
    const p = product(l.productId);
    const qty = Number(l.quantity);
    const cost = Number(l.unitCost);
    if (!p || !Number.isInteger(qty) || qty < 1 || l.unitCost.trim() === "" || !Number.isFinite(cost) || cost < 0) return null;
    const average = weightedAverageCost(p.stock, p.costPrice, qty, cost);
    return { qty, cost, stock: p.stock + qty, average, price: sellingPrice(average, margin), amount: qty * cost };
  }

  const complete = lines.flatMap((l) => calc(l) ?? []);
  const totalQuantity = complete.reduce((s, c) => s + c.qty, 0);
  const totalAmount = complete.reduce((s, c) => s + c.amount, 0);

  function newPurchase() {
    setDate(today());
    setVendorId("");
    setLines([EMPTY_LINE]);
    setTab("entry");
  }

  const setLine = (i: number, patch: Partial<DraftLine>) =>
    setLines((cur) => cur.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const removeLine = (i: number) =>
    setLines((cur) => (cur.length === 1 ? [EMPTY_LINE] : cur.filter((_, j) => j !== i)));

  function askConfirm() {
    if (!date || !vendorId || complete.length !== lines.length || new Set(lines.map((l) => l.productId)).size !== lines.length) {
      toast.error("Complete purchase details and all item fields.");
      return;
    }
    setConfirming(true);
  }

  function confirmPurchase() {
    setConfirming(false);
    const parsed: PurchaseLine[] = lines.map((l) => ({ productId: l.productId, quantity: Number(l.quantity), unitCost: Number(l.unitCost) }));
    const order: PurchaseOrder = {
      id: reference,
      vendorId,
      lines: parsed,
      total: totalAmount,
      status: "Ordered",
      notes: "",
      orderedAt: date === today() ? nowIso() : new Date(`${date}T12:00:00`).toISOString(),
      receivedAt: "",
    };
    purchases.replace([order, ...purchases.items]);
    const result = receivePurchase(order.id);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success("Purchase confirmed. Stock and prices updated.");
    setTab("history");
  }

  return (
    <div className="space-y-6">
      <PageHead
        title="Purchase Entry"
        description="Record received stock and automatically revise product pricing."
        actions={
          <Button onClick={newPurchase}>
            <PlusIcon /> New Purchase
          </Button>
        }
      />

      <div role="tablist" className="border-border flex gap-1 border-b">
        {(
          [
            ["history", "Purchase History"],
            ["entry", "Purchase Entry"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${tab === value ? "border-primary text-primary" : "text-muted-foreground border-transparent"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "history" ? (
        <DataGrid
          rows={purchases.items}
          getId={(p) => p.id}
          searchPlaceholder="Search reference or vendor..."
          searchText={(p) => `${p.id} ${vendorName(p.vendorId)} ${p.lines.map((l) => product(l.productId)?.name ?? "").join(" ")}`}
          dateRange={{ get: (p) => p.orderedAt }}
          defaultSort={{ id: "date", dir: "desc" }}
          onRowClick={(p) => setOpenId(p.id)}
          columns={[
            { id: "id", header: "Reference", sortValue: (p) => p.id, cell: (p) => <span className="text-primary font-medium">{p.id}</span> },
            { id: "date", header: "Date", sortValue: (p) => p.orderedAt, cell: (p) => formatDate(p.orderedAt) },
            { id: "vendor", header: "Vendor", cell: (p) => vendorName(p.vendorId) },
            { id: "lines", header: "Products", hideBelow: "md", cell: (p) => p.lines.length },
            { id: "total", header: "Purchase Amount", align: "right", sortValue: (p) => p.total, cell: (p) => <span className="tabular-nums">{inr(p.total)}</span> },
            { id: "status", header: "Status", hideBelow: "md", cell: (p) => <Pill value={p.status === "Received" ? "Confirmed" : p.status} /> },
          ]}
          rowActions={(p) => (
            <Button variant="ghost" size="sm" onClick={() => setOpenId(p.id)}>
              View
            </Button>
          )}
          emptyTitle="No purchases recorded"
          emptyDescription="Select New Purchase to begin."
        />
      ) : (
        <div className="space-y-6">
          <Panel title="Purchase Details">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Purchase Reference">
                <Input value={reference} readOnly aria-label="Purchase Reference" className="bg-muted" />
              </Field>
              <Field label="Purchase Date" required>
                <Input type="date" value={date} max={today()} aria-label="Purchase Date" onChange={(e) => setDate(e.target.value)} />
              </Field>
              <Field label="Vendor" required>
                <SelectBox
                  aria-label="Vendor"
                  value={vendorId}
                  onChange={setVendorId}
                  options={vendors.filter((v) => v.status === "Active").map((v) => ({ value: v.id, label: v.name }))}
                  placeholder="Select vendor"
                />
              </Field>
              <Field label="Pricing Margin (%)" hint="From Global Configuration">
                <Input value={margin} readOnly aria-label="Pricing Margin" className="bg-muted" />
              </Field>
            </div>
          </Panel>

          <Panel
            title="Purchase Items"
            actions={
              <Button variant="outline" size="sm" onClick={() => setLines((cur) => [...cur, EMPTY_LINE])}>
                <PlusIcon /> Add Product
              </Button>
            }
          >
            <div className="space-y-4">
              <p className="bg-primary/10 rounded-lg px-3 py-2 text-xs">
                Selling price = weighted average buying cost + configured markup. All prices exclude GST.
              </p>

              {lines.map((l, i) => {
                const p = product(l.productId);
                const c = calc(l);
                const rows: [string, string, string][] = [
                  ["Stock quantity", p ? String(p.stock) : "—", c ? String(c.stock) : "—"],
                  ["Average buying cost / unit", p ? inr(p.costPrice) : "—", c ? inr(c.average) : "—"],
                  ["Selling price / unit", p ? inr(p.price) : "—", c ? inr(c.price) : "—"],
                  ["New purchase amount", "", c ? inr(c.amount) : "—"],
                ];
                const options = products
                  .filter((x) => x.status === "Active" && !lines.some((other, j) => j !== i && other.productId === x.id))
                  .map((x) => ({ value: x.id, label: `${x.sku} – ${x.name}` }));
                return (
                  <div key={i} className="border-border bg-muted/30 space-y-3 rounded-xl border p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold">Item {i + 1}</p>
                      <Button variant="ghost" size="sm" onClick={() => removeLine(i)}>
                        Remove
                      </Button>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-3">
                      <Field label="Product" required>
                        <SelectBox aria-label={`Product ${i + 1}`} value={l.productId} onChange={(v) => setLine(i, { productId: v })} options={options} placeholder="Select product" />
                      </Field>
                      <Field label="Purchase Quantity" required>
                        <Input type="number" min={1} step={1} value={l.quantity} aria-label={`Purchase Quantity ${i + 1}`} onChange={(e) => setLine(i, { quantity: e.target.value })} />
                      </Field>
                      <Field label="New Buying Cost / Unit (₹)" required>
                        <Input type="number" min={0} step={0.01} value={l.unitCost} aria-label={`New Buying Cost ${i + 1}`} onChange={(e) => setLine(i, { unitCost: e.target.value })} />
                      </Field>
                    </div>
                    <div className="border-border bg-card overflow-x-auto rounded-lg border">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-muted-foreground border-border border-b text-xs">
                            <th className="px-3 py-2 text-left font-medium">Pricing Details</th>
                            <th className="px-3 py-2 text-right font-medium">Existing</th>
                            <th className="px-3 py-2 text-right font-medium">After Purchase</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map(([label, before, after]) => (
                            <tr key={label} className="border-border/60 border-b last:border-0">
                              <td className="px-3 py-2">{label}</td>
                              <td className="px-3 py-2 text-right tabular-nums">{before}</td>
                              <td className={`px-3 py-2 text-right tabular-nums ${label.startsWith("Selling") ? "text-primary font-semibold" : ""}`}>{after}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })}

              <div className="grid gap-4 sm:grid-cols-3">
                <StatCard label="Total products" value={complete.length} />
                <StatCard label="Total quantity" value={totalQuantity} />
                <StatCard label="Total purchase amount" value={inr(totalAmount)} />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setTab("history")}>
                  Cancel
                </Button>
                <Button onClick={askConfirm}>Confirm Purchase</Button>
              </div>
            </div>
          </Panel>
        </div>
      )}

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Confirm purchase?"
        description="Confirm received stock and update selling prices?"
        confirmLabel="Confirm"
        onConfirm={confirmPurchase}
      />

      <FormDialog
        open={viewed !== null}
        onOpenChange={(o) => !o && setOpenId(null)}
        title={viewed ? `${viewed.id} – ${viewed.status === "Received" ? "Confirmed" : viewed.status} Purchase` : "Purchase"}
        description={viewed ? `${vendorName(viewed.vendorId)} · ${formatDate(viewed.orderedAt)}` : undefined}
        size="lg"
        footer={
          <Button variant="outline" onClick={() => setOpenId(null)}>
            Close
          </Button>
        }
      >
        {viewed ? (
          <div className="space-y-3">
            <div className="border-border overflow-x-auto rounded-lg border">
              <table className="w-full text-sm whitespace-nowrap">
                <thead>
                  <tr className="text-muted-foreground border-border border-b text-left text-xs">
                    {["Product", "Old stock", "Old cost", "Purchased qty", "New buying cost", "Revised stock", "Revised average", "Revised selling price"].map((h) => (
                      <th key={h} className="px-3 py-2 font-medium">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {viewed.lines.map((l) => (
                    <tr key={l.productId} className="border-border/60 border-b last:border-0">
                      <td className="px-3 py-2">{product(l.productId)?.name ?? l.productId}</td>
                      <td className="px-3 py-2 tabular-nums">{num(l.oldStock)}</td>
                      <td className="px-3 py-2 tabular-nums">{money(l.oldCost)}</td>
                      <td className="px-3 py-2 tabular-nums">{l.quantity}</td>
                      <td className="px-3 py-2 tabular-nums">{inr(l.unitCost)}</td>
                      <td className="px-3 py-2 tabular-nums">{num(l.newStock)}</td>
                      <td className="px-3 py-2 tabular-nums">{money(l.newCost)}</td>
                      <td className="px-3 py-2 tabular-nums">{money(l.newPrice)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-sm font-semibold">Total: {inr(viewed.total)}</p>
          </div>
        ) : null}
      </FormDialog>
    </div>
  );
}
