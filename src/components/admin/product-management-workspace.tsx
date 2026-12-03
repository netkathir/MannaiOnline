"use client";

import { useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { PencilIcon, PlusIcon, UploadIcon } from "lucide-react";
import { toast } from "sonner";

import { MB, loadImage } from "@/components/admin/training-configuration-workspace";
import { BulkUploadDialog } from "@/components/admin/bulk-upload-dialog";
import { DataGrid } from "@/components/admin/data-grid";
import {
  ProductImageCell,
  ProductImageGallery,
} from "@/components/admin/product-image-viewer";
import { Field, PageHead, Pill, SelectBox } from "@/components/admin/kit";
import { FormDialog } from "@/components/shared/form-dialog";
import { RecordViewDialog, useRecordView } from "@/components/shared/record-view-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCollection } from "@/hooks/use-collection";
import { inr } from "@/lib/frontend-services/calc";
import { COLLECTIONS, nowIso } from "@/lib/frontend-services/collections";
import { PINCODE_PATTERN } from "@/lib/frontend-services/pincodes";
import { nextProductCode } from "@/lib/frontend-services/product-code";
import type { Product } from "@/types/commerce";

/**
 * Product Master: product details, image, status and shipping details. Stock,
 * average buying cost and selling price are read-only here: they are calculated
 * from confirmed Purchase Entries. Stored in this browser.
 */

const FORM_ID = "product-form";

interface Draft {
  name: string;
  categoryId: string;
  subcategoryId: string;
  description: string;
  image: string;
  status: Product["status"];
  weightKg: string;
  lengthCm: string;
  widthCm: string;
  restricted: boolean;
  pincodes: string[];
}
type Errors = Partial<Record<keyof Draft, string>>;

const EMPTY: Draft = {
  name: "",
  categoryId: "",
  subcategoryId: "",
  description: "",
  image: "",
  status: "Active",
  weightKg: "",
  lengthCm: "",
  widthCm: "",
  restricted: false,
  pincodes: [],
};

const positive = (raw: string) => raw.trim() !== "" && Number.isFinite(Number(raw)) && Number(raw) > 0;

function validate(d: Draft): Errors {
  const e: Errors = {};
  if (d.name.trim() === "") e.name = "Product name is required.";
  if (d.categoryId === "") e.categoryId = "Select a category.";
  if (!positive(d.weightKg)) e.weightKg = "Enter the weight in kg (greater than 0).";
  if (!positive(d.lengthCm)) e.lengthCm = "Enter the length in cm.";
  if (!positive(d.widthCm)) e.widthCm = "Enter the width in cm.";
  if (d.restricted && d.pincodes.length === 0) e.pincodes = "Select at least one PIN code.";
  else if (d.restricted && d.pincodes.some((p) => !PINCODE_PATTERN.test(p))) e.pincodes = "Remove invalid PIN codes.";
  return e;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-border space-y-4 border-t pt-4 first:border-t-0 first:pt-0">
      <h3 className="text-sm font-semibold">{title}</h3>
      <div className="grid gap-4 sm:grid-cols-3">{children}</div>
    </section>
  );
}

export function ProductManagementWorkspace() {
  const products = useCollection<Product>(COLLECTIONS.products);
  const { items: categories } = useCollection(COLLECTIONS.categories);
  const { items: servicePincodes } = useCollection(COLLECTIONS.pincodes);
  const [open, setOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});

  const catName = (id: string) => categories.find((c) => c.id === id)?.name ?? "-";
  const code = editing ? editing.sku : nextProductCode(products.items.map((p) => p.sku));

  // A product stores the most specific id: its subcategory, or the category when it has none.
  const parentIdOf = (id: string) => categories.find((c) => c.id === id)?.parentId || id;
  const subNameOf = (id: string) => {
    const c = categories.find((x) => x.id === id);
    return c?.parentId ? c.name : "-";
  };
  const options = (list: typeof categories, current: string) =>
    list.filter((c) => c.status === "Active" || c.id === current).map((c) => ({ value: c.id, label: c.name }));
  const categoryOptions = options(categories.filter((c) => !c.parentId), draft.categoryId);
  const subcategoryOptions = options(
    categories.filter((c) => c.parentId === draft.categoryId && draft.categoryId !== ""),
    draft.subcategoryId,
  );
  const record = useRecordView(products.items);

  // Active delivery areas, plus any already mapped here that have since been removed or deactivated.
  const activePincodes = servicePincodes.filter((p) => p.status === "Active");
  const pincodeOptions = [
    ...activePincodes.map((p) => ({ pincode: p.pincode, label: p.area ? `${p.pincode} - ${p.area}` : p.pincode })),
    ...draft.pincodes
      .filter((code) => !activePincodes.some((p) => p.pincode === code))
      .map((code) => ({ pincode: code, label: `${code} (not active)` })),
  ];
  const availability = (p: Product) => (p.pincodes?.length ? p.pincodes.join(", ") : "All delivery areas");

  function close() {
    setOpen(false);
    setEditing(null);
    setDraft(EMPTY);
    setErrors({});
    record.resume();
  }
  function openAdd() {
    setEditing(null);
    setDraft(EMPTY);
    setErrors({});
    setOpen(true);
  }
  function openEdit(p: Product) {
    setEditing(p);
    setDraft({
      name: p.name,
      categoryId: p.categoryId ? parentIdOf(p.categoryId) : "",
      subcategoryId: parentIdOf(p.categoryId) === p.categoryId ? "" : p.categoryId,
      description: p.description,
      image: p.imageUrls[0] ?? "",
      status: p.status,
      weightKg: p.weightGrams ? String(p.weightGrams / 1000) : "",
      lengthCm: p.lengthCm ? String(p.lengthCm) : "",
      widthCm: p.widthCm ? String(p.widthCm) : "",
      restricted: Boolean(p.pincodes?.length),
      pincodes: p.pincodes ?? [],
    });
    setErrors({});
    setOpen(true);
  }
  function setField<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((cur) => ({ ...cur, [key]: value }));
    setErrors((cur) => ({ ...cur, [key]: undefined }));
  }

  async function pickImage(ev: ChangeEvent<HTMLInputElement>) {
    const file = ev.target.files?.[0];
    ev.target.value = "";
    if (!file) return;
    try {
      setField("image", await loadImage(file, 5 * MB, 900));
    } catch (err) {
      setErrors((cur) => ({ ...cur, image: err instanceof Error ? err.message : "Could not use that image." }));
    }
  }

  function submit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const problems = validate(draft);
    setErrors(problems);
    if (Object.keys(problems).length > 0) return;

    const length = Number(draft.lengthCm);
    const width = Number(draft.widthCm);
    const shared = {
      name: draft.name.trim(),
      categoryId: draft.subcategoryId || draft.categoryId,
      description: draft.description.trim(),
      status: draft.status,
      weightGrams: Math.round(Number(draft.weightKg) * 1000),
      lengthCm: length,
      widthCm: width,
      dimensions: `${length} x ${width} cm`,
      // The first image is the one edited here; any further images are kept.
      imageUrls: draft.image ? [draft.image, ...(editing?.imageUrls.slice(1) ?? [])] : [],
      pincodes: draft.restricted ? [...draft.pincodes].sort() : [],
      updatedAt: nowIso(),
    };

    if (editing) {
      products.patch(editing.id, shared);
    } else {
      products.create("PROD-", {
        ...shared,
        sku: code,
        vendorId: "",
        brand: "",
        specifications: {},
        costPrice: 0,
        price: 0,
        mrp: 0,
        stock: 0,
        reserved: 0,
        lowStockThreshold: 10,
        tags: [(shared.name.split(" ")[0] ?? "").toLowerCase()].filter(Boolean),
        rating: 0,
        reviewCount: 0,
        badge: "",
        createdAt: nowIso(),
      });
    }
    toast.success("Product saved successfully.");
    close();
  }

  const viewItems = (p: Product) => [
    { label: "Product Code", value: p.sku },
    { label: "Product Name", value: p.name },
    { label: "Category", value: catName(parentIdOf(p.categoryId)) },
    { label: "Subcategory", value: subNameOf(p.categoryId) },
    { label: "Description", value: p.description },
    { label: "Status", value: <Pill value={p.status} /> },
    { label: "Available PIN codes", value: availability(p) },
    { label: "Weight (kg)", value: p.weightGrams ? String(p.weightGrams / 1000) : "" },
    { label: "Length (cm)", value: p.lengthCm ? String(p.lengthCm) : "" },
    { label: "Width (cm)", value: p.widthCm ? String(p.widthCm) : "" },
    { label: "Available Stock", value: String(p.stock) },
    { label: "Average Buying Cost", value: inr(p.costPrice) },
    { label: "Selling Price (excl. GST)", value: inr(p.price) },
  ];

  return (
    <div className="space-y-6">
      <PageHead
        title="Product Master"
        description="Manage product details and view stock and selling prices."
        actions={
          <>
            <Button variant="outline" onClick={() => setBulkOpen(true)}>
              <UploadIcon /> Bulk Upload
            </Button>
            <Button onClick={openAdd}>
              <PlusIcon /> Add Product
            </Button>
          </>
        }
      />

      <DataGrid
        onRowClick={record.view}
        rows={products.items}
        getId={(p) => p.id}
        searchPlaceholder="Search product code or name"
        searchText={(p) => `${p.sku} ${p.name}`}
        pageSize={10}
        filters={[
          {
            id: "category",
            label: "Category",
            allLabel: "All categories",
            options: categories.filter((c) => !c.parentId).map((c) => ({ value: c.id, label: c.name })),
            get: (p) => parentIdOf(p.categoryId),
          },
        ]}
        columns={[
          {
            id: "image",
            header: "Product Image",
            cell: (p) => (
              <ProductImageCell
                imageUrls={p.imageUrls}
                name={p.name}
                seed={p.categoryId}
                productId={p.id}
              />
            ),
          },
          { id: "code", header: "Product Code", sortValue: (p) => p.sku, cell: (p) => p.sku },
          { id: "name", header: "Product Name", sortValue: (p) => p.name, cell: (p) => <span className="font-medium">{p.name}</span> },
          { id: "category", header: "Category", hideBelow: "md", cell: (p) => catName(parentIdOf(p.categoryId)) },
          { id: "subcategory", header: "Subcategory", hideBelow: "lg", cell: (p) => subNameOf(p.categoryId) },
          { id: "stock", header: "Stock", align: "right", sortValue: (p) => p.stock, cell: (p) => <span className="tabular-nums">{p.stock}</span> },
          { id: "cost", header: "Avg. Buying Cost", hideBelow: "lg", align: "right", sortValue: (p) => p.costPrice, cell: (p) => <span className="tabular-nums">{inr(p.costPrice)}</span> },
          { id: "price", header: "Selling Price", align: "right", sortValue: (p) => p.price, cell: (p) => <span className="tabular-nums">{inr(p.price)}</span> },
          {
            id: "pincodes",
            header: "PIN Codes",
            hideBelow: "lg",
            cell: (p) => <span title={availability(p)}>{p.pincodes?.length ? `${p.pincodes.length} selected` : "All"}</span>,
          },
          { id: "status", header: "Status", hideBelow: "md", cell: (p) => <Pill value={p.status} /> },
        ]}
        rowActions={(p) => (
          <Button variant="ghost" size="sm" onClick={() => openEdit(p)}>
            <PencilIcon /> Edit
          </Button>
        )}
        emptyTitle="No products found"
      />

      <BulkUploadDialog open={bulkOpen} onOpenChange={setBulkOpen} />

      <FormDialog
        open={open}
        onOpenChange={(o) => {
          if (!o) close();
        }}
        title={editing ? "Edit Product" : "Add Product"}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" form={FORM_ID}>
              Save Product
            </Button>
          </>
        }
      >
        <form id={FORM_ID} noValidate onSubmit={submit} className="space-y-5">
          <Section title="Product Details">
            <Field label="Product Code" required hint="Auto-generated">
              <Input value={code} readOnly aria-label="Product Code" className="bg-muted" />
            </Field>
            <Field label="Product Name" required error={errors.name}>
              <Input value={draft.name} aria-label="Product Name" aria-invalid={Boolean(errors.name)} onChange={(e) => setField("name", e.target.value)} />
            </Field>
            <Field label="Category" required error={errors.categoryId}>
              <SelectBox
                aria-label="Category"
                value={draft.categoryId}
                onChange={(v) => {
                  setField("categoryId", v);
                  setField("subcategoryId", "");
                }}
                allowEmpty
                emptyLabel="Select category"
                options={categoryOptions}
              />
            </Field>
            <Field
              label="Subcategory"
              hint={draft.categoryId === "" ? "Select a category first." : subcategoryOptions.length === 0 ? "This category has no subcategories." : undefined}
            >
              <SelectBox
                aria-label="Subcategory"
                value={draft.subcategoryId}
                onChange={(v) => setField("subcategoryId", v)}
                disabled={subcategoryOptions.length === 0}
                allowEmpty
                emptyLabel="Select subcategory"
                options={subcategoryOptions}
              />
            </Field>
            <Field label="Description" className="sm:col-span-3">
              <Textarea rows={3} value={draft.description} aria-label="Description" onChange={(e) => setField("description", e.target.value)} />
            </Field>
            <Field label="Product Image" error={errors.image} className="sm:col-span-2">
              <div className="flex items-center gap-3">
                <Input type="file" accept="image/png,image/jpeg,image/webp" aria-label="Product Image" onChange={pickImage} />
                <ProductImageCell
                  imageUrls={draft.image ? [draft.image] : []}
                  name={draft.name || "Product"}
                  seed={draft.categoryId}
                  productId={editing?.id ?? ""}
                />
              </div>
            </Field>
            <Field label="Status">
              <SelectBox aria-label="Status" value={draft.status} onChange={(v) => setField("status", v as Product["status"])} options={["Active", "Inactive"]} />
            </Field>
          </Section>

          <Section title="Availability by PIN Code">
            <Field label="Available in">
              <SelectBox
                aria-label="Available in"
                value={draft.restricted ? "selected" : "all"}
                onChange={(v) => {
                  setField("restricted", v === "selected");
                  setErrors((cur) => ({ ...cur, pincodes: undefined }));
                }}
                options={[
                  { value: "all", label: "All delivery areas" },
                  { value: "selected", label: "Selected PIN codes" },
                ]}
              />
            </Field>
            {draft.restricted ? (
              <Field
                label="PIN Codes"
                required
                error={errors.pincodes}
                hint={pincodeOptions.length === 0 ? "No active PIN codes. Add them on the Pincodes page first." : `${draft.pincodes.length} selected`}
                className="sm:col-span-2"
              >
                <div role="group" aria-label="PIN Codes" className="border-border grid max-h-40 gap-2 overflow-y-auto rounded-lg border p-3 sm:grid-cols-2">
                  {pincodeOptions.map((o) => (
                    <label key={o.pincode} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={draft.pincodes.includes(o.pincode)}
                        onChange={(e) =>
                          setField(
                            "pincodes",
                            e.target.checked ? [...draft.pincodes, o.pincode] : draft.pincodes.filter((x) => x !== o.pincode),
                          )
                        }
                      />
                      {o.label}
                    </label>
                  ))}
                </div>
              </Field>
            ) : null}
          </Section>

          <Section title="Shipping Details">
            <Field label="Weight (kg)" required error={errors.weightKg}>
              <Input type="number" min={0.001} step={0.001} value={draft.weightKg} aria-label="Weight (kg)" aria-invalid={Boolean(errors.weightKg)} onChange={(e) => setField("weightKg", e.target.value)} />
            </Field>
            <Field label="Length (cm)" required error={errors.lengthCm}>
              <Input type="number" min={0.01} step={0.01} value={draft.lengthCm} aria-label="Length (cm)" aria-invalid={Boolean(errors.lengthCm)} onChange={(e) => setField("lengthCm", e.target.value)} />
            </Field>
            <Field label="Width (cm)" required error={errors.widthCm}>
              <Input type="number" min={0.01} step={0.01} value={draft.widthCm} aria-label="Width (cm)" aria-invalid={Boolean(errors.widthCm)} onChange={(e) => setField("widthCm", e.target.value)} />
            </Field>
          </Section>
        </form>
      </FormDialog>

      <RecordViewDialog
        open={record.record !== null}
        onClose={record.close}
        title="Product details"
        description={record.record?.sku}
        items={record.record ? viewItems(record.record) : []}
        onEdit={() => {
          const row = record.record;
          if (row) record.edit(() => openEdit(row));
        }}
      >
        {record.record ? (
          <ProductImageGallery
            imageUrls={record.record.imageUrls}
            name={record.record.name}
            seed={record.record.categoryId}
            productId={record.record.id}
          />
        ) : null}
      </RecordViewDialog>
    </div>
  );
}
