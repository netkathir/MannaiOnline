"use client";

import { useState } from "react";
import { DownloadIcon, UploadIcon } from "lucide-react";
import { toast } from "sonner";

import { FormDialog } from "@/components/shared/form-dialog";
import { Button } from "@/components/ui/button";
import { useCollection } from "@/hooks/use-collection";
import {
  COLLECTIONS,
  nextId,
  nowIso,
} from "@/lib/frontend-services/collections";
import { downloadCsv, parseCsv } from "@/lib/frontend-services/csv";
import { nextProductCode } from "@/lib/frontend-services/product-code";
import type { Product } from "@/types/commerce";

/**
 * Bulk product master import (CSV, openable in Excel). Only master data is
 * imported: stock, buying cost and selling price start at zero and are set by
 * Purchase Entry. Product codes are generated. Every row must be valid before
 * anything is imported.
 */

const COLUMNS = [
  "Product Name",
  "Category",
  "Description",
  "Weight (kg)",
  "Length (cm)",
  "Width (cm)",
  "Status",
] as const;

const TEMPLATE_ROW: Record<(typeof COLUMNS)[number], string> = {
  "Product Name": "BLDC Ceiling Fan 1200 mm",
  Category: "Home Comfort & Care",
  Description: "Energy-saving ceiling fan with remote",
  "Weight (kg)": "5",
  "Length (cm)": "120",
  "Width (cm)": "120",
  Status: "Active",
};

const MAX_BYTES = 2 * 1024 * 1024;
const MAX_ROWS = 2000;

interface PreviewRow {
  code: string;
  name: string;
  category: string;
  categoryId: string;
  description: string;
  weightKg: number;
  lengthCm: number;
  widthCm: number;
  status: string;
  errors: string[];
}

const positive = (n: number) => Number.isFinite(n) && n > 0;

export function BulkUploadDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const products = useCollection<Product>(COLLECTIONS.products);
  const { items: categories } = useCollection(COLLECTIONS.categories);
  const [rows, setRows] = useState<PreviewRow[]>([]);
  const [message, setMessage] = useState("");

  const activeCategories = categories.filter((c) => c.status === "Active");
  const valid = rows.filter((r) => r.errors.length === 0).length;
  const canImport = rows.length > 0 && valid === rows.length;

  function close() {
    setRows([]);
    setMessage("");
    onOpenChange(false);
  }

  async function onFile(file: File | undefined) {
    setRows([]);
    setMessage("");
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setMessage("Choose a .csv file.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setMessage("File is larger than 2 MB.");
      return;
    }
    const table = parseCsv((await file.text()).replace(/^﻿/, ""));
    const header = (table[0] ?? []).map((h) => h.trim());
    if (header.join("|") !== COLUMNS.join("|")) {
      setMessage("Invalid columns. Use the supplied template.");
      return;
    }
    const data = table.slice(1);
    if (data.length === 0 || data.length > MAX_ROWS) {
      setMessage(`The file must have 1 to ${MAX_ROWS} product rows.`);
      return;
    }

    const names = new Set(products.items.map((p) => p.name.trim().toLowerCase()));
    const codes = products.items.map((p) => p.sku);
    const preview = data.map((cells): PreviewRow => {
      const [name = "", category = "", description = "", weight = "", length = "", width = "", status = ""] =
        cells.map((c) => c.trim());
      const code = nextProductCode(codes);
      codes.push(code);
      const categoryId =
        activeCategories.find((c) => c.name.toLowerCase() === category.toLowerCase())?.id ?? "";
      const row: PreviewRow = {
        code,
        name,
        category,
        categoryId,
        description,
        weightKg: Number(weight),
        lengthCm: Number(length),
        widthCm: Number(width),
        status,
        errors: [],
      };
      if (cells.length !== COLUMNS.length) row.errors.push("Invalid column count");
      if (!name) row.errors.push("Product name required");
      else if (names.has(name.toLowerCase())) row.errors.push("Product name already exists");
      else names.add(name.toLowerCase());
      if (!categoryId) row.errors.push("Invalid category");
      if (![row.weightKg, row.lengthCm, row.widthCm].every(positive)) row.errors.push("Invalid shipping dimensions");
      if (status !== "Active" && status !== "Inactive") row.errors.push("Invalid status");
      return row;
    });
    setRows(preview);
    const good = preview.filter((r) => r.errors.length === 0).length;
    setMessage(
      `${preview.length} rows • ${good} valid • ${preview.length - good} invalid.${good === preview.length ? "" : " Correct errors before importing."}`,
    );
  }

  function importProducts() {
    if (!canImport) return;
    const now = nowIso();
    let list: Product[] = products.items;
    for (const r of rows) {
      const product: Product = {
        id: nextId("PROD-", list),
        name: r.name,
        sku: r.code,
        categoryId: r.categoryId,
        vendorId: "",
        brand: "",
        description: r.description,
        specifications: {},
        costPrice: 0,
        price: 0,
        mrp: 0,
        stock: 0,
        reserved: 0,
        lowStockThreshold: 10,
        weightGrams: Math.round(r.weightKg * 1000),
        lengthCm: r.lengthCm,
        widthCm: r.widthCm,
        dimensions: `${r.lengthCm} x ${r.widthCm} cm`,
        imageUrls: [],
        tags: [(r.name.split(/\s+/)[0] ?? "").toLowerCase()].filter(Boolean),
        rating: 0,
        reviewCount: 0,
        badge: "",
        status: r.status === "Inactive" ? "Inactive" : "Active",
        createdAt: now,
        updatedAt: now,
      };
      list = [product, ...list];
    }
    products.replace(list);
    toast.success(`${rows.length} products imported.`);
    close();
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) close();
      }}
      title="Bulk Product Upload"
      description="Import new product master records using the CSV template (open or edit in Excel). Stock, buying cost and selling price start at zero."
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button disabled={!canImport} onClick={importProducts}>
            <UploadIcon /> Import Products
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Button variant="outline" onClick={() => downloadCsv("MannaiOnline_Product_Template", [TEMPLATE_ROW])}>
          <DownloadIcon /> Download CSV Template
        </Button>
        <label className="border-border hover:border-primary/50 flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed px-6 py-8 text-center">
          <span className="text-sm font-semibold">Select CSV file</span>
          <input type="file" accept=".csv,text/csv" className="text-sm" onChange={(e) => void onFile(e.target.files?.[0])} />
          <span className="text-muted-foreground text-xs">Product codes are automatically generated during import.</span>
        </label>
        <p className="text-muted-foreground text-xs">
          Valid categories: {activeCategories.map((c) => c.name).join(", ") || "none configured"}.
        </p>
        {message ? (
          <p role="status" className="text-sm">
            {message}
          </p>
        ) : null}
        {rows.length > 0 ? (
          <div className="border-border overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-muted-foreground border-border border-b text-left text-xs">
                  {["Code", "Name", "Category", "Weight / Dimensions", "Validation"].map((h) => (
                    <th key={h} className="px-3 py-2 font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 50).map((r) => (
                  <tr key={r.code} className="border-border/60 border-b align-top last:border-0">
                    <td className="px-3 py-2">{r.code}</td>
                    <td className="px-3 py-2">{r.name || "-"}</td>
                    <td className="px-3 py-2">{r.category || "-"}</td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {r.weightKg} kg / {r.lengthCm} × {r.widthCm} cm
                    </td>
                    <td className={`px-3 py-2 ${r.errors.length ? "text-destructive" : "text-success"}`}>
                      {r.errors.join("; ") || "Valid"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </FormDialog>
  );
}
