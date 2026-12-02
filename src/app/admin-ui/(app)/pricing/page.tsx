"use client";

import { useState } from "react";
import { CheckCheckIcon, PencilIcon } from "lucide-react";
import { toast } from "sonner";

import { DataGrid } from "@/components/admin/data-grid";
import { Field, PageHead, Panel, StatCard } from "@/components/admin/kit";
import { FormDialog } from "@/components/shared/form-dialog";
import { RecordViewDialog, useRecordView } from "@/components/shared/record-view-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCollection, useSettings } from "@/hooks/use-collection";
import { inr, marginPercent, sellingPrice } from "@/lib/frontend-services/calc";
import { COLLECTIONS, nowIso } from "@/lib/frontend-services/collections";
import type { Product } from "@/types/commerce";

export default function PricingPage() {
  const products = useCollection(COLLECTIONS.products);
  const [settings, setSettings] = useSettings();
  const [marginInput, setMarginInput] = useState(String(settings.pricingMarginPercent));
  const [marginError, setMarginError] = useState("");
  const [editing, setEditing] = useState<Product | null>(null);
  const [priceInput, setPriceInput] = useState("");

  const margin = settings.pricingMarginPercent;
  const suggested = (p: Product) => sellingPrice(p.costPrice, margin);
  const drift = products.items.filter((p) => suggested(p) !== p.price);
  const avgMargin = products.items.length
    ? products.items.reduce((s, p) => s + marginPercent(p.costPrice, p.price), 0) / products.items.length
    : 0;

  const record = useRecordView(products.items);

  function openPrice(p: Product) {
    setEditing(p);
    setPriceInput(String(p.price));
  }

  function closePrice() {
    setEditing(null);
    record.resume();
  }

  function saveMargin() {
    const v = Number(marginInput);
    if (!Number.isFinite(v) || v < 0 || v > 500) return setMarginError("Enter a margin between 0 and 500.");
    setMarginError("");
    setSettings({ pricingMarginPercent: v });
    toast.success(`Global margin set to ${v}%.`);
  }

  function apply(p: Product) {
    const price = suggested(p);
    products.patch(p.id, { price, mrp: Math.max(p.mrp, price), updatedAt: nowIso() });
    toast.success(`${p.name} is now ${inr(price)}.`);
  }

  function saveManual() {
    if (!editing) return;
    const v = Number(priceInput);
    if (!Number.isFinite(v) || v <= 0) return toast.error("Enter a valid price.");
    products.patch(editing.id, { price: v, mrp: Math.max(editing.mrp, v), updatedAt: nowIso() });
    toast.success("Selling price updated.");
    closePrice();
  }

  return (
    <div className="space-y-6">
      <PageHead
        title="Pricing"
        description="Selling price = weighted-average cost + global margin. Apply the calculated price or override it manually."
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Global margin" value={`${margin}%`} />
        <StatCard label="Average actual margin" value={`${avgMargin.toFixed(1)}%`} tone="success" />
        <StatCard label="Prices needing update" value={drift.length} tone={drift.length ? "warning" : "default"} />
      </div>

      <Panel title="Pricing rule" description="One margin applies to every product.">
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Global margin (%)" error={marginError} className="w-48">
            <Input type="number" min={0} max={500} value={marginInput} onChange={(e) => setMarginInput(e.target.value)} />
          </Field>
          <Button onClick={saveMargin}>Save margin</Button>
        </div>
      </Panel>

      <DataGrid
        onRowClick={record.view}
        rows={products.items}
        getId={(p) => p.id}
        searchPlaceholder="Search product or SKU..."
        searchText={(p) => `${p.name} ${p.sku}`}
        pageSize={10}
        filters={[{ id: "drift", label: "Price status", options: ["Up to date", "Needs update"], get: (p) => (suggested(p) === p.price ? "Up to date" : "Needs update") }]}
        columns={[
          { id: "name", header: "Product", sortValue: (p) => p.name, cell: (p) => (<div><p className="max-w-[16rem] truncate font-medium">{p.name}</p><p className="text-muted-foreground text-xs">{p.sku}</p></div>) },
          { id: "cost", header: "Avg. cost", align: "right", sortValue: (p) => p.costPrice, cell: (p) => <span className="tabular-nums">{inr(p.costPrice)}</span> },
          { id: "price", header: "Selling price", align: "right", sortValue: (p) => p.price, cell: (p) => <span className="font-medium tabular-nums">{inr(p.price)}</span> },
          { id: "margin", header: "Margin", align: "right", hideBelow: "md", sortValue: (p) => marginPercent(p.costPrice, p.price), cell: (p) => <span className="tabular-nums">{marginPercent(p.costPrice, p.price)}%</span> },
          {
            id: "suggested",
            header: "Calculated",
            align: "right",
            hideBelow: "md",
            cell: (p) => {
              const diff = suggested(p) - p.price;
              return (
                <span className="tabular-nums">
                  {inr(suggested(p))}
                  {diff !== 0 ? <span className={diff > 0 ? "text-success ml-1 text-xs" : "text-destructive ml-1 text-xs"}>({diff > 0 ? "+" : ""}{diff})</span> : null}
                </span>
              );
            },
          },
        ]}
        rowActions={(p) => (
          <>
            <Button variant="outline" size="sm" disabled={suggested(p) === p.price} onClick={() => apply(p)}>
              <CheckCheckIcon /> Apply
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Adjust price of ${p.name}`}
              onClick={() => {
                setEditing(p);
                setPriceInput(String(p.price));
              }}
            >
              <PencilIcon />
            </Button>
          </>
        )}
        exportName="pricing"
        exportRow={(p) => ({ SKU: p.sku, Product: p.name, Cost: p.costPrice, Price: p.price, MarginPercent: marginPercent(p.costPrice, p.price), Calculated: suggested(p) })}
      />

      <FormDialog
        open={editing !== null}
        onOpenChange={(o) => !o && closePrice()}
        title="Adjust selling price"
        description={editing?.name}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={closePrice}>
              Cancel
            </Button>
            <Button onClick={saveManual}>Save price</Button>
          </>
        }
      >
        <Field label="Selling price (Rs.)" required hint={editing ? `Cost ${inr(editing.costPrice)} · calculated ${inr(suggested(editing))}` : undefined}>
          <Input type="number" min={1} value={priceInput} onChange={(e) => setPriceInput(e.target.value)} />
        </Field>
      </FormDialog>

      <RecordViewDialog
        open={record.record !== null}
        onClose={record.close}
        title="Pricing details"
        description={record.record?.id}
        items={
          record.record
            ? [
                { label: "Product", value: record.record.name },
                { label: "SKU", value: record.record.sku },
                { label: "Average Cost", value: inr(record.record.costPrice) },
                { label: "Selling Price", value: inr(record.record.price) },
                { label: "Margin", value: `${marginPercent(record.record.costPrice, record.record.price)}%` },
                { label: "Calculated Price", value: inr(suggested(record.record)) },
              ]
            : []
        }
        onEdit={() => {
          const row = record.record;
          if (row) record.edit(() => openPrice(row));
        }}
      />
    </div>
  );
}
