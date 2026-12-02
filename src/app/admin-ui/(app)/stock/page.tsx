"use client";

import { useState } from "react";
import { MinusIcon, PlusIcon } from "lucide-react";
import { toast } from "sonner";

import { DataGrid } from "@/components/admin/data-grid";
import { Field, PageHead, Pill, SelectBox, TabBar } from "@/components/admin/kit";
import { FormDialog } from "@/components/shared/form-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCollection } from "@/hooks/use-collection";
import { recordStockEntry } from "@/lib/frontend-services/actions";
import { formatDateTime, stockState } from "@/lib/frontend-services/calc";
import { COLLECTIONS } from "@/lib/frontend-services/collections";

type EntryType = "Stock In" | "Stock Out";

const EMPTY_FORM = { productId: "", quantity: "", reference: "", note: "" };

export default function StockPage() {
  const { items: products } = useCollection(COLLECTIONS.products);
  const { items: movements } = useCollection(COLLECTIONS.movements);
  const [tab, setTab] = useState("stock");
  const [entry, setEntry] = useState<EntryType | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const nameOf = (id: string) => products.find((p) => p.id === id)?.name ?? id;
  const selected = products.find((p) => p.id === form.productId);

  function open(type: EntryType, productId = "") {
    setForm({ ...EMPTY_FORM, productId });
    setEntry(type);
  }

  function save() {
    if (!entry) return;
    const result = recordStockEntry({ ...form, type: entry, quantity: Number(form.quantity) });
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success(result.message);
    setEntry(null);
  }

  return (
    <div className="space-y-6">
      <PageHead
        title="Stock In / Out"
        description="Add or remove stock and review every stock movement."
        actions={
          <div className="flex gap-2">
            <Button onClick={() => open("Stock In")}>
              <PlusIcon /> Stock In
            </Button>
            <Button variant="outline" onClick={() => open("Stock Out")}>
              <MinusIcon /> Stock Out
            </Button>
          </div>
        }
      />
      <TabBar
        value={tab}
        onChange={setTab}
        className="overflow-y-hidden pb-px"
        tabs={[
          { value: "stock", label: "Current stock", count: products.length },
          { value: "history", label: "Movement history", count: movements.length },
        ]}
      />

      {tab === "stock" ? (
        <DataGrid
          rows={products}
          getId={(p) => p.id}
          searchPlaceholder="Search product or SKU..."
          searchText={(p) => `${p.name} ${p.sku}`}
          filters={[{ id: "state", label: "Stock status", options: ["In Stock", "Low Stock", "Out of Stock"], get: (p) => stockState(p) }]}
          columns={[
            { id: "name", header: "Product", sortValue: (p) => p.name, cell: (p) => (<div><p className="max-w-[18rem] truncate font-medium">{p.name}</p><p className="text-muted-foreground text-xs">{p.sku}</p></div>) },
            { id: "stock", header: "On hand", align: "right", sortValue: (p) => p.stock, cell: (p) => <span className="tabular-nums">{p.stock}</span> },
            { id: "reserved", header: "Reserved", hideBelow: "md", align: "right", cell: (p) => <span className="tabular-nums">{p.reserved}</span> },
            { id: "available", header: "Available", align: "right", sortValue: (p) => p.stock - p.reserved, cell: (p) => <span className="font-medium tabular-nums">{Math.max(0, p.stock - p.reserved)}</span> },
            { id: "state", header: "Status", cell: (p) => <Pill value={stockState(p)} /> },
          ]}
          rowActions={(p) => (
            <>
              <Button variant="outline" size="sm" aria-label={`Stock in for ${p.name}`} onClick={() => open("Stock In", p.id)}>
                <PlusIcon /> In
              </Button>
              <Button variant="outline" size="sm" aria-label={`Stock out for ${p.name}`} onClick={() => open("Stock Out", p.id)}>
                <MinusIcon /> Out
              </Button>
            </>
          )}
          exportName="current-stock"
          exportRow={(p) => ({ SKU: p.sku, Product: p.name, OnHand: p.stock, Reserved: p.reserved, Available: Math.max(0, p.stock - p.reserved), Status: stockState(p) })}
        />
      ) : (
        <DataGrid
          rows={movements}
          getId={(m) => m.id}
          searchPlaceholder="Search movements..."
          searchText={(m) => `${nameOf(m.productId)} ${m.reference} ${m.note} ${m.type}`}
          defaultSort={{ id: "date", dir: "desc" }}
          filters={[{ id: "type", label: "Type", options: ["Stock In", "Stock Out", "Purchase", "Sale", "Cancellation", "Adjustment", "Opening"], get: (m) => m.type }]}
          columns={[
            { id: "date", header: "Date", sortValue: (m) => m.createdAt, cell: (m) => formatDateTime(m.createdAt) },
            { id: "product", header: "Product", cell: (m) => <span className="line-clamp-1 max-w-[16rem]">{nameOf(m.productId)}</span> },
            { id: "type", header: "Type", cell: (m) => m.type },
            { id: "ref", header: "Reference", hideBelow: "md", cell: (m) => m.reference },
            { id: "note", header: "Reason", hideBelow: "lg", cell: (m) => <span className="line-clamp-1 max-w-[14rem]">{m.note}</span> },
            { id: "qty", header: "Change", align: "right", sortValue: (m) => m.quantity, cell: (m) => <span className={m.quantity < 0 ? "text-destructive tabular-nums" : "text-success tabular-nums"}>{m.quantity > 0 ? `+${m.quantity}` : m.quantity}</span> },
            { id: "balance", header: "Balance", align: "right", hideBelow: "md", cell: (m) => <span className="tabular-nums">{m.balanceAfter}</span> },
          ]}
          exportName="stock-movements"
          exportRow={(m) => ({ Date: m.createdAt, Product: nameOf(m.productId), Type: m.type, Reference: m.reference, Reason: m.note, Change: m.quantity, Balance: m.balanceAfter })}
        />
      )}

      <FormDialog
        open={entry !== null}
        onOpenChange={(next) => !next && setEntry(null)}
        title={entry ?? ""}
        description={entry === "Stock Out" ? "Remove units from stock." : "Add units to stock."}
        footer={
          <>
            <Button variant="outline" onClick={() => setEntry(null)}>
              Cancel
            </Button>
            <Button onClick={save}>Save {entry}</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field
            label="Product"
            required
            hint={selected ? `On hand ${selected.stock}, available ${Math.max(0, selected.stock - selected.reserved)}` : undefined}
          >
            <SelectBox
              aria-label="Product"
              value={form.productId}
              onChange={(productId) => setForm({ ...form, productId })}
              options={products.map((p) => ({ value: p.id, label: `${p.name} (${p.sku})` }))}
              placeholder="Select product"
            />
          </Field>
          <Field label="Quantity" required>
            <Input type="number" min={1} step={1} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
          </Field>
          <Field label="Reference">
            <Input value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} placeholder="Document or slip number" />
          </Field>
          <Field label="Reason" required>
            <Input
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              placeholder={entry === "Stock Out" ? "Damaged, returned to vendor, display unit..." : "Opening stock, customer return, count correction..."}
            />
          </Field>
        </div>
      </FormDialog>
    </div>
  );
}
